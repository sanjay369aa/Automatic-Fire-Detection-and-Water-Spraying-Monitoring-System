import React from 'react';
import { Cpu, Zap, Activity, Droplets, Thermometer } from 'lucide-react';

export const CircuitDiagramView: React.FC = () => {
  const pinTable = [
    { component: 'LM35 / DHT11 Temperature Sensor', vcc: '5V', gnd: 'GND', signal: 'Analog Pin A0', note: 'Linear 10mV/°C (LM35) or Single-bus digital (DHT11)' },
    { component: '2-Channel Relay Module (Ch 1)', vcc: '5V (JD-VCC)', gnd: 'GND', signal: 'Digital Pin D7 (IN1)', note: 'Switches Motor Water Pump power line' },
    { component: '2-Channel Relay Module (Ch 2)', vcc: '5V (JD-VCC)', gnd: 'GND', signal: 'Digital Pin D8 (IN2)', note: 'Auxiliary valve / reserve power line' },
    { component: 'Piezo Alarm Buzzer', vcc: 'Digital Pin D9 (+)', gnd: 'GND (-)', signal: 'PWM / Digital Out', note: 'High temperature emergency siren' },
    { component: 'Green LED Indicator (Safe)', vcc: 'Digital Pin D10 (+)', gnd: 'GND via 220Ω', signal: 'Digital Output', note: 'Normal temperature indicator (< 50°C)' },
    { component: 'Red LED Indicator (Fire)', vcc: 'Digital Pin D11 (+)', gnd: 'GND via 220Ω', signal: 'Digital Output', note: 'Critical high temperature alert (≥ 50°C)' },
    { component: 'Motor Water Pump (5V/12V DC)', vcc: 'External Power (+) via Relay COM->NO', gnd: 'External Power (-)', signal: 'Relay Actuation', note: 'Submersible water spraying pump' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900 border border-slate-800 shadow-lg">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-600/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              Hardware Circuit Wiring &amp; Pinout Blueprint
            </h2>
            <p className="text-xs text-slate-300">
              Wiring diagram for Arduino UNO, temperature sensor, opto-isolated 2-channel relay, motor water pump, and warning indicators.
            </p>
          </div>
        </div>
      </div>

      {/* Visual Block Diagram */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
          <Zap className="w-4 h-4 text-amber-400" />
          System Architectural Block Diagram
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Inputs */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Thermometer className="w-4 h-4" />
              1. Sensor Input
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="font-semibold text-white">LM35 / DHT11 Temperature Sensor</div>
                <div className="text-[11px] text-slate-400 mt-1">Signal: Arduino Analog Pin A0</div>
                <div className="text-[10px] text-emerald-400 mt-1">Real-time thermal monitoring</div>
              </div>
            </div>
          </div>

          {/* Central MCU & Serial */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-indigo-500/40 space-y-3 shadow-lg shadow-indigo-950/20">
            <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="w-4 h-4" />
              2. Processing &amp; Telemetry
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-indigo-950/50 border border-indigo-800/60">
                <div className="font-semibold text-white">Arduino UNO (ATmega328P)</div>
                <div className="text-[11px] text-indigo-300">Temp threshold evaluation (≥ 50°C)</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <div className="font-semibold text-white">USB Serial Port (9600 Baud)</div>
                <div className="text-[11px] text-slate-400">Transmits structured key-value frames</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <div className="font-semibold text-white">C++ Desktop Bridge (COMx)</div>
                <div className="text-[11px] text-slate-400">HTTP POST to PHP MySQL API</div>
              </div>
            </div>
          </div>

          {/* Actuators */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
              <Droplets className="w-4 h-4" />
              3. Actuators &amp; Output
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <div className="font-semibold text-white">2-Channel Relay Module</div>
                <div className="text-[11px] text-slate-400">IN1: Pin D7 | IN2: Pin D8</div>
              </div>
              <div className="p-2.5 rounded-lg bg-blue-950/40 border border-blue-800/60">
                <div className="font-semibold text-blue-300">Motor Water Pump</div>
                <div className="text-[11px] text-blue-200">Triggered via Relay Normally-Open (NO)</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <div className="font-semibold text-white">Buzzer (D9) &amp; Status LEDs (D10/D11)</div>
                <div className="text-[11px] text-slate-400">Visual &amp; audible alarm indicators</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pin Connection Table */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
          <Activity className="w-4 h-4 text-emerald-400" />
          Complete Wiring &amp; Pinout Table
        </h3>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Hardware Component</th>
                <th className="px-4 py-3">VCC / Power</th>
                <th className="px-4 py-3">GND</th>
                <th className="px-4 py-3">Arduino Pin</th>
                <th className="px-4 py-3">Function / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {pinTable.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3 font-semibold text-white">{row.component}</td>
                  <td className="px-4 py-3 font-mono text-emerald-400">{row.vcc}</td>
                  <td className="px-4 py-3 font-mono text-slate-400">{row.gnd}</td>
                  <td className="px-4 py-3 font-mono text-amber-300 font-bold">{row.signal}</td>
                  <td className="px-4 py-3 text-slate-300">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sensor Troubleshooting & Diagnostics Matrix */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
          <Activity className="w-4 h-4 text-red-400" />
          Sensor Troubleshooting &amp; Error Diagnostic Guide
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-950/90 border border-red-900/50 space-y-2">
            <div className="font-bold text-red-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              Temperature Sensor Reading 0°C or Floating
            </div>
            <p className="text-slate-300 leading-relaxed">
              <strong>Why it happens:</strong> Pin A0 wire disconnected or loose jumper on breadboard.
            </p>
            <p className="text-emerald-400 font-mono text-[11px]">
              <strong>Remedy:</strong> Re-seat LM35 center pin connection to Arduino Pin A0. Verify LM35 flat face: Left=+5V, Center=A0, Right=GND.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/90 border border-amber-900/50 space-y-2">
            <div className="font-bold text-amber-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Relay Doesn't Click / Water Pump Inactive
            </div>
            <p className="text-slate-300 leading-relaxed">
              <strong>Why it happens:</strong> Missing JD-VCC jumper on relay or external DC power supply disconnected from COM terminal.
            </p>
            <p className="text-emerald-400 font-mono text-[11px]">
              <strong>Remedy:</strong> Place jumper on JD-VCC-VCC or power JD-VCC with external 5V/1A. Connect external 9V/12V DC power to Relay COM.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/90 border border-blue-900/50 space-y-2">
            <div className="font-bold text-blue-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              Arduino USB COM Port Busy / Connection Error
            </div>
            <p className="text-slate-300 leading-relaxed">
              <strong>Why it happens:</strong> Arduino IDE Serial Monitor is holding exclusive lock on the USB serial COM port.
            </p>
            <p className="text-emerald-400 font-mono text-[11px]">
              <strong>Remedy:</strong> Close the Serial Monitor window in Arduino IDE before clicking "Connect Arduino (USB)" in the dashboard.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/90 border border-purple-900/50 space-y-2">
            <div className="font-bold text-purple-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
              Sudden Jitter or Temperature Spike when Pump Turns On
            </div>
            <p className="text-slate-300 leading-relaxed">
              <strong>Why it happens:</strong> Inductive kickback from the DC water pump motor creating noise on the 5V power bus.
            </p>
            <p className="text-emerald-400 font-mono text-[11px]">
              <strong>Remedy:</strong> Add a 0.1µF (100nF) ceramic capacitor across motor terminals and use separate power supply for the motor.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
