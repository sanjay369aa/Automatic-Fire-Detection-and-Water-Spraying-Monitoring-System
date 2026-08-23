import React, { useState, useMemo } from 'react';
import { 
  Table2, 
  Search, 
  Download, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  RotateCcw,
  Printer,
  Usb
} from 'lucide-react';
import { FireReading } from '../types';
import { storage } from '../services/storage';

interface HistoryTableProps {
  readings: FireReading[];
}

export const HistoryTable: React.FC<HistoryTableProps> = ({ readings }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SAFE' | 'DETECTED'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filtered and sorted readings (Latest first)
  const filteredReadings = useMemo(() => {
    return readings
      .filter(r => {
        // Date filter
        if (dateFilter && r.date !== dateFilter) return false;
        // Status filter
        if (statusFilter !== 'ALL' && r.fire !== statusFilter) return false;
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match = 
            r.id.toString().includes(q) ||
            (r.arduino_port && r.arduino_port.toLowerCase().includes(q)) ||
            (r.smoke && r.smoke.toLowerCase().includes(q)) ||
            (r.flame && r.flame.toLowerCase().includes(q)) ||
            r.temperature.toString().includes(q) ||
            r.fire.toLowerCase().includes(q) ||
            r.pump.toLowerCase().includes(q) ||
            r.time.includes(q) ||
            r.date.includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => b.id - a.id); // Latest readings first
  }, [readings, searchQuery, dateFilter, statusFilter]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredReadings.length / pageSize) || 1;
  const paginatedReadings = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredReadings.slice(start, start + pageSize);
  }, [filteredReadings, currentPage, pageSize]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Date', 'Time', 'Port', 'Temperature_C', 'Smoke', 'Flame', 'Fire_Status', 'Water_Pump', 'Relay_Status'];
    const rows = filteredReadings.map(r => [
      r.date,
      r.time,
      r.arduino_port || 'COM7',
      r.temperature.toFixed(2),
      r.smoke || 'NORMAL',
      r.flame || 'NOT DETECTED',
      r.fire,
      r.pump,
      r.relay
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `fire_readings_telemetry_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear all sensor reading records?')) {
      storage.clearHistory();
    }
  };

  const handleResetSampleData = () => {
    storage.resetSampleData();
  };

  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
      {/* Header & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Table2 className="w-5 h-5 text-blue-400" />
            Sensor Telemetry History Log (`fire_readings`)
          </h2>
          <p className="text-xs text-slate-400">
            Real-time &amp; archived readings received via C++ Serial Reader / WebSerial / PHP MySQL API.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap print:hidden">
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-semibold flex items-center gap-1.5 transition-all"
            title="Print Clean Telemetry Report"
          >
            <Printer className="w-3.5 h-3.5 text-blue-400" />
            <span>Print Report</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleResetSampleData}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
            <span>Reset Demo Records</span>
          </button>
          <button
            onClick={handleClearHistory}
            className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-800/60 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-400" />
            <span>Clear Logs</span>
          </button>
        </div>
      </div>

      {/* Filter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 print:hidden">
        {/* Search input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search logs (port, fire, temp)..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Date Filter */}
        <div className="relative">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Status Filter */}
        <div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'ALL' | 'SAFE' | 'DETECTED');
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Fire Statuses</option>
            <option value="SAFE">SAFE Only</option>
            <option value="DETECTED">FIRE DETECTED Only</option>
          </select>
        </div>

        {/* Page Size */}
        <div>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value={10}>10 rows per page</option>
            <option value={25}>25 rows per page</option>
            <option value={50}>50 rows per page</option>
          </select>
        </div>
      </div>

      {/* Table Content: Date | Time | Port | Temperature | Smoke | Flame | Fire | Pump */}
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Port</th>
              <th className="px-4 py-3">Temperature</th>
              <th className="px-4 py-3">Smoke</th>
              <th className="px-4 py-3">Flame</th>
              <th className="px-4 py-3">Fire</th>
              <th className="px-4 py-3">Pump</th>
              <th className="px-4 py-3">Relay</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-medium">
            {paginatedReadings.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  No sensor reading records match the selected filters.
                </td>
              </tr>
            ) : (
              paginatedReadings.map(row => {
                const isFireRow = row.fire === 'DETECTED';
                const isPumpRow = row.pump === 'ON';
                const isRelayRow = row.relay === 'ON';
                const isSmokeRow = row.smoke === 'DETECTED' || row.smoke === 'YES';
                const isFlameRow = row.flame === 'DETECTED' || row.flame === 'YES';

                return (
                  <tr 
                    key={row.id}
                    className={`hover:bg-slate-800/40 transition-colors ${
                      isFireRow ? 'bg-red-950/20' : ''
                    }`}
                  >
                    <td className="px-4 py-3 text-slate-300 font-mono">{row.date}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{row.time}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-cyan-300">
                        <Usb className="w-3 h-3 text-cyan-400" />
                        {row.arduino_port || 'COM7'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-mono font-bold ${
                        row.temperature >= 50 ? 'text-red-400' : 'text-slate-200'
                      }`}>
                        {row.temperature.toFixed(1)} °C
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-bold ${
                        isSmokeRow ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {row.smoke || 'NORMAL'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-bold ${
                        isFlameRow ? 'bg-red-500/30 text-red-300 border border-red-500/40' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {row.flame || 'NOT DETECTED'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        isFireRow 
                          ? 'bg-red-600 text-white shadow-sm animate-pulse' 
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {isFireRow ? '🔥 DETECTED' : '✓ SAFE'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-bold ${
                        isPumpRow ? 'bg-blue-500/30 text-blue-300 border border-blue-500/40' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {row.pump}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-bold ${
                        isRelayRow ? 'bg-indigo-500/30 text-indigo-300 border border-indigo-500/40' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {row.relay}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-slate-400 print:hidden">
        <div>
          Showing {filteredReadings.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
          {Math.min(currentPage * pageSize, filteredReadings.length)} of {filteredReadings.length} records
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-center">
          <button
            onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 py-1 bg-slate-950 rounded-lg border border-slate-800 font-mono font-bold text-slate-200">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
            disabled={currentPage >= totalPages}
            className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
