import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  AlertOctagon, 
  CheckCircle2, 
  Clock, 
  Radio, 
  Wrench, 
  ExternalLink, 
  RefreshCw, 
  PauseCircle, 
  PlayCircle, 
  HelpCircle, 
  ChevronRight, 
  Thermometer, 
  Cpu, 
  Zap, 
  Droplets,
  X,
  ArrowRight,
  ShieldAlert,
  Bell,
  BellRing,
  BellOff
} from 'lucide-react';
import { diagnosticsManager, ComponentDiagnostic, SystemDiagnosticsState } from '../services/diagnostics';
import { notificationService, NotificationPermissionState } from '../services/notification';
import { storage } from '../services/storage';

interface SensorDiagnosticsProps {
  onNavigateToTab?: (tabId: string) => void;
  compact?: boolean;
}

export const SensorDiagnostics: React.FC<SensorDiagnosticsProps> = ({ 
  onNavigateToTab, 
  compact = false 
}) => {
  const [diagState, setDiagState] = useState<SystemDiagnosticsState>(() => diagnosticsManager.getDiagnosticsState());
  const [selectedComponentForTroubleshoot, setSelectedComponentForTroubleshoot] = useState<ComponentDiagnostic | null>(null);
  const [isTestDropdownOpen, setIsTestDropdownOpen] = useState<boolean>(false);
  const [notifState, setNotifState] = useState(() => notificationService.getStatus());
  const [permissionRequesting, setPermissionRequesting] = useState<boolean>(false);

  useEffect(() => {
    const unsubDiag = diagnosticsManager.subscribe((newState) => {
      setDiagState(newState);
      // Update selected modal if it's currently open
      if (selectedComponentForTroubleshoot) {
        const updated = newState.components[selectedComponentForTroubleshoot.id];
        if (updated) setSelectedComponentForTroubleshoot(updated);
      }
    });

    const unsubNotif = notificationService.subscribe((state) => {
      setNotifState(state);
    });

    return () => {
      unsubDiag();
      unsubNotif();
    };
  }, [selectedComponentForTroubleshoot]);

  const componentsList: ComponentDiagnostic[] = Object.values(diagState.components);
  const failingSensors = componentsList.filter(c => !c.isWorking || c.status === 'ERROR' || c.isStale || c.isMissing);
  const hasStaleOrMissing = failingSensors.length > 0;

  const handleRequestNotificationPermission = async () => {
    setPermissionRequesting(true);
    await notificationService.requestPermission();
    setPermissionRequesting(false);
  };

  const handleToggleNotifications = () => {
    if (notifState.permission !== 'granted') {
      handleRequestNotificationPermission();
    } else {
      notificationService.toggleEnabled();
    }
  };

  const handleTestDesktopNotification = () => {
    notificationService.sendTestAlert();
  };

  const handleSimulateStale = (sensorId: string = 'temp_sensor') => {
    diagnosticsManager.forceSimulateStale(sensorId, 35);
  };

  const handleSimulateMissing = (sensorId: string = 'temp_sensor') => {
    diagnosticsManager.forceSimulateMissing(sensorId);
  };

  const handleRefreshStream = (sensorId?: string) => {
    if (sensorId) {
      diagnosticsManager.recordSensorPulse(sensorId);
    } else {
      diagnosticsManager.clearAllFaults();
    }
  };

  const getIconForComponent = (id: string) => {
    switch (id) {
      case 'temp_sensor':
        return <Thermometer className="w-4 h-4 text-orange-400" />;
      case 'relay_module':
        return <Zap className="w-4 h-4 text-amber-400" />;
      case 'water_pump':
        return <Droplets className="w-4 h-4 text-blue-400" />;
      case 'arduino_uno':
        return <Cpu className="w-4 h-4 text-cyan-400" />;
      default:
        return <Activity className="w-4 h-4 text-indigo-400" />;
    }
  };

  return (
    <div id="sensor-diagnostics-container" className="space-y-4">
      {/* Active Sensor Stream Failure / Stale Alert Banner */}
      {hasStaleOrMissing && (
        <div 
          id="sensor-stream-error-indicator"
          className="p-4 rounded-2xl bg-gradient-to-r from-red-950/90 via-red-900/80 to-slate-900 border-2 border-red-600 shadow-xl shadow-red-950/50 text-white animate-pulse-slow"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center text-white shrink-0 shadow-lg shadow-red-600/40 animate-bounce">
                <AlertOctagon className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-red-500 text-white font-extrabold text-[11px] tracking-wider uppercase">
                    Error Indicator
                  </span>
                  <span className="font-bold text-sm text-red-100">
                    {failingSensors.length === 1 
                      ? `Sensor Stream Failure Detected: ${failingSensors[0].name}`
                      : `${failingSensors.length} Sensor Stream Failures Detected`
                    }
                  </span>
                </div>
                <p className="text-xs text-red-200 mt-1 leading-relaxed">
                  {failingSensors.map(s => (
                    <span key={s.id} className="inline-block mr-3 font-mono text-[11px] bg-red-950/70 border border-red-700/60 px-2 py-0.5 rounded">
                      ⚠️ <strong>{s.name}</strong> ({s.pin}): {s.isStale ? `Stale for ${s.elapsedSecondsSinceSeen}s (>30s)` : s.isMissing ? 'Value Missing (NULL/NaN)' : s.errorTitle}
                    </span>
                  ))}
                </p>
              </div>
            </div>

            {/* Troubleshoot Action Buttons */}
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              {failingSensors.length > 0 && (
                <button
                  id="btn-troubleshoot-failing-sensor"
                  onClick={() => setSelectedComponentForTroubleshoot(failingSensors[0])}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-red-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  <Wrench className="w-4 h-4 text-red-600" />
                  <span>Troubleshoot {failingSensors[0].name.split(' ')[0]}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-red-600" />
                </button>
              )}
              <button
                onClick={() => handleRefreshStream()}
                title="Send Fresh Pulse & Clear Errors"
                className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Sensor Diagnostics Stream Card */}
      <div className="p-5 rounded-2xl bg-slate-900/95 border border-slate-800 shadow-xl backdrop-blur-sm space-y-4">
        {/* Header Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">Sensor Diagnostics &amp; Stream Monitor</h3>
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 border border-slate-700 text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  30s Staleness Guard
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Continuous hardware stream inspection. Triggers Error indicator if any sensor packet is missing or stale &gt;30s.
              </p>
            </div>
          </div>

          {/* Diagnostic Actions & Testing Tools */}
          <div className="flex items-center gap-2">
            {/* Desktop Notification Alert Center */}
            <div className="flex items-center gap-1.5">
              {notifState.permission === 'granted' ? (
                <button
                  id="btn-toggle-desktop-alerts"
                  onClick={handleToggleNotifications}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    notifState.isEnabled
                      ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300 hover:bg-emerald-900/60'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                  title={notifState.isEnabled ? 'Desktop Browser Alerts Active (Click to Pause)' : 'Desktop Alerts Paused (Click to Enable)'}
                >
                  {notifState.isEnabled ? (
                    <>
                      <BellRing className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                      <span className="hidden sm:inline">Desktop Alerts ON</span>
                    </>
                  ) : (
                    <>
                      <BellOff className="w-3.5 h-3.5 text-slate-400" />
                      <span className="hidden sm:inline">Desktop Alerts OFF</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  id="btn-request-desktop-alerts"
                  onClick={handleRequestNotificationPermission}
                  disabled={permissionRequesting || notifState.permission === 'unsupported'}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                    notifState.permission === 'denied'
                      ? 'bg-red-950/40 border-red-700/60 text-red-300 cursor-not-allowed'
                      : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-500/40 text-amber-300'
                  }`}
                  title={
                    notifState.permission === 'denied'
                      ? 'Desktop notifications blocked by browser settings'
                      : 'Click to enable native desktop notifications for sensor failures & stale data'
                  }
                >
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {notifState.permission === 'denied'
                      ? 'Alerts Blocked'
                      : permissionRequesting
                      ? 'Requesting...'
                      : 'Enable Desktop Alerts'}
                  </span>
                </button>
              )}

              {/* Test Alert Button */}
              <button
                id="btn-test-desktop-alert"
                onClick={handleTestDesktopNotification}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1 transition-all"
                title="Send a sample desktop notification alert to test browser delivery"
              >
                <BellRing className="w-3 h-3 text-cyan-400" />
                <span className="hidden md:inline">Test Alert</span>
              </button>
            </div>

            <div className="relative">
              <button
                id="btn-sensor-test-controls"
                onClick={() => setIsTestDropdownOpen(!isTestDropdownOpen)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-all"
              >
                <Radio className="w-3.5 h-3.5 text-amber-400" />
                <span>Simulate Stale/Missing</span>
                <span className="text-[10px] bg-slate-700 px-1.5 py-0.2 rounded text-slate-300">Test</span>
              </button>

              {isTestDropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 p-2 rounded-xl bg-slate-950 border border-slate-700 shadow-2xl z-30 space-y-1.5 text-xs">
                  <div className="px-2 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Stream Diagnostic Tests
                  </div>
                  <button
                    onClick={() => {
                      handleSimulateStale('temp_sensor');
                      setIsTestDropdownOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-red-950/60 text-red-300 flex items-center gap-2"
                  >
                    <Clock className="w-4 h-4 text-red-400 shrink-0" />
                    <div>
                      <div className="font-semibold">Simulate 35s Stale Stream</div>
                      <div className="text-[10px] text-slate-400">Forces temp sensor stale &gt;30s</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      handleSimulateMissing('temp_sensor');
                      setIsTestDropdownOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-amber-950/60 text-amber-300 flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <div>
                      <div className="font-semibold">Simulate Missing Value (NaN/NULL)</div>
                      <div className="text-[10px] text-slate-400">Simulates dropped sensor packet</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      handleRefreshStream();
                      setIsTestDropdownOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-emerald-950/60 text-emerald-300 flex items-center gap-2 border-t border-slate-800"
                  >
                    <RefreshCw className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-semibold">Reset &amp; Send Fresh Stream Pulse</div>
                      <div className="text-[10px] text-slate-400">Clears all errors to 0s</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('diagnostics')}
                className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-xs font-semibold text-indigo-300 flex items-center gap-1.5 transition-all"
              >
                <span>Full Hardware Matrix</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sensor Stream Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {componentsList.map((comp) => {
            const isError = !comp.isWorking || comp.status === 'ERROR' || comp.isStale || comp.isMissing;
            const isWarning = comp.status === 'WARNING';
            const staleProgress = Math.min(100, Math.round((comp.elapsedSecondsSinceSeen / 30) * 100));

            return (
              <div
                key={comp.id}
                id={`sensor-card-${comp.id}`}
                className={`p-4 rounded-xl border transition-all relative overflow-hidden flex flex-col justify-between ${
                  isError
                    ? 'bg-red-950/40 border-red-600/80 shadow-md shadow-red-950/40 ring-1 ring-red-500/50'
                    : isWarning
                    ? 'bg-amber-950/30 border-amber-600/60 shadow-md shadow-amber-950/30'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Top Status and Name */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`p-1.5 rounded-lg shrink-0 ${
                        isError ? 'bg-red-600/20 text-red-400' : isWarning ? 'bg-amber-600/20 text-amber-400' : 'bg-slate-800 text-slate-300'
                      }`}>
                        {getIconForComponent(comp.id)}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-bold text-white truncate">{comp.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{comp.pin}</div>
                      </div>
                    </div>

                    {/* Status Badge */}
                    {isError ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-red-600 text-white flex items-center gap-1 shrink-0 animate-pulse">
                        <AlertOctagon className="w-3 h-3" />
                        Error
                      </span>
                    ) : isWarning ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center gap-1 shrink-0">
                        <AlertTriangle className="w-3 h-3" />
                        Warning
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        OK
                      </span>
                    )}
                  </div>

                  {/* Value / Voltage State */}
                  <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400 text-[11px]">Stream Telemetry:</span>
                    <span className={`font-mono font-bold ${
                      isError ? 'text-red-400' : isWarning ? 'text-amber-300' : 'text-emerald-400'
                    }`}>
                      {comp.voltageOrValue || 'Active'}
                    </span>
                  </div>

                  {/* Stream Staleness Timer & Progress */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        Stream Staleness:
                      </span>
                      <span className={`font-mono font-semibold ${
                        comp.elapsedSecondsSinceSeen >= 30 ? 'text-red-400 font-bold' : 'text-slate-300'
                      }`}>
                        {comp.elapsedSecondsSinceSeen}s ago {comp.elapsedSecondsSinceSeen >= 30 && '(>30s EXCEEDED)'}
                      </span>
                    </div>

                    {/* 30-Second Timeout Progress Bar */}
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${
                          comp.elapsedSecondsSinceSeen >= 30 
                            ? 'bg-red-500' 
                            : comp.elapsedSecondsSinceSeen >= 20 
                            ? 'bg-amber-500' 
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${staleProgress}%` }}
                      />
                    </div>
                  </div>

                  {/* Failure Explanation if Error */}
                  {isError && (
                    <div className="p-2.5 rounded-lg bg-red-950/80 border border-red-800/80 text-[11px] text-red-200 space-y-1">
                      <div className="font-bold text-red-300 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-red-400" />
                        {comp.errorTitle || 'Sensor Communication Failure'}
                      </div>
                      <p className="text-[10px] text-red-200/90 leading-tight">
                        {comp.errorMessage || 'No valid telemetry received in >30 seconds.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Footer: Troubleshoot Link */}
                <div className="pt-3 mt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-500">
                    Checked: {comp.lastChecked}
                  </span>

                  <button
                    id={`link-troubleshoot-${comp.id}`}
                    onClick={() => setSelectedComponentForTroubleshoot(comp)}
                    className={`text-[11px] font-bold flex items-center gap-1 transition-all ${
                      isError 
                        ? 'text-red-400 hover:text-red-300 underline underline-offset-2' 
                        : 'text-indigo-400 hover:text-indigo-300'
                    }`}
                  >
                    <Wrench className="w-3 h-3" />
                    <span>Troubleshoot</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Troubleshooting Resolution Modal */}
      {selectedComponentForTroubleshoot && (
        <div 
          id="troubleshooting-modal" 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className={`p-5 flex items-center justify-between border-b ${
              !selectedComponentForTroubleshoot.isWorking || selectedComponentForTroubleshoot.status === 'ERROR'
                ? 'bg-red-950/60 border-red-800 text-white'
                : 'bg-slate-800/80 border-slate-700 text-white'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${
                  !selectedComponentForTroubleshoot.isWorking ? 'bg-red-600 text-white' : 'bg-indigo-600 text-white'
                }`}>
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold">
                      Troubleshooting: {selectedComponentForTroubleshoot.name}
                    </h3>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                      !selectedComponentForTroubleshoot.isWorking
                        ? 'bg-red-600 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}>
                      {selectedComponentForTroubleshoot.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Hardware Pin: <span className="font-mono text-cyan-300 font-bold">{selectedComponentForTroubleshoot.pin}</span>
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedComponentForTroubleshoot(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-200">
              {/* Failure Summary Box */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Stream Telemetry Status</span>
                  <span className="font-mono text-emerald-400">{selectedComponentForTroubleshoot.voltageOrValue}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Elapsed Time Since Last Packet</span>
                  <span className={`font-mono font-bold ${selectedComponentForTroubleshoot.elapsedSecondsSinceSeen >= 30 ? 'text-red-400' : 'text-slate-200'}`}>
                    {selectedComponentForTroubleshoot.elapsedSecondsSinceSeen} seconds {selectedComponentForTroubleshoot.elapsedSecondsSinceSeen >= 30 && '(Stale > 30s)'}
                  </span>
                </div>
              </div>

              {/* Technical Root Cause */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  Technical Root Cause &amp; Hardware Diagnostics
                </h4>
                <div className="p-4 rounded-xl bg-red-950/30 border border-red-900/50 text-slate-200 leading-relaxed">
                  {selectedComponentForTroubleshoot.rootCause || 
                    `The sensor stream for ${selectedComponentForTroubleshoot.name} has not received incoming packets within the 30-second window. The analog/digital line on ${selectedComponentForTroubleshoot.pin} is inactive or communication is halted.`
                  }
                </div>
              </div>

              {/* Step-by-Step Resolution Guide */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Step-by-Step Resolution &amp; Wiring Verification
                </h4>
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">1</span>
                    <div>
                      <strong className="text-white">Verify Physical Pin Connection:</strong>
                      <p className="text-slate-300 mt-0.5">
                        Ensure wire from sensor output is securely seated into Arduino <strong>{selectedComponentForTroubleshoot.pin}</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">2</span>
                    <div>
                      <strong className="text-white">Check 5V Power Rail &amp; Ground:</strong>
                      <p className="text-slate-300 mt-0.5">
                        Verify sensor VCC connects to Arduino +5V and GND connects to Arduino GND (common return path).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">3</span>
                    <div>
                      <strong className="text-white">Microcontroller Serial Communication:</strong>
                      <p className="text-slate-300 mt-0.5">
                        Close Arduino IDE Serial Monitor window to unlock the COM port. Click "Connect Arduino (USB)" in the top navigation bar at 9600 baud.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  handleRefreshStream(selectedComponentForTroubleshoot.id);
                  setSelectedComponentForTroubleshoot(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-md shadow-emerald-600/20"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Repaired &amp; Refresh Stream</span>
              </button>

              {onNavigateToTab && (
                <button
                  onClick={() => {
                    setSelectedComponentForTroubleshoot(null);
                    onNavigateToTab('circuit');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-2"
                >
                  <span>View Circuit Schematic</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
