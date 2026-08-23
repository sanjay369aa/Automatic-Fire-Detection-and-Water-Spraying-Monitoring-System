export type FireStatus = 'SAFE' | 'DETECTED';
export type SmokeStatus = 'NO' | 'YES' | 'NORMAL' | 'DETECTED';
export type FlameStatus = 'NO' | 'YES' | 'NOT DETECTED' | 'DETECTED';
export type DeviceStatus = 'OFF' | 'ON';
export type ConnectionState = 'connected' | 'connecting' | 'disconnected';

export interface FireReading {
  id: number;
  temperature: number;
  smoke: SmokeStatus;
  flame: FlameStatus;
  fire: FireStatus;
  pump: DeviceStatus;
  relay: DeviceStatus;
  arduino_port?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm:ss
  created_at: string;
  source?: 'arduino' | 'simulator' | 'api';
}

export interface ConnectionValidationState {
  comPortFound: boolean;
  portOpened: boolean;
  handshakeReceived: boolean;        // 'DEVICE=ARDUINO_UNO' signature received & validated
  validSensorDataReceived: boolean;  // Valid numerical sensor telemetry frames parsed
}

export interface ConnectionStatusInfo {
  arduino: ConnectionState;
  device: string;
  port: string | null;
  baud: number;
  last_data_received: string | null;
  communication: string;
  validation: ConnectionValidationState;
}

export interface SystemStatusState {
  arduinoConnected: boolean;
  connectionStatus: ConnectionState;
  arduinoPort?: string;
  deviceName?: string;
  baudRate: number;
  backendConnected: boolean;
  dbConnected: boolean;
  lastReadingTime: string | null;
  totalReadings: number;
  totalFireEvents: number;
  totalPumpActivations: number;
  readingIntervalSec: number; // 10s or 600s
  lastError: string | null;
  validation: ConnectionValidationState;
}

export type ActiveTab = 'dashboard' | 'diagnostics' | 'history' | 'charts' | 'simulator' | 'code' | 'guide' | 'circuit';

