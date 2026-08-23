import { FireReading, SystemStatusState, FireStatus, SmokeStatus, FlameStatus, DeviceStatus, ConnectionValidationState } from '../types';
import { diagnosticsManager } from './diagnostics';

const STORAGE_KEY_READINGS = 'fire_system_readings_v3';
const STORAGE_KEY_CONFIG = 'fire_system_config_v3';

// Initial seed readings (with full protocol fields: TEMP, SMOKE, FLAME, FIRE, PUMP, RELAY, PORT)
const INITIAL_READINGS: FireReading[] = [
  {
    id: 1,
    temperature: 28.40,
    smoke: 'NORMAL',
    flame: 'NOT DETECTED',
    fire: 'SAFE',
    pump: 'OFF',
    relay: 'OFF',
    arduino_port: 'COM7',
    date: new Date(Date.now() - 3600000 * 4).toISOString().split('T')[0],
    time: '08:00:00',
    created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    source: 'arduino'
  },
  {
    id: 2,
    temperature: 29.10,
    smoke: 'NORMAL',
    flame: 'NOT DETECTED',
    fire: 'SAFE',
    pump: 'OFF',
    relay: 'OFF',
    arduino_port: 'COM7',
    date: new Date(Date.now() - 3600000 * 3).toISOString().split('T')[0],
    time: '08:10:00',
    created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    source: 'arduino'
  },
  {
    id: 3,
    temperature: 30.50,
    smoke: 'NORMAL',
    flame: 'NOT DETECTED',
    fire: 'SAFE',
    pump: 'OFF',
    relay: 'OFF',
    arduino_port: 'COM7',
    date: new Date(Date.now() - 3600000 * 2).toISOString().split('T')[0],
    time: '08:20:00',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    source: 'arduino'
  },
  {
    id: 4,
    temperature: 68.20,
    smoke: 'DETECTED',
    flame: 'DETECTED',
    fire: 'DETECTED',
    pump: 'ON',
    relay: 'ON',
    arduino_port: 'COM7',
    date: new Date(Date.now() - 3600000 * 1).toISOString().split('T')[0],
    time: '08:30:00',
    created_at: new Date(Date.now() - 3600000 * 1).toISOString(),
    source: 'arduino'
  },
  {
    id: 5,
    temperature: 32.50,
    smoke: 'NORMAL',
    flame: 'NOT DETECTED',
    fire: 'SAFE',
    pump: 'OFF',
    relay: 'OFF',
    arduino_port: 'COM7',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().split(' ')[0],
    created_at: new Date().toISOString(),
    source: 'arduino'
  }
];

type ChangeListener = () => void;

class StorageEngine {
  private readings: FireReading[] = [];
  private listeners: Set<ChangeListener> = new Set();
  private systemState: SystemStatusState = {
    arduinoConnected: true,
    connectionStatus: 'connected',
    arduinoPort: 'COM7',
    deviceName: 'Arduino UNO',
    baudRate: 9600,
    backendConnected: true,
    dbConnected: true,
    lastReadingTime: null,
    totalReadings: 0,
    totalFireEvents: 0,
    totalPumpActivations: 0,
    readingIntervalSec: 10, // Default to 10s test mode as requested (10000UL)
    lastError: null,
    validation: {
      comPortFound: true,
      portOpened: true,
      handshakeReceived: true,
      validSensorDataReceived: true
    }
  };

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_READINGS);
      if (stored) {
        this.readings = JSON.parse(stored);
      } else {
        this.readings = [...INITIAL_READINGS];
        this.saveToStorage();
      }

      const storedConfig = localStorage.getItem(STORAGE_KEY_CONFIG);
      if (storedConfig) {
        const parsed = JSON.parse(storedConfig);
        this.systemState.readingIntervalSec = parsed.readingIntervalSec || 10;
        if (parsed.arduinoPort) this.systemState.arduinoPort = parsed.arduinoPort;
      }
    } catch {
      this.readings = [...INITIAL_READINGS];
    }
    this.updateStats();
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY_READINGS, JSON.stringify(this.readings));
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify({
        readingIntervalSec: this.systemState.readingIntervalSec,
        arduinoPort: this.systemState.arduinoPort
      }));
    } catch (e) {
      console.warn('Storage write failed', e);
    }
  }

  private updateStats() {
    const total = this.readings.length;
    const fireEvents = this.readings.filter(r => r.fire === 'DETECTED').length;
    const pumpActs = this.readings.filter(r => r.pump === 'ON').length;
    const latest = this.getLatestReading();

    this.systemState.totalReadings = total;
    this.systemState.totalFireEvents = fireEvents;
    this.systemState.totalPumpActivations = pumpActs;
    this.systemState.lastReadingTime = latest ? `${latest.date} ${latest.time}` : null;
  }

  public subscribe(listener: ChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.updateStats();
    diagnosticsManager.evaluateReading(this.getLatestReading());
    this.listeners.forEach(fn => fn());
  }

  public getAllReadings(): FireReading[] {
    return [...this.readings].sort((a, b) => b.id - a.id);
  }

  public getLatestReading(): FireReading | null {
    if (this.readings.length === 0) return null;
    return this.readings[this.readings.length - 1];
  }

  public getSystemState(): SystemStatusState {
    return { ...this.systemState };
  }

  public setSystemState(partial: Partial<SystemStatusState>) {
    this.systemState = { ...this.systemState, ...partial };
    this.saveToStorage();
    this.notify();
  }

  public setConnectionState(
    connected: boolean,
    port?: string,
    deviceName: string = 'Arduino UNO',
    validation?: Partial<ConnectionValidationState>
  ) {
    if (!connected) {
      this.systemState = {
        ...this.systemState,
        arduinoConnected: false,
        connectionStatus: 'disconnected',
        arduinoPort: undefined,
        deviceName: deviceName,
        validation: {
          comPortFound: false,
          portOpened: false,
          handshakeReceived: false,
          validSensorDataReceived: false
        }
      };
      this.saveToStorage();
      this.notify();
      return;
    }

    const currentValidation: ConnectionValidationState = this.systemState.validation || {
      comPortFound: false,
      portOpened: false,
      handshakeReceived: false,
      validSensorDataReceived: false
    };

    const updatedValidation: ConnectionValidationState = {
      ...currentValidation,
      ...validation
    };

    // Strict validation requirement: All 4 conditions must pass:
    // 1. COM Port Found
    // 2. Port Opened
    // 3. 'DEVICE=ARDUINO_UNO' Handshake signature validated
    // 4. Valid numerical sensor data frames received
    const isFullyValidated = 
      Boolean(updatedValidation.comPortFound && 
      updatedValidation.portOpened && 
      updatedValidation.handshakeReceived && 
      updatedValidation.validSensorDataReceived);

    const newConnectionStatus = isFullyValidated ? 'connected' : 'connecting';

    this.systemState = {
      ...this.systemState,
      arduinoConnected: isFullyValidated,
      connectionStatus: newConnectionStatus,
      arduinoPort: port || this.systemState.arduinoPort || 'COM7',
      deviceName: deviceName,
      validation: updatedValidation
    };

    this.saveToStorage();
    this.notify();
  }

  public recordHandshakeValidated(port?: string, deviceName: string = 'Arduino UNO') {
    this.setConnectionState(true, port, deviceName, {
      comPortFound: true,
      portOpened: true,
      handshakeReceived: true
      // validSensorDataReceived remains as-is until first telemetry frame arrives
    });
  }

  public addReading(raw: {
    temperature: number;
    smoke?: SmokeStatus | string;
    flame?: FlameStatus | string;
    fire?: FireStatus | 'YES' | 'NO' | string;
    pump?: DeviceStatus;
    relay?: DeviceStatus;
    arduino_port?: string;
    source?: 'arduino' | 'simulator' | 'api';
  }): FireReading {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0];

    // Determine Smoke state
    let smokeNorm: SmokeStatus = 'NORMAL';
    if (raw.smoke === 'YES' || raw.smoke === 'DETECTED') {
      smokeNorm = 'DETECTED';
    } else if (raw.smoke === 'NO' || raw.smoke === 'NORMAL') {
      smokeNorm = 'NORMAL';
    }

    // Determine Flame state
    let flameNorm: FlameStatus = 'NOT DETECTED';
    if (raw.flame === 'YES' || raw.flame === 'DETECTED') {
      flameNorm = 'DETECTED';
    } else if (raw.flame === 'NO' || raw.flame === 'NOT DETECTED') {
      flameNorm = 'NOT DETECTED';
    }

    // Determine Fire Condition based on temperature threshold (>= 50.0°C), flame, or explicit flag
    const isFire = raw.temperature >= 50.0 || 
                   raw.fire === 'DETECTED' || 
                   raw.fire === 'YES' || 
                   smokeNorm === 'DETECTED' || 
                   flameNorm === 'DETECTED';

    const fireNorm: FireStatus = isFire ? 'DETECTED' : 'SAFE';
    const pumpNorm: DeviceStatus = isFire ? 'ON' : (raw.pump || 'OFF');
    const relayNorm: DeviceStatus = isFire ? 'ON' : (raw.relay || 'OFF');
    const port = raw.arduino_port || this.systemState.arduinoPort || 'COM7';

    const nextId = this.readings.length > 0 ? Math.max(...this.readings.map(r => r.id)) + 1 : 1;

    const newEntry: FireReading = {
      id: nextId,
      temperature: Number(raw.temperature.toFixed(2)),
      smoke: smokeNorm,
      flame: flameNorm,
      fire: fireNorm,
      pump: pumpNorm,
      relay: relayNorm,
      arduino_port: port,
      date: dateStr,
      time: timeStr,
      created_at: now.toISOString(),
      source: raw.source || 'arduino'
    };

    // Keep max 200 items in memory to avoid storage bloating
    if (this.readings.length >= 200) {
      this.readings = this.readings.slice(-199);
    }
    this.readings.push(newEntry);

    // Update connection status with valid data received
    if (raw.source === 'arduino' || raw.source === 'api') {
      this.setConnectionState(true, port, 'Arduino UNO', {
        comPortFound: true,
        portOpened: true,
        handshakeReceived: true,
        validSensorDataReceived: true
      });
    } else if (raw.source === 'simulator') {
      this.setConnectionState(true, port, 'Arduino UNO (Simulator)', {
        comPortFound: true,
        portOpened: true,
        handshakeReceived: true,
        validSensorDataReceived: true
      });
    }

    this.saveToStorage();
    this.notify();
    return newEntry;
  }

  public clearHistory() {
    this.readings = [];
    this.saveToStorage();
    this.notify();
  }

  public resetSampleData() {
    this.readings = [...INITIAL_READINGS];
    this.saveToStorage();
    this.notify();
  }
}

export const storage = new StorageEngine();
