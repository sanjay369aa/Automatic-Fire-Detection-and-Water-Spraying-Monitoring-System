import React from 'react';
import { Flame, ShieldCheck, AlertTriangle, Droplets, Thermometer, Wind, Cpu, CheckCircle2 } from 'lucide-react';
import { FireReading, SystemStatusState } from '../types';

interface PrintReportHeaderProps {
  latestReading: FireReading | null;
  systemState: SystemStatusState;
}

export const PrintReportHeader: React.FC<PrintReportHeaderProps> = ({ latestReading, systemState }) => {
  const isFire = latestReading?.fire === 'DETECTED';
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return (
    <div className="hidden print:block mb-6 border-b-2 border-slate-900 pb-4 text-slate-900">
      {/* Top Formal Report Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-base">
              🔥
            </div>
            <div>
              <h1 className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                Automatic Fire Detection & Water Spraying System
              </h1>
              <p className="text-xs text-slate-600 font-medium">
                Official IoT Telemetry & Actuation Monitoring Audit Report
              </p>
            </div>
          </div>
        </div>

        <div className="text-right text-xs">
          <div className="font-bold text-slate-900">SYSTEM AUDIT REPORT</div>
          <div className="text-slate-600 font-mono">Date: {currentDate}</div>
          <div className="text-slate-600 font-mono">Time: {currentTime}</div>
          <div className="text-[10px] text-slate-500 font-mono">Document ID: FDS-RPT-{(latestReading?.id || 1000).toString().padStart(6, '0')}</div>
        </div>
      </div>

      {/* System Status Summary Banner for Print */}
      <div className={`mt-4 p-3 rounded-lg border-2 flex items-center justify-between ${
        isFire 
          ? 'bg-red-50 border-red-600 text-red-900' 
          : 'bg-emerald-50 border-emerald-700 text-emerald-900'
      }`}>
        <div className="flex items-center gap-3">
          <div className="text-2xl">
            {isFire ? '⚠️' : '✅'}
          </div>
          <div>
            <div className="font-extrabold text-sm uppercase tracking-wider">
              System Condition: {isFire ? 'CRITICAL ALARM — FIRE HAZARD DETECTED' : 'NORMAL — SYSTEM SAFE & OPERATIONAL'}
            </div>
            <div className="text-xs">
              {isFire 
                ? 'Automatic motor water spraying pump and relay actuators have been triggered ON.' 
                : 'Temperature sensor within safety baseline (< 50.0°C). Motor pump in standby mode.'}
            </div>
          </div>
        </div>

        <div className="text-right font-mono text-xs font-bold">
          <div>Water Pump: <span className="underline">{latestReading?.pump || 'OFF'}</span></div>
          <div>2-Ch Relay: <span className="underline">{latestReading?.relay || 'OFF'}</span></div>
        </div>
      </div>

      {/* Hardware & Environment Configuration Info */}
      <div className="grid grid-cols-4 gap-2 mt-3 text-[11px] bg-slate-100 p-2.5 rounded border border-slate-300">
        <div>
          <span className="text-slate-500 block">Microcontroller:</span>
          <span className="font-bold text-slate-900">{systemState.arduinoConnected ? 'Arduino UNO (COM)' : 'Arduino UNO (ATmega328P)'}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Sampling Interval:</span>
          <span className="font-bold text-slate-900">{systemState.readingIntervalSec >= 60 ? '10 Minutes (Prod)' : '10 Seconds (Test)'}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Database Storage:</span>
          <span className="font-bold text-slate-900">MySQL (`fire_readings`)</span>
        </div>
        <div>
          <span className="text-slate-500 block">Baud Rate:</span>
          <span className="font-bold text-slate-900">9600 Baud USB Serial</span>
        </div>
      </div>
    </div>
  );
};
