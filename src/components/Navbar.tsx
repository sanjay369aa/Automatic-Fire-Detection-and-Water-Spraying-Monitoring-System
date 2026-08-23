import React, { useEffect, useState } from 'react';
import { Flame, Usb, RefreshCw, Clock } from 'lucide-react';
import { storage } from '../services/storage';
import { webSerial } from '../services/webSerial';
import { apiService } from '../services/api';
import { FireReading, SystemStatusState } from '../types';

interface NavbarProps {
  systemState: SystemStatusState;
  latestReading: FireReading | null;
  onRefresh: () => void;
  onOpenUsbMonitor?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ systemState, latestReading, onRefresh, onOpenUsbMonitor }) => {
  const [serialConnecting, setSerialConnecting] = useState(false);
  const [serialState, setSerialState] = useState(() => webSerial.getState());
  const [isAutoRefresh, setIsAutoRefresh] = useState<boolean>(apiService.isAutoRefreshEnabled());
  const [isFetching, setIsFetching] = useState<boolean>(apiService.getIsFetching());

  // Subscribe to API service auto-refresh and fetching status
  useEffect(() => {
    const unsubAuto = apiService.subscribeAutoRefresh((enabled) => {
      setIsAutoRefresh(enabled);
    });
    const unsubFetch = apiService.subscribeFetchStatus((fetching) => {
      setIsFetching(fetching);
    });
    const unsubSerial = webSerial.subscribe((state) => {
      setSerialState(state);
    });
    return () => {
      unsubAuto();
      unsubFetch();
      unsubSerial();
    };
  }, []);

  const handleSerialToggle = async () => {
    if (systemState.arduinoConnected) {
      await webSerial.disconnect();
    } else {
      setSerialConnecting(true);
      const res = await webSerial.connect(systemState.baudRate || 9600);
      setSerialConnecting(false);
      if (!res.success && res.message) {
        alert(res.message);
      }
    }
  };

  const handleToggleAutoRefresh = () => {
    apiService.toggleAutoRefresh();
  };

  const handleManualRefresh = async () => {
    await apiService.fetchLatestData();
    onRefresh();
  };

  const isFire = latestReading?.fire === 'DETECTED';

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30 px-4 lg:px-8 py-3 transition-colors duration-300">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Title / System Brand */}
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg transition-all ${
            isFire ? 'bg-red-600 animate-pulse text-white shadow-red-600/30' : 'bg-gradient-to-br from-amber-500 to-red-600 text-white shadow-orange-500/20'
          }`}>
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Automatic Fire Detection & Water Spraying
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                Arduino UNO &bull; IoT
              </span>
            </div>
            <p className="text-xs text-slate-400">
              C++ Serial Bridge &bull; PHP API &bull; MySQL &bull; 2-Ch Relay &bull; Water Pump
            </p>
          </div>
        </div>

        {/* Right Status Controls */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Automatic Periodic API Refresh Toggle Switch */}
          <div 
            id="auto-refresh-control"
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all ${
              isAutoRefresh
                ? 'bg-emerald-950/40 border-emerald-600/50 text-emerald-200'
                : 'bg-slate-800/80 border-slate-700 text-slate-400'
            }`}
            title={isAutoRefresh ? 'Auto API Refresh: ACTIVE (Fetching latest sensor reading every 2s)' : 'Auto API Refresh: DISABLED (Paused)'}
          >
            <div className="flex items-center gap-1.5 text-xs font-medium select-none">
              <span className={`w-2 h-2 rounded-full transition-all ${isAutoRefresh ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
              <span className="font-semibold text-xs text-slate-200">Auto Refresh</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold transition-all ${
                isAutoRefresh 
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                  : 'bg-slate-900/60 text-slate-400 border border-slate-700'
              }`}>
                {isAutoRefresh ? '2s' : 'OFF'}
              </span>
            </div>

            {/* Toggle Switch Component */}
            <button
              id="header-auto-refresh-toggle"
              type="button"
              role="switch"
              aria-checked={isAutoRefresh}
              aria-label="Toggle automatic periodic API refresh"
              onClick={handleToggleAutoRefresh}
              className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer ${
                isAutoRefresh ? 'bg-emerald-500' : 'bg-slate-700 hover:bg-slate-600'
              }`}
            >
              <span 
                className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ease-in-out ${
                  isAutoRefresh ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Live Interval Indicator */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/70 text-xs text-slate-300 font-medium">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span>Interval:</span>
            <span className="font-semibold text-indigo-300">
              {systemState.readingIntervalSec >= 60 
                ? `${systemState.readingIntervalSec / 60}m (Prod)` 
                : `${systemState.readingIntervalSec}s (Test)`}
            </span>
          </div>

          {/* Real Arduino USB Connection & Auto-Detect Monitor Button */}
          <button
            id="navbar-usb-monitor-btn"
            onClick={onOpenUsbMonitor || handleSerialToggle}
            disabled={serialConnecting}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all border shadow-sm ${
              systemState.arduinoConnected
                ? 'bg-emerald-950/80 border-emerald-600/80 text-emerald-300 hover:bg-emerald-900/80'
                : systemState.connectionStatus === 'connecting' || serialConnecting
                ? 'bg-amber-950/80 border-amber-600/80 text-amber-300 hover:bg-amber-900/80 animate-pulse'
                : 'bg-cyan-950/40 border-cyan-700/60 text-cyan-300 hover:bg-cyan-900/50 hover:text-white'
            }`}
            title={
              systemState.arduinoConnected
                ? `Arduino UNO Connected: ${systemState.arduinoPort || 'USB Serial'}. Handshake & telemetry validated.`
                : systemState.connectionStatus === 'connecting' || serialConnecting
                ? 'Connecting to Arduino UNO: Awaiting DEVICE=ARDUINO_UNO handshake and telemetry frames...'
                : 'Auto-Detect Arduino UNO (USB). Click to open live USB Monitor.'
            }
          >
            <Usb className={`w-3.5 h-3.5 ${
              systemState.arduinoConnected 
                ? 'text-emerald-400' 
                : systemState.connectionStatus === 'connecting' || serialConnecting
                ? 'text-amber-400 animate-spin'
                : 'text-cyan-400'
            }`} />
            <span className="hidden sm:inline">
              {systemState.arduinoConnected 
                ? 'Arduino Connected' 
                : systemState.connectionStatus === 'connecting' || serialConnecting
                  ? 'Connecting...' 
                  : 'Auto-Detect USB'}
            </span>
          </button>

          {/* Manual Refresh Button with active spinning state */}
          <button
            onClick={handleManualRefresh}
            className="p-2 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all text-xs cursor-pointer"
            title="Fetch Latest Reading from API Endpoint"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>
    </header>
  );
};
