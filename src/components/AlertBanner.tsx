import React, { useState, useEffect } from 'react';
import { ShieldCheck, AlertTriangle, Droplets, Thermometer, ToggleLeft, Wrench, AlertOctagon, Usb, ExternalLink, HelpCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { FireReading, SystemStatusState } from '../types';
import { diagnosticsManager, SystemDiagnosticsState } from '../services/diagnostics';
import { webSerial, AutoDetectState } from '../services/webSerial';

interface AlertBannerProps {
  latestReading: FireReading | null;
  systemState?: SystemStatusState;
  onNavigateToDiagnostics?: () => void;
  onOpenUsbMonitor?: () => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ 
  latestReading, 
  systemState,
  onNavigateToDiagnostics,
  onOpenUsbMonitor
}) => {
  const [diagState, setDiagState] = useState<SystemDiagnosticsState>(diagnosticsManager.getDiagnosticsState());
  const [serialState, setSerialState] = useState<AutoDetectState>(() => webSerial.getState());
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectMsg, setConnectMsg] = useState<{ text: string; isError?: boolean; isIframe?: boolean } | null>(null);

  useEffect(() => {
    const unsub = diagnosticsManager.subscribe((state) => {
      setDiagState(state);
    });
    const unsubSerial = webSerial.subscribe((state) => {
      setSerialState(state);
    });
    return () => {
      unsub();
      unsubSerial();
    };
  }, []);

  const isFire = latestReading?.fire === 'DETECTED';
  const isHighTemp = (latestReading?.temperature || 0) >= 50.0;
  const isPumpActive = latestReading?.pump === 'ON';
  const isRelayActive = latestReading?.relay === 'ON';
  const activeFaults = diagState.activeFaults;
  const hasFaults = activeFaults.length > 0;
  const isArduinoConnected = Boolean(systemState?.arduinoConnected || serialState.isConnected);

  const handleDirectConnect = async () => {
    setIsConnecting(true);
    setConnectMsg(null);
    const res = await webSerial.connect(systemState?.baudRate || 9600);
    setIsConnecting(false);
    if (!res.success) {
      setConnectMsg({
        text: res.message,
        isError: true,
        isIframe: res.isIframe
      });
    } else {
      setConnectMsg({ text: res.message, isError: false });
    }
  };

  const handleOpenInNewTab = () => {
    webSerial.openInNewTab();
  };

  return (
    <div className="space-y-4 mb-6">
      {/* 0. ARDUINO USB CONNECTION ASSISTANT BANNER (Shown when hardware is not yet linked) */}
      {!isArduinoConnected && (
        <div className="relative overflow-hidden rounded-2xl border border-cyan-500/40 bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 p-4 sm:p-5 shadow-xl shadow-cyan-950/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0 shadow-inner">
                <Usb className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 tracking-wider uppercase">
                    USB Hardware Link
                  </span>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Connect Arduino UNO to Web Dashboard
                  </h3>
                </div>
                <p className="text-xs text-slate-300">
                  Plug in your Arduino UNO via USB cable. Close the Arduino IDE Serial Monitor (if open), then click below to link your COM port directly.
                </p>
                {connectMsg && (
                  <div className={`mt-2 p-2.5 rounded-lg text-xs border flex items-start gap-2 ${
                    connectMsg.isError 
                      ? 'bg-amber-950/60 border-amber-600/60 text-amber-200' 
                      : 'bg-emerald-950/60 border-emerald-600/60 text-emerald-200'
                  }`}>
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span>{connectMsg.text}</span>
                      {connectMsg.isIframe && (
                        <div className="mt-1.5">
                          <button
                            onClick={handleOpenInNewTab}
                            className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded text-xs inline-flex items-center gap-1.5 shadow"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Open App in New Tab Now
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap self-start lg:self-center shrink-0">
              <button
                id="alert-banner-direct-connect-btn"
                onClick={handleDirectConnect}
                disabled={isConnecting}
                className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-xs font-black flex items-center gap-2 shadow-lg shadow-cyan-600/25 transition-all cursor-pointer active:scale-95"
              >
                <Usb className={`w-4 h-4 ${isConnecting ? 'animate-spin' : ''}`} />
                <span>{isConnecting ? 'Selecting Port...' : 'Connect Arduino USB'}</span>
              </button>

              <button
                id="alert-banner-open-new-tab-btn"
                onClick={handleOpenInNewTab}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all shadow cursor-pointer"
                title="Open in full standalone tab with 100% native USB Serial access"
              >
                <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                <span>Open in New Tab</span>
              </button>

              {onOpenUsbMonitor && (
                <button
                  onClick={onOpenUsbMonitor}
                  className="px-3 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  <span>USB Console</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 1. SENSOR & HARDWARE FAULT DIAGNOSTIC BANNER (When any sensor fails) */}
      {hasFaults && (
        <div className="relative overflow-hidden rounded-2xl border-2 border-red-500 bg-gradient-to-r from-red-950 via-slate-900 to-red-950/80 p-4 sm:p-5 shadow-2xl shadow-red-950/50 animate-pulse">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-red-600 border border-red-400 flex items-center justify-center text-white shrink-0 shadow-lg">
                <AlertOctagon className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-red-500 text-white tracking-widest uppercase">
                    HARDWARE FAULT
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-white">
                    ⚠️ Fault Detected: {activeFaults[0]?.name}
                  </h3>
                </div>
                <div className="text-xs text-red-200">
                  <strong className="text-white">Why it's not working: </strong>
                  {activeFaults[0]?.rootCause || activeFaults[0]?.errorMessage}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 self-start lg:self-center shrink-0 flex-wrap">
              <button
                id="clear-hardware-fault-btn"
                onClick={() => diagnosticsManager.clearAllFaults()}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all cursor-pointer"
                title="Clear detected fault and reset sensor health status"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Clear Fault</span>
              </button>

              {onNavigateToDiagnostics && (
                <button
                  onClick={onNavigateToDiagnostics}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 shadow transition-all cursor-pointer"
                >
                  <Wrench className="w-4 h-4" />
                  <span>Inspect ({activeFaults.length})</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. FIRE ALERT / NORMAL SAFE BANNER */}
      {isFire ? (
        <div className="relative overflow-hidden rounded-2xl border border-red-500/70 bg-gradient-to-r from-red-950/90 via-red-900/60 to-slate-900 p-4 sm:p-6 shadow-2xl shadow-red-950/40 transition-all duration-300 animate-pulse">
          <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
          
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
            {/* Main Fire Alert Title */}
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-600/80 border border-red-400 flex items-center justify-center text-white shrink-0 shadow-lg shadow-red-600/50">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl sm:text-2xl font-black text-red-100 tracking-wide flex items-center gap-2">
                    <span>🔥</span> FIRE DETECTED
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-red-500 text-white tracking-widest uppercase">
                    CRITICAL ALARM
                  </span>
                </div>
                <p className="text-sm text-red-200 mt-1">
                  Temperature threshold exceeded (≥ 50.0°C). Automatic motor water spraying pump and 2-channel relay have been switched <strong className="text-white">ON</strong>.
                </p>
              </div>
            </div>

            {/* Trigger Detail Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-red-800/60">
              {/* Temp trigger */}
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs ${
                isHighTemp ? 'bg-red-900/60 border-red-500 text-red-200 font-bold' : 'bg-slate-900/60 border-slate-700 text-slate-400'
              }`}>
                <Thermometer className="w-4 h-4 text-red-400 shrink-0" />
                <div>
                  <div className="text-[10px] text-red-300 uppercase">Temperature Sensor</div>
                  <div className="font-mono font-bold text-white">{latestReading?.temperature.toFixed(1)}°C</div>
                </div>
              </div>

              {/* Pump status */}
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs ${
                isPumpActive ? 'bg-blue-950/80 border-blue-400 text-blue-200 font-bold animate-pulse' : 'bg-slate-900/60 border-slate-700 text-slate-400'
              }`}>
                <Droplets className="w-4 h-4 text-blue-400 shrink-0" />
                <div>
                  <div className="text-[10px] text-blue-300 uppercase">Motor Water Pump</div>
                  <div className="font-bold text-white">SPRAYING (ON)</div>
                </div>
              </div>

              {/* Relay status */}
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs ${
                isRelayActive ? 'bg-indigo-950/80 border-indigo-400 text-indigo-200 font-bold' : 'bg-slate-900/60 border-slate-700 text-slate-400'
              }`}>
                <ToggleLeft className="w-4 h-4 text-indigo-400 shrink-0" />
                <div>
                  <div className="text-[10px] text-indigo-300 uppercase">2-Channel Relay</div>
                  <div className="font-bold text-white">ENERGIZED (CLOSED)</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl border border-emerald-600/40 bg-gradient-to-r from-emerald-950/50 via-slate-900/80 to-slate-900 p-4 sm:p-5 shadow-lg shadow-emerald-950/20 transition-all duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-emerald-300 flex items-center gap-1.5">
                    <span>✓</span> SYSTEM SAFE
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wide">
                    Monitoring Active
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  Temperature sensor within safe baseline (&lt; 50.0°C). Motor water pump and relay are in standby (OFF) mode.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              <div className="px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Relay Channel 1: <strong className="text-slate-200">STANDBY</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

