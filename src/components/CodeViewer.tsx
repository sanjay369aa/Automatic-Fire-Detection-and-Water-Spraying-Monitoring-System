import React, { useState } from 'react';
import { 
  Code2, 
  Copy, 
  Check, 
  Download, 
  FileCode, 
  FolderTree, 
  FileCheck, 
  Terminal,
  ExternalLink
} from 'lucide-react';
import JSZip from 'jszip';
import { PROJECT_FILES, ProjectFile } from '../data/sourceCode';

export const CodeViewer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<ProjectFile>(PROJECT_FILES[0]);
  const [copied, setCopied] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const rootFolder = zip.folder('fire_system');

      PROJECT_FILES.forEach(file => {
        rootFolder?.file(file.path, file.content);
      });

      // Add a README.md to the zip
      rootFolder?.file('README.md', `# Automatic Fire Detection and Water Spraying Monitoring System

Complete IoT System utilizing Arduino UNO, Temperature Sensor (LM35/DHT11), MQ-2 Smoke Sensor, Flame IR Sensor, 2-Channel Relay Module, and Water Pump.

## Project Structure
- \`db.php\`: Database connection
- \`database.sql\`: MySQL database creation and table schemas
- \`api/save_reading.php\`: Validates and saves sensor telemetry into MySQL
- \`api/get_latest.php\`: Fetches the latest sensor record as JSON
- \`api/get_history.php\`: Fetches historical data with pagination and filters
- \`dashboard.php\` & \`index.php\`: Modern responsive web dashboard
- \`css/style.css\` & \`js/dashboard.js\`: Dashboard UI and real-time Chart.js polling
- \`cpp/serial_reader.cpp\`: Desktop C++ bridge reading USB COM Port @ 9600 baud and posting to PHP API
- \`arduino/fire_detection.ino\`: Complete Arduino C++ sketch for Arduino UNO

## Quick Start
1. Install XAMPP and start Apache & MySQL.
2. Create database \`fire_detection\` in phpMyAdmin and import \`database.sql\`.
3. Copy this \`fire_system\` directory to \`C:\\xampp\\htdocs\\fire_system\`.
4. Open \`http://localhost/fire_system/dashboard.php\` in your web browser.
5. Upload \`arduino/fire_detection.ino\` to your Arduino UNO.
6. Compile and run \`cpp/serial_reader.cpp\` (or use Web Serial inside the browser).
`);

      const content = await zip.generateAsync({ type: 'blob' });
      const downloadUrl = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = 'fire_system_project_complete.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error('ZIP generation failed:', err);
      alert('Failed to generate ZIP archive.');
    } finally {
      setIsZipping(false);
    }
  };

  const categories = ['All', 'PHP Backend', 'Database', 'C++ Bridge', 'Arduino Sketch', 'Frontend Web'];
  const [selectedCat, setSelectedCat] = useState('All');

  const filteredFiles = selectedCat === 'All' 
    ? PROJECT_FILES 
    : PROJECT_FILES.filter(f => f.category === selectedCat);

  return (
    <div className="space-y-6">
      {/* Top Banner with 1-Click ZIP Download */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950/40 to-slate-900 border border-slate-800 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
              <FolderTree className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Source Code Repository & Deployment Hub
              </h2>
              <p className="text-xs text-slate-300">
                Complete, production-ready code files for Arduino C++, C++ Serial Bridge, PHP API, MySQL, and Web Dashboard.
              </p>
            </div>
          </div>

          <button
            onClick={handleDownloadZip}
            disabled={isZipping}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-600/25 transition-all self-start md:self-center"
          >
            <Download className="w-4 h-4" />
            <span>{isZipping ? 'Packaging ZIP Archive...' : 'Download Full Project ZIP (XAMPP Ready)'}</span>
          </button>
        </div>
      </div>

      {/* Code Browser Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: File Explorer List (4 Cols) */}
        <div className="lg:col-span-4 p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-3">
          <div className="text-xs font-bold text-slate-300 flex items-center justify-between border-b border-slate-800 pb-2">
            <span>Project Files ({PROJECT_FILES.length})</span>
            <span className="text-[10px] text-slate-400">fire_system/</span>
          </div>

          {/* Category Tabs */}
          <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all ${
                  selectedCat === cat 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* File list */}
          <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
            {filteredFiles.map(file => {
              const isSelected = selectedFile.path === file.path;
              return (
                <button
                  key={file.path}
                  onClick={() => setSelectedFile(file)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs font-medium flex items-center justify-between gap-2 transition-all border ${
                    isSelected
                      ? 'bg-blue-600/20 text-blue-300 border-blue-500/50 shadow-sm'
                      : 'bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileCode className={`w-4 h-4 shrink-0 ${isSelected ? 'text-blue-400' : 'text-slate-500'}`} />
                    <span className="truncate font-mono">{file.path}</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 shrink-0">
                    {file.category}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Code Viewer Panel (8 Cols) */}
        <div className="lg:col-span-8 p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4 flex flex-col justify-between">
          <div>
            {/* Header info */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white font-mono">{selectedFile.path}</h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-blue-400 border border-slate-700">
                    {selectedFile.language.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{selectedFile.description}</p>
              </div>

              {/* Copy Code button */}
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Code'}</span>
              </button>
            </div>

            {/* Code Box */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 max-h-[460px] overflow-auto font-mono text-xs text-slate-300 leading-relaxed shadow-inner">
              <pre>
                <code>{selectedFile.content}</code>
              </pre>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Encoding: UTF-8 &bull; Standalone executable</span>
            <span>Target directory: <code className="text-slate-300 bg-slate-950 px-1.5 py-0.5 rounded">C:\xampp\htdocs\fire_system\{selectedFile.path}</code></span>
          </div>
        </div>
      </div>
    </div>
  );
};
