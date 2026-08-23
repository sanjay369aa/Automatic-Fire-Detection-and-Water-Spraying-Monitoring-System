import React, { useState, useEffect, useCallback } from 'react';
import { 
  Navbar 
} from './components/Navbar';
import { 
  Sidebar 
} from './components/Sidebar';
import { 
  AlertBanner 
} from './components/AlertBanner';
import { 
  MetricCards 
} from './components/MetricCards';
import { 
  LiveSimulator 
} from './components/LiveSimulator';
import { 
  ChartsSection 
} from './components/ChartsSection';
import { 
  HistoryTable 
} from './components/HistoryTable';
import { 
  CodeViewer 
} from './components/CodeViewer';
import { 
  DocumentationGuide 
} from './components/DocumentationGuide';
import { 
  CircuitDiagramView 
} from './components/CircuitDiagramView';
import { 
  DiagnosticsPanel 
} from './components/DiagnosticsPanel';
import { 
  SensorDiagnostics 
} from './components/SensorDiagnostics';
import { 
  ArduinoUSBMonitor 
} from './components/ArduinoUSBMonitor';
import { 
  PrintReportHeader 
} from './components/PrintReportHeader';
import { 
  PrintReportFooter 
} from './components/PrintReportFooter';
import { 
  storage 
} from './services/storage';
import { 
  soundService 
} from './services/sound';
import { 
  ActiveTab, 
  FireReading, 
  SystemStatusState 
} from './types';
import { 
  Flame, 
  Droplets, 
  ShieldCheck, 
  Activity, 
  Cpu, 
  Table2, 
  LineChart, 
  Sliders, 
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Server,
  Usb
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [readings, setReadings] = useState<FireReading[]>(() => storage.getAllReadings());
  const [latestReading, setLatestReading] = useState<FireReading | null>(() => storage.getLatestReading());
  const [systemState, setSystemState] = useState<SystemStatusState>(() => storage.getSystemState());
  const [isUsbModalOpen, setIsUsbModalOpen] = useState<boolean>(false);

  const syncState = useCallback(() => {
    setReadings(storage.getAllReadings());
    setLatestReading(storage.getLatestReading());
    setSystemState(storage.getSystemState());
  }, []);

  useEffect(() => {
    const unsubscribe = storage.subscribe(syncState);
    return () => unsubscribe();
  }, [syncState]);

  // Handle fire alarm audio sound synchronization
  useEffect(() => {
    if (latestReading?.fire === 'DETECTED') {
      soundService.startFireAlarm();
    } else {
      soundService.stopFireAlarm();
    }
  }, [latestReading?.fire]);

  const isFire = latestReading?.fire === 'DETECTED';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Navigation Bar */}
      <Navbar 
        systemState={systemState}
        latestReading={latestReading}
        onRefresh={syncState}
        onOpenUsbMonitor={() => setIsUsbModalOpen(true)}
      />

      {/* Main Layout Body */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Responsive Sidebar */}
        <Sidebar 
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          systemState={systemState}
          latestReading={latestReading}
        />

        {/* Dynamic Viewport Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full print:p-0 print:m-0 print:overflow-visible print:max-w-none">
          {/* Official Printable Report Header (Visible only when printing) */}
          <PrintReportHeader 
            latestReading={latestReading}
            systemState={systemState}
          />

          {/* Main Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Alert Section */}
              <AlertBanner 
                latestReading={latestReading} 
                systemState={systemState}
                onNavigateToDiagnostics={() => setActiveTab('diagnostics')}
                onOpenUsbMonitor={() => setIsUsbModalOpen(true)}
              />

              {/* Real-time Metric Cards */}
              <MetricCards 
                latestReading={latestReading}
                systemState={systemState}
                onNavigateToDiagnostics={() => setActiveTab('diagnostics')}
              />

              {/* Real-Time Sensor Diagnostics Stream Monitor (30s Staleness & Missing Sensor Guard) */}
              <div className="print:hidden">
                <SensorDiagnostics onNavigateToTab={(tab) => setActiveTab(tab as ActiveTab)} />
              </div>

              {/* Live Action Strip & Quick Simulator Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:hidden">
                {/* Left (8 Cols): Temperature Line Graph & Activity Overview */}
                <div className="lg:col-span-8 space-y-6">
                  <ChartsSection 
                    readings={readings}
                    systemState={systemState}
                  />
                </div>

                {/* Right (4 Cols): Quick Hardware Controls & Telemetry Overview */}
                <div className="lg:col-span-4 space-y-6">
                  {/* Quick Control Card */}
                  <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-indigo-400" />
                        Quick Test Controls
                      </h3>
                      <button 
                        onClick={() => setActiveTab('simulator')}
                        className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
                      >
                        Full Controls <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        onClick={() => {
                          storage.addReading({
                            temperature: 68.4,
                            fire: 'DETECTED',
                            pump: 'ON',
                            relay: 'ON',
                            source: 'simulator'
                          });
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-red-600/90 hover:bg-red-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-red-600/20 transition-all"
                      >
                        <Flame className="w-4 h-4" />
                        <span>Trigger High Temp (68°C) &amp; Water Spray</span>
                      </button>

                      <button
                        onClick={() => {
                          storage.addReading({
                            temperature: 28.5,
                            fire: 'SAFE',
                            pump: 'OFF',
                            relay: 'OFF',
                            source: 'simulator'
                          });
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Reset to Safe Condition (28.5°C)</span>
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 space-y-1.5">
                      <div className="flex items-center justify-between text-slate-300">
                        <span>Arduino UNO:</span>
                        <span className="font-semibold text-emerald-400">
                          {systemState.arduinoConnected ? 'Connected (USB COM)' : 'Standby / Simulated'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-300">
                        <span>Recording Interval:</span>
                        <span className="font-mono text-indigo-400 font-bold">
                          {systemState.readingIntervalSec >= 60 ? '10 Minutes' : '10 Seconds'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-300">
                        <span>MySQL API:</span>
                        <span className="font-semibold text-emerald-400">Online (`fire_readings`)</span>
                      </div>
                    </div>
                  </div>

                  {/* Architecture Summary Box */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950/40 border border-slate-800 shadow-md space-y-3">
                    <div className="text-xs font-bold text-slate-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Cpu className="w-4 h-4 text-blue-400" />
                        IoT Communication Pipeline
                      </span>
                      <span className="text-[10px] text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
                        Section 7 &amp; 8
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-300 space-y-2">
                      <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                        <strong>1. Arduino UNO:</strong> Reads LM35/DHT11 temperature sensor &bull; writes serial frame at 9600 baud.
                      </div>
                      <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                        <strong>2. C++ Serial Reader:</strong> Reads USB COM &bull; dispatches HTTP POST payload.
                      </div>
                      <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                        <strong>3. PHP &amp; MySQL:</strong> Validates input &bull; executes prepared statement insertion.
                      </div>
                    </div>

                    <button
                      onClick={() => setActiveTab('guide')}
                      className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all mt-2"
                    >
                      <span>View Deployment Guide</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Logs Table Preview */}
              <div className="pt-2">
                <HistoryTable readings={readings} />
              </div>
            </div>
          )}

          {/* Diagnostics & Hardware Health Tab */}
          {activeTab === 'diagnostics' && (
            <div className="print:hidden">
              <DiagnosticsPanel />
            </div>
          )}

          {/* Simulator & Hardware Tab */}
          {activeTab === 'simulator' && (
            <div className="print:hidden">
              <LiveSimulator 
                latestReading={latestReading}
                systemState={systemState}
              />
            </div>
          )}

          {/* Analytics & Charts Tab */}
          {activeTab === 'charts' && (
            <ChartsSection 
              readings={readings}
              systemState={systemState}
            />
          )}

          {/* Sensor History Table Tab */}
          {activeTab === 'history' && (
            <HistoryTable readings={readings} />
          )}

          {/* Circuit Wiring & Pinout Tab */}
          {activeTab === 'circuit' && (
            <CircuitDiagramView />
          )}

          {/* Source Code & ZIP Hub Tab */}
          {activeTab === 'code' && (
            <div className="print:hidden">
              <CodeViewer />
            </div>
          )}

          {/* 12-Step Setup & Deployment Guide Tab */}
          {activeTab === 'guide' && (
            <div className="print:hidden">
              <DocumentationGuide />
            </div>
          )}

          {/* Official Printable Report Footer (Sign-off & Certification) */}
          <PrintReportFooter />
        </main>
      </div>

      {/* Real-time Arduino Uno USB Auto-Detect & Serial Monitor Modal */}
      <ArduinoUSBMonitor 
        isOpen={isUsbModalOpen} 
        onClose={() => setIsUsbModalOpen(false)} 
      />
    </div>
  );
}
