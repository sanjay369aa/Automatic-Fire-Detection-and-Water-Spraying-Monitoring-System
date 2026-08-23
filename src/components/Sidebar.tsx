import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Sliders, 
  Table2, 
  LineChart, 
  Code2, 
  BookOpen, 
  Cpu, 
  Flame, 
  Server, 
  CheckCircle2, 
  AlertOctagon,
  Droplets,
  Wrench,
  AlertTriangle
} from 'lucide-react';
import { ActiveTab, SystemStatusState, FireReading } from '../types';
import { diagnosticsManager, SystemDiagnosticsState } from '../services/diagnostics';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  systemState: SystemStatusState;
  latestReading: FireReading | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  activeTab, 
  setActiveTab, 
  systemState, 
  latestReading 
}) => {
  const [diagState, setDiagState] = useState<SystemDiagnosticsState>(diagnosticsManager.getDiagnosticsState());

  useEffect(() => {
    const unsub = diagnosticsManager.subscribe((state) => {
      setDiagState(state);
    });
    return unsub;
  }, []);

  const isFire = latestReading?.fire === 'DETECTED';
  const isPumpOn = latestReading?.pump === 'ON';
  const hasFaults = diagState.activeFaultCount > 0;

  const navItems: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }>; badge?: string; badgeColor?: string }[] = [
    { id: 'dashboard', label: 'Main Dashboard', icon: LayoutDashboard },
    { 
      id: 'diagnostics', 
      label: 'Sensor Diagnostics & Health', 
      icon: Wrench, 
      badge: hasFaults ? `${diagState.activeFaultCount} FAULT` : '100% OK',
      badgeColor: hasFaults ? 'bg-red-500 text-white animate-pulse' : 'bg-emerald-500/20 text-emerald-300'
    },
    { id: 'simulator', label: 'Hardware & Simulator', icon: Sliders, badge: systemState.arduinoConnected ? 'USB Live' : 'Sim/Live' },
    { id: 'charts', label: 'Analytics & Charts', icon: LineChart },
    { id: 'history', label: 'Sensor Reading Logs', icon: Table2, badge: `${systemState.totalReadings}` },
    { id: 'circuit', label: 'Circuit & Pinout', icon: Cpu },
    { id: 'code', label: 'Source Code & ZIP', icon: Code2 },
    { id: 'guide', label: '12-Step Setup Guide', icon: BookOpen, badge: 'XAMPP' },
  ];

  return (
    <aside className="w-full lg:w-64 bg-slate-900/95 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between shrink-0 select-none">
      <div className="p-4">
        {/* Navigation items */}
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 px-2">
          Navigation
        </div>
        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0 scrollbar-thin">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap lg:whitespace-normal w-full text-left ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    item.badgeColor || (isActive ? 'bg-blue-500/30 text-blue-300' : 'bg-slate-800 text-slate-400 border border-slate-700/60')
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Live Status Overview Box */}
        <div className="hidden lg:block mt-6 pt-5 border-t border-slate-800/80">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 px-1 flex items-center justify-between">
            <span>Hardware Telemetry</span>
            <span className={`w-2 h-2 rounded-full ${isFire ? 'bg-red-500 animate-ping' : 'bg-emerald-500'}`} />
          </div>

          <div className="space-y-2 text-xs">
            {/* Fire Status Indicator */}
            <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
              isFire 
                ? 'bg-red-950/50 border-red-700/60 text-red-300' 
                : 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
            }`}>
              <div className="flex items-center gap-2">
                {isFire ? <AlertOctagon className="w-4 h-4 text-red-400 animate-pulse" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                <span className="font-semibold">Fire Condition</span>
              </div>
              <span className="font-bold uppercase tracking-wide">
                {latestReading?.fire || 'SAFE'}
              </span>
            </div>

            {/* Water Pump Indicator */}
            <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
              isPumpOn 
                ? 'bg-blue-950/60 border-blue-600/70 text-blue-300' 
                : 'bg-slate-800/50 border-slate-700/50 text-slate-400'
            }`}>
              <div className="flex items-center gap-2">
                <Droplets className={`w-4 h-4 ${isPumpOn ? 'text-blue-400 animate-bounce' : 'text-slate-500'}`} />
                <span className="font-medium">Water Pump</span>
              </div>
              <span className={`font-bold ${isPumpOn ? 'text-blue-300' : 'text-slate-400'}`}>
                {latestReading?.pump || 'OFF'}
              </span>
            </div>

            {/* Arduino Serial Status */}
            <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-400 flex items-center justify-between">
              <span className="text-[11px]">Arduino UNO:</span>
              <span className={`font-semibold text-[11px] ${systemState.arduinoConnected ? 'text-emerald-400' : 'text-slate-400'}`}>
                {systemState.arduinoConnected ? 'COM (9600 Bd)' : 'Simulated / Standby'}
              </span>
            </div>

            {/* Database Engine */}
            <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-400 flex items-center justify-between">
              <span className="text-[11px]">Database (MySQL):</span>
              <span className="font-semibold text-emerald-400 text-[11px] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Connected
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800/80 hidden lg:block bg-slate-950/40">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Total Records</span>
          <span className="font-mono font-bold text-slate-200">{systemState.totalReadings}</span>
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
          <span>Fire Alarms</span>
          <span className="font-mono font-bold text-red-400">{systemState.totalFireEvents}</span>
        </div>
      </div>
    </aside>
  );
};
