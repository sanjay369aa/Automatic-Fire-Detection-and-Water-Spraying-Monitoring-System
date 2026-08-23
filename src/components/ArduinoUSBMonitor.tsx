import React, { useState, useEffect, useRef } from 'react';
import { 
  Usb, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Terminal, 
  Send, 
  Cpu, 
  Radio, 
  Zap, 
  Activity, 
  Copy, 
  Check, 
  RefreshCw, 
  Play, 
  Layers, 
  Info,
  HelpCircle,
  Power,
  ExternalLink,
  Search,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { webSerial, AutoDetectState, RawSerialPacket, HandshakeStatus } from '../services/webSerial';
import { storage } from '../services/storage';
import { PROJECT_FILES } from '../data/sourceCode';
import { SystemStatusState } from '../types';

interface ArduinoUSBMonitorProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ArduinoUSBMonitor: React.FC<ArduinoUSBMonitorProps> = ({ isOpen, onClose }) => {
  const [serialState, setSerialState] = useState<AutoDetectState>(() => webSerial.getState());
  const [systemState, setSystemState] = useState<SystemStatusState>(() => storage.getSystemState());
  const [packets, setPackets] = useState<RawSerialPacket[]>(() => webSerial.getRecentPackets());
  const [inputCmd, setInputCmd] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [isProbing, setIsProbing] = useState(false);
  const [baudRate, setBaudRate] = useState<number>(9600);
  const [activeTab, setActiveTab] = useState<'terminal' | 'pinout' | 'code' | 'troubleshoot'>('terminal');
  const [copiedCode, setCopiedCode] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean; isIframe?: boolean } | null>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const arduinoInoFile = PROJECT_FILES.find(f => f.path.includes('.ino'))?.content || '';

  useEffect(() => {
    const unsubState = webSerial.subscribe((state) => {
      setSerialState(state);
    });

    const unsubStorage = storage.subscribe(() => {
      setSystemState(storage.getSystemState());
    });

    const unsubPacket = webSerial.subscribePackets((packet) => {
      setPackets(prev => [packet, ...prev.slice(0, 99)]);
    });

    return () => {
      unsubState();
      unsubStorage();
      unsubPacket();
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'terminal') {
      terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [packets, activeTab]);

  if (!isOpen) return null;

  const handleConnectClick = async () => {
    setIsConnecting(true);
    setFeedback(null);
    const res = await webSerial.connect(baudRate);
    setIsConnecting(false);
    if (!res.success) {
      setFeedback({
        text: res.message,
        isError: true,
        isIframe: res.isIframe
      });
    } else {
      setFeedback({
        text: res.message,
        isError: false
      });
    }
  };

  const handleProbeHandshake = async () => {
    setIsProbing(true);
    setFeedback(null);
    await webSerial.probeHandshake();
    setTimeout(() => setIsProbing(false), 800);
  };

  const handleDisconnectClick = async () => {
    setFeedback(null);
    await webSerial.disconnect();
  };

  const handleOpenInNewTab = () => {
    webSerial.openInNewTab();
  };

  const handleSendCommand = async (cmdToSend?: string) => {
    const cmd = (cmdToSend || inputCmd).trim();
    if (!cmd) return;
    await webSerial.sendCommand(cmd);
    if (!cmdToSend) setInputCmd('');
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(arduinoInoFile);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Derive current real-time handshake step
  const currentHandshakeStatus: HandshakeStatus = isConnecting 
    ? 'SEARCHING_PORTS'
    : isProbing
    ? 'ATTEMPTING_HANDSHAKE'
    : serialState.handshakeStatus;

  return (
    <div 
      id="arduino-usb-monitor-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div 
        className="w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-inner ${
              systemState.arduinoConnected || serialState.isConnected 
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' 
                : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE' || currentHandshakeStatus === 'SEARCHING_PORTS'
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                : 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400'
            }`}>
              <Usb className={`w-6 h-6 ${systemState.arduinoConnected ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold text-white">Arduino UNO USB Auto-Detect &amp; Monitor</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border uppercase ${
                  systemState.arduinoConnected || serialState.isConnected
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                    : currentHandshakeStatus === 'SEARCHING_PORTS'
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 animate-pulse'
                    : currentHandshakeStatus === 'VALIDATION_FAILED'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  {systemState.arduinoConnected || serialState.isConnected 
                    ? 'Connected & Streaming' 
                    : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE'
                    ? 'Attempting Handshake'
                    : currentHandshakeStatus === 'SEARCHING_PORTS'
                    ? 'Searching Ports'
                    : currentHandshakeStatus === 'VALIDATION_FAILED'
                    ? 'Validation Failed'
                    : 'Waiting for USB Plug-In'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Automatic USB discovery, 4-stage handshake protocol validation, and real-time telemetry streaming for Arduino UNO.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real-time Visual Handshake Indicator Banner */}
        <div className={`p-4 border-b transition-colors ${
          systemState.arduinoConnected || serialState.isConnected
            ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-200'
            : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE'
            ? 'bg-amber-950/40 border-amber-800/50 text-amber-200'
            : currentHandshakeStatus === 'SEARCHING_PORTS'
            ? 'bg-cyan-950/40 border-cyan-800/50 text-cyan-200'
            : currentHandshakeStatus === 'VALIDATION_FAILED'
            ? 'bg-rose-950/40 border-rose-800/50 text-rose-200'
            : 'bg-slate-900/90 border-slate-800 text-slate-300'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                systemState.arduinoConnected || serialState.isConnected
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                  : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE'
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-400 animate-spin'
                  : currentHandshakeStatus === 'SEARCHING_PORTS'
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400 animate-pulse'
                  : currentHandshakeStatus === 'VALIDATION_FAILED'
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}>
                {systemState.arduinoConnected || serialState.isConnected ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE' ? (
                  <RefreshCw className="w-5 h-5" />
                ) : currentHandshakeStatus === 'SEARCHING_PORTS' ? (
                  <Search className="w-5 h-5" />
                ) : currentHandshakeStatus === 'VALIDATION_FAILED' ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Radio className="w-5 h-5" />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Communication Sequence:</span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-extrabold uppercase ${
                    systemState.arduinoConnected || serialState.isConnected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                      : currentHandshakeStatus === 'SEARCHING_PORTS'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 animate-pulse'
                      : currentHandshakeStatus === 'VALIDATION_FAILED'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}>
                    {systemState.arduinoConnected || serialState.isConnected
                      ? '● CONNECTED (HANDSHAKE & SENSOR FRAMES VALIDATED)'
                      : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE'
                      ? '● ATTEMPTING HANDSHAKE'
                      : currentHandshakeStatus === 'SEARCHING_PORTS'
                      ? '● SEARCHING PORTS'
                      : currentHandshakeStatus === 'VALIDATION_FAILED'
                      ? '● VALIDATION FAILED'
                      : '○ IDLE / READY TO DETECT'}
                  </span>
                </div>
                <p className="text-xs mt-1 text-slate-300 leading-relaxed font-sans">
                  {currentHandshakeStatus === 'SEARCHING_PORTS'
                    ? 'Scanning available COM ports (COM1..COM32) and requesting USB hardware access for Arduino Uno...'
                    : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE'
                    ? `Serial channel open @ ${baudRate} Baud. Actively probing line & awaiting 'DEVICE=ARDUINO_UNO' handshake...`
                    : currentHandshakeStatus === 'VALIDATION_FAILED'
                    ? serialState.handshakeMessage || 'Handshake failed or timed out without receiving valid Arduino UNO signature.'
                    : systemState.arduinoConnected || serialState.isConnected
                    ? `Hardware signature verified ('DEVICE=ARDUINO_UNO') on ${systemState.arduinoPort || 'COM7'} @ ${baudRate} Baud. Real-time telemetry synchronized.`
                    : 'System is ready. Plug in your Arduino Uno USB cable, or click "Probe Handshake" below.'}
                </p>
              </div>
            </div>

            {/* Handshake Quick Action Buttons */}
            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              {currentHandshakeStatus === 'VALIDATION_FAILED' ? (
                <button
                  onClick={handleConnectClick}
                  disabled={isConnecting}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow transition-all cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isConnecting ? 'animate-spin' : ''}`} />
                  Retry Handshake
                </button>
              ) : (
                <button
                  onClick={handleProbeHandshake}
                  disabled={isProbing || isConnecting}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                    isProbing
                      ? 'bg-amber-600 text-slate-950 border-amber-500 animate-pulse'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                  title="Transmit handshake verification ping across serial channel"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isProbing ? 'animate-spin' : 'text-cyan-400'}`} />
                  {isProbing ? 'Probing...' : 'Probe Handshake'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 4-Stage Connection & Handshake Timeline */}
        <div className="px-5 py-2.5 bg-slate-900 border-b border-slate-800 text-xs">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              4-Phase Handshake &amp; Telemetry Pipeline:
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              Baud: {baudRate} | 8-N-1 | 5V TTL
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* Step 1: Searching Ports / COM Port Found */}
            <div className={`p-2 rounded-lg border flex items-center gap-2 ${
              systemState.validation?.comPortFound
                ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300'
                : currentHandshakeStatus === 'SEARCHING_PORTS'
                ? 'bg-cyan-950/40 border-cyan-600/50 text-cyan-300 animate-pulse'
                : currentHandshakeStatus === 'VALIDATION_FAILED' && !systemState.validation?.comPortFound
                ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-500'
            }`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                systemState.validation?.comPortFound 
                  ? 'bg-emerald-400' 
                  : currentHandshakeStatus === 'SEARCHING_PORTS'
                  ? 'bg-cyan-400 animate-ping'
                  : currentHandshakeStatus === 'VALIDATION_FAILED' && !systemState.validation?.comPortFound
                  ? 'bg-rose-500'
                  : 'bg-slate-600'
              }`} />
              <div className="truncate">
                <div className="font-bold text-[11px]">
                  {currentHandshakeStatus === 'SEARCHING_PORTS' && !systemState.validation?.comPortFound 
                    ? '1. Searching Ports...' 
                    : '1. COM Port Found'}
                </div>
                <div className="text-[10px] text-slate-400 font-mono truncate">{systemState.arduinoPort || (currentHandshakeStatus === 'SEARCHING_PORTS' ? 'Scanning...' : 'Waiting...')}</div>
              </div>
            </div>

            {/* Step 2: Port Opened */}
            <div className={`p-2 rounded-lg border flex items-center gap-2 ${
              systemState.validation?.portOpened
                ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300'
                : currentHandshakeStatus === 'SEARCHING_PORTS'
                ? 'bg-slate-950/60 border-slate-800 text-slate-500'
                : currentHandshakeStatus === 'VALIDATION_FAILED' && !systemState.validation?.portOpened
                ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-500'
            }`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                systemState.validation?.portOpened ? 'bg-emerald-400' : 'bg-slate-600'
              }`} />
              <div className="truncate">
                <div className="font-bold text-[11px]">2. Port Opened</div>
                <div className="text-[10px] text-slate-400 font-mono">@{baudRate} Baud</div>
              </div>
            </div>

            {/* Step 3: Attempting Handshake / DEVICE=ARDUINO_UNO */}
            <div className={`p-2 rounded-lg border flex items-center gap-2 ${
              systemState.validation?.handshakeReceived || currentHandshakeStatus === 'HANDSHAKE_VALIDATED' || currentHandshakeStatus === 'CONNECTED'
                ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300'
                : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE' || (systemState.validation?.portOpened && !systemState.validation?.handshakeReceived)
                ? 'bg-amber-950/40 border-amber-600/50 text-amber-300 animate-pulse'
                : currentHandshakeStatus === 'VALIDATION_FAILED'
                ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-500'
            }`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                systemState.validation?.handshakeReceived || currentHandshakeStatus === 'HANDSHAKE_VALIDATED' || currentHandshakeStatus === 'CONNECTED'
                  ? 'bg-emerald-400' 
                  : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE' || (systemState.validation?.portOpened && !systemState.validation?.handshakeReceived)
                  ? 'bg-amber-400 animate-ping' 
                  : currentHandshakeStatus === 'VALIDATION_FAILED'
                  ? 'bg-rose-500'
                  : 'bg-slate-600'
              }`} />
              <div className="truncate">
                <div className="font-bold text-[11px]">
                  {currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE' 
                    ? '3. Attempting Handshake' 
                    : '3. Handshake Verified'}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">DEVICE=ARDUINO_UNO</div>
              </div>
            </div>

            {/* Step 4: Valid Sensor Data Frames */}
            <div className={`p-2 rounded-lg border flex items-center gap-2 ${
              systemState.validation?.validSensorDataReceived || currentHandshakeStatus === 'CONNECTED'
                ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300'
                : systemState.validation?.handshakeReceived
                ? 'bg-amber-950/40 border-amber-600/50 text-amber-300 animate-pulse'
                : 'bg-slate-950/60 border-slate-800 text-slate-500'
            }`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                systemState.validation?.validSensorDataReceived || currentHandshakeStatus === 'CONNECTED'
                  ? 'bg-emerald-400' 
                  : systemState.validation?.handshakeReceived 
                  ? 'bg-amber-400 animate-ping' 
                  : 'bg-slate-600'
              }`} />
              <div className="truncate">
                <div className="font-bold text-[11px]">4. Telemetry Frames</div>
                <div className="text-[10px] font-mono text-slate-400 truncate">TEMP=... &gt; 0.0°C</div>
              </div>
            </div>
          </div>
        </div>

        {/* Live USB Status Bar */}
        <div className="px-5 py-3.5 bg-slate-950/70 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">USB Status:</span>
              <span className={`font-mono font-bold flex items-center gap-1.5 ${
                systemState.arduinoConnected || serialState.isConnected ? 'text-emerald-400' : 'text-amber-400'
              }`}>
                <span className={`w-2 h-2 rounded-full ${
                  systemState.arduinoConnected || serialState.isConnected ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'
                }`} />
                {systemState.arduinoConnected || serialState.isConnected 
                  ? (serialState.portInfo?.deviceName || systemState.arduinoPort || 'Arduino UNO Connected') 
                  : currentHandshakeStatus === 'SEARCHING_PORTS'
                  ? 'Searching COM Ports...'
                  : currentHandshakeStatus === 'ATTEMPTING_HANDSHAKE'
                  ? 'Attempting Handshake...'
                  : 'Listening for USB insertion...'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">Baud Rate:</span>
              <select
                value={baudRate}
                onChange={(e) => setBaudRate(Number(e.target.value))}
                disabled={serialState.isConnected}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              >
                <option value={9600}>9600 Baud (Standard)</option>
                <option value={115200}>115200 Baud</option>
                <option value={57600}>57600 Baud</option>
                <option value={19200}>19200 Baud</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">Packets Received:</span>
              <span className="font-mono font-bold text-cyan-400">{serialState.packetCount}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Auto-Detect Toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800 text-slate-300 hover:text-white">
              <input
                type="checkbox"
                checked={serialState.isAutoDetectEnabled}
                onChange={(e) => webSerial.setAutoDetectEnabled(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0 w-3.5 h-3.5"
              />
              <span className="text-xs font-semibold">Auto-Connect on USB Insert</span>
            </label>

            {systemState.arduinoConnected || serialState.isConnected ? (
              <button
                onClick={handleDisconnectClick}
                className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900 border border-red-700/60 text-red-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" />
                Disconnect
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleConnectClick}
                  disabled={isConnecting}
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-md shadow-cyan-600/20 cursor-pointer active:scale-95"
                >
                  <Usb className={`w-3.5 h-3.5 ${isConnecting ? 'animate-spin' : ''}`} />
                  {isConnecting ? 'Searching...' : 'Connect Arduino USB'}
                </button>

                <button
                  onClick={handleOpenInNewTab}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Open application in a standalone browser tab with direct USB access"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="hidden sm:inline">Open in New Tab</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Actionable Feedback & Diagnostic Notice */}
        {feedback && (
          <div className={`px-5 py-3 border-b flex items-start justify-between gap-3 text-xs ${
            feedback.isError 
              ? 'bg-amber-950/80 border-amber-800/80 text-amber-200' 
              : 'bg-emerald-950/80 border-emerald-800/80 text-emerald-200'
          }`}>
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold">{feedback.isError ? 'Connection Notice: ' : 'Status: '}</strong>
                <span>{feedback.text}</span>
                {feedback.isIframe && (
                  <div className="mt-2">
                    <button
                      onClick={handleOpenInNewTab}
                      className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs inline-flex items-center gap-1.5 shadow"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open in New Tab to Connect Directly
                    </button>
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-white p-1 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="px-5 pt-3 bg-slate-900 border-b border-slate-800 flex gap-2">
          <button
            onClick={() => setActiveTab('terminal')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-lg border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'terminal'
                ? 'border-cyan-500 text-cyan-400 bg-slate-800/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-4 h-4" />
            Live Serial Console (RX/TX)
          </button>
          <button
            onClick={() => setActiveTab('pinout')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-lg border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'pinout'
                ? 'border-cyan-500 text-cyan-400 bg-slate-800/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-4 h-4" />
            Pinout &amp; Wiring Guide
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-lg border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'code'
                ? 'border-cyan-500 text-cyan-400 bg-slate-800/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            Arduino Sketch (.ino)
          </button>
          <button
            onClick={() => setActiveTab('troubleshoot')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-lg border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'troubleshoot'
                ? 'border-cyan-500 text-cyan-400 bg-slate-800/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            Troubleshooting &amp; Driver Fixes
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 p-5 overflow-y-auto bg-slate-950/90 font-sans">
          {activeTab === 'terminal' && (
            <div className="flex flex-col h-full space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Real-time Serial Stream (9600 Baud / 8-N-1):</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Auto-scrolling active</span>
                  <button
                    onClick={() => setPackets([])}
                    className="text-slate-400 hover:text-white px-2 py-0.5 bg-slate-800 rounded text-[10px] font-mono cursor-pointer"
                  >
                    Clear Console
                  </button>
                </div>
              </div>

              {/* Terminal Screen */}
              <div className="h-64 bg-black/90 rounded-xl p-3 border border-slate-800 font-mono text-xs overflow-y-auto space-y-1.5 shadow-inner">
                {packets.length === 0 ? (
                  <div className="text-slate-500 flex flex-col items-center justify-center h-full text-center p-4">
                    <Radio className="w-8 h-8 text-slate-600 mb-2 animate-pulse" />
                    <p className="font-semibold text-slate-400">No USB Serial packets received yet</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-md">
                      Connect your Arduino UNO using the button above or launch the C++ Bridge. Incoming sensor packets and system messages will stream here live.
                    </p>
                  </div>
                ) : (
                  packets.map((pkt) => (
                    <div 
                      key={pkt.id}
                      className={`flex items-start gap-2 leading-relaxed text-[11px] ${
                        pkt.direction === 'rx' 
                          ? pkt.text.includes('TEMP') 
                            ? 'text-emerald-400' 
                            : 'text-cyan-300'
                          : pkt.direction === 'tx'
                          ? 'text-amber-300'
                          : pkt.text.includes('❌') || pkt.text.includes('⚠️')
                          ? 'text-rose-400'
                          : 'text-slate-400'
                      }`}
                    >
                      <span className="text-slate-600 shrink-0 font-mono select-none">[{pkt.timestamp}]</span>
                      <span className="shrink-0 font-bold select-none">
                        {pkt.direction === 'rx' ? 'RX ◀' : pkt.direction === 'tx' ? 'TX ▶' : 'SYS ⚙'}
                      </span>
                      <span className="break-all font-mono">{pkt.text}</span>
                    </div>
                  ))
                )}
                <div ref={terminalEndRef} />
              </div>

              {/* Command Sender Bar */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder='Send command to Arduino (e.g., "PUMP_ON", "PUMP_OFF", "STATUS", "PING")...'
                  value={inputCmd}
                  onChange={(e) => setInputCmd(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendCommand()}
                  disabled={!serialState.isConnected}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 font-mono disabled:opacity-50"
                />
                <button
                  onClick={() => handleSendCommand()}
                  disabled={!serialState.isConnected || !inputCmd.trim()}
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </div>

              {/* Quick Command Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                <span className="text-slate-400 text-xs mr-1 font-semibold">Quick Commands:</span>
                <button
                  onClick={() => handleSendCommand('PUMP_ON')}
                  disabled={!serialState.isConnected}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded-lg border border-slate-700 font-mono disabled:opacity-40 cursor-pointer"
                >
                  PUMP_ON
                </button>
                <button
                  onClick={() => handleSendCommand('PUMP_OFF')}
                  disabled={!serialState.isConnected}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 font-mono disabled:opacity-40 cursor-pointer"
                >
                  PUMP_OFF
                </button>
                <button
                  onClick={() => handleSendCommand('STATUS')}
                  disabled={!serialState.isConnected}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg border border-slate-700 font-mono disabled:opacity-40 cursor-pointer"
                >
                  STATUS
                </button>
                <button
                  onClick={() => handleSendCommand('PING')}
                  disabled={!serialState.isConnected}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg border border-slate-700 font-mono disabled:opacity-40 cursor-pointer"
                >
                  PING (Handshake Probe)
                </button>
              </div>
            </div>
          )}

          {activeTab === 'pinout' && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl">
                <h3 className="font-bold text-white mb-1.5 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  Arduino Uno Pinout &amp; Breadboard Wiring Reference
                </h3>
                <p className="text-slate-400">
                  Standard wiring diagram for the Fire &amp; Temperature Monitoring circuit:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
                  <div className="font-bold text-cyan-300 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-cyan-400" />
                    LM35 / DHT11 Temperature Sensor
                  </div>
                  <ul className="space-y-1.5 text-slate-300 font-mono text-[11px]">
                    <li>• Pin 1 (VCC) ──&gt; <span className="text-emerald-400 font-bold">5V (Arduino)</span></li>
                    <li>• Pin 2 (Vout) ──&gt; <span className="text-cyan-400 font-bold">Analog Pin A0</span></li>
                    <li>• Pin 3 (GND) ──&gt; <span className="text-slate-400 font-bold">GND (Arduino)</span></li>
                  </ul>
                  <div className="text-[11px] text-slate-400 pt-1">
                    Conversion: <code className="text-amber-300">Temp (°C) = (AnalogRead * 5.0 * 100.0) / 1024.0</code>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
                  <div className="font-bold text-amber-300 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    Flame &amp; Smoke Detectors
                  </div>
                  <ul className="space-y-1.5 text-slate-300 font-mono text-[11px]">
                    <li>• Flame Sensor D0 ──&gt; <span className="text-amber-400 font-bold">Digital Pin D2</span></li>
                    <li>• MQ-2 Smoke D0 ──&gt; <span className="text-orange-400 font-bold">Digital Pin D3</span></li>
                    <li>• VCC / GND ──&gt; <span className="text-emerald-400 font-bold">5V &amp; GND Rails</span></li>
                  </ul>
                </div>

                <div className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
                  <div className="font-bold text-rose-300 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    5V Relay Module (Water Pump Control)
                  </div>
                  <ul className="space-y-1.5 text-slate-300 font-mono text-[11px]">
                    <li>• IN1 (Relay Signal) ──&gt; <span className="text-rose-400 font-bold">Digital Pin D7</span></li>
                    <li>• VCC &amp; GND ──&gt; <span className="text-emerald-400 font-bold">5V &amp; GND</span></li>
                    <li>• COM &amp; NO Terminals ──&gt; In series with 12V DC Pump power</li>
                  </ul>
                </div>

                <div className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
                  <div className="font-bold text-indigo-300 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-400" />
                    Piezo Buzzer Alarm
                  </div>
                  <ul className="space-y-1.5 text-slate-300 font-mono text-[11px]">
                    <li>• Positive (+) ──&gt; <span className="text-indigo-400 font-bold">Digital Pin D8</span></li>
                    <li>• Negative (-) ──&gt; <span className="text-slate-400 font-bold">GND</span></li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'code' && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Arduino C++ Source Code (`arduino_firmware.ino`):</span>
                <button
                  onClick={handleCopyCode}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold flex items-center gap-1.5 border border-slate-700 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCode ? 'Copied to Clipboard!' : 'Copy Sketch'}
                </button>
              </div>

              <div className="h-64 bg-black/90 rounded-xl p-3 border border-slate-800 font-mono text-xs overflow-y-auto text-slate-300 whitespace-pre">
                {arduinoInoFile}
              </div>
            </div>
          )}

          {activeTab === 'troubleshoot' && (
            <div className="space-y-3 text-xs">
              <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2.5">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-cyan-400" />
                  Common Hardware &amp; USB Port Troubleshooting
                </h4>
                <div className="space-y-3 text-slate-300">
                  <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800">
                    <div className="font-bold text-cyan-300 mb-1">1. "Port is already in use by another program"</div>
                    <p className="text-slate-400">
                      If you have the **Arduino IDE Serial Monitor** open, it locks the COM port exclusively. Close the Serial Monitor window in Arduino IDE and click "Connect Arduino USB" again.
                    </p>
                  </div>

                  <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800">
                    <div className="font-bold text-amber-300 mb-1">2. "Validation Failed: Handshake timed out"</div>
                    <p className="text-slate-400">
                      Ensure your Arduino sketch baud rate is set to <code className="text-cyan-300">Serial.begin(9600);</code>. On start, the sketch should output <code className="text-emerald-300">DEVICE=ARDUINO_UNO</code> followed by <code className="text-cyan-300">TEMP=...</code> telemetry frames. Press the physical RED Reset button on your Arduino Uno board to restart the handshake.
                    </p>
                  </div>

                  <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800">
                    <div className="font-bold text-indigo-300 mb-1">3. CH340 USB Chip Clones on Windows/Mac</div>
                    <p className="text-slate-400">
                      If your board uses the low-cost CH340 USB-to-Serial chip (common on budget Uno clones), make sure you have installed the WCH CH340 driver so it registers as a COM port in Device Manager.
                    </p>
                  </div>

                  <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800">
                    <div className="font-bold text-emerald-300 mb-1">4. Embedded Preview iFrame Restrictions</div>
                    <p className="text-slate-400">
                      Web Serial requires direct top-level browser permissions. If you are inside the embedded sandbox preview, click **"Open in New Tab"** at the top right to access your USB hardware natively.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${serialState.isSupported ? 'bg-cyan-400' : 'bg-rose-500'}`} />
            <span>Web Serial API: {serialState.isSupported ? 'Supported in this Browser' : 'Not Supported (Use Google Chrome/Edge)'}</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-colors cursor-pointer"
          >
            Close Monitor
          </button>
        </div>
      </div>
    </div>
  );
};
