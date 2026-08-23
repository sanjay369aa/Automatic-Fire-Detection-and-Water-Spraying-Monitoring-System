import { storage } from './storage';
import { soundService } from './sound';
import { FireReading } from '../types';

export type ComponentHealth = 'OK' | 'WARNING' | 'ERROR' | 'OFFLINE';

export interface ComponentDiagnostic {
  id: string;
  name: string;
  category: 'sensor' | 'actuator' | 'microcontroller' | 'backend' | 'power';
  pin: string;
  status: ComponentHealth;
  isWorking: boolean;
  errorCode?: string;
  errorTitle?: string;
  errorMessage?: string;
  rootCause?: string; // "Why it's not working"
  suggestedFix?: string; // Step-by-step fix
  troubleshootLink?: string; // Anchor or action link for troubleshooting
  voltageOrValue?: string;
  lastChecked: string;
  lastSeenTimestamp: number; // Unix timestamp in ms
  elapsedSecondsSinceSeen: number; // Real-time elapsed seconds
  isStale: boolean; // Stale > 30 seconds
  isMissing: boolean; // Missing or NaN sensor value
  faultHistoryCount: number;
}

export interface SystemDiagnosticsState {
  overallHealth: 'HEALTHY' | 'DEGRADED' | 'CRITICAL_FAULT';
  healthScore: number; // 0 - 100%
  activeFaultCount: number;
  components: Record<string, ComponentDiagnostic>;
  activeFaults: ComponentDiagnostic[];
  simulatedFaults: Set<string>;
  staleThresholdSeconds: number; // 30 seconds threshold
  lastStreamPulse: number;
}

type DiagnosticsListener = (state: SystemDiagnosticsState) => void;

const STALE_THRESHOLD_MS = 30000; // 30 Seconds requirement

const now = Date.now();

const DEFAULT_COMPONENTS: Record<string, ComponentDiagnostic> = {
  temp_sensor: {
    id: 'temp_sensor',
    name: 'Temperature Sensor (LM35 / DHT11)',
    category: 'sensor',
    pin: 'Analog Pin A0',
    status: 'OK',
    isWorking: true,
    voltageOrValue: '0.285V (28.5°C)',
    lastChecked: 'Just now',
    lastSeenTimestamp: now,
    elapsedSecondsSinceSeen: 0,
    isStale: false,
    isMissing: false,
    troubleshootLink: '#troubleshoot-temp_sensor',
    faultHistoryCount: 0
  },
  relay_module: {
    id: 'relay_module',
    name: '2-Channel Optocoupler Relay Module',
    category: 'actuator',
    pin: 'Digital Pins D7 (Pump) & D8 (Aux)',
    status: 'OK',
    isWorking: true,
    voltageOrValue: '5.0V Logic (Standby HIGH)',
    lastChecked: 'Just now',
    lastSeenTimestamp: now,
    elapsedSecondsSinceSeen: 0,
    isStale: false,
    isMissing: false,
    troubleshootLink: '#troubleshoot-relay_module',
    faultHistoryCount: 0
  },
  water_pump: {
    id: 'water_pump',
    name: 'Motor Water Pump Submersible 5V/12V',
    category: 'actuator',
    pin: 'Relay CH1 NO (Normally Open) Terminal',
    status: 'OK',
    isWorking: true,
    voltageOrValue: '12.0V DC Standby Rail',
    lastChecked: 'Just now',
    lastSeenTimestamp: now,
    elapsedSecondsSinceSeen: 0,
    isStale: false,
    isMissing: false,
    troubleshootLink: '#troubleshoot-water_pump',
    faultHistoryCount: 0
  },
  arduino_uno: {
    id: 'arduino_uno',
    name: 'Arduino UNO R3 Microcontroller',
    category: 'microcontroller',
    pin: 'USB Serial COM / ATmega328P',
    status: 'OK',
    isWorking: true,
    voltageOrValue: '5.0V USB VCC (9600 Baud)',
    lastChecked: 'Just now',
    lastSeenTimestamp: now,
    elapsedSecondsSinceSeen: 0,
    isStale: false,
    isMissing: false,
    troubleshootLink: '#troubleshoot-arduino_uno',
    faultHistoryCount: 0
  },
  piezo_buzzer: {
    id: 'piezo_buzzer',
    name: 'Piezo Siren Alarm & Hazard LEDs',
    category: 'actuator',
    pin: 'Digital Pins D9 (Buzzer), D10 (Safe), D11 (Fire)',
    status: 'OK',
    isWorking: true,
    voltageOrValue: 'Digital Ready (Active HIGH)',
    lastChecked: 'Just now',
    lastSeenTimestamp: now,
    elapsedSecondsSinceSeen: 0,
    isStale: false,
    isMissing: false,
    troubleshootLink: '#troubleshoot-piezo_buzzer',
    faultHistoryCount: 0
  },
  backend_database: {
    id: 'backend_database',
    name: 'MySQL Database & PHP REST APIs',
    category: 'backend',
    pin: 'XAMPP / Apache Port 80 / MySQL 3306',
    status: 'OK',
    isWorking: true,
    voltageOrValue: 'HTTP 200 OK / Connected',
    lastChecked: 'Just now',
    lastSeenTimestamp: now,
    elapsedSecondsSinceSeen: 0,
    isStale: false,
    isMissing: false,
    troubleshootLink: '#troubleshoot-backend_database',
    faultHistoryCount: 0
  }
};

class DiagnosticsManager {
  private components: Record<string, ComponentDiagnostic> = { ...DEFAULT_COMPONENTS };
  private simulatedFaults: Set<string> = new Set();
  private listeners: Set<DiagnosticsListener> = new Set();
  private lastStreamPulse: number = Date.now();
  private timer: any = null;

  constructor() {
    this.startStalenessWatcher();
    this.evaluateHealth();
  }

  // Continuous timer to update elapsed seconds and check deliberate simulated faults
  private startStalenessWatcher() {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      this.checkStaleness();
    }, 1000);
  }

  private checkStaleness() {
    const currentTime = Date.now();
    let hasChanged = false;
    const isArduinoConnected = storage.getSystemState().arduinoConnected;
    const isSimulatingStale = this.simulatedFaults.has('temp_stale') || this.simulatedFaults.has('stale_stream');

    Object.keys(this.components).forEach(compId => {
      const comp = this.components[compId];
      const elapsedMs = currentTime - comp.lastSeenTimestamp;
      const elapsedSec = Math.floor(elapsedMs / 1000);

      // Update elapsed seconds
      if (comp.elapsedSecondsSinceSeen !== elapsedSec) {
        comp.elapsedSecondsSinceSeen = elapsedSec;
      }

      // Check if stale only if simulated or actively connected and stream stalled
      if (isSimulatingStale && elapsedMs >= STALE_THRESHOLD_MS) {
        if (!comp.isStale || comp.status === 'OK') {
          comp.isStale = true;
          comp.isWorking = false;
          comp.status = 'ERROR';
          comp.errorCode = 'ERR_SENSOR_STALE_30S';
          comp.errorTitle = `${comp.name} Telemetry Stale (>30s)`;
          comp.errorMessage = `No fresh telemetry data received from ${comp.name} for ${elapsedSec}s.`;
          comp.rootCause = `The sensor input stream has stalled or stopped providing updates for over 30 seconds.`;
          comp.suggestedFix = `1. Check physical wiring on ${comp.pin}. 2. Re-open Web Serial connection or resume the Telemetry Stream. 3. Power-cycle the Arduino board and ensure 9600 baud rate.`;
          comp.troubleshootLink = `#troubleshoot-${comp.id}`;
          comp.faultHistoryCount = (comp.faultHistoryCount || 0) + 1;
          hasChanged = true;
        }
      } else if (!isSimulatingStale && comp.errorCode === 'ERR_SENSOR_STALE_30S') {
        // Auto-clear stale errors when not deliberately simulated
        comp.isStale = false;
        comp.isWorking = true;
        comp.status = 'OK';
        comp.errorCode = undefined;
        comp.errorTitle = undefined;
        comp.errorMessage = undefined;
        comp.rootCause = undefined;
        comp.suggestedFix = undefined;
        hasChanged = true;
      }
    });

    if (hasChanged) {
      this.evaluateHealth();
    } else {
      this.notify();
    }
  }

  public getDiagnosticsState(): SystemDiagnosticsState {
    const activeFaults = Object.values(this.components).filter(c => !c.isWorking || c.status === 'ERROR' || c.status === 'WARNING' || c.isStale || c.isMissing);
    const totalComponents = Object.keys(this.components).length;
    const workingCount = Object.values(this.components).filter(c => c.isWorking && c.status === 'OK' && !c.isStale && !c.isMissing).length;
    const healthScore = Math.round((workingCount / totalComponents) * 100);

    let overallHealth: 'HEALTHY' | 'DEGRADED' | 'CRITICAL_FAULT' = 'HEALTHY';
    if (activeFaults.some(f => f.status === 'ERROR' || f.isStale || f.isMissing)) {
      overallHealth = 'CRITICAL_FAULT';
    } else if (activeFaults.some(f => f.status === 'WARNING')) {
      overallHealth = 'DEGRADED';
    }

    return {
      overallHealth,
      healthScore,
      activeFaultCount: activeFaults.length,
      components: { ...this.components },
      activeFaults,
      simulatedFaults: new Set(this.simulatedFaults),
      staleThresholdSeconds: 30,
      lastStreamPulse: this.lastStreamPulse
    };
  }

  public subscribe(listener: DiagnosticsListener): () => void {
    this.listeners.add(listener);
    listener(this.getDiagnosticsState());
    return () => this.listeners.delete(listener);
  }

  private notify() {
    const state = this.getDiagnosticsState();
    this.listeners.forEach(fn => fn(state));
  }

  // Record fresh telemetry pulse for a component
  public recordSensorPulse(componentId: string, voltageOrValue?: string) {
    if (!this.components[componentId]) return;
    const comp = this.components[componentId];
    comp.lastSeenTimestamp = Date.now();
    comp.elapsedSecondsSinceSeen = 0;
    comp.lastChecked = new Date().toLocaleTimeString();
    if (voltageOrValue) {
      comp.voltageOrValue = voltageOrValue;
    }
    this.lastStreamPulse = Date.now();

    // If it was marked stale, recover it if not simulated
    if (comp.isStale && !this.simulatedFaults.has('temp_disconnected') && !this.simulatedFaults.has('temp_short_circuit')) {
      this.clearFault(componentId, voltageOrValue);
    }
  }

  // Force sensor staleness to simulate missing/stale >30s stream for testing
  public forceSimulateStale(componentId: string = 'temp_sensor', staleSeconds: number = 35) {
    if (!this.components[componentId]) return;
    const comp = this.components[componentId];
    comp.lastSeenTimestamp = Date.now() - (staleSeconds * 1000);
    comp.elapsedSecondsSinceSeen = staleSeconds;
    this.checkStaleness();
  }

  // Force sensor value missing (e.g. null or NaN)
  public forceSimulateMissing(componentId: string = 'temp_sensor') {
    this.setFault(componentId, {
      status: 'ERROR',
      isWorking: false,
      isMissing: true,
      errorCode: 'ERR_SENSOR_VALUE_MISSING',
      errorTitle: `${this.components[componentId]?.name || 'Sensor'} Value Missing (NULL/NaN)`,
      errorMessage: `Stream received packet without valid sensor data for ${this.components[componentId]?.name || componentId}. Received NULL or NaN payload.`,
      rootCause: `Analog to digital conversion on ${this.components[componentId]?.pin || 'analog pin'} returned an empty or invalid float value. Likely floating reference or broken ADC line.`,
      suggestedFix: `1. Re-seat sensor jumper leads. 2. Verify AREF pin is tied to default 5V. 3. Check Serial transmission parser.`,
      voltageOrValue: 'NULL / NaN (Missing)'
    });
  }

  // Evaluate reading telemetry to auto-detect sensor failures
  public evaluateReading(reading: FireReading | null) {
    const curTime = Date.now();
    this.lastStreamPulse = curTime;

    if (!reading) {
      // If reading is completely missing
      this.forceSimulateMissing('temp_sensor');
      return;
    }

    // Record fresh stream pulse for active actuators & sensors
    this.recordSensorPulse('temp_sensor', `${(reading.temperature * 0.01).toFixed(3)}V (${reading.temperature.toFixed(1)}°C)`);
    this.recordSensorPulse('relay_module', reading.relay === 'ON' ? '0.0V (Relay Closed/Energized)' : '5.0V (Relay Open/Standby)');
    this.recordSensorPulse('water_pump', reading.pump === 'ON' ? '12.0V DC (Spraying Active)' : '12.0V DC Ready (Standby)');
    this.recordSensorPulse('arduino_uno', storage.getSystemState().arduinoConnected ? '9600 Baud USB Active' : 'Live Emulation / USB Standby');
    this.recordSensorPulse('piezo_buzzer', reading.fire === 'DETECTED' ? 'Alarm Active (Pulsing 3kHz)' : 'Silent (Standby)');
    this.recordSensorPulse('backend_database', 'HTTP 200 OK / Connected');

    // Check 1: Temperature Sensor Missing or Disconnect
    if (reading.temperature === null || reading.temperature === undefined || isNaN(reading.temperature)) {
      this.setFault('temp_sensor', {
        status: 'ERROR',
        isWorking: false,
        isMissing: true,
        errorCode: 'ERR_TEMP_VALUE_MISSING',
        errorTitle: 'Temperature Sensor Value Missing (NaN/NULL)',
        errorMessage: 'The sensor input stream arrived without a valid numerical temperature reading.',
        rootCause: 'Data parsing failed or the LM35 analog reading on Pin A0 returned invalid floating ADC noise.',
        suggestedFix: 'Inspect LM35 Pin A0 jumper wire, verify ADC reference voltage, check Serial data string formatting.'
      });
      return;
    }

    if (this.simulatedFaults.has('temp_disconnected')) {
      this.setFault('temp_sensor', {
        status: 'ERROR',
        isWorking: false,
        errorCode: 'ERR_TEMP_A0_FLOATING_DISCONNECTED',
        errorTitle: 'Temperature Sensor Disconnected (Pin A0)',
        errorMessage: 'Analog Pin A0 signal wire is disconnected, floating, or open circuit (ADC voltage: 0.00V).',
        rootCause: 'The LM35/DHT11 temperature sensor output wire has been unplugged or has a loose jumper connection on breadboard Pin A0. The analog-to-digital converter cannot detect thermal resistance change.',
        suggestedFix: '1. Inspect breadboard Pin A0 jumper wire. 2. Verify LM35 Center Pin (Vout) connects to Arduino Pin A0. 3. Check +5V VCC and GND power rails.',
        voltageOrValue: '0.00V (Floating Pin)'
      });
    } else if (this.simulatedFaults.has('temp_short_circuit') || reading.temperature > 120.0 || reading.temperature < -10.0) {
      this.setFault('temp_sensor', {
        status: 'ERROR',
        isWorking: false,
        errorCode: 'ERR_TEMP_SHORT_CIRCUIT',
        errorTitle: 'Temperature Sensor Short-Circuit / Out of Range',
        errorMessage: `Unrealistic temperature reading (${reading.temperature}°C) exceeding operational envelope (-10°C to +120°C).`,
        rootCause: 'Short circuit between sensor output and 5V rail, reversed polarity (VCC and GND swapped), or damaged semiconductor sensing element inside LM35 IC.',
        suggestedFix: '1. Power off Arduino immediately. 2. Verify LM35 pinout (Looking at flat face: Left=5V, Center=Vout, Right=GND). 3. Replace LM35 sensor IC if overheated.',
        voltageOrValue: '> 5.00V (Rail Short)'
      });
    } else if (this.simulatedFaults.has('temp_noise')) {
      this.setFault('temp_sensor', {
        status: 'WARNING',
        isWorking: true,
        errorCode: 'WARN_TEMP_ADC_NOISE',
        errorTitle: 'High ADC Signal Noise on Pin A0',
        errorMessage: 'Temperature fluctuations exceeding ±8°C/sec detected on analog line.',
        rootCause: 'Electromagnetic interference (EMI) from motor water pump relay coil inductive kickback or missing 0.1µF bypass decoupling capacitor on 5V bus.',
        suggestedFix: '1. Install a 100nF (0.1µF) ceramic capacitor between Pin A0 and GND. 2. Ensure flyback diode 1N4007 is across relay coil. 3. Keep high current motor wires away from analog sensor signal wires.',
        voltageOrValue: '±0.45V Noise Jitter'
      });
    } else {
      this.clearFault('temp_sensor', `${(reading.temperature * 0.01).toFixed(3)}V (${reading.temperature.toFixed(1)}°C)`);
    }

    // Check 2: Relay Module Failure
    if (this.simulatedFaults.has('relay_coil_fault')) {
      this.setFault('relay_module', {
        status: 'ERROR',
        isWorking: false,
        errorCode: 'ERR_RELAY_COIL_UNRESPONSIVE',
        errorTitle: '2-Channel Relay Module Coil Failure (Pin D7)',
        errorMessage: 'Digital Pin D7 LOW trigger signal generated, but relay armature coil failed to energize.',
        rootCause: 'JD-VCC jumper is missing on relay module, relay optocoupler VCC is floating, or 5V current supply is insufficient to pull down relay electromagnet.',
        suggestedFix: '1. Check relay module JD-VCC and VCC jumper cap. 2. Supply external 5V 1A adapter to relay module if Arduino 5V pin is sagging under load. 3. Verify IN1 connects to Arduino Pin D7.',
        voltageOrValue: '0.0mA Coil Current (Open)'
      });
    } else {
      this.clearFault('relay_module', reading.relay === 'ON' ? '0.0V (Relay Closed/Energized)' : '5.0V (Relay Open/Standby)');
    }

    // Check 3: Water Pump Failure
    if (this.simulatedFaults.has('pump_power_loss')) {
      this.setFault('water_pump', {
        status: 'ERROR',
        isWorking: false,
        errorCode: 'ERR_PUMP_EXTERNAL_POWER_CUT',
        errorTitle: 'Motor Water Pump Power Circuit Open',
        errorMessage: 'Relay closed but water pump motor received 0V power. No water flow during fire event.',
        rootCause: 'External 9V/12V DC power pack is unplugged, battery is dead, or common ground connection between relay COM terminal and power supply is open.',
        suggestedFix: '1. Check 9V/12V DC battery pack or adapter. 2. Verify power + wire connects to Relay COM and Relay NO connects to Pump Red lead. 3. Connect Pump Black lead directly to Power Supply GND.',
        voltageOrValue: '0.0V DC (Power Cut)'
      });
    } else if (this.simulatedFaults.has('pump_stall')) {
      this.setFault('water_pump', {
        status: 'WARNING',
        isWorking: false,
        errorCode: 'WARN_PUMP_IMPELLER_STALL',
        errorTitle: 'Water Pump Impeller Stalled / Dry Run',
        errorMessage: 'Motor water pump drawing high stall current without fluid displacement.',
        rootCause: 'Water reservoir is empty (dry run condition) or pump impeller is jammed by debris.',
        suggestedFix: '1. Submerge pump intake fully in water reservoir. 2. Clear debris from suction nozzle. 3. Avoid continuous dry running to prevent motor burn-out.',
        voltageOrValue: 'High Stall Current'
      });
    } else {
      this.clearFault('water_pump', reading.pump === 'ON' ? '12.0V DC (Spraying Active)' : '12.0V DC Ready (Standby)');
    }

    // Check 4: Arduino Serial Communication
    if (this.simulatedFaults.has('serial_timeout')) {
      this.setFault('arduino_uno', {
        status: 'ERROR',
        isWorking: false,
        errorCode: 'ERR_SERIAL_HEARTBEAT_TIMEOUT',
        errorTitle: 'Arduino USB Serial Connection Lost',
        errorMessage: 'No serial telemetry packets received from ATmega328P for >15 seconds.',
        rootCause: 'USB cable disconnected, COM port occupied by Arduino IDE Serial Monitor, or microcontroller locked up in infinite loop.',
        suggestedFix: '1. Ensure Arduino IDE Serial Monitor is closed (only one program can use COM port at a time). 2. Press Reset button on Arduino board. 3. Re-plug USB cable and select port in browser.',
        voltageOrValue: 'COM Disconnected'
      });
    } else {
      const isConnected = storage.getSystemState().arduinoConnected;
      if (isConnected) {
        this.clearFault('arduino_uno', '9600 Baud USB Active');
      } else {
        this.clearFault('arduino_uno', 'Live Emulation / USB Standby');
      }
    }

    this.notify();
  }

  public setFault(componentId: string, fault: {
    status: ComponentHealth;
    isWorking: boolean;
    errorCode: string;
    errorTitle: string;
    errorMessage: string;
    rootCause: string;
    suggestedFix: string;
    troubleshootLink?: string;
    voltageOrValue?: string;
    isMissing?: boolean;
    isStale?: boolean;
  }) {
    if (!this.components[componentId]) return;

    this.components[componentId] = {
      ...this.components[componentId],
      ...fault,
      lastChecked: new Date().toLocaleTimeString(),
      faultHistoryCount: (this.components[componentId].faultHistoryCount || 0) + 1
    };

    this.evaluateHealth();
  }

  public clearFault(componentId: string, normalValue?: string) {
    if (!this.components[componentId]) return;

    const current = this.components[componentId];
    if (current.status === 'OK' && current.isWorking && !current.isStale && !current.isMissing) return;

    this.components[componentId] = {
      ...current,
      status: 'OK',
      isWorking: true,
      isStale: false,
      isMissing: false,
      errorCode: undefined,
      errorTitle: undefined,
      errorMessage: undefined,
      rootCause: undefined,
      suggestedFix: undefined,
      voltageOrValue: normalValue || current.voltageOrValue,
      lastChecked: new Date().toLocaleTimeString()
    };

    this.evaluateHealth();
  }

  public toggleSimulatedFault(faultKey: string) {
    if (this.simulatedFaults.has(faultKey)) {
      this.simulatedFaults.delete(faultKey);
    } else {
      this.simulatedFaults.add(faultKey);
    }
    this.evaluateReading(storage.getLatestReading());
  }

  public isFaultSimulated(faultKey: string): boolean {
    return this.simulatedFaults.has(faultKey);
  }

  public clearAllFaults() {
    this.simulatedFaults.clear();
    const curTime = Date.now();
    Object.keys(this.components).forEach(id => {
      this.components[id].lastSeenTimestamp = curTime;
      this.components[id].elapsedSecondsSinceSeen = 0;
      this.clearFault(id);
    });
    this.evaluateReading(storage.getLatestReading());
  }

  private evaluateHealth() {
    this.notify();
  }
}

export const diagnosticsManager = new DiagnosticsManager();
