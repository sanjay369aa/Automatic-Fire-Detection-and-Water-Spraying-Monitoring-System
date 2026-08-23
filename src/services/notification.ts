import { soundService } from './sound';
import { ComponentDiagnostic, SystemDiagnosticsState, diagnosticsManager } from './diagnostics';

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface NotificationLog {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  type: 'sensor_failure' | 'stale_data' | 'system' | 'test';
  componentId?: string;
}

type NotificationListener = (state: {
  isSupported: boolean;
  permission: NotificationPermissionState;
  isEnabled: boolean;
  logs: NotificationLog[];
  lastAlert: NotificationLog | null;
}) => void;

class NotificationService {
  private isSupported: boolean = false;
  private permission: NotificationPermissionState = 'unsupported';
  private isEnabled: boolean = true;
  private logs: NotificationLog[] = [];
  private lastAlert: NotificationLog | null = null;
  private listeners: Set<NotificationListener> = new Set();
  
  // Throttle map: componentId -> timestamp of last alert to avoid spamming
  private lastAlertTimestamps: Record<string, number> = {};
  private THROTTLE_COOLDOWN_MS = 25000; // 25s per unique fault type

  constructor() {
    this.checkSupport();
    this.loadSettings();
    this.initDiagnosticsListener();
  }

  private checkSupport() {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      this.isSupported = true;
      this.permission = Notification.permission as NotificationPermissionState;
    } else {
      this.isSupported = false;
      this.permission = 'unsupported';
    }
  }

  private loadSettings() {
    try {
      const saved = localStorage.getItem('fire_guard_desktop_notifications_enabled');
      if (saved !== null) {
        this.isEnabled = saved === 'true';
      } else {
        this.isEnabled = true;
      }
    } catch {
      this.isEnabled = true;
    }
  }

  public getStatus() {
    this.checkSupport();
    return {
      isSupported: this.isSupported,
      permission: this.permission,
      isEnabled: this.isEnabled,
      logs: [...this.logs],
      lastAlert: this.lastAlert
    };
  }

  public subscribe(listener: NotificationListener): () => void {
    this.listeners.add(listener);
    listener(this.getStatus());
    return () => this.listeners.delete(listener);
  }

  private notifyListeners() {
    const status = this.getStatus();
    this.listeners.forEach(fn => fn(status));
  }

  public async requestPermission(): Promise<NotificationPermissionState> {
    if (!this.isSupported) return 'unsupported';
    try {
      const result = await Notification.requestPermission();
      this.permission = result as NotificationPermissionState;
      if (result === 'granted') {
        this.isEnabled = true;
        this.persistEnabled(true);
        this.sendNativeNotification({
          title: '🔔 Desktop Alerts Enabled',
          body: 'FireGuard Pro will notify you if any sensor fails or telemetry becomes stale >30s.',
          type: 'system'
        });
      }
      this.notifyListeners();
      return this.permission;
    } catch (err) {
      console.error('Error requesting notification permission:', err);
      this.checkSupport();
      this.notifyListeners();
      return this.permission;
    }
  }

  public toggleEnabled(enabled?: boolean) {
    const newVal = enabled !== undefined ? enabled : !this.isEnabled;
    this.isEnabled = newVal;
    this.persistEnabled(newVal);
    this.notifyListeners();
  }

  private persistEnabled(val: boolean) {
    try {
      localStorage.setItem('fire_guard_desktop_notifications_enabled', String(val));
    } catch {
      // Ignore localStorage errors
    }
  }

  // Hook into diagnostics manager stream watcher
  private initDiagnosticsListener() {
    diagnosticsManager.subscribe((diagState: SystemDiagnosticsState) => {
      this.evaluateDiagnostics(diagState);
    });
  }

  private evaluateDiagnostics(diagState: SystemDiagnosticsState) {
    const currentTime = Date.now();

    Object.values(diagState.components).forEach((comp: ComponentDiagnostic) => {
      const isFailing = !comp.isWorking || comp.status === 'ERROR' || comp.isStale || comp.isMissing;
      
      if (isFailing) {
        const alertKey = `${comp.id}_${comp.isStale ? 'stale' : comp.isMissing ? 'missing' : comp.errorCode || 'error'}`;
        const lastSent = this.lastAlertTimestamps[alertKey] || 0;

        // Check if cooldown elapsed
        if (currentTime - lastSent > this.THROTTLE_COOLDOWN_MS) {
          this.lastAlertTimestamps[alertKey] = currentTime;

          let title = '';
          let body = '';
          let type: 'sensor_failure' | 'stale_data' = 'sensor_failure';

          if (comp.isStale) {
            type = 'stale_data';
            title = `⚠️ Stale Data Alert: ${comp.name}`;
            body = `No telemetry received for ${comp.elapsedSecondsSinceSeen}s (>30s limit). Check connection on ${comp.pin}.`;
          } else if (comp.isMissing) {
            type = 'sensor_failure';
            title = `❌ Sensor Value Missing: ${comp.name}`;
            body = `Stream packet arrived without valid data (NULL/NaN) on ${comp.pin}. Hardware line may be floating.`;
          } else {
            type = 'sensor_failure';
            title = `🚨 Sensor Diagnostic Failure: ${comp.name}`;
            body = `${comp.errorTitle || 'Hardware error'}: ${comp.errorMessage || 'Hardware fault detected'}. Pin: ${comp.pin}`;
          }

          this.sendNativeNotification({
            title,
            body,
            type,
            componentId: comp.id
          });

          // Play an alert sound pulse
          soundService.playBeep(1050, 250);
        }
      } else {
        // If recovered, clear throttle key so new failures trigger instantly
        const keys = Object.keys(this.lastAlertTimestamps).filter(k => k.startsWith(`${comp.id}_`));
        keys.forEach(k => delete this.lastAlertTimestamps[k]);
      }
    });
  }

  public sendNativeNotification(payload: {
    title: string;
    body: string;
    type: 'sensor_failure' | 'stale_data' | 'system' | 'test';
    componentId?: string;
  }) {
    const logItem: NotificationLog = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      title: payload.title,
      body: payload.body,
      timestamp: new Date().toLocaleTimeString(),
      type: payload.type,
      componentId: payload.componentId
    };

    // Store in history
    this.logs.unshift(logItem);
    if (this.logs.length > 50) this.logs.pop();
    this.lastAlert = logItem;
    this.notifyListeners();

    // Check if user enabled and permission is granted
    if (!this.isEnabled) return;

    if (this.isSupported && this.permission === 'granted') {
      try {
        const notification = new Notification(payload.title, {
          body: payload.body,
          icon: '/favicon.ico',
          tag: payload.componentId ? `sensor-fault-${payload.componentId}` : 'fireguard-alert',
          requireInteraction: payload.type === 'sensor_failure' || payload.type === 'stale_data'
        });

        notification.onclick = () => {
          window.focus();
          notification.close();
        };
      } catch (err) {
        console.warn('Native notification dispatch error:', err);
      }
    }
  }

  public sendTestAlert() {
    this.sendNativeNotification({
      title: '🔔 FireGuard Pro Diagnostic Test',
      body: 'Desktop browser alert channel is active and operating normally! Real-time alerts will trigger on sensor errors or stale stream >30s.',
      type: 'test'
    });
    soundService.playBeep(880, 150);
  }

  public clearLogs() {
    this.logs = [];
    this.lastAlert = null;
    this.notifyListeners();
  }
}

export const notificationService = new NotificationService();
