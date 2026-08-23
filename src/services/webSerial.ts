import { storage } from './storage';
import { soundService } from './sound';
import { diagnosticsManager } from './diagnostics';
import { notificationService } from './notification';

// Web Serial API types declaration for Chromium browsers
export interface SerialPortInfo {
  usbVendorId?: number;
  usbProductId?: number;
  deviceName?: string;
  manufacturer?: string;
}

export interface SerialPort {
  open(options: { baudRate: number; dataBits?: number; stopBits?: number; parity?: string }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  getInfo?(): SerialPortInfo;
}

export interface RawSerialPacket {
  id: string;
  timestamp: string;
  text: string;
  direction: 'rx' | 'tx' | 'sys';
}

export type HandshakeStatus = 
  | 'IDLE' 
  | 'SEARCHING_PORTS' 
  | 'ATTEMPTING_HANDSHAKE' 
  | 'HANDSHAKE_VALIDATED' 
  | 'VALIDATION_FAILED' 
  | 'CONNECTED';

export interface AutoDetectState {
  isSupported: boolean;
  isConnected: boolean;
  isAutoDetectEnabled: boolean;
  portInfo: SerialPortInfo | null;
  baudRate: number;
  packetCount: number;
  lastPacketTime: string | null;
  lastError: string | null;
  handshakeStatus: HandshakeStatus;
  handshakeMessage: string;
  handshakeTimestamp: string | null;
}

type SerialListener = (state: AutoDetectState) => void;
type PacketListener = (packet: RawSerialPacket) => void;

class WebSerialManager {
  private port: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<string> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private isReading = false;
  private buffer = '';
  private baudRate = 9600;
  private packetCount = 0;
  private lastPacketTime: string | null = null;
  private portInfo: SerialPortInfo | null = null;
  private isAutoDetectEnabled = true;
  private handshakeStatus: HandshakeStatus = 'IDLE';
  private handshakeMessage: string = 'Ready to initialize USB serial connection.';
  private handshakeTimestamp: string | null = null;
  private handshakeTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners: Set<SerialListener> = new Set();
  private packetListeners: Set<PacketListener> = new Set();
  private rawPackets: RawSerialPacket[] = [];
  private hasInitializedListeners = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadSettings();
      // Defer auto-init slightly to allow app initialization
      setTimeout(() => {
        this.initAutoDetection();
        this.checkExistingAuthorizedPorts();
      }, 500);
    }
  }

  private loadSettings() {
    try {
      const saved = localStorage.getItem('fireguard_serial_auto_detect');
      if (saved !== null) {
        this.isAutoDetectEnabled = saved === 'true';
      }
    } catch {
      this.isAutoDetectEnabled = true;
    }
  }

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'serial' in navigator;
  }

  public getState(): AutoDetectState {
    return {
      isSupported: this.isSupported(),
      isConnected: Boolean(this.port && this.isReading),
      isAutoDetectEnabled: this.isAutoDetectEnabled,
      portInfo: this.portInfo,
      baudRate: this.baudRate,
      packetCount: this.packetCount,
      lastPacketTime: this.lastPacketTime,
      lastError: storage.getSystemState().lastError || null,
      handshakeStatus: this.handshakeStatus,
      handshakeMessage: this.handshakeMessage,
      handshakeTimestamp: this.handshakeTimestamp
    };
  }

  public setHandshakeState(status: HandshakeStatus, message: string) {
    this.handshakeStatus = status;
    this.handshakeMessage = message;
    this.handshakeTimestamp = new Date().toLocaleTimeString();
    this.notify();
  }

  public async probeHandshake(): Promise<boolean> {
    if (!this.port || !this.isReading) {
      this.setHandshakeState('SEARCHING_PORTS', 'Initiating USB Port discovery for Arduino UNO...');
      const res = await this.connect(this.baudRate);
      return res.success;
    }

    this.setHandshakeState('ATTEMPTING_HANDSHAKE', 'Transmitting probe ping to Arduino UNO across active serial line...');
    this.emitPacket('🤝 [PROBE] Transmitting handshake verification request to Arduino...', 'sys');
    const sent = await this.sendCommand('PING\n');
    
    // Set 5s verification timeout
    if (this.handshakeTimeoutTimer) clearTimeout(this.handshakeTimeoutTimer);
    this.handshakeTimeoutTimer = setTimeout(() => {
      if (this.port && this.handshakeStatus === 'ATTEMPTING_HANDSHAKE') {
        this.setHandshakeState('VALIDATION_FAILED', 'Probe timeout: No DEVICE=ARDUINO_UNO signature returned from MCU.');
      }
    }, 5000);

    return sent;
  }

  public subscribe(listener: SerialListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  public subscribePackets(listener: PacketListener): () => void {
    this.packetListeners.add(listener);
    return () => this.packetListeners.delete(listener);
  }

  public getRecentPackets(): RawSerialPacket[] {
    return [...this.rawPackets];
  }

  private notify() {
    const state = this.getState();
    this.listeners.forEach(fn => fn(state));
  }

  private emitPacket(text: string, direction: 'rx' | 'tx' | 'sys') {
    const packet: RawSerialPacket = {
      id: `pkt_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toLocaleTimeString(),
      text,
      direction
    };
    this.rawPackets.unshift(packet);
    if (this.rawPackets.length > 100) this.rawPackets.pop();
    this.packetListeners.forEach(fn => fn(packet));
  }

  public setAutoDetectEnabled(enabled: boolean) {
    this.isAutoDetectEnabled = enabled;
    try {
      localStorage.setItem('fireguard_serial_auto_detect', String(enabled));
    } catch {
      // Ignore
    }
    this.notify();
    this.emitPacket(
      `USB Auto-Detect & Auto-Connect ${enabled ? 'ENABLED' : 'DISABLED'}`,
      'sys'
    );
  }

  /**
   * Initializes browser-level USB insertion and removal event listeners.
   * When user inserts an Arduino USB cable, navigator.serial fires 'connect'.
   */
  public initAutoDetection() {
    if (!this.isSupported() || this.hasInitializedListeners) return;
    this.hasInitializedListeners = true;

    try {
      // @ts-expect-error - navigator.serial is available in modern Chromium
      navigator.serial.addEventListener('connect', async (event: { target: SerialPort }) => {
        this.emitPacket('⚡ USB Device Connected to Computer!', 'sys');
        
        if (!this.isAutoDetectEnabled) {
          this.emitPacket('Auto-Connect is paused. Click Connect to open port.', 'sys');
          return;
        }

        // Automatic Auto-Connect on USB Insertion
        const connectedPort = event.target;
        if (connectedPort && (!this.port || !this.isReading)) {
          this.emitPacket('🔄 Auto-detecting Arduino Uno on USB insertion...', 'sys');
          await this.openPort(connectedPort, this.baudRate, true);
        }
      });

      // @ts-expect-error - navigator.serial is available in modern Chromium
      navigator.serial.addEventListener('disconnect', (event: { target: SerialPort }) => {
        this.emitPacket('🔌 USB Device Unplugged / Disconnected.', 'sys');
        
        if (this.port === event.target || this.isReading) {
          this.handleDisconnect('Arduino Uno USB cable was unplugged.');
        }
      });
    } catch (e) {
      console.warn('Could not attach Web Serial auto-detection listeners:', e);
    }
  }

  /**
   * Checks if user already granted permission to an Arduino port in a previous session.
   * If found and auto-detect is enabled, connects automatically!
   */
  public async checkExistingAuthorizedPorts(): Promise<boolean> {
    if (!this.isSupported() || !this.isAutoDetectEnabled || this.port) return false;

    try {
      // @ts-expect-error - navigator.serial
      const ports: SerialPort[] = await navigator.serial.getPorts();
      if (ports && ports.length > 0) {
        const firstPort = ports[0];
        this.emitPacket(`Found previously authorized USB Serial port. Auto-connecting...`, 'sys');
        return await this.openPort(firstPort, this.baudRate, true);
      }
    } catch (err) {
      console.warn('Could not query authorized serial ports:', err);
    }
    return false;
  }

  public isInIframe(): boolean {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  }

  public openInNewTab() {
    if (typeof window !== 'undefined') {
      window.open(window.location.href, '_blank');
    }
  }

  /**
   * Prompts user with native browser device chooser to pick their Arduino Uno.
   * Prompts for ANY serial COM port so official Arduino, CH340 clones, and USB-UART chips all appear.
   */
  public async connect(baudRate = 9600): Promise<{ success: boolean; message: string; isIframe?: boolean; isLocked?: boolean }> {
    if (!this.isSupported()) {
      return {
        success: false,
        message: 'Web Serial API is not supported in this browser. Please open this app in Google Chrome, Microsoft Edge, or Opera on your desktop computer.'
      };
    }

    this.baudRate = baudRate;
    this.setHandshakeState('SEARCHING_PORTS', 'Requesting serial port authorization from browser device picker...');

    try {
      // Request serial port without restricting VID filters to ensure CH340/CP2102/FTDI and all Arduino clones appear
      let selectedPort: SerialPort | null = null;
      
      try {
        // @ts-expect-error - navigator.serial
        selectedPort = await navigator.serial.requestPort();
      } catch (filterErr: unknown) {
        const filterErrMsg = filterErr instanceof Error ? filterErr.message : String(filterErr);
        // If error is because user cancelled or rejected
        if (filterErrMsg.includes('canceled') || filterErrMsg.includes('No port selected') || filterErrMsg.includes('User cancelled')) {
          this.setHandshakeState('VALIDATION_FAILED', 'Port selection was cancelled by user.');
          return { success: false, message: 'Port selection was cancelled. Click "Connect Arduino USB" and select your COM port.' };
        }
        
        // If iframe security policy blocked the dialog
        if (filterErrMsg.includes('not allowed') || filterErrMsg.includes('SecurityError') || filterErrMsg.includes('permission') || this.isInIframe()) {
          this.setHandshakeState('VALIDATION_FAILED', 'Web Serial API is restricted inside iframe preview sandbox. Open in New Tab required.');
          return {
            success: false,
            isIframe: true,
            message: 'Web Serial is restricted inside the embedded preview iframe. Please click "Open in New Tab" to connect your USB Arduino directly with full browser hardware access!'
          };
        }

        throw filterErr;
      }

      if (!selectedPort) {
        this.setHandshakeState('VALIDATION_FAILED', 'No serial port was selected.');
        return { success: false, message: 'No serial port was selected.' };
      }

      const opened = await this.openPort(selectedPort, baudRate, false);
      if (opened) {
        return { success: true, message: `Connected to Arduino Uno @ ${baudRate} baud!` };
      } else {
        const lastErr = storage.getSystemState().lastError || '';
        const isLocked = lastErr.toLowerCase().includes('in use') || lastErr.toLowerCase().includes('denied') || lastErr.toLowerCase().includes('failed to open');
        this.setHandshakeState('VALIDATION_FAILED', isLocked ? 'COM Port is locked by another program (e.g. Arduino IDE Serial Monitor).' : 'Failed to open serial communication channel.');
        return { 
          success: false, 
          isLocked,
          message: isLocked 
            ? 'COM Port is already in use by another program (e.g. Arduino IDE Serial Monitor). Please close the Arduino IDE Serial Monitor and try again.' 
            : 'Failed to open serial communication channel. Please verify USB cable and baud rate.' 
        };
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      if (errorMsg.includes('canceled') || errorMsg.includes('No port selected') || errorMsg.includes('User cancelled')) {
        this.setHandshakeState('VALIDATION_FAILED', 'Port selection was cancelled.');
        return { success: false, message: 'Port selection was cancelled.' };
      }
      
      const isIframeErr = errorMsg.includes('not allowed') || errorMsg.includes('SecurityError') || errorMsg.includes('permission');
      if (isIframeErr && this.isInIframe()) {
        this.setHandshakeState('VALIDATION_FAILED', 'Direct USB access blocked inside iframe. Open in New Tab to connect.');
        return {
          success: false,
          isIframe: true,
          message: 'Direct USB access is blocked inside embedded iframe. Please open this app in a New Tab to connect your Arduino directly.'
        };
      }

      const isLocked = errorMsg.toLowerCase().includes('in use') || errorMsg.toLowerCase().includes('denied') || errorMsg.toLowerCase().includes('failed to open');

      this.handleDisconnect(errorMsg);
      this.setHandshakeState('VALIDATION_FAILED', isLocked ? 'COM port locked by another process.' : errorMsg);
      return { 
        success: false, 
        isIframe: isIframeErr,
        isLocked,
        message: isLocked 
          ? 'COM Port is locked by another application. Please close the Arduino IDE Serial Monitor or other serial terminals and click Connect again.' 
          : errorMsg 
      };
    }
  }

  /**
   * Internal routine to open a serial port and start reading stream
   */
  private async openPort(port: SerialPort, baudRate: number, isAuto: boolean): Promise<boolean> {
    try {
      // If already connected, cleanly disconnect first
      if (this.port) {
        await this.disconnect();
      }

      this.port = port;
      this.baudRate = baudRate;

      // Extract USB vendor & product info
      const info = port.getInfo ? port.getInfo() : {};
      this.portInfo = this.resolveDeviceInfo(info);

      await port.open({ 
        baudRate,
        dataBits: 8,
        stopBits: 1,
        parity: 'none'
      });

      // Mark COM port found & opened, but handshake and valid sensor data pending -> Status is 'connecting'
      storage.setConnectionState(
        true,
        this.portInfo.deviceName || 'Arduino UNO (USB COM)',
        'Arduino UNO',
        {
          comPortFound: true,
          portOpened: true,
          handshakeReceived: false,
          validSensorDataReceived: false
        }
      );

      this.setHandshakeState(
        'ATTEMPTING_HANDSHAKE',
        `Serial port opened @ ${baudRate} Baud. Awaiting 'DEVICE=ARDUINO_UNO' handshake & telemetry stream...`
      );

      this.emitPacket(
        `⏳ Port opened @ ${baudRate} Baud (${isAuto ? 'Auto-Detected' : 'Manual'}). Awaiting 'DEVICE=ARDUINO_UNO' handshake & telemetry stream...`,
        'sys'
      );

      // Timeout watchdog: If no handshake or data frame is received in 7 seconds
      if (this.handshakeTimeoutTimer) clearTimeout(this.handshakeTimeoutTimer);
      this.handshakeTimeoutTimer = setTimeout(() => {
        if (this.port && !storage.getSystemState().arduinoConnected) {
          this.setHandshakeState(
            'VALIDATION_FAILED',
            `Handshake validation timeout (7s): No 'DEVICE=ARDUINO_UNO' signature or telemetry received. Verify baud rate (${baudRate}) or press Reset on Arduino.`
          );
          this.emitPacket(`⚠️ [VALIDATION FAILED] Handshake timeout: No valid Arduino UNO response received within 7 seconds. Check baud rate & firmware sketch.`, 'sys');
        }
      }, 7000);

      this.notify();
      this.startReading();
      return true;
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      this.setHandshakeState('VALIDATION_FAILED', `Failed to open port: ${errorMsg}`);
      this.emitPacket(`❌ Failed to open port: ${errorMsg}`, 'sys');
      this.handleDisconnect(errorMsg);
      return false;
    }
  }

  private resolveDeviceInfo(info: SerialPortInfo): SerialPortInfo {
    let deviceName = 'Arduino UNO / USB Serial';
    let manufacturer = 'Generic Serial';

    const vid = info.usbVendorId;
    if (vid === 0x2341) {
      deviceName = 'Official Arduino UNO (ATmega328P)';
      manufacturer = 'Arduino SA';
    } else if (vid === 0x1a86) {
      deviceName = 'Arduino UNO Compatible (CH340 USB Chip)';
      manufacturer = 'WCH / QinHeng';
    } else if (vid === 0x0403) {
      deviceName = 'Arduino Compatible (FTDI FT232R)';
      manufacturer = 'FTDI';
    } else if (vid === 0x10c4) {
      deviceName = 'Arduino Compatible (CP2102)';
      manufacturer = 'Silicon Labs';
    }

    return {
      ...info,
      deviceName,
      manufacturer
    };
  }

  public async disconnect(): Promise<void> {
    this.handleDisconnect('User disconnected port.');
  }

  private async handleDisconnect(reason: string) {
    this.isReading = false;

    if (this.reader) {
      try {
        await this.reader.cancel();
      } catch {
        // Ignore
      }
      this.reader = null;
    }

    if (this.writer) {
      try {
        await this.writer.close();
      } catch {
        // Ignore
      }
      this.writer = null;
    }

    if (this.port) {
      try {
        await this.port.close();
      } catch {
        // Ignore
      }
      this.port = null;
    }

    if (this.handshakeTimeoutTimer) {
      clearTimeout(this.handshakeTimeoutTimer);
      this.handshakeTimeoutTimer = null;
    }

    storage.setSystemState({
      arduinoConnected: false,
      arduinoPort: undefined,
      lastError: reason.includes('User disconnected') ? null : reason
    });

    this.setHandshakeState(
      'IDLE',
      reason.includes('User disconnected') ? 'USB serial port disconnected.' : `Connection closed: ${reason}`
    );

    this.notify();
  }

  /**
   * Sends a text command to the Arduino Uno through USB serial
   */
  public async sendCommand(command: string): Promise<boolean> {
    if (!this.port || !this.port.writable) {
      this.emitPacket(`❌ Cannot send command: Serial port is not open.`, 'sys');
      return false;
    }

    try {
      const textEncoder = new TextEncoder();
      const data = textEncoder.encode(command.endsWith('\n') ? command : command + '\n');
      
      const writer = this.port.writable.getWriter();
      await writer.write(data);
      writer.releaseLock();

      this.emitPacket(command, 'tx');
      soundService.playBeep(750, 80);
      return true;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      this.emitPacket(`❌ Command send error: ${errorMsg}`, 'sys');
      return false;
    }
  }

  private async startReading() {
    if (!this.port || !this.port.readable) return;
    this.isReading = true;

    try {
      const textDecoder = new TextDecoderStream();
      const readableStreamClosed = this.port.readable.pipeTo(textDecoder.writable);
      this.reader = textDecoder.readable.getReader();

      while (this.isReading && this.reader) {
        const { value, done } = await this.reader.read();
        if (done) break;
        if (value) {
          this.buffer += value;
          this.processBuffer();
        }
      }
      await readableStreamClosed.catch(() => {});
    } catch (err) {
      console.warn('Serial reader loop terminated:', err);
      this.handleDisconnect('Serial stream reading was interrupted.');
    }
  }

  private processBuffer() {
    let newlineIndex = this.buffer.indexOf('\n');
    while (newlineIndex !== -1) {
      const line = this.buffer.slice(0, newlineIndex).trim();
      this.buffer = this.buffer.slice(newlineIndex + 1);
      if (line.length > 0) {
        this.packetCount++;
        this.lastPacketTime = new Date().toLocaleTimeString();
        this.emitPacket(line, 'rx');
        this.parseTelemetry(line);
        this.notify();
      }
      newlineIndex = this.buffer.indexOf('\n');
    }
  }

  /**
   * Flexible telemetry parser supporting multiple Arduino serial formats:
   * 1. Key-Value: "TEMP=32.50,FIRE=NO,PUMP=OFF,RELAY=OFF"
   * 2. JSON: '{"temperature": 32.5, "fire": "SAFE", "pump": "OFF", "relay": "OFF"}'
   * 3. CSV: "32.50,SAFE,OFF,OFF" or "32.50,0,0,0"
   * 4. Text/Raw: "Temperature: 32.50 C" or "32.50"
   * 5. Hardware Fault Errors: "ERR:TEMP_DISCONNECTED"
   */
  public parseTelemetry(line: string) {
    // Record sensor stream activity for staleness watchdogs
    diagnosticsManager.recordSensorPulse('temp_sensor');
    diagnosticsManager.recordSensorPulse('relay_module');
    diagnosticsManager.recordSensorPulse('water_pump');
    diagnosticsManager.recordSensorPulse('serial_link', 'USB Stream Active (9600 Baud)');

    // 0. Handshake identification from Arduino UNO on boot
    if (line.includes('DEVICE=ARDUINO_UNO') || line.includes('SYSTEM=ONLINE')) {
      const portName = this.portInfo?.deviceName || storage.getSystemState().arduinoPort || 'COM7';
      storage.setConnectionState(true, portName, 'Arduino UNO', {
        comPortFound: true,
        portOpened: true,
        handshakeReceived: true,
        validSensorDataReceived: false // Will transition to 'connected' once first valid data frame is parsed
      });
      this.setHandshakeState('HANDSHAKE_VALIDATED', "Arduino UNO signature 'DEVICE=ARDUINO_UNO' verified! Waiting for first valid data frame...");
      this.emitPacket(`🤝 [HANDSHAKE VALIDATED] Arduino UNO signature 'DEVICE=ARDUINO_UNO' verified! Waiting for first valid data frame...`, 'sys');
      return;
    }

    // 1. Hardware Diagnostic Error Transmissions
    if (line.startsWith('ERR:') || line.includes('ERROR:')) {
      const errText = line.replace(/^(ERR:|ERROR:)/, '').trim();
      if (errText.includes('TEMP') || errText.includes('A0') || errText.includes('SENSOR')) {
        diagnosticsManager.setFault('temp_sensor', {
          status: 'ERROR',
          isWorking: false,
          errorCode: 'ERR_ARDUINO_TEMP_FAULT',
          errorTitle: 'Temperature Sensor Fault (Reported by Arduino)',
          errorMessage: `Arduino sketch reported sensor failure: "${errText}"`,
          rootCause: 'Hardware sensor circuit open on Pin A0, floating voltage, or corrupted ADC conversion on LM35/DHT11.',
          suggestedFix: 'Check connection on Analog Pin A0, test with multimeter for 10mV/°C on LM35 Vout pin, verify 5V power supply.'
        });
      } else if (errText.includes('PUMP') || errText.includes('RELAY')) {
        diagnosticsManager.setFault('relay_module', {
          status: 'ERROR',
          isWorking: false,
          errorCode: 'ERR_ARDUINO_RELAY_FAULT',
          errorTitle: 'Relay Actuator Fault (Reported by Arduino)',
          errorMessage: `Arduino reported relay trigger failure: "${errText}"`,
          rootCause: 'Digital Pin D7 or D8 trigger circuit open or relay optocoupler JD-VCC missing power.',
          suggestedFix: 'Verify Digital Pin D7 wiring to Relay IN1, ensure JD-VCC jumper is intact, verify external 12V DC power.'
        });
      }
      return;
    }

    let parsedTemp: number | null = null;
    let parsedSmoke: 'NORMAL' | 'DETECTED' = 'NORMAL';
    let parsedFlame: 'NOT DETECTED' | 'DETECTED' = 'NOT DETECTED';
    let parsedFire: 'DETECTED' | 'SAFE' = 'SAFE';
    let parsedPump: 'ON' | 'OFF' = 'OFF';
    let parsedRelay: 'ON' | 'OFF' = 'OFF';

    // 2. JSON Format parsing
    if (line.startsWith('{') && line.endsWith('}')) {
      try {
        const json = JSON.parse(line);
        const rawTemp = json.temperature ?? json.temp ?? json.val;
        if (typeof rawTemp === 'number') parsedTemp = rawTemp;
        
        if (json.smoke === 'YES' || json.smoke === 'DETECTED' || json.smoke === 1 || json.smoke === true) {
          parsedSmoke = 'DETECTED';
        }
        if (json.flame === 'YES' || json.flame === 'DETECTED' || json.flame === 1 || json.flame === true) {
          parsedFlame = 'DETECTED';
        }
        if (json.fire === true || json.fire === 'YES' || json.fire === 'DETECTED' || json.fire === 1) {
          parsedFire = 'DETECTED';
        }
        if (json.pump === true || json.pump === 'ON' || json.pump === 1) parsedPump = 'ON';
        if (json.relay === true || json.relay === 'ON' || json.relay === 1) parsedRelay = 'ON';
      } catch {
        // Fall through to other parsers
      }
    }

    // 3. Key-Value Format: "TEMP=32.50,SMOKE=NO,FLAME=NO,FIRE=NO,PUMP=OFF,RELAY=OFF"
    if (parsedTemp === null && line.includes('=')) {
      const parts = line.split(',');
      const map: Record<string, string> = {};
      for (const part of parts) {
        const [k, v] = part.split('=');
        if (k && v) {
          map[k.trim().toUpperCase()] = v.trim().toUpperCase();
        }
      }

      const tempValStr = map['TEMP'] || map['TEMPERATURE'] || map['T'] || '';
      
      if (tempValStr === 'NAN' || tempValStr === 'NULL' || tempValStr === 'ERR' || tempValStr === 'DISCONNECTED') {
        diagnosticsManager.setFault('temp_sensor', {
          status: 'ERROR',
          isWorking: false,
          errorCode: 'ERR_TEMP_A0_DISCONNECTED',
          errorTitle: 'Temperature Sensor Disconnected (Pin A0)',
          errorMessage: 'Arduino ADC returned invalid NaN/NULL sensor data from Analog Pin A0.',
          rootCause: 'Signal wire from LM35 Vout to Pin A0 is unplugged, loose, or reading floating ADC voltage.',
          suggestedFix: 'Re-seat jumper wire connecting LM35 pin 2 to Arduino pin A0. Ensure 5V VCC and GND are connected.'
        });
        return;
      }

      if (tempValStr) {
        const val = parseFloat(tempValStr);
        if (!isNaN(val)) parsedTemp = val;
      }

      if (map['SMOKE'] === 'YES' || map['SMOKE'] === 'DETECTED' || map['SMOKE'] === '1' || map['SMOKE'] === 'TRUE') {
        parsedSmoke = 'DETECTED';
      }
      if (map['FLAME'] === 'YES' || map['FLAME'] === 'DETECTED' || map['FLAME'] === '1' || map['FLAME'] === 'TRUE') {
        parsedFlame = 'DETECTED';
      }
      if (map['FIRE'] === 'YES' || map['FIRE'] === 'DETECTED' || map['FIRE'] === '1' || map['FIRE'] === 'TRUE') {
        parsedFire = 'DETECTED';
      }
      if (map['PUMP'] === 'ON' || map['PUMP'] === '1' || map['PUMP'] === 'TRUE') parsedPump = 'ON';
      if (map['RELAY'] === 'ON' || map['RELAY'] === '1' || map['RELAY'] === 'TRUE') parsedRelay = 'ON';
    }

    // 4. CSV Format: "32.50,SAFE,OFF,OFF" or "32.50,0,0,0"
    if (parsedTemp === null && line.includes(',')) {
      const tokens = line.split(',').map(t => t.trim());
      const firstNum = parseFloat(tokens[0]);
      if (!isNaN(firstNum)) {
        parsedTemp = firstNum;
        if (tokens[1]) {
          const f = tokens[1].toUpperCase();
          if (f === 'DETECTED' || f === 'YES' || f === '1' || f === 'FIRE') parsedFire = 'DETECTED';
        }
        if (tokens[2]) {
          const p = tokens[2].toUpperCase();
          if (p === 'ON' || p === '1') parsedPump = 'ON';
        }
        if (tokens[3]) {
          const r = tokens[3].toUpperCase();
          if (r === 'ON' || r === '1') parsedRelay = 'ON';
        }
      }
    }

    // 5. Raw number or "Temperature: 32.50"
    if (parsedTemp === null) {
      const match = line.match(/[-+]?[0-9]*\.?[0-9]+/);
      if (match) {
        const val = parseFloat(match[0]);
        if (!isNaN(val) && val >= -20 && val <= 180) {
          parsedTemp = val;
        }
      }
    }

    // If we extracted a valid temperature value
    if (parsedTemp !== null) {
      // Diagnostic Bounds Check
      if (parsedTemp > 125.0 || parsedTemp < -15.0) {
        diagnosticsManager.setFault('temp_sensor', {
          status: 'ERROR',
          isWorking: false,
          errorCode: 'ERR_TEMP_OUT_OF_BOUNDS',
          errorTitle: 'Temperature Sensor Short-Circuit (>125°C)',
          errorMessage: `Extreme anomalous reading (${parsedTemp}°C) received from Pin A0.`,
          rootCause: 'Short circuit between LM35 output pin and +5V power rail, or damaged semiconductor die.',
          suggestedFix: 'Disconnect power immediately, check for wire bridging or solder splash between A0 and 5V.'
        });
      }

      // If temperature exceeds 50.0°C threshold, or smoke/flame detected, automatically engage fire triggers
      const isFire = parsedFire === 'DETECTED' || parsedTemp >= 50.0 || parsedFlame === 'DETECTED';
      const fireStatus = isFire ? 'DETECTED' : 'SAFE';
      const pumpStatus = isFire ? 'ON' : parsedPump;
      const relayStatus = isFire ? 'ON' : parsedRelay;
      const portName = this.portInfo?.deviceName || storage.getSystemState().arduinoPort || 'COM7';
      const wasConnected = storage.getSystemState().arduinoConnected;

      // Update centralized storage and graph telemetry
      storage.addReading({
        temperature: parsedTemp,
        smoke: parsedSmoke,
        flame: parsedFlame,
        fire: fireStatus,
        pump: pumpStatus,
        relay: relayStatus,
        arduino_port: portName,
        source: 'arduino'
      });

      // If status just transitioned from 'connecting' to 'connected'
      if (!wasConnected && storage.getSystemState().arduinoConnected) {
        if (this.handshakeTimeoutTimer) {
          clearTimeout(this.handshakeTimeoutTimer);
          this.handshakeTimeoutTimer = null;
        }

        this.setHandshakeState(
          'CONNECTED',
          `Handshake verified ('DEVICE=ARDUINO_UNO') & telemetry frames streaming actively @ ${this.baudRate} Baud.`
        );

        soundService.playBeep(1200, 180);
        setTimeout(() => soundService.playBeep(1600, 150), 120);

        this.emitPacket(
          `🟢 Connected to ${portName} @ ${this.baudRate} Baud. Handshake validated & telemetry frames active.`,
          'sys'
        );

        notificationService.sendNativeNotification({
          title: '🔌 Arduino Uno Connected',
          body: `Validated 'DEVICE=ARDUINO_UNO' handshake and active telemetry stream on ${portName} @ ${this.baudRate} baud.`,
          type: 'system'
        });
      } else if (storage.getSystemState().arduinoConnected && this.handshakeStatus !== 'CONNECTED') {
        if (this.handshakeTimeoutTimer) {
          clearTimeout(this.handshakeTimeoutTimer);
          this.handshakeTimeoutTimer = null;
        }
        this.setHandshakeState(
          'CONNECTED',
          `Handshake verified ('DEVICE=ARDUINO_UNO') & telemetry frames streaming actively @ ${this.baudRate} Baud.`
        );
      }

      // Audio Alarm logic
      if (fireStatus === 'DETECTED') {
        soundService.startFireAlarm();
      } else {
        soundService.stopFireAlarm();
      }
    }
  }
}

export const webSerial = new WebSerialManager();
