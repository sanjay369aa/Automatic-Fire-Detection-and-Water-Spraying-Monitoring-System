import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  Flame, 
  Thermometer, 
  Droplets, 
  Play, 
  Pause, 
  CheckCircle2, 
  Clock, 
  Radio, 
  Cpu, 
  Zap,
  Wind,
  Usb,
  RefreshCw,
  Power
} from 'lucide-react';
import { storage } from '../services/storage';
import { soundService } from '../services/sound';
import { FireReading, SystemStatusState } from '../types';
import { DiagnosticsPanel } from './DiagnosticsPanel';

interface LiveSimulatorProps {
  latestReading: FireReading | null;
  systemState: SystemStatusState;
}

export const LiveSimulator: React.FC<LiveSimulatorProps> = ({ latestReading, systemState }) => {
  // Simulator state controls
  const [simTemp, setSimTemp] = useState<number>(latestReading?.temperature || 32.5);
  const [simSmoke, setSimSmoke] = useState<boolean>(latestReading?.smoke === 'DETECTED');
  const [simFlame, setSimFlame] = useState<boolean>(latestReading?.flame === 'DETECTED');
  const [simPort, setSimPort] = useState<string>(systemState.arduinoPort || 'COM7');
  const [autoTick, setAutoTick] = useState<boolean>(true);
  const [countdown, setCountdown] = useState<number>(systemState.readingIntervalSec || 10);
  const [manualPumpOverride, setManualPumpOverride] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Sync interval from systemState
  const intervalSec = systemState.readingIntervalSec || 10;

  // Handle countdown timer & auto-reading dispatch
  useEffect(() => {
    if (!autoTick) return;

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          // Trigger automated reading
          dispatchCurrentSimState();
          return intervalSec;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [autoTick, intervalSec, simTemp, simSmoke, simFlame, simPort, manualPumpOverride]);

  const dispatchCurrentSimState = (overrideTemp?: number, overrideSmoke?: boolean, overrideFlame?: boolean) => {
    const tempToUse = overrideTemp !== undefined ? overrideTemp : simTemp;
    const smokeToUse = overrideSmoke !== undefined ? overrideSmoke : simSmoke;
    const flameToUse = overrideFlame !== undefined ? overrideFlame : simFlame;

    const isFire = tempToUse >= 50.0 || smokeToUse || flameToUse;
    const pumpState = isFire || manualPumpOverride ? 'ON' : 'OFF';
    const relayState = isFire || manualPumpOverride ? 'ON' : 'OFF';

    storage.addReading({
      temperature: tempToUse,
      smoke: smokeToUse ? 'DETECTED' : 'NORMAL',
      flame: flameToUse ? 'DETECTED' : 'NOT DETECTED',
      fire: isFire ? 'DETECTED' : 'SAFE',
      pump: pumpState,
      relay: relayState,
      arduino_port: simPort,
      source: systemState.arduinoConnected ? 'arduino' : 'simulator'
    });

    if (isFire) {
      soundService.startFireAlarm();
      soundService.playWaterSpraySound();
      showToast('🔥 High temperature threshold exceeded (≥ 50°C) or fire hazard! Water pump activated.');
    } else {
      soundService.stopFireAlarm();
    }
  };

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleIntervalChange = (newSec: number) => {
    storage.setSystemState({ readingIntervalSec: newSec });
    setCountdown(newSec);
    showToast(`Telemetry interval set to ${newSec >= 60 ? `${newSec / 60} minutes (Production)` : `${newSec} seconds (Testing)`}`);
  };

  const triggerFireScenario = () => {
    setSimTemp(68.5);
    setSimSmoke(true);
    setSimFlame(true);
    dispatchCurrentSimState(68.5, true, true);
  };

  const triggerSafeScenario = () => {
    setSimTemp(28.4);
    setSimSmoke(false);
    setSimFlame(false);
    setManualPumpOverride(false);
    dispatchCurrentSimState(28.4, false, false);
    showToast('✓ System reset to Normal/Safe condition.');
  };

  const toggleConnectionSimulation = () => {
    if (systemState.arduinoConnected) {
      storage.setConnectionState(false, undefined, 'Arduino UNO', {
        comPortFound: false,
        portOpened: false,
        handshakeReceived: false,
        validSensorDataReceived: false
      });
      showToast('🟠 Arduino Disconnected: Dashboard switching to "CONNECTING TO ARDUINO..." (-- values)');
    } else {
      storage.setConnectionState(true, simPort, 'Arduino UNO', {
        comPortFound: true,
        portOpened: true,
        handshakeReceived: true,
        validSensorDataReceived: true
      });
      showToast(`🟢 Arduino Connected on ${simPort}! Handshake verified.`);
    }
  };

  const isCurrentFire = simTemp >= 50.0 || simSmoke || simFlame;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-blue-600 text-white font-semibold text-xs flex items-center justify-between shadow-lg shadow-blue-600/30 animate-bounce">
          <span>{statusMessage}</span>
          <button onClick={() => setStatusMessage(null)} className="text-white/80 hover:text-white font-bold">&times;</button>
        </div>
      )}

      {/* Top Banner: Dual Mode (Physical Arduino vs Simulator) */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Automatic Fire Detection &amp; Water Spraying Simulator
              </h2>
              <p className="text-xs text-slate-300">
                Test COM port auto-detection, LM35 temperature, MQ-2 smoke, Flame IR, and 2-channel relay water pump automation.
              </p>
            </div>
          </div>

          {/* Quick Scenario Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={toggleConnectionSimulation}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
                systemState.arduinoConnected
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>{systemState.arduinoConnected ? 'Simulate Disconnect' : 'Simulate Connect Arduino'}</span>
            </button>
            <button
              onClick={triggerFireScenario}
              className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-red-600/20 transition-all"
            >
              <Flame className="w-4 h-4" />
              <span>Simulate Fire Hazard (≥ 50°C)</span>
            </button>
            <button
              onClick={triggerSafeScenario}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Reset to Safe (&lt; 50°C)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Simulator Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Temperature & Hazard Controls */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              Sensor Inputs
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">Pin A0 / A1 / D2</span>
          </div>

          {/* Temperature Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium flex items-center gap-1.5">
                <Thermometer className="w-4 h-4 text-orange-400" />
                LM35 Temperature
              </span>
              <span className={`font-mono font-bold text-base ${simTemp >= 50.0 ? 'text-red-400' : 'text-slate-200'}`}>
                {simTemp.toFixed(1)} °C
              </span>
            </div>
            <input
              type="range"
              min="15"
              max="95"
              step="0.5"
              value={simTemp}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setSimTemp(val);
                dispatchCurrentSimState(val);
              }}
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>15°C (Cool)</span>
              <span className="text-amber-400 font-bold">50°C (Fire Limit)</span>
              <span>95°C (Extreme)</span>
            </div>
          </div>

          {/* Smoke & Flame Toggles */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => {
                const next = !simSmoke;
                setSimSmoke(next);
                dispatchCurrentSimState(undefined, next);
              }}
              className={`p-3 rounded-xl border text-left transition-all ${
                simSmoke 
                  ? 'bg-amber-950/80 border-amber-500 text-amber-200 shadow-md' 
                  : 'bg-slate-800/60 border-slate-700 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Wind className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase">{simSmoke ? 'DETECTED' : 'NORMAL'}</span>
              </div>
              <div className="text-xs font-bold text-white">MQ-2 Smoke</div>
              <div className="text-[10px] text-slate-400">Pin A1</div>
            </button>

            <button
              onClick={() => {
                const next = !simFlame;
                setSimFlame(next);
                dispatchCurrentSimState(undefined, undefined, next);
              }}
              className={`p-3 rounded-xl border text-left transition-all ${
                simFlame 
                  ? 'bg-red-950/80 border-red-500 text-red-200 shadow-md' 
                  : 'bg-slate-800/60 border-slate-700 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Flame className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase">{simFlame ? 'DETECTED' : 'SAFE'}</span>
              </div>
              <div className="text-xs font-bold text-white">IR Flame</div>
              <div className="text-[10px] text-slate-400">Pin D2</div>
            </button>
          </div>

          {/* Transmit Frame Now button */}
          <button
            onClick={() => dispatchCurrentSimState()}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all"
          >
            <Zap className="w-4 h-4" />
            <span>Transmit Telemetry Packet Now</span>
          </button>
        </div>

        {/* Column 2: COM Port & Connection Settings */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Usb className="w-4 h-4 text-cyan-400" />
              COM Port Auto-Detection
            </h3>
            <span className="text-[11px] text-slate-400">9600 Baud</span>
          </div>

          {/* Port Selector */}
          <div className="space-y-2">
            <label className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
              <Usb className="w-3.5 h-3.5 text-cyan-400" />
              Select Port to Simulate:
            </label>
            <select
              value={simPort}
              onChange={(e) => {
                const p = e.target.value;
                setSimPort(p);
                storage.setSystemState({ arduinoPort: p });
                showToast(`Switched active simulated port to ${p}`);
              }}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
            >
              <option value="COM3">COM3 (USB Serial)</option>
              <option value="COM4">COM4 (USB Serial)</option>
              <option value="COM5">COM5 (USB Serial)</option>
              <option value="COM6">COM6 (USB Serial)</option>
              <option value="COM7">COM7 (Arduino UNO Default)</option>
              <option value="COM8">COM8 (USB Serial)</option>
              <option value="/dev/ttyACM0">/dev/ttyACM0 (Linux)</option>
              <option value="/dev/ttyUSB0">/dev/ttyUSB0 (Linux CH340)</option>
            </select>
          </div>

          {/* Connection Status Box */}
          <div className={`p-4 rounded-xl border space-y-2 ${
            systemState.arduinoConnected 
              ? 'bg-emerald-950/40 border-emerald-500/60' 
              : 'bg-amber-950/40 border-amber-500/60'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Status</span>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                systemState.arduinoConnected ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'
              }`}>
                {systemState.arduinoConnected ? '🟢 CONNECTED' : '🟠 CONNECTING...'}
              </span>
            </div>
            <div className="text-xs text-slate-300 space-y-1 font-mono text-[11px]">
              <div>Device: <strong>{systemState.deviceName || 'Arduino UNO'}</strong></div>
              <div>Port: <strong>{systemState.arduinoConnected ? (systemState.arduinoPort || simPort) : 'Searching COM1..COM32'}</strong></div>
              <div>Baud: <strong>9600</strong></div>
            </div>
          </div>

          {/* Water Pump Manual Override */}
          <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-blue-400" />
              <div>
                <div className="text-xs font-bold text-white">Manual Pump Spray</div>
                <div className="text-[10px] text-slate-400">Relay Ch1 (D7) Override</div>
              </div>
            </div>
            <button
              onClick={() => {
                const n = !manualPumpOverride;
                setManualPumpOverride(n);
                if (n) soundService.playWaterSpraySound();
                dispatchCurrentSimState();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                manualPumpOverride 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {manualPumpOverride ? 'SPRAYING (ON)' : 'STANDBY (OFF)'}
            </button>
          </div>
        </div>

        {/* Column 3: Timing & Interval Configuration */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" />
              Recording Interval
            </h3>
            <span className="text-[11px] text-slate-400">Arduino Timing</span>
          </div>

          {/* Interval Mode Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleIntervalChange(10)}
              className={`p-3 rounded-xl border text-left transition-all ${
                intervalSec === 10
                  ? 'bg-blue-600 border-blue-500 text-white shadow-md'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="text-xs font-bold">10 Seconds</div>
              <div className="text-[10px] opacity-80 mt-0.5">Quick Testing Mode</div>
            </button>
            <button
              onClick={() => handleIntervalChange(600)}
              className={`p-3 rounded-xl border text-left transition-all ${
                intervalSec === 600
                  ? 'bg-blue-600 border-blue-500 text-white shadow-md'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="text-xs font-bold">10 Minutes</div>
              <div className="text-[10px] opacity-80 mt-0.5">Production Mode</div>
            </button>
          </div>

          {/* Live Countdown Clock */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Next Transmission In:</div>
              <div className="text-3xl font-extrabold text-blue-400 font-mono tracking-tight mt-1">
                {countdown} <span className="text-sm font-normal text-slate-400">sec</span>
              </div>
            </div>
            <button
              onClick={() => setAutoTick(!autoTick)}
              className={`p-3 rounded-xl border flex items-center gap-1.5 text-xs font-semibold ${
                autoTick 
                  ? 'bg-slate-800 text-amber-400 border-slate-700 hover:bg-slate-700' 
                  : 'bg-emerald-600 text-white border-emerald-500'
              }`}
            >
              {autoTick ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{autoTick ? 'Pause' : 'Resume'}</span>
            </button>
          </div>

          {/* Telemetry Line Preview */}
          <div className="space-y-1.5">
            <div className="text-xs text-slate-400 font-medium">Telemetry Frame String (Serial 9600):</div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-400 overflow-x-auto">
              TEMP={simTemp.toFixed(2)},SMOKE={simSmoke ? 'YES' : 'NO'},FLAME={simFlame ? 'YES' : 'NO'},FIRE={isCurrentFire ? 'YES' : 'NO'},PUMP={isCurrentFire || manualPumpOverride ? 'ON' : 'OFF'},RELAY={isCurrentFire || manualPumpOverride ? 'ON' : 'OFF'}
            </div>
          </div>
        </div>
      </div>

      {/* Sensor Diagnostics Panel */}
      <DiagnosticsPanel onResolveFault={() => showToast('Sensor circuit verified and calibrated!')} />
    </div>
  );
};
