import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  AlertTriangle, 
  AlertOctagon, 
  Cpu, 
  Thermometer, 
  Droplets, 
  ToggleLeft, 
  Activity, 
  Wrench, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  Zap, 
  HelpCircle,
  Radio,
  Sliders,
  Bell,
  BellRing,
  BellOff,
  Clock
} from 'lucide-react';
import { diagnosticsManager, SystemDiagnosticsState, ComponentDiagnostic } from '../services/diagnostics';
import { notificationService } from '../services/notification';
import { storage } from '../services/storage';

export const DiagnosticsPanel: React.FC = () => {
  const [diagState, setDiagState] = useState<SystemDiagnosticsState>(diagnosticsManager.getDiagnosticsState());
  const [selectedComponent, setSelectedComponent] = useState<string | null>('temp_sensor');
  const [notifState, setNotifState] = useState(() => notificationService.getStatus());

  useEffect(() => {
    const unsubDiag = diagnosticsManager.subscribe((state) => {
      setDiagState(state);
    });
    const unsubNotif = notificationService.subscribe((state) => {
      setNotifState(state);
    });
    return () => {
      unsubDiag();
      unsubNotif();
    };
  }, []);

  const componentsList: ComponentDiagnostic[] = Object.values(diagState.components);
  const activeFaults = diagState.activeFaults;

  const handleToggleFault = (faultKey: string) => {
    diagnosticsManager.toggleSimulatedFault(faultKey);
  };

  const handleClearAll = () => {
    diagnosticsManager.clearAllFaults();
  };

  const handleToggleDesktopAlerts = async () => {
    if (notifState.permission !== 'granted') {
      await notificationService.requestPermission();
    } else {
      notificationService.toggleEnabled();
    }
  };

  const handleTestAlert = () => {
    notificationService.sendTestAlert();
  };

  const currentSelected = selectedComponent ? diagState.components[selectedComponent] : null;

  return (
    <div className="space-y-6">
      {/* Top Diagnostics Status Banner */}
      <div className={`p-6 rounded-2xl border transition-all duration-300 shadow-xl ${
        diagState.overallHealth === 'HEALTHY'
          ? 'bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border-emerald-500/40 shadow-emerald-950/20'
          : diagState.overallHealth === 'DEGRADED'
          ? 'bg-gradient-to-r from-amber-950/70 via-slate-900 to-slate-900 border-amber-500/60 shadow-amber-950/30 animate-pulse'
          : 'bg-gradient-to-r from-red-950/80 via-slate-900 to-slate-900 border-red-500/80 shadow-red-950/40 animate-pulse'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border shadow-lg ${
              diagState.overallHealth === 'HEALTHY'
                ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-400 shadow-emerald-600/20'
                : diagState.overallHealth === 'DEGRADED'
                ? 'bg-amber-600/30 border-amber-400 text-amber-300 shadow-amber-600/30'
                : 'bg-red-600/30 border-red-400 text-red-300 shadow-red-600/40'
            }`}>
              {diagState.overallHealth === 'HEALTHY' ? (
                <ShieldCheck className="w-8 h-8" />
              ) : (
                <AlertOctagon className="w-8 h-8 animate-bounce" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
                  <span>Hardware &amp; Sensor Health Diagnostics</span>
                </h2>
                <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase border shadow-sm ${
                  diagState.overallHealth === 'HEALTHY'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : diagState.overallHealth === 'DEGRADED'
                    ? 'bg-amber-500/30 text-amber-200 border-amber-500/50'
                    : 'bg-red-500/30 text-red-200 border-red-500/50 animate-pulse'
                }`}>
                  {diagState.overallHealth === 'HEALTHY'
                    ? 'ALL SENSORS HEALTHY (100%)'
                    : `${diagState.activeFaultCount} HARDWARE FAULT(S) DETECTED`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl">
                Continuous real-time self-test monitoring for the LM35/DHT11 temperature sensor on pin A0, 2-channel relay module, motor water pump, and Arduino microcontroller link.
              </p>
            </div>
          </div>

          {/* Health Score & Quick Actions */}
          <div className="flex items-center gap-4 self-start lg:self-center">
            <div className="text-right">
              <div className="text-xs text-slate-400 font-semibold uppercase">System Health</div>
              <div className={`text-3xl font-black font-mono ${
                diagState.healthScore >= 90
                  ? 'text-emerald-400'
                  : diagState.healthScore >= 60
                  ? 'text-amber-400'
                  : 'text-red-400'
              }`}>
                {diagState.healthScore}%
              </div>
            </div>

            {diagState.activeFaultCount > 0 && (
              <button
                onClick={handleClearAll}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restore All Sensors</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Browser Notification Service Card */}
      <div 
        id="desktop-notification-service-panel"
        className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-md space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-white">Desktop Browser Notification Service</h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                  notifState.permission === 'granted' && notifState.isEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : notifState.permission === 'denied'
                    ? 'bg-red-500/20 text-red-300 border-red-500/40'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}>
                  {notifState.permission === 'granted' 
                    ? (notifState.isEnabled ? 'Active & Watching' : 'Service Paused')
                    : notifState.permission === 'denied'
                    ? 'Permission Denied'
                    : 'Permission Required'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Automatically triggers native OS / browser popup alerts when sensor failures, disconnected wires, or stale telemetry &gt;30s are detected.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              id="btn-diag-toggle-notifications"
              onClick={handleToggleDesktopAlerts}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-md ${
                notifState.permission === 'granted'
                  ? notifState.isEnabled
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                  : notifState.permission === 'denied'
                  ? 'bg-red-950/40 border border-red-800 text-red-300 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold shadow-amber-500/20'
              }`}
            >
              {notifState.permission === 'granted' ? (
                notifState.isEnabled ? (
                  <>
                    <BellOff className="w-4 h-4" />
                    <span>Pause Alerts</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-4 h-4" />
                    <span>Resume Alerts</span>
                  </>
                )
              ) : notifState.permission === 'denied' ? (
                <>
                  <BellOff className="w-4 h-4" />
                  <span>Blocked by Browser</span>
                </>
              ) : (
                <>
                  <Bell className="w-4 h-4" />
                  <span>Grant Notification Permission</span>
                </>
              )}
            </button>

            <button
              id="btn-diag-test-notification"
              onClick={handleTestAlert}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-all"
              title="Dispatches a sample native browser alert"
            >
              <Radio className="w-3.5 h-3.5 text-cyan-400" />
              <span>Test Alert</span>
            </button>
          </div>
        </div>

        {/* Recent Desktop Alerts Log (If any alerts dispatched) */}
        {notifState.logs.length > 0 && (
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <span>Recent Alert Dispatches ({notifState.logs.length})</span>
              <button 
                onClick={() => notificationService.clearLogs()}
                className="text-[10px] text-slate-500 hover:text-slate-300 underline"
              >
                Clear Log
              </button>
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 font-mono text-xs">
              {notifState.logs.slice(0, 5).map((log) => (
                <div 
                  key={log.id} 
                  className={`p-2.5 rounded-lg border flex items-center justify-between gap-3 ${
                    log.type === 'sensor_failure' 
                      ? 'bg-red-950/40 border-red-900/60 text-red-200' 
                      : log.type === 'stale_data'
                      ? 'bg-amber-950/40 border-amber-900/60 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                      log.type === 'sensor_failure' ? 'bg-red-400' : log.type === 'stale_data' ? 'bg-amber-400' : 'bg-cyan-400'
                    }`} />
                    <span className="font-bold truncate">{log.title}</span>
                    <span className="text-[11px] opacity-75 truncate hidden sm:inline">&bull; {log.body}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0">{log.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ACTIVE FAULT ALERTS (Why it's not working & How to Fix) */}
      {activeFaults.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-red-400 uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 animate-bounce" />
            <span>Active Sensor &amp; Hardware Fault Reports ({activeFaults.length})</span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {activeFaults.map((fault) => (
              <div 
                key={fault.id}
                className="p-5 rounded-2xl bg-slate-900 border-2 border-red-500/80 shadow-xl shadow-red-950/30 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-900/50 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-600/30 border border-red-500 flex items-center justify-center text-red-300 font-bold shrink-0">
                      <XCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xs text-red-400 font-mono font-bold uppercase">{fault.errorCode}</div>
                      <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                        {fault.errorTitle || fault.name}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                      {fault.pin}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold uppercase bg-red-600 text-white shadow-sm">
                      {fault.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Root Cause: Why it's not working */}
                  <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800/60 space-y-1.5">
                    <div className="text-red-300 font-bold uppercase text-[11px] flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-red-400" />
                      <span>Why This Sensor Is Not Working:</span>
                    </div>
                    <p className="text-slate-200 leading-relaxed">
                      {fault.rootCause || fault.errorMessage}
                    </p>
                  </div>

                  {/* Suggested Hardware Fix */}
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                    <div className="text-emerald-400 font-bold uppercase text-[11px] flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Recommended Hardware / Wiring Fix:</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {fault.suggestedFix}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Component Health Matrix + Diagnostic Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 Cols): Sensor Health Status Matrix */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-400" />
                <span>Connected Hardware &amp; Sensor Array</span>
              </h3>
              <span className="text-xs text-slate-400">Click component for details</span>
            </div>

            <div className="space-y-2.5">
              {componentsList.map((comp) => {
                const isSelected = selectedComponent === comp.id;
                const isOk = comp.status === 'OK' && comp.isWorking;
                const isWarn = comp.status === 'WARNING';
                const isErr = comp.status === 'ERROR';

                return (
                  <div
                    key={comp.id}
                    onClick={() => setSelectedComponent(comp.id)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 bg-slate-800/90 shadow-md ring-1 ring-blue-500/50'
                        : 'border-slate-800 bg-slate-950/60 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs ${
                          isOk 
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                            : isWarn
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-red-500/30 text-red-400 border border-red-500/40 animate-pulse'
                        }`}>
                          {comp.id === 'temp_sensor' ? <Thermometer className="w-5 h-5" /> :
                           comp.id === 'relay_module' ? <ToggleLeft className="w-5 h-5" /> :
                           comp.id === 'water_pump' ? <Droplets className="w-5 h-5" /> :
                           <Cpu className="w-5 h-5" />}
                        </div>

                        <div>
                          <div className="font-bold text-sm text-slate-200 flex items-center gap-2">
                            <span>{comp.name}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {comp.pin} &bull; <span className="text-slate-300">{comp.voltageOrValue}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold uppercase ${
                          isOk
                            ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800'
                            : isWarn
                            ? 'bg-amber-950/80 text-amber-400 border border-amber-800'
                            : 'bg-red-950/90 text-red-300 border border-red-700 animate-pulse'
                        }`}>
                          {comp.status}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Fault Simulation Testing Matrix */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-400" />
                <span>Sensor Fault Injection &amp; Error Simulator</span>
              </h3>
              <span className="text-[11px] text-indigo-300 font-medium">Test Real-Time Error Detection</span>
            </div>

            <p className="text-xs text-slate-300">
              Click any fault simulation scenario below to observe how the monitoring system immediately flags the faulty sensor, identifies its root cause, and alerts the operator:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Fault 1: Temperature Sensor Wire Disconnect */}
              <button
                onClick={() => handleToggleFault('temp_disconnected')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-start gap-2.5 cursor-pointer ${
                  diagState.simulatedFaults.has('temp_disconnected')
                    ? 'bg-red-900/60 border-red-500 text-white shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                  diagState.simulatedFaults.has('temp_disconnected') ? 'bg-red-400 animate-ping' : 'bg-slate-600'
                }`} />
                <div>
                  <div className="font-bold text-white">Disconnect Temp Sensor (Pin A0)</div>
                  <div className="text-[10px] text-slate-400 font-normal">Simulate floating wire &amp; 0V ADC loss</div>
                </div>
              </button>

              {/* Fault 2: Temperature Short Circuit */}
              <button
                onClick={() => handleToggleFault('temp_short_circuit')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-start gap-2.5 cursor-pointer ${
                  diagState.simulatedFaults.has('temp_short_circuit')
                    ? 'bg-red-900/60 border-red-500 text-white shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                  diagState.simulatedFaults.has('temp_short_circuit') ? 'bg-red-400 animate-ping' : 'bg-slate-600'
                }`} />
                <div>
                  <div className="font-bold text-white">Sensor Short Circuit (&gt;150°C)</div>
                  <div className="text-[10px] text-slate-400 font-normal">Simulate 5V rail short &amp; IC damage</div>
                </div>
              </button>

              {/* Fault 3: Relay Coil Trigger Failure */}
              <button
                onClick={() => handleToggleFault('relay_coil_fault')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-start gap-2.5 cursor-pointer ${
                  diagState.simulatedFaults.has('relay_coil_fault')
                    ? 'bg-red-900/60 border-red-500 text-white shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                  diagState.simulatedFaults.has('relay_coil_fault') ? 'bg-red-400 animate-ping' : 'bg-slate-600'
                }`} />
                <div>
                  <div className="font-bold text-white">Relay Module Coil Failure (D7)</div>
                  <div className="text-[10px] text-slate-400 font-normal">Missing JD-VCC or insufficient current</div>
                </div>
              </button>

              {/* Fault 4: Water Pump Power Disconnect */}
              <button
                onClick={() => handleToggleFault('pump_power_loss')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-start gap-2.5 cursor-pointer ${
                  diagState.simulatedFaults.has('pump_power_loss')
                    ? 'bg-red-900/60 border-red-500 text-white shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                  diagState.simulatedFaults.has('pump_power_loss') ? 'bg-red-400 animate-ping' : 'bg-slate-600'
                }`} />
                <div>
                  <div className="font-bold text-white">Water Pump DC Power Loss</div>
                  <div className="text-[10px] text-slate-400 font-normal">Unplugged external 12V battery rail</div>
                </div>
              </button>

              {/* Fault 5: USB Serial Heartbeat Timeout */}
              <button
                onClick={() => handleToggleFault('serial_timeout')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-start gap-2.5 cursor-pointer ${
                  diagState.simulatedFaults.has('serial_timeout')
                    ? 'bg-red-900/60 border-red-500 text-white shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                  diagState.simulatedFaults.has('serial_timeout') ? 'bg-red-400 animate-ping' : 'bg-slate-600'
                }`} />
                <div>
                  <div className="font-bold text-white">Arduino USB Serial Timeout</div>
                  <div className="text-[10px] text-slate-400 font-normal">Cable unplugged or COM locked</div>
                </div>
              </button>

              {/* Fault 6: ADC Noise Jitter */}
              <button
                onClick={() => handleToggleFault('temp_noise')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-start gap-2.5 cursor-pointer ${
                  diagState.simulatedFaults.has('temp_noise')
                    ? 'bg-amber-900/60 border-amber-500 text-white shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                  diagState.simulatedFaults.has('temp_noise') ? 'bg-amber-400 animate-ping' : 'bg-slate-600'
                }`} />
                <div>
                  <div className="font-bold text-white">Analog ADC Noise / Jitter</div>
                  <div className="text-[10px] text-slate-400 font-normal">Relay EMI kickback on 5V bus</div>
                </div>
              </button>

              {/* Fault 7: 30-Second Stale Stream Timeout */}
              <button
                onClick={() => diagnosticsManager.forceSimulateStale('temp_sensor', 35)}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-start gap-2.5 cursor-pointer ${
                  diagState.components['temp_sensor']?.isStale
                    ? 'bg-red-900/60 border-red-500 text-white shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                  diagState.components['temp_sensor']?.isStale ? 'bg-red-400 animate-ping' : 'bg-slate-600'
                }`} />
                <div>
                  <div className="font-bold text-white">Stale Stream (&gt;30s Timeout)</div>
                  <div className="text-[10px] text-slate-400 font-normal">Simulate frozen input stream &gt;30s</div>
                </div>
              </button>

              {/* Fault 8: Missing Sensor Value (NULL/NaN) */}
              <button
                onClick={() => diagnosticsManager.forceSimulateMissing('temp_sensor')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-start gap-2.5 cursor-pointer ${
                  diagState.components['temp_sensor']?.isMissing
                    ? 'bg-red-900/60 border-red-500 text-white shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                  diagState.components['temp_sensor']?.isMissing ? 'bg-red-400 animate-ping' : 'bg-slate-600'
                }`} />
                <div>
                  <div className="font-bold text-white">Sensor Value Missing (NaN/NULL)</div>
                  <div className="text-[10px] text-slate-400 font-normal">Simulate dropped / invalid packet</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (5 Cols): Selected Component Detail Card & Circuit Inspection */}
        <div className="lg:col-span-5 space-y-4">
          {currentSelected ? (
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <div className="text-[10px] font-mono text-slate-400 uppercase">{currentSelected.category}</div>
                  <h3 className="text-base font-bold text-white">{currentSelected.name}</h3>
                </div>
                <span className={`px-2.5 py-1 rounded-md text-xs font-extrabold uppercase ${
                  currentSelected.status === 'OK'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-red-500/30 text-red-200 border border-red-500/50'
                }`}>
                  {currentSelected.status}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="text-slate-400 font-semibold">Microcontroller Pin Connection:</div>
                  <div className="font-mono text-blue-400 font-bold">{currentSelected.pin}</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="text-slate-400 font-semibold">Measured Telemetry / Voltage:</div>
                  <div className="font-mono text-emerald-400 font-bold">{currentSelected.voltageOrValue}</div>
                </div>

                {currentSelected.rootCause ? (
                  <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800/80 space-y-2">
                    <div className="text-red-300 font-bold uppercase text-[11px] flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-red-400" />
                      <span>Why It's Not Working (Root Cause):</span>
                    </div>
                    <p className="text-red-100 leading-relaxed">
                      {currentSelected.rootCause}
                    </p>
                    <div className="text-emerald-300 font-bold uppercase text-[11px] pt-2 border-t border-red-900/60 flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Suggested Fix:</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {currentSelected.suggestedFix}
                    </p>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-800/50 space-y-1">
                    <div className="text-emerald-300 font-bold text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Sensor Operational &amp; Calibrated</span>
                    </div>
                    <p className="text-slate-300 text-[11px]">
                      Sensor output is within expected voltage and resistance parameters. Continuous ADC polling is active without data packet drop.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-xs">
              Select a component to inspect hardware wiring and diagnostic status.
            </div>
          )}

          {/* Quick Hardware Pinout Guide */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-3">
            <div className="text-xs font-bold text-slate-300 flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-blue-400" />
                <span>Pin Allocation &amp; Safety Thresholds</span>
              </span>
            </div>

            <div className="text-[11px] text-slate-300 space-y-2 font-mono">
              <div className="flex justify-between p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                <span className="text-amber-400 font-bold">LM35 Vout:</span>
                <span>Pin A0 (10mV/°C)</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                <span className="text-blue-400 font-bold">Relay IN1 (Pump):</span>
                <span>Pin D7 (Active LOW)</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                <span className="text-indigo-400 font-bold">Relay IN2 (Aux):</span>
                <span>Pin D8 (Active LOW)</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                <span className="text-red-400 font-bold">Fire Threshold:</span>
                <span>≥ 50.0 °C (0.500V)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
