import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { Thermometer, Flame, Droplets, Activity, PieChart as PieIcon, LineChart as ChartLineIcon } from 'lucide-react';
import { FireReading, SystemStatusState } from '../types';

interface ChartsSectionProps {
  readings: FireReading[];
  systemState: SystemStatusState;
}

export const ChartsSection: React.FC<ChartsSectionProps> = ({ readings, systemState }) => {
  // Chronological readings (newest last for continuous timeline)
  const chartData = useMemo(() => {
    const sorted = [...readings].sort((a, b) => a.id - b.id);
    // Take last 20 points for clear line visualization
    return sorted.slice(-20).map(r => ({
      id: r.id,
      time: r.time,
      date: r.date,
      temperature: r.temperature,
      isFire: r.fire === 'DETECTED' ? 1 : 0,
      isPump: r.pump === 'ON' ? 1 : 0,
      fireStatus: r.fire
    }));
  }, [readings]);

  // Aggregate statistics for pie chart and summary
  const stats = useMemo(() => {
    const total = readings.length;
    const fireEvents = readings.filter(r => r.fire === 'DETECTED').length;
    const safeCount = Math.max(0, total - fireEvents);
    const pumpActs = readings.filter(r => r.pump === 'ON').length;
    const maxTemp = readings.length > 0 ? Math.max(...readings.map(r => r.temperature)) : 0;
    const minTemp = readings.length > 0 ? Math.min(...readings.map(r => r.temperature)) : 0;
    const avgTemp = readings.length > 0 ? (readings.reduce((sum, r) => sum + r.temperature, 0) / total) : 0;

    return {
      total,
      fireEvents,
      safeCount,
      pumpActs,
      maxTemp,
      minTemp,
      avgTemp,
      pieData: [
        { name: 'Safe Readings', value: safeCount || 1, color: '#10b981' },
        { name: 'Fire Detected', value: fireEvents, color: '#ef4444' },
        { name: 'Pump Spray Active', value: pumpActs, color: '#3b82f6' }
      ]
    };
  }, [readings]);

  return (
    <div className="space-y-6">
      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-semibold mb-1">Max Recorded Temp</div>
          <div className="text-2xl font-extrabold text-orange-400 font-mono">
            {stats.maxTemp.toFixed(1)} <span className="text-xs text-slate-400">°C</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-semibold mb-1">Average Temp</div>
          <div className="text-2xl font-extrabold text-slate-200 font-mono">
            {stats.avgTemp.toFixed(1)} <span className="text-xs text-slate-400">°C</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-semibold mb-1">Total Fire Hazards</div>
          <div className="text-2xl font-extrabold text-red-400 font-mono">
            {stats.fireEvents} <span className="text-xs text-slate-400">incidents</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-semibold mb-1">Pump Spray Activations</div>
          <div className="text-2xl font-extrabold text-blue-400 font-mono">
            {stats.pumpActs} <span className="text-xs text-slate-400">cycles</span>
          </div>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Temperature Timeline Line Chart (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Thermometer className="w-4 h-4 text-orange-400" />
                Temperature Telemetry Trend (°C)
              </h3>
              <p className="text-xs text-slate-400">Continuous readings plotted against time</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-orange-400">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-400"></span> Sensor Temp
              </span>
              <span className="flex items-center gap-1.5 text-red-400 font-medium">
                <span className="w-2.5 h-0.5 bg-red-400"></span> 50°C Fire Limit
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[15, 85]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                  formatter={(value: unknown) => {
                    const num = typeof value === 'number' ? value : Number(value);
                    return [`${num.toFixed(1)} °C`, 'Temperature'];
                  }}
                  labelFormatter={(label) => `Time: ${label}`}
                />
                <ReferenceLine y={50} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Fire Threshold (50°C)', fill: '#ef4444', fontSize: 10, position: 'top' }} />
                <Area type="monotone" dataKey="temperature" stroke="#f97316" strokeWidth={2.5} fillOpacity={1} fill="url(#tempGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Status & Event Distribution Pie */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4 flex flex-col justify-between">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-emerald-400" />
              Event Breakdown & Safety Ratio
            </h3>
            <p className="text-xs text-slate-400">Total fire detections vs safe readings</p>
          </div>

          <div className="h-60 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center">
            <div>
              <div className="text-[10px] text-emerald-400 uppercase font-semibold">Safe</div>
              <div className="text-sm font-bold text-white font-mono">{stats.safeCount}</div>
            </div>
            <div>
              <div className="text-[10px] text-red-400 uppercase font-semibold">Fire</div>
              <div className="text-sm font-bold text-red-400 font-mono">{stats.fireEvents}</div>
            </div>
            <div>
              <div className="text-[10px] text-blue-400 uppercase font-semibold">Pump Spray</div>
              <div className="text-sm font-bold text-blue-400 font-mono">{stats.pumpActs}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Water Pump & Actuator Timeline */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Droplets className="w-4 h-4 text-blue-400" />
              Water Pump Spraying Activity Timeline
            </h3>
            <p className="text-xs text-slate-400">Real-time state switches (1 = Spraying ON, 0 = Standby OFF)</p>
          </div>
          <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
            Relay Actuation State
          </span>
        </div>

        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
              <YAxis domain={[0, 1]} ticks={[0, 1]} stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px'
                }}
                formatter={(value: unknown) => {
                  const val = typeof value === 'number' ? value : Number(value);
                  return [val === 1 ? 'ACTIVE (SPRAYING)' : 'STANDBY (OFF)', 'Pump State'];
                }}
              />
              <Bar dataKey="isPump" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
