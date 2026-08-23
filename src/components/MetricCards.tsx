import React, { useState, useEffect } from 'react';
import { 
  Thermometer, 
  AlertTriangle, 
  Droplets, 
  ToggleLeft, 
  Clock, 
  Activity,
  ShieldCheck,
  AlertOctagon,
  Wrench,
  Wind,
  Flame,
  Usb,
  Cpu
} from 'lucide-react';
import { FireReading, SystemStatusState } from '../types';
import { diagnosticsManager, SystemDiagnosticsState } from '../services/diagnostics';

interface MetricCardsProps {
  latestReading: FireReading | null;
  systemState: SystemStatusState;
  onNavigateToDiagnostics?: () => void;
  onOpenUsbMonitor?: () => void;
}

export const MetricCards: React.FC<MetricCardsProps> = ({ 
  latestReading, 
  systemState, 
  onNavigateToDiagnostics,
  onOpenUsbMonitor 
}) => {
  const [diagState, setDiagState] = useState<SystemDiagnosticsState>(diagnosticsManager.getDiagnosticsState());

  useEffect(() => {
    const unsub = diagnosticsManager.subscribe((state) => {
      setDiagState(state);
    });
    return unsub;
  }, []);

  const isConnected = systemState.arduinoConnected && latestReading !== null;

  // Strict values: When disconnected, show '--' (NO FAKE DATA)
  const tempDisplay = isConnected ? latestReading.temperature.toFixed(1) : '--';
  const smokeDisplay = isConnected ? (latestReading.smoke || 'NORMAL') : '--';
  const flameDisplay = isConnected ? (latestReading.flame || 'NOT DETECTED') : '--';
  const fireDisplay = isConnected ? (latestReading.fire === 'DETECTED' ? 'DETECTED' : 'SAFE') : '--';
  const pumpDisplay = isConnected ? latestReading.pump : '--';
  const relayDisplay = isConnected ? latestReading.relay : '--';
  const portDisplay = isConnected ? (systemState.arduinoPort || 'COM7') : 'Searching...';
  const lastReadingTime = isConnected ? latestReading.time : '--:--:--';

  const isFire = isConnected && latestReading.fire === 'DETECTED';
  const isHighTemp = isConnected && latestReading.temperature >= 50.0;
  const isSmokeAlert = isConnected && (latestReading.smoke === 'YES' || latestReading.smoke === 'DETECTED');
  const isFlameAlert = isConnected && (latestReading.flame === 'YES' || latestReading.flame === 'DETECTED');
  const isPumpActive = isConnected && latestReading.pump === 'ON';
  const isRelayActive = isConnected && latestReading.relay === 'ON';

  const tempDiag = diagState.components['temp_sensor'];
  const relayDiag = diagState.components['relay_module'];
  const pumpDiag = diagState.components['water_pump'];

  const isTempFault = tempDiag && (!tempDiag.isWorking || tempDiag.status !== 'OK');
  const isRelayFault = relayDiag && (!relayDiag.isWorking || relayDiag.status !== 'OK');
  const isPumpFault = pumpDiag && (!pumpDiag.isWorking || pumpDiag.status !== 'OK');

  return (
    <div className="space-y-4 mb-6">
      {/* 1. TOP CONNECTION STATUS BAR */}
      <div className={`p-4 rounded-2xl border transition-all duration-300 shadow-md ${
        isConnected
          ? 'bg-slate-900/90 border-emerald-500/50 shadow-emerald-950/20'
          : systemState.connectionStatus === 'connecting'
          ? 'bg-slate-900/90 border-amber-500/50 shadow-amber-950/20'
          : 'bg-slate-900/90 border-slate-800 shadow-slate-950/20'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-3.5 h-3.5 rounded-full ${
              isConnected 
                ? 'bg-emerald-400 animate-pulse shadow-lg shadow-emerald-500/50' 
                : systemState.connectionStatus === 'connecting'
                ? 'bg-amber-400 animate-ping'
                : 'bg-slate-600'
            }`} />
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-black tracking-wide uppercase ${
                  isConnected 
                    ? 'text-emerald-400' 
                    : systemState.connectionStatus === 'connecting'
                    ? 'text-amber-400'
                    : 'text-slate-400'
                }`}>
                  {isConnected 
                    ? '🟢 ARDUINO CONNECTED' 
                    : systemState.connectionStatus === 'connecting'
                    ? '🟠 CONNECTING (AWAITING HANDSHAKE & TELEMETRY)'
                    : '⚪ ARDUINO DISCONNECTED'}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-mono border border-slate-700">
                  {systemState.deviceName || 'Arduino UNO'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {isConnected 
                  ? `Dynamic port bound to ${systemState.arduinoPort || 'COM7'} at 9600 baud. Handshake & telemetry validated.` 
                  : systemState.connectionStatus === 'connecting'
                  ? 'Port opened. Awaiting DEVICE=ARDUINO_UNO handshake verification and first valid data frames...'
                  : 'Automatic COM port detection ready. Plug in Arduino Uno USB cable or start C++ Bridge.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5">
              <Usb className="w-3.5 h-3.5 text-cyan-400" />
              <span>Port:</span>
              <strong className={`font-mono ${isConnected ? 'text-emerald-400' : 'text-amber-400'}`}>
                {portDisplay}
              </strong>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-400" />
              <span>Baud Rate:</span>
              <strong className="font-mono text-white">9600</strong>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Last Data:</span>
              <strong className="font-mono text-slate-200">{lastReadingTime}</strong>
            </div>

            {onOpenUsbMonitor && (
              <button
                onClick={onOpenUsbMonitor}
                className="px-3 py-1.5 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-700/60 text-xs font-semibold flex items-center gap-1 transition-all"
              >
                <Usb className="w-3.5 h-3.5 text-cyan-400" />
                <span>Auto-Detect USB</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. SENSOR METRIC CARDS GRID (Strictly '--' when disconnected) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* 1. TEMPERATURE SENSOR CARD */}
        <div 
          onClick={isTempFault ? onNavigateToDiagnostics : undefined}
          className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 shadow-md ${
            !isConnected
              ? 'bg-slate-900/70 border-slate-800/80 opacity-80'
              : isTempFault
              ? 'bg-red-950/70 border-red-500 shadow-red-950/40 ring-1 ring-red-500 cursor-pointer animate-pulse'
              : isHighTemp
              ? 'bg-red-950/40 border-red-500/80 shadow-red-950/20 animate-pulse'
              : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <Thermometer className={`w-4 h-4 ${!isConnected ? 'text-slate-500' : isHighTemp ? 'text-red-400' : 'text-orange-400'}`} />
              <span>Temperature</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
              !isConnected
                ? 'bg-slate-800 text-slate-400 border border-slate-700'
                : isTempFault
                ? 'bg-red-600 text-white'
                : isHighTemp 
                ? 'bg-red-500/30 text-red-300 border border-red-500/40' 
                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
            }`}>
              {!isConnected ? 'DISCONNECTED' : isHighTemp ? 'CRITICAL' : 'NORMAL'}
            </span>
          </div>

          <div className="flex items-baseline gap-1 my-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-mono">
              {tempDisplay}
            </span>
            {isConnected && <span className="text-lg font-medium text-slate-400">°C</span>}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
            <span>Limit: ≥ 50.0°C</span>
            <span className="text-[11px] font-mono text-slate-400">LM35 (A0)</span>
          </div>
        </div>

        {/* 2. SMOKE SENSOR CARD (MQ-2) */}
        <div className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 shadow-md ${
          !isConnected
            ? 'bg-slate-900/70 border-slate-800/80 opacity-80'
            : isSmokeAlert
            ? 'bg-amber-950/60 border-amber-500 shadow-lg shadow-amber-900/30 animate-pulse'
            : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <Wind className={`w-4 h-4 ${!isConnected ? 'text-slate-500' : isSmokeAlert ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>Smoke (MQ-2)</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
              !isConnected
                ? 'bg-slate-800 text-slate-400 border border-slate-700'
                : isSmokeAlert
                ? 'bg-amber-500 text-white'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
            }`}>
              {smokeDisplay}
            </span>
          </div>

          <div className="my-2">
            <span className={`text-2xl sm:text-3xl font-black tracking-tight ${
              !isConnected ? 'text-slate-500' : isSmokeAlert ? 'text-amber-300' : 'text-emerald-400'
            }`}>
              {smokeDisplay}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
            <span>Gas / Smoke</span>
            <span className="font-semibold text-slate-400">Pin A1</span>
          </div>
        </div>

        {/* 3. FLAME SENSOR CARD (IR Flame) */}
        <div className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 shadow-md ${
          !isConnected
            ? 'bg-slate-900/70 border-slate-800/80 opacity-80'
            : isFlameAlert
            ? 'bg-red-950/60 border-red-500 shadow-lg shadow-red-900/30 animate-pulse'
            : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <Flame className={`w-4 h-4 ${!isConnected ? 'text-slate-500' : isFlameAlert ? 'text-red-400' : 'text-slate-400'}`} />
              <span>Flame (IR)</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
              !isConnected
                ? 'bg-slate-800 text-slate-400 border border-slate-700'
                : isFlameAlert
                ? 'bg-red-600 text-white'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
            }`}>
              {flameDisplay}
            </span>
          </div>

          <div className="my-2">
            <span className={`text-2xl sm:text-3xl font-black tracking-tight ${
              !isConnected ? 'text-slate-500' : isFlameAlert ? 'text-red-300' : 'text-emerald-400'
            }`}>
              {flameDisplay}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
            <span>Opto IR</span>
            <span className="font-semibold text-slate-400">Pin D2</span>
          </div>
        </div>

        {/* 4. FIRE CONDITION */}
        <div className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 shadow-md ${
          !isConnected
            ? 'bg-slate-900/70 border-slate-800/80 opacity-80'
            : isFire
            ? 'bg-red-950/60 border-red-500 shadow-lg shadow-red-900/30 animate-pulse'
            : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className={`w-4 h-4 ${!isConnected ? 'text-slate-500' : isFire ? 'text-red-400' : 'text-emerald-400'}`} />
              <span>Fire Condition</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
              !isConnected
                ? 'bg-slate-800 text-slate-400 border border-slate-700'
                : isFire
                ? 'bg-red-600 text-white shadow-md'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
            }`}>
              {fireDisplay}
            </span>
          </div>

          <div className="my-2">
            <span className={`text-2xl sm:text-3xl font-black tracking-tight ${
              !isConnected ? 'text-slate-500' : isFire ? 'text-red-300' : 'text-emerald-400'
            }`}>
              {fireDisplay}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
            <span>Trigger:</span>
            <span className="font-semibold text-slate-300">
              {isConnected ? (latestReading.temperature >= 50.0 ? 'Temp ≥ 50°C' : 'Baseline Safe') : '--'}
            </span>
          </div>
        </div>

        {/* 5. MOTOR WATER PUMP STATUS */}
        <div 
          onClick={isPumpFault ? onNavigateToDiagnostics : undefined}
          className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 shadow-md ${
            !isConnected
              ? 'bg-slate-900/70 border-slate-800/80 opacity-80'
              : isPumpFault
              ? 'bg-red-950/70 border-red-500 shadow-red-950/40 ring-1 ring-red-500 cursor-pointer animate-pulse'
              : isPumpActive
              ? 'bg-blue-950/60 border-blue-500/80 shadow-lg shadow-blue-900/20 animate-pulse'
              : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <Droplets className={`w-4 h-4 ${!isConnected ? 'text-slate-500' : isPumpFault ? 'text-red-400' : isPumpActive ? 'text-blue-400 animate-bounce' : 'text-slate-400'}`} />
              <span>Motor Pump</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
              !isConnected
                ? 'bg-slate-800 text-slate-400 border border-slate-700'
                : isPumpFault
                ? 'bg-red-600 text-white shadow-md'
                : isPumpActive
                ? 'bg-blue-500 text-white shadow-md shadow-blue-500/40'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}>
              {!isConnected ? '--' : isPumpFault ? 'PUMP FAULT' : isPumpActive ? 'SPRAYING' : 'OFF'}
            </span>
          </div>

          <div className="my-2 flex items-center justify-between">
            <span className={`text-3xl font-extrabold tracking-tight ${
              !isConnected ? 'text-slate-500' : isPumpFault ? 'text-red-300' : isPumpActive ? 'text-blue-300' : 'text-slate-400'
            }`}>
              {pumpDisplay}
            </span>
            {isPumpActive && !isPumpFault && (
              <span className="text-[10px] px-2 py-0.5 rounded-lg bg-blue-900/80 text-blue-200 font-bold border border-blue-600 animate-pulse">
                Spraying
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
            <span>Submersible 5V/12V</span>
            <span className={isPumpActive ? 'text-blue-400 font-semibold' : 'text-slate-500'}>
              Relay Ch1 (D7)
            </span>
          </div>
        </div>

        {/* 6. 2-CHANNEL RELAY MODULE STATUS */}
        <div 
          onClick={isRelayFault ? onNavigateToDiagnostics : undefined}
          className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 shadow-md ${
            !isConnected
              ? 'bg-slate-900/70 border-slate-800/80 opacity-80'
              : isRelayFault
              ? 'bg-red-950/70 border-red-500 shadow-red-950/40 ring-1 ring-red-500 cursor-pointer animate-pulse'
              : isRelayActive
              ? 'bg-indigo-950/50 border-indigo-500/80 shadow-md shadow-indigo-950/20 animate-pulse'
              : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
            <span className="flex items-center gap-1.5">
              <ToggleLeft className={`w-4 h-4 ${!isConnected ? 'text-slate-500' : isRelayFault ? 'text-red-400' : isRelayActive ? 'text-indigo-400' : 'text-slate-400'}`} />
              <span>2-Ch Relay</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
              !isConnected
                ? 'bg-slate-800 text-slate-400 border border-slate-700'
                : isRelayFault
                ? 'bg-red-600 text-white shadow-md'
                : isRelayActive
                ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/40'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}>
              {!isConnected ? '--' : isRelayFault ? 'RELAY FAULT' : isRelayActive ? 'CLOSED (ON)' : 'OPEN (OFF)'}
            </span>
          </div>

          <div className="my-2">
            <span className={`text-3xl font-extrabold tracking-tight ${
              !isConnected ? 'text-slate-500' : isRelayFault ? 'text-red-300' : isRelayActive ? 'text-indigo-300' : 'text-slate-400'
            }`}>
              {relayDisplay}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
            <span>Pins: D7 / D8</span>
            <span className={isRelayActive ? 'text-indigo-300 font-medium' : 'text-slate-500'}>
              Opto-isolated
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
