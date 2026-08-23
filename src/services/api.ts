import { storage } from './storage';
import { FireReading, ConnectionStatusInfo } from '../types';

export interface LatestApiResponse {
  status: 'success' | 'empty' | 'error';
  message?: string;
  data?: {
    id: number;
    temperature: number;
    smoke?: string;
    flame?: string;
    fire: 'SAFE' | 'DETECTED';
    pump: 'OFF' | 'ON';
    relay: 'OFF' | 'ON';
    arduino_port?: string;
    reading_date?: string;
    reading_time?: string;
    date?: string;
    time?: string;
    created_at?: string;
  } | null;
}

export interface ConnectionStatusApiResponse {
  arduino: 'connected' | 'connecting' | 'disconnected';
  device: string;
  port: string | null;
  baud: number;
  last_data_received: string | null;
  communication?: string;
  validation?: {
    comPortFound?: boolean;
    portOpened?: boolean;
    handshakeReceived?: boolean;
    validSensorDataReceived?: boolean;
  };
}

type AutoRefreshListener = (enabled: boolean) => void;
type FetchStatusListener = (isFetching: boolean, lastFetch: Date | null) => void;

class ApiService {
  private autoRefreshEnabled: boolean = true;
  private refreshIntervalMs: number = 2000; // 2-second periodic polling
  private timerId: number | null = null;
  private isFetching: boolean = false;
  private lastFetchTime: Date | null = null;
  private apiEndpoint: string = '/api/get_latest.php';
  private connectionStatusEndpoint: string = '/api/connection_status.php';
  private autoListeners: Set<AutoRefreshListener> = new Set();
  private fetchStatusListeners: Set<FetchStatusListener> = new Set();

  constructor() {
    try {
      const saved = localStorage.getItem('fire_system_auto_refresh');
      if (saved !== null) {
        this.autoRefreshEnabled = saved === 'true';
      }
    } catch {
      this.autoRefreshEnabled = true;
    }

    if (this.autoRefreshEnabled) {
      this.startPolling();
    }
  }

  public isAutoRefreshEnabled(): boolean {
    return this.autoRefreshEnabled;
  }

  public setAutoRefresh(enabled: boolean) {
    this.autoRefreshEnabled = enabled;
    try {
      localStorage.setItem('fire_system_auto_refresh', String(enabled));
    } catch {
      // ignore
    }

    if (enabled) {
      this.startPolling();
    } else {
      this.stopPolling();
    }

    this.autoListeners.forEach(cb => cb(enabled));
    this.notifyStatus();
  }

  public toggleAutoRefresh(): boolean {
    const next = !this.autoRefreshEnabled;
    this.setAutoRefresh(next);
    return next;
  }

  public subscribeAutoRefresh(callback: AutoRefreshListener): () => void {
    this.autoListeners.add(callback);
    return () => this.autoListeners.delete(callback);
  }

  public subscribeFetchStatus(callback: FetchStatusListener): () => void {
    this.fetchStatusListeners.add(callback);
    return () => this.fetchStatusListeners.delete(callback);
  }

  public startPolling() {
    this.stopPolling();
    this.fetchLatestData();
    this.fetchConnectionStatus();
    this.timerId = window.setInterval(() => {
      this.fetchLatestData();
      this.fetchConnectionStatus();
    }, this.refreshIntervalMs);
  }

  public stopPolling() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public async fetchConnectionStatus(): Promise<ConnectionStatusApiResponse | null> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1000);

      const response = await fetch(this.connectionStatusEndpoint, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' }
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const json: ConnectionStatusApiResponse = await response.json();
        if (json && json.arduino) {
          const isConnected = json.arduino === 'connected';
          const validation = json.validation || {
            comPortFound: isConnected,
            portOpened: isConnected,
            handshakeReceived: isConnected,
            validSensorDataReceived: isConnected
          };
          storage.setConnectionState(
            json.arduino !== 'disconnected',
            json.port || undefined,
            json.device || 'Arduino UNO',
            validation
          );
          return json;
        }
      }
    } catch {
      // Ignore network errors in preview mode
    }
    return null;
  }

  public async fetchLatestData(): Promise<FireReading | null> {
    if (this.isFetching) return null;
    this.isFetching = true;
    this.notifyStatus();

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);

      const response = await fetch(this.apiEndpoint, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' }
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const json: LatestApiResponse = await response.json();
        if (json.status === 'success' && json.data) {
          const d = json.data;
          const currentLatest = storage.getLatestReading();
          
          if (!currentLatest || 
              currentLatest.id !== d.id || 
              currentLatest.temperature !== d.temperature || 
              currentLatest.fire !== d.fire ||
              currentLatest.pump !== d.pump) {
            storage.addReading({
              temperature: d.temperature,
              smoke: d.smoke,
              flame: d.flame,
              fire: d.fire,
              pump: d.pump,
              relay: d.relay,
              arduino_port: d.arduino_port,
              source: 'api'
            });
          }
        }
      }
    } catch {
      // In standalone client preview where backend PHP server isn't running,
      // refresh cycles safely sync local state without network errors crashing UI
    } finally {
      this.isFetching = false;
      this.lastFetchTime = new Date();
      this.notifyStatus();
    }

    return storage.getLatestReading();
  }

  private notifyStatus() {
    this.fetchStatusListeners.forEach(cb => cb(this.isFetching, this.lastFetchTime));
  }

  public getLastFetchTime(): Date | null {
    return this.lastFetchTime;
  }

  public getIsFetching(): boolean {
    return this.isFetching;
  }
}

export const apiService = new ApiService();
