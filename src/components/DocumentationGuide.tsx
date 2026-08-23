import React, { useState } from 'react';
import { 
  BookOpen, 
  Server, 
  Database, 
  Cpu, 
  Terminal, 
  HardDrive, 
  CheckCircle2, 
  Clock, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileCode,
  Layers,
  ArrowRight
} from 'lucide-react';

interface GuideSection {
  id: number;
  title: string;
  category: string;
  summary: string;
  content: React.ReactNode;
}

export const DocumentationGuide: React.FC = () => {
  const [openSections, setOpenSections] = useState<number[]>([1, 2, 5, 7, 8]);

  const toggleSection = (id: number) => {
    setOpenSections(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const expandAll = () => setOpenSections([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const collapseAll = () => setOpenSections([]);

  const sections: GuideSection[] = [
    {
      id: 1,
      title: '1. How to Install XAMPP',
      category: 'Local Server Setup',
      summary: 'Download and install Apache + MySQL on Windows/macOS/Linux',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p>
            <strong>XAMPP</strong> is an open-source cross-platform web server package that contains Apache HTTP Server, MariaDB/MySQL database, and PHP interpreters.
          </p>
          <ol className="list-decimal list-inside space-y-1.5 pl-2 text-slate-300">
            <li>Download XAMPP from the official website: <code className="bg-slate-950 px-1.5 py-0.5 rounded text-blue-400">https://www.apachefriends.org</code></li>
            <li>Run the installer executable (e.g., <code className="bg-slate-950 px-1.5 py-0.5 rounded text-slate-200">xampp-windows-x64-installer.exe</code>).</li>
            <li>In the component selection window, ensure <strong>Apache</strong>, <strong>MySQL</strong>, <strong>PHP</strong>, and <strong>phpMyAdmin</strong> are checked.</li>
            <li>Install to the default path: <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300">C:\xampp</code>.</li>
            <li>Complete installation and launch the <strong>XAMPP Control Panel</strong>.</li>
          </ol>
        </div>
      )
    },
    {
      id: 2,
      title: '2. How to Create the Database in MySQL',
      category: 'Database Setup',
      summary: 'Create the fire_detection database and fire_readings table via phpMyAdmin or MySQL CLI',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p>Follow these steps to create the database schema and tables:</p>
          <ol className="list-decimal list-inside space-y-1.5 pl-2 text-slate-300">
            <li>Open your browser and navigate to <code className="bg-slate-950 px-1.5 py-0.5 rounded text-blue-400">http://localhost/phpmyadmin/</code>.</li>
            <li>Click on the <strong>Databases</strong> tab or <strong>New</strong> on the left sidebar.</li>
            <li>Enter database name: <strong className="text-white">fire_detection</strong> and choose Collation <code className="bg-slate-950 px-1.5 py-0.5 rounded text-slate-200">utf8mb4_unicode_ci</code>, then click <strong>Create</strong>.</li>
            <li>Click on the <strong>SQL</strong> tab at the top.</li>
            <li>Copy and paste the entire script from <strong className="text-white">database.sql</strong> (or from the <em>Source Code</em> tab in this dashboard) and click <strong>Go</strong>.</li>
          </ol>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-400">
            CREATE DATABASE IF NOT EXISTS `fire_detection`;<br/>
            USE `fire_detection`;<br/>
            CREATE TABLE `fire_readings` (<br/>
            &nbsp;&nbsp;`id` INT AUTO_INCREMENT PRIMARY KEY,<br/>
            &nbsp;&nbsp;`temperature` DECIMAL(5,2) NOT NULL,<br/>
            &nbsp;&nbsp;`fire` ENUM('SAFE', 'DETECTED') NOT NULL,<br/>
            &nbsp;&nbsp;`pump` ENUM('OFF', 'ON') NOT NULL,<br/>
            &nbsp;&nbsp;`relay` ENUM('OFF', 'ON') NOT NULL,<br/>
            &nbsp;&nbsp;`reading_date` DATE NOT NULL,<br/>
            &nbsp;&nbsp;`reading_time` TIME NOT NULL<br/>
            );
          </div>
        </div>
      )
    },
    {
      id: 3,
      title: '3. Where to Put the PHP Project Files',
      category: 'File Structure',
      summary: 'Place all files in C:\\xampp\\htdocs\\fire_system\\',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p>
            In XAMPP, Apache serves files from the <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300">htdocs</code> directory.
          </p>
          <ol className="list-decimal list-inside space-y-1.5 pl-2 text-slate-300">
            <li>Create a new directory named <strong className="text-white">fire_system</strong> inside: <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300">C:\xampp\htdocs\fire_system\</code></li>
            <li>Click <strong>Download Full Project ZIP</strong> from the Source Code tab of this app, and extract it into that directory.</li>
            <li>The final path hierarchy must look like this:
              <pre className="mt-2 p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-300">
{`C:\\xampp\\htdocs\\fire_system\\
├── index.php
├── dashboard.php
├── db.php
├── database.sql
├── api\\
│   ├── save_reading.php
│   ├── get_latest.php
│   └── get_history.php
├── css\\
│   └── style.css
├── js\\
│   └── dashboard.js
├── cpp\\
│   └── serial_reader.cpp
└── arduino\\
    └── fire_detection.ino`}
              </pre>
            </li>
          </ol>
        </div>
      )
    },
    {
      id: 4,
      title: '4. How to Start Apache and MySQL',
      category: 'Server Operation',
      summary: 'Launch the XAMPP Control Panel and start both modules',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <ol className="list-decimal list-inside space-y-1.5 pl-2 text-slate-300">
            <li>Open <strong>XAMPP Control Panel</strong> (as Administrator if required).</li>
            <li>Click the <strong>Start</strong> button next to <strong className="text-emerald-400">Apache</strong>. Its background will turn green with port <code className="bg-slate-950 px-1.5 py-0.5 rounded text-slate-200">80, 443</code>.</li>
            <li>Click the <strong>Start</strong> button next to <strong className="text-emerald-400">MySQL</strong>. Its background will turn green with port <code className="bg-slate-950 px-1.5 py-0.5 rounded text-slate-200">3306</code>.</li>
            <li>Verify by opening <code className="bg-slate-950 px-1.5 py-0.5 rounded text-blue-400">http://localhost/fire_system/dashboard.php</code> in your browser.</li>
          </ol>
        </div>
      )
    },
    {
      id: 5,
      title: '5. How to Upload the Arduino Code',
      category: 'Microcontroller Programming',
      summary: 'Compile and flash fire_detection.ino to Arduino UNO using Arduino IDE',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <ol className="list-decimal list-inside space-y-1.5 pl-2 text-slate-300">
            <li>Download and install <strong>Arduino IDE</strong> (v2.x or v1.8.x) from <code className="bg-slate-950 px-1.5 py-0.5 rounded text-blue-400">https://www.arduino.cc/en/software</code>.</li>
            <li>Connect your <strong>Arduino UNO</strong> to your computer using a standard USB Type-A to Type-B cable.</li>
            <li>Open the Arduino IDE and go to <code className="bg-slate-950 px-1.5 py-0.5 rounded text-slate-200">File &gt; Open</code> and choose <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300">fire_system/arduino/fire_detection.ino</code>.</li>
            <li>In the top toolbar, select Board: <strong>Arduino Uno</strong>.</li>
            <li>Select the correct Port (e.g. <strong>COM3</strong>, <strong>COM4</strong>, or <strong>/dev/ttyACM0</strong>).</li>
            <li>Click the <strong>Upload</strong> arrow button (<kbd className="bg-slate-800 px-1 py-0.5 rounded">Ctrl + U</kbd>).</li>
            <li>Wait until the status says <em>"Done uploading"</em>.</li>
          </ol>
        </div>
      )
    },
    {
      id: 6,
      title: '6. How to Find the Arduino COM Port',
      category: 'Hardware Detection',
      summary: 'Identify the USB serial port in Windows Device Manager or Arduino IDE',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p><strong>On Windows:</strong></p>
          <ol className="list-decimal list-inside space-y-1 pl-2 text-slate-300">
            <li>Press <kbd className="bg-slate-800 px-1 py-0.5 rounded">Win + X</kbd> and select <strong>Device Manager</strong>.</li>
            <li>Expand the <strong>Ports (COM &amp; LPT)</strong> section.</li>
            <li>Look for <strong className="text-white">Arduino Uno (COM3)</strong> or <strong>USB-SERIAL CH340 (COM4)</strong>. Note this number (e.g. <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-400">COM3</code>).</li>
          </ol>
          <p className="mt-2"><strong>On Linux / macOS:</strong></p>
          <p className="pl-2">Run <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300">ls /dev/ttyACM*</code> or <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300">ls /dev/ttyUSB*</code> in terminal.</p>
        </div>
      )
    },
    {
      id: 7,
      title: '7. How to Compile & Run the C++ Serial Reader',
      category: 'Desktop Serial Bridge',
      summary: 'Compile serial_reader.cpp with MinGW/g++ and run continuous background listener',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p>The C++ desktop program continuously listens on the COM port at 9600 baud and dispatches HTTP POST requests to <code className="bg-slate-950 px-1.5 py-0.5 rounded text-blue-400">api/save_reading.php</code>.</p>
          
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-400">
            <span className="text-slate-500">// 1. Navigate to directory:</span><br/>
            cd C:\xampp\htdocs\fire_system\cpp<br/><br/>
            <span className="text-slate-500">// 2. Compile using g++ (MinGW / GCC):</span><br/>
            g++ -std=c++17 serial_reader.cpp -o serial_reader.exe -lwininet<br/><br/>
            <span className="text-slate-500">// 3. Run with your COM Port:</span><br/>
            .\serial_reader.exe \\.\COM3
          </div>

          <p className="text-slate-400 mt-1">
            <strong>Tip:</strong> You can pass the COM port as a command line argument (e.g. <code className="bg-slate-950 px-1.5 py-0.5 rounded text-slate-200">serial_reader.exe \\.\COM4</code>) without re-compiling!
          </p>
        </div>
      )
    },
    {
      id: 8,
      title: '8. How Arduino Data Reaches PHP',
      category: 'Communication Flow',
      summary: 'Telemetry pipeline: Arduino UNO -> USB Serial (9600 baud) -> C++ Serial Bridge -> HTTP POST -> save_reading.php',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p>The 4-stage data pipeline functions as follows:</p>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-blue-300 space-y-1.5">
            <div>1. <strong>Arduino UNO:</strong> Samples LM35/DHT11 temperature sensor every 10s / 10m and writes text string over USB Serial:</div>
            <div className="text-amber-300 pl-4">"TEMP=32.50,FIRE=NO,PUMP=OFF,RELAY=OFF\n"</div>
            <div>2. <strong>C++ Serial Reader:</strong> Reads raw byte stream at 9600 baud, extracts variables, and structures JSON:</div>
            <div className="text-emerald-300 pl-4">{`{"temperature":32.5,"fire":"SAFE","pump":"OFF","relay":"OFF"}`}</div>
            <div>3. <strong>HTTP Request:</strong> C++ sends <code className="text-white">POST http://localhost/fire_system/api/save_reading.php</code></div>
            <div>4. <strong>PHP Engine:</strong> Receives payload, validates data types, and triggers database insertion.</div>
          </div>
        </div>
      )
    },
    {
      id: 9,
      title: '9. How PHP Stores the Data in MySQL',
      category: 'Backend Architecture',
      summary: 'Prepared statement SQL insertion with parameter binding in api/save_reading.php',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p>
            In <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300">api/save_reading.php</code>, PHP uses PDO prepared statements to guarantee security against SQL injection:
          </p>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-400">
            $stmt = $pdo-&gt;prepare("<br/>
            &nbsp;&nbsp;INSERT INTO fire_readings (temperature, fire, pump, relay, reading_date, reading_time)<br/>
            &nbsp;&nbsp;VALUES (:temp, :fire, :pump, :relay, :rdate, :rtime)<br/>
            ");<br/>
            $stmt-&gt;execute([...]);
          </div>
          <p>
            Each insertion automatically captures the current server date and time (<code className="bg-slate-950 px-1.5 py-0.5 rounded text-slate-200">CURDATE(), CURTIME()</code>) and returns an HTTP 201 JSON response with the auto-increment reading ID.
          </p>
        </div>
      )
    },
    {
      id: 10,
      title: '10. How the Dashboard Displays the Data',
      category: 'Frontend Visualization',
      summary: 'AJAX/Fetch API polling every 2s for latest sensor state and Chart.js telemetry rendering',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p>
            The web dashboard utilizes <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300">js/dashboard.js</code>:
          </p>
          <ul className="list-disc list-inside space-y-1 pl-2 text-slate-300">
            <li><strong>Live Telemetry:</strong> Periodically requests <code className="bg-slate-950 px-1.5 py-0.5 rounded text-blue-400">api/get_latest.php</code> every 2 seconds and updates temperature meters, relay status, motor pump state, and fire alert status.</li>
            <li><strong>Charts:</strong> Calls <code className="bg-slate-950 px-1.5 py-0.5 rounded text-blue-400">api/get_history.php</code> to feed Chart.js temperature line graphs and fire event distribution doughnut charts.</li>
            <li><strong>Alert System:</strong> When temperature reaches or exceeds 50°C (<code className="text-red-400">fire === 'DETECTED'</code>), the dashboard switches to an urgent red alert state displaying motor pump spray active mode.</li>
          </ul>
        </div>
      )
    },
    {
      id: 11,
      title: '11. How to Test the System Using Simulated Sensor Readings',
      category: 'Testing & Validation',
      summary: 'Use the Hardware & Simulator tab in this dashboard or simulate HTTP POST via curl/Postman',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p>You can test the entire pipeline even without physical sensors plugged in:</p>
          <ol className="list-decimal list-inside space-y-1.5 pl-2 text-slate-300">
            <li>Navigate to the <strong>Hardware &amp; Simulator</strong> tab on this dashboard.</li>
            <li>Drag the temperature slider above <strong className="text-red-400">50.0°C</strong> or click <strong className="text-red-400">Trigger Fire Hazard</strong>.</li>
            <li>Observe the real-time alert trigger, motor water pump spraying state change, and database record insertion.</li>
            <li>Alternatively, test the PHP API via command line:
              <div className="mt-1.5 p-2.5 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] text-amber-300">
                curl -X POST http://localhost/fire_system/api/save_reading.php \<br/>
                &nbsp;&nbsp;-H "Content-Type: application/json" \<br/>
                &nbsp;&nbsp;-d '&#123;"temperature":68.5,"fire":"DETECTED","pump":"ON","relay":"ON"&#125;'
              </div>
            </li>
          </ol>
        </div>
      )
    },
    {
      id: 12,
      title: '12. How to Change Interval from 10 Seconds to 10 Minutes',
      category: 'Interval Configuration',
      summary: 'Toggle TEST_MODE in Arduino code or switch interval in simulator',
      content: (
        <div className="space-y-2.5 text-xs text-slate-300">
          <p>
            In <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300">arduino/fire_detection.ino</code>, adjust lines 28–34:
          </p>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-400">
            <span className="text-slate-500">// Change TEST_MODE to false for 10-minute production interval</span><br/>
            #define TEST_MODE false<br/><br/>
            #if TEST_MODE<br/>
            &nbsp;&nbsp;const unsigned long RECORDING_INTERVAL = 10000UL; &nbsp;&nbsp;<span className="text-slate-500">// 10 Seconds (Test)</span><br/>
            #else<br/>
            &nbsp;&nbsp;const unsigned long RECORDING_INTERVAL = 600000UL; &nbsp;<span className="text-slate-500">// 10 Minutes (Prod)</span><br/>
            #endif
          </div>
          <p className="text-slate-300">
            In the web simulator, you can toggle between <strong>10 Seconds</strong> and <strong>10 Minutes</strong> with a single click in the <em>Actuators &amp; Timing</em> panel.
          </p>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-emerald-950/40 to-slate-900 border border-slate-800 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                12-Step Complete System & Deployment Guide
              </h2>
              <p className="text-xs text-slate-300">
                Exhaustive instructions for XAMPP, MySQL, Arduino IDE, COM port configuration, C++ compilation, and hardware operation.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={expandAll}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold"
            >
              Expand All
            </button>
            <button
              onClick={collapseAll}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* Accordion List */}
      <div className="space-y-3">
        {sections.map(sec => {
          const isOpen = openSections.includes(sec.id);
          return (
            <div 
              key={sec.id}
              className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                isOpen ? 'bg-slate-900 border-slate-700 shadow-md' : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <button
                onClick={() => toggleSection(sec.id)}
                className="w-full p-4 text-left flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 text-blue-400 font-bold text-xs flex items-center justify-center shrink-0">
                    {sec.id}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">{sec.title}</h3>
                    <p className="text-xs text-slate-400">{sec.summary}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                    {sec.category}
                  </span>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </div>
              </button>

              {isOpen && (
                <div className="p-4 sm:p-5 border-t border-slate-800/80 bg-slate-950/40">
                  {sec.content}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
