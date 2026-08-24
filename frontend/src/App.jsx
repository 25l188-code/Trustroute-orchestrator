import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, Cpu, Wifi, WifiOff, HardDrive, RefreshCw, AlertTriangle, 
  CheckCircle2, Play, Upload, Clock, DollarSign, Database, 
  Trash2, UserCheck, BarChart3, ChevronRight, FileText, Binary
} from 'lucide-react';

// Dynamically resolve backend API host (defaults to same IP as browser, port 5000)
const API_BASE = `http://${window.location.hostname}:5000`;

export default function App() {
  // Application State
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState([]);
  const [metrics, setMetrics] = useState({
    cpu_usage: 0,
    ram_usage: 0,
    temperature: 0,
    internet_online: true
  });
  
  // Dashboard Statuses
  const [inputGoal, setInputGoal] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [networkToggleOffline, setNetworkToggleOffline] = useState(false);
  const [logsFilter, setLogsFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Human Escalation Modal State
  const [escalationFeedback, setEscalationFeedback] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [isHitlExpanded, setIsHitlExpanded] = useState(false);

  // Task Expand State
  const [expandedTaskId, setExpandedTaskId] = useState(null);

  // Notification Alert State
  const [alertMessage, setAlertMessage] = useState(null);
  const [alertType, setAlertType] = useState('success');
  const showAlert = (msg, type = 'success') => {
    setAlertMessage(msg);
    setAlertType(type);
    setTimeout(() => {
      setAlertMessage(null);
    }, 6000);
  };

  // File Upload Reference
  const fileInputRef = useRef(null);

  // Polling Interval References
  useEffect(() => {
    // 1. Fetch system metrics & task statuses immediately
    fetchMetrics();
    fetchTasks();
    fetchHistory();

    // 2. Setup periodic polling
    const metricsInterval = setInterval(fetchMetrics, 2000);
    const tasksInterval = setInterval(fetchTasks, 1000);
    const historyInterval = setInterval(fetchHistory, 5000);

    return () => {
      clearInterval(metricsInterval);
      clearInterval(tasksInterval);
      clearInterval(historyInterval);
    };
  }, [networkToggleOffline]);

  // --- API CALLS ---

  const fetchMetrics = async () => {
    try {
      const res = await fetch(`${API_BASE}/metrics`);
      if (res.ok) {
        const data = await res.json();
        // Override internet status if dashboard manual offline switch is ON
        setMetrics({
          ...data,
          internet_online: networkToggleOffline ? false : data.internet_online
        });
      }
    } catch (err) {
      console.warn("Backend metrics offline:", err);
      // Fallback local metrics simulation if backend is loading
      setMetrics(prev => ({
        ...prev,
        internet_online: !networkToggleOffline
      }));
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${API_BASE}/status`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
      }
    } catch (err) {
      console.warn("Backend status offline:", err);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch(`${API_BASE}/history`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (err) {
      console.warn("Backend history offline:", err);
    }
  };

  const handleGoalSubmit = async (e) => {
    e.preventDefault();
    if (!inputGoal.trim() && !selectedFile) return;

    setIsSubmitting(true);
    try {
      if (selectedFile) {
        // File submission (multipart/form-data)
        const formData = new FormData();
        formData.append('file', selectedFile);
        if (inputGoal.trim()) {
          formData.append('prompt', inputGoal);
        }
        
        const url = new URL(`${API_BASE}/submit`);
        const res = await fetch(url, {
          method: 'POST',
          body: formData,
        });
        if (res.ok) {
          setSelectedFile(null);
          setInputGoal('');
          showAlert("File successfully uploaded and queued for refinement!", "success");
        } else {
          const errData = await res.json().catch(() => ({}));
          showAlert(`Upload failed: ${errData.message || res.statusText || "Server error"}`, "error");
        }
      } else {
        // Text prompt submission (JSON)
        const res = await fetch(`${API_BASE}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: "Goal: " + inputGoal.substring(0, 20) + "...",
            prompt: inputGoal,
            simulate_offline: networkToggleOffline
          }),
        });
        if (res.ok) {
          setInputGoal('');
          showAlert("Task submitted successfully!", "success");
        } else {
          const errData = await res.json().catch(() => ({}));
          showAlert(`Submission failed: ${errData.message || res.statusText || "Server error"}`, "error");
        }
      }
    } catch (err) {
      console.error("Failed to submit task:", err);
      showAlert(`Network Connection Error: ${err.message || "Failed to reach backend"}`, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClear = async () => {
    try {
      await fetch(`${API_BASE}/submit/clear`, { method: 'POST' });
      setTasks([]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEscalationResolve = async (taskId, action) => {
    setIsResolving(true);
    try {
      const res = await fetch(`${API_BASE}/escalate/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_id: taskId,
          action: action,
          human_feedback: escalationFeedback
        })
      });
      if (res.ok) {
        setEscalationFeedback('');
        fetchTasks();
        fetchHistory();
      }
    } catch (err) {
      console.error("Failed to resolve escalation:", err);
    } finally {
      setIsResolving(false);
    }
  };

  // --- PRESETS FOR LIVE DEMOS ---

  const triggerPreset = async (presetType) => {
    let payload = {};
    if (presetType === 'invoice') {
      payload = {
        name: "Customer Invoice Refinement",
        prompt: "INVOICE #4902 - DATE: 2026-06-30\nVendor: Pi5 Assembly Inc\nCustomer: Jane Doe (SSN: 999-12-3456, Card: 4111-2222-3333-4444)\nTotal: $450.00\nItems: Raspberry Pi 5 8GB (x2), Active Cooler (x2), Case (x2)\nNotes: Confidential. Address: 123 Edge Way, Seattle, WA.",
        file_name: "customer_invoice.pdf",
        file_type: "pdf"
      };
    } else if (presetType === 'algorithm') {
      payload = {
        name: "Recursive Algorithm Debugger",
        prompt: "Analyze and rewrite this recursive python combination script to prevent stack overflow on large inputs:\n\ndef comb(n, k):\n  if k == 0 or k == n:\n    return 1\n  return comb(n-1, k-1) + comb(n-1, k)\n\nAlso rewrite with memoization or dynamic programming tables.",
        file_name: "combination_bug.py",
        file_type: "text"
      };
    } else if (presetType === 'pathology') {
      // Designed to fail verification first and auto-retry
      payload = {
        name: "Clinical Pathology Review",
        prompt: "LAB REPORT: Patient ID 3920. WBC: 11.2 (Elevated), RBC: 4.8 (Normal), Platelets: 140 (Borderline low).\nNotes: Patient exhibits signs of mild infection. Recommend blood culture follow-up. Do not share raw patient details.",
        file_name: "lab_report_3920.xlsx",
        file_type: "xlsx"
      };
    } else if (presetType === 'escalate') {
      // Designed to fail twice and escalate to human review
      payload = {
        name: "HITL Conflict Verification",
        prompt: "CONTRACT CLAUSE 12.4: 'Client agrees to pay $5,000 monthly.'\nCONTRACT CLAUSE 14.2: 'Total annual billing shall not exceed $45,000.'\nInstruction: Reconcile contract limits and calculate true annual billing. Output total.",
        file_name: "billing_contract.docx",
        file_type: "docx"
      };
    }

    try {
      await fetch(`${API_BASE}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          simulate_offline: networkToggleOffline
        })
      });
      fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  // --- STATS CALCULATION ---

  const getAggregateStats = () => {
    // Combine current active tasks and historical records
    const allItems = [...tasks];
    history.forEach(hist => {
      if (!allItems.some(t => t.id === hist.id)) {
        allItems.push({
          id: hist.id,
          name: hist.task_type,
          prompt: hist.prompt,
          lane: hist.routing_decision?.toLowerCase() || 'local',
          original_size: hist.payload_reduction > 0 ? (hist.cost > 0 ? 5.2 : 1.5) : 0.8, // Estimate if missing
          refined_size: 0.2,
          payload_reduction: hist.payload_reduction || 0,
          cost: hist.cost || 0,
          trust_score: hist.verification_score,
          status: hist.status
        });
      }
    });

    const localTasks = allItems.filter(t => t.lane === 'local' || t.lane === 'edge');
    const cloudTasks = allItems.filter(t => t.lane === 'cloud');
    
    // Cloud cost saved calculation:
    // Assume a cloud task would cost $0.002 average.
    // If a task is executed locally, we save the full cloud cost.
    // If a task is executed in cloud after refinement, we save the size reduction percentage of the cloud cost.
    let cloudCostSaved = localTasks.length * 0.002;
    cloudTasks.forEach(t => {
      const red = t.payload_reduction || 0;
      cloudCostSaved += 0.002 * (red / 100.0);
    });

    let bandwidthSavedKb = 0;
    let totalOriginalKb = 0;
    allItems.forEach(t => {
      if (t.original_size > 0) {
        totalOriginalKb += t.original_size;
        bandwidthSavedKb += (t.original_size - t.refined_size);
      }
    });

    const avgCompression = totalOriginalKb > 0 ? (bandwidthSavedKb / totalOriginalKb) * 100 : 0;

    return {
      localCount: localTasks.length,
      cloudCount: cloudTasks.length,
      costSaved: cloudCostSaved,
      bandwidthSavedKb: bandwidthSavedKb,
      avgCompression: avgCompression
    };
  };

  const stats = getAggregateStats();
  const activeEscalations = tasks.filter(t => t.status === 'escalated' || t.stage_status === 'waiting_human');
  const latestTask = tasks[0] || null;

  return (
    <div className="min-h-screen bg-[#0B0F17] text-gray-100 flex flex-col">
      
      {/* HEADER SECTION */}
      <header className="border-b border-[#1F2A44] bg-[#151C2C]/50 backdrop-blur px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600/10 border border-blue-500/30 rounded-lg text-blue-500">
            <Shield className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              TRUSTROUTE
              <span className="text-xs font-normal px-2 py-0.5 bg-[#1F2A44] border border-blue-900 text-blue-400 rounded-full">RPi 5 Core</span>
            </h1>
            <p className="text-xs text-gray-400">Confidence-Driven Edge-Cloud AI Work Orchestrator</p>
          </div>
        </div>

        {/* Network & Simulation Toggles */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 bg-[#0B0F17] px-4 py-2 border border-[#1F2A44] rounded-lg">
            <span className="text-xs font-medium text-gray-400">Network Link:</span>
            <button 
              onClick={() => setNetworkToggleOffline(!networkToggleOffline)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                !metrics.internet_online 
                  ? 'bg-red-500/15 border border-red-500/30 text-red-400' 
                  : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
              }`}
            >
              {!metrics.internet_online ? (
                <>
                  <WifiOff className="w-3.5 h-3.5" /> Offline Mode
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5" /> Online Mode
                </>
              )}
            </button>
            <span className="text-xs text-gray-500 italic">(Click to toggle disconnect)</span>
          </div>

          <button 
            onClick={handleClear}
            className="p-2 border border-[#1F2A44] rounded-lg hover:bg-red-500/10 hover:border-red-500/30 text-gray-400 hover:text-red-400 transition-all"
            title="Clear active tasks queue"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ALERTS NOTIFICATION BANNER */}
      {alertMessage && (
        <div className="max-w-7xl w-full mx-auto px-6 pt-6">
          <div className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
            alertType === 'error' 
              ? 'bg-red-500/10 border-red-500/25 text-red-400' 
              : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
          }`}>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <AlertTriangle className="w-4.5 h-4.5 flex-shrink-0" />
              <span>{alertMessage}</span>
            </div>
            <button 
              onClick={() => setAlertMessage(null)}
              className="text-[10px] uppercase font-bold hover:underline opacity-70 hover:opacity-100 px-2 py-0.5 border border-current rounded"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* DASHBOARD GRID */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: Input, Presets, RPi Metrics */}
        <div className="space-y-6 flex flex-col">
          
          {/* TASK SUBMISSION PANEL */}
          <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5 glow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-white flex items-center gap-2">
                <Database className="w-4.5 h-4.5 text-blue-400" />
                Work Submission
              </h2>
              <span className="text-xs text-gray-400">Stage 0 Entry</span>
            </div>

            <form onSubmit={handleGoalSubmit} className="space-y-4">
              {/* Drag/Drop area */}
              <div 
                onClick={() => fileInputRef.current.click()}
                className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-all hover:bg-blue-500/5 ${
                  selectedFile 
                    ? 'border-blue-500 bg-blue-500/5' 
                    : 'border-[#1F2A44] hover:border-blue-500/40 bg-[#0B0F17]/50'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                  className="hidden" 
                  accept=".txt,.pdf,.docx,.xlsx,.xls,.csv,.png,.jpg,.jpeg"
                />
                <Upload className="w-7 h-7 mx-auto mb-2 text-gray-400" />
                {selectedFile ? (
                  <div>
                    <p className="text-xs font-semibold text-blue-400 truncate">{selectedFile.name}</p>
                    <p className="text-[10px] text-gray-500 mt-1">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs text-gray-300">Upload PDF, Excel, Word, Image, or CSV</p>
                    <p className="text-[10px] text-gray-500 mt-1">Strips metadata and PII on Pi locally</p>
                  </div>
                )}
              </div>

              {/* Goal text prompt input */}
              <div className="relative">
                <textarea 
                  value={inputGoal}
                  onChange={(e) => setInputGoal(e.target.value)}
                  placeholder="Or enter natural language instructions/goals here..."
                  disabled={!!selectedFile}
                  className="w-full h-24 bg-[#0B0F17] border border-[#1F2A44] rounded-lg p-3 text-xs text-gray-100 placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-all disabled:opacity-50"
                />
              </div>

              <button 
                type="submit"
                disabled={isSubmitting || (!inputGoal.trim() && !selectedFile)}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-lg py-2.5 font-medium text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Submit to TrustRoute Engine
              </button>
            </form>
          </div>

          {/* DEMO SCENARIO PRESETS */}
          <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5">
            <h3 className="font-semibold text-xs uppercase tracking-wider text-gray-400 mb-3">Demo Presets</h3>
            <div className="grid grid-cols-2 gap-3">
              
              <button 
                onClick={() => triggerPreset('invoice')}
                className="p-3 bg-[#0B0F17]/70 border border-[#1F2A44] rounded-lg text-left hover:border-blue-500/40 hover:bg-[#0B0F17] transition-all flex flex-col justify-between h-20"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-semibold text-white">Invoice Redact</span>
                  <Shield className="w-3 h-3 text-emerald-400" />
                </div>
                <span className="text-[9px] text-gray-500">SSN & Cards forced to local</span>
              </button>

              <button 
                onClick={() => triggerPreset('algorithm')}
                className="p-3 bg-[#0B0F17]/70 border border-[#1F2A44] rounded-lg text-left hover:border-blue-500/40 hover:bg-[#0B0F17] transition-all flex flex-col justify-between h-20"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-semibold text-white">Cloud Router</span>
                  <Binary className="w-3 h-3 text-blue-400" />
                </div>
                <span className="text-[9px] text-gray-500">Complex code routes to cloud</span>
              </button>

              <button 
                onClick={() => triggerPreset('pathology')}
                className="p-3 bg-[#0B0F17]/70 border border-[#1F2A44] rounded-lg text-left hover:border-blue-500/40 hover:bg-[#0B0F17] transition-all flex flex-col justify-between h-20"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-semibold text-white">Verify & Retry</span>
                  <RefreshCw className="w-3 h-3 text-amber-400" />
                </div>
                <span className="text-[9px] text-gray-500">Fails verification ➔ auto-retry</span>
              </button>

              <button 
                onClick={() => triggerPreset('escalate')}
                className="p-3 bg-[#0B0F17]/70 border border-[#1F2A44] rounded-lg text-left hover:border-blue-500/40 hover:bg-[#0B0F17] transition-all flex flex-col justify-between h-20"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-semibold text-white">HITL Escalate</span>
                  <AlertTriangle className="w-3 h-3 text-red-400" />
                </div>
                <span className="text-[9px] text-gray-500">Fails twice ➔ human review</span>
              </button>

            </div>
          </div>

          {/* RASPBERRY PI 5 SYSTEM METRICS */}
          <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5">
            <h3 className="font-semibold text-white flex items-center gap-2 mb-4">
              <Cpu className="w-4.5 h-4.5 text-blue-400" />
              Raspberry Pi 5 Status
            </h3>
            
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-[#0B0F17] p-3 border border-[#1F2A44] rounded-lg text-center">
                <p className="text-[10px] text-gray-400 uppercase">CPU Usage</p>
                <p className="text-lg font-bold text-white mt-1">{metrics.cpu_usage}%</p>
              </div>
              <div className="bg-[#0B0F17] p-3 border border-[#1F2A44] rounded-lg text-center">
                <p className="text-[10px] text-gray-400 uppercase">RAM Usage</p>
                <p className="text-lg font-bold text-white mt-1">{metrics.ram_usage}%</p>
              </div>
              <div className="bg-[#0B0F17] p-3 border border-[#1F2A44] rounded-lg text-center">
                <p className="text-[10px] text-gray-400 uppercase">Core Temp</p>
                <p className={`text-lg font-bold mt-1 ${metrics.temperature > 55 ? 'text-amber-500' : 'text-white'}`}>
                  {metrics.temperature}°C
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#1F2A44]/50">
                <span className="text-gray-400">Current Local Model:</span>
                <span className="font-mono text-blue-400">{metrics.current_local_model || 'llama3.2:1b'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#1F2A44]/50">
                <span className="text-gray-400">Vector Storage:</span>
                <span className="font-mono text-emerald-400">ChromaDB</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-gray-400">Active Executors:</span>
                <span className="text-gray-300">Parallel Worker Threads</span>
              </div>
            </div>
          </div>

        </div>

        {/* CENTER COLUMN: Execution Visualizer, Monitor, HITL */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* HUMAN ESCALATION IN-QUEUE (Show collapsed banner that expands on click) */}
          {activeEscalations.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 glow-card">
              <div 
                onClick={() => setIsHitlExpanded(!isHitlExpanded)}
                className="flex items-center justify-between cursor-pointer text-red-400 font-semibold text-xs"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 animate-pulse text-red-500" />
                  <span>Action Required: {activeEscalations.length} Task(s) Pending Human Review (Stage 4 HITL)</span>
                </div>
                <button className="text-[10px] bg-red-500/25 px-2.5 py-1 rounded border border-red-500/40 text-red-400 font-bold hover:bg-red-500/35 transition-all">
                  {isHitlExpanded ? "Collapse Queue" : `Review Tasks (${activeEscalations.length})`}
                </button>
              </div>
              
              {isHitlExpanded && (
                <div className="space-y-4 mt-4 pt-4 border-t border-red-500/20">
                  {activeEscalations.map(task => (
                    <div key={task.id} className="bg-[#0B0F17] border border-red-500/20 rounded-lg p-4 space-y-4">
                      <div className="flex justify-between text-xs border-b border-red-500/10 pb-2">
                        <span className="text-gray-400 font-medium">Task: <strong className="text-white">{task.name}</strong></span>
                        <span className="text-red-400 font-mono text-[10px]">ID: {task.id.slice(0,8)}</span>
                      </div>

                      <div className="space-y-1">
                        <h5 className="text-[10px] text-gray-500 uppercase">Conflict / Escalation Reason</h5>
                        <p className="text-xs text-gray-300">
                          AI outputs failed verification scoring thresholds twice. Confidence requested: {task.confidence_requirement}%. Latest verification score: {task.trust_score}%.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <h5 className="text-[10px] text-gray-500 uppercase">AI Output Preview</h5>
                        <pre className="bg-[#151C2C] p-2 rounded text-[11px] font-mono text-yellow-300/90 whitespace-pre-wrap max-h-32 overflow-y-auto">
                          {task.output || "No output generated"}
                        </pre>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase block">Human Correction / Instruction</label>
                        <input 
                          type="text" 
                          placeholder="Add human correction comments or justification tags here..."
                          value={escalationFeedback}
                          onChange={(e) => setEscalationFeedback(e.target.value)}
                          className="w-full bg-[#151C2C] border border-red-500/20 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
                        />
                      </div>

                      <div className="flex gap-3 justify-end pt-2">
                        <button 
                          onClick={() => handleEscalationResolve(task.id, 'reject')}
                          disabled={isResolving}
                          className="px-4 py-1.5 border border-red-500 text-red-400 rounded text-xs font-semibold hover:bg-red-500/10 transition-all"
                        >
                          Reject Output
                        </button>
                        <button 
                          onClick={() => handleEscalationResolve(task.id, 'approve')}
                          disabled={isResolving}
                          className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition-all"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Approve & Learn
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ACTIVE PIPELINE VISUALIZATION */}
          {latestTask && (
            <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-white text-sm">Execution Pipeline Visualizer</h3>
                <span className="text-[10px] text-blue-400 font-mono font-bold tracking-wider">
                  ACTIVE: {latestTask.name}
                </span>
              </div>

              {/* Stage Progress Bar Flow */}
              <div className="relative flex justify-between items-center w-full py-4 px-2">
                
                {/* Connector line */}
                <div className="absolute top-1/2 left-0 right-0 h-1 bg-[#1F2A44] -translate-y-1/2 z-0" />
                <div 
                  className="absolute top-1/2 left-0 h-1 bg-blue-500 -translate-y-1/2 z-0 transition-all duration-700" 
                  style={{ width: `${(Math.max(1, latestTask.stage) / 5) * 100}%` }}
                />

                {/* Pipeline Nodes */}
                {[
                  { num: 1, label: "Refine", desc: "Strip PII & Size" },
                  { num: 2, label: "Score", desc: "Trust metrics" },
                  { num: 3, label: "Route", desc: "Edge vs Cloud" },
                  { num: 4, label: "Execute", desc: "Local/Cloud LLM" },
                  { num: 5, label: "Verify", desc: "Source match" },
                  { num: 6, label: "Learn", desc: "ChromaDB log" },
                ].map((node, i) => {
                  const isActive = latestTask.stage === i + 1;
                  const isCompleted = latestTask.stage > i + 1 || latestTask.stage_status === 'completed' && latestTask.stage === i + 1;
                  const isRetrying = latestTask.stage_status === 'retrying' && i === 3;
                  const isEscalated = latestTask.stage_status === 'waiting_human' && i === 4;

                  let nodeBg = 'bg-[#151C2C] border-[#1F2A44] text-gray-500';
                  if (isCompleted) nodeBg = 'bg-emerald-500 text-white border-emerald-400';
                  else if (isActive) nodeBg = 'bg-blue-600 text-white border-blue-400 pulsing-accent';
                  else if (isRetrying) nodeBg = 'bg-amber-500 text-white border-amber-400 pulsing-accent';
                  else if (isEscalated) nodeBg = 'bg-red-500 text-white border-red-400 pulsing-accent';

                  return (
                    <div key={node.num} className="relative z-10 flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all duration-300 ${nodeBg}`}>
                        {isCompleted ? '✓' : node.num}
                      </div>
                      <span className="text-[11px] font-semibold text-white mt-1.5">{node.label}</span>
                      <span className="text-[8px] text-gray-500">{node.desc}</span>
                    </div>
                  );
                })}

              </div>
            </div>
          )}

          {/* DUAL-EXECUTION OUTPUT COMPARISON PANEL */}
          {latestTask && (latestTask.local_output || latestTask.cloud_output) && (
            <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5 space-y-4">
              <div className="flex justify-between items-center border-b border-[#1F2A44] pb-3">
                <div>
                  <h3 className="font-semibold text-white text-sm flex items-center gap-2">
                    <Binary className="w-4.5 h-4.5 text-blue-500" />
                    Dual-Execution Model Outputs
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Comparing local edge LLM vs cloud LLM execution in parallel</p>
                </div>
                <div className="flex items-center gap-4 text-right text-xs">
                  {latestTask.original_size > 0 && (
                    <div className="text-right pr-4 border-r border-[#1F2A44] leading-tight">
                      <span className="text-gray-400 block text-[9px]">Payload Reduction</span>
                      <strong className="text-emerald-400 font-mono text-xs font-bold">
                        {((1 - (latestTask.refined_size / latestTask.original_size)) * 100).toFixed(1)}% Saved
                      </strong>
                      <span className="text-gray-500 text-[8px] block mt-0.5">
                        ({latestTask.original_size.toFixed(1)}KB ➔ {latestTask.refined_size.toFixed(1)}KB)
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="text-gray-400 block text-[9px]">Routed Decision</span>
                    <span className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase mt-0.5 inline-block ${
                      latestTask.lane === 'cloud' 
                        ? 'bg-blue-500/10 border border-blue-500/30 text-blue-400' 
                        : latestTask.lane === 'hybrid'
                          ? 'bg-purple-500/15 border border-purple-500/30 text-purple-400 font-bold'
                          : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                    }`}>
                      {latestTask.lane}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* LOCAL OLLAMA OUTPUT */}
                <div className={`p-4 rounded-lg border transition-all ${
                  latestTask.lane === 'local' 
                    ? 'bg-emerald-500/5 border-emerald-500/20' 
                    : 'bg-[#0B0F17]/40 border-[#1F2A44]'
                }`}>
                  <div className="flex justify-between items-center mb-2.5">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="text-xs font-semibold text-white">Local Pi 5 LLM</span>
                    </div>
                    <span className="text-[10px] font-mono text-gray-500">{latestTask.local_model}</span>
                  </div>
                  
                  <div className="space-y-3">
                    <pre className="bg-[#0B0F17] p-3 rounded border border-[#1F2A44]/50 text-xs font-mono text-gray-300 whitespace-pre-wrap max-h-48 overflow-y-auto">
                      {latestTask.local_output || "Processing local execution..."}
                    </pre>
                    
                    <div className="flex justify-between text-[10px] text-gray-400 border-t border-[#1F2A44]/40 pt-2">
                      <span>Time: <strong className="text-white font-mono">{latestTask.local_time}s</strong></span>
                      <span>Trust Score: <strong className={`font-mono ${
                        latestTask.local_trust_score >= 90 ? 'text-emerald-400' : latestTask.local_trust_score >= 60 ? 'text-yellow-400' : 'text-red-400'
                      }`}>{latestTask.local_trust_score}/100</strong></span>
                    </div>
                  </div>
                </div>

                {/* CLOUD LLM OUTPUT */}
                <div className={`p-4 rounded-lg border transition-all ${
                  latestTask.lane === 'cloud' 
                    ? 'bg-blue-500/5 border-blue-500/20' 
                    : 'bg-[#0B0F17]/40 border-[#1F2A44]'
                }`}>
                  <div className="flex justify-between items-center mb-2.5">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      <span className="text-xs font-semibold text-white">Cloud LLM</span>
                    </div>
                    <span className="text-[10px] font-mono text-gray-500">{latestTask.cloud_model}</span>
                  </div>
                  
                  <div className="space-y-3">
                    <pre className="bg-[#0B0F17] p-3 rounded border border-[#1F2A44]/50 text-xs font-mono text-gray-300 whitespace-pre-wrap max-h-48 overflow-y-auto">
                      {latestTask.cloud_output || "Processing cloud execution..."}
                    </pre>
                    
                    <div className="flex justify-between text-[10px] text-gray-400 border-t border-[#1F2A44]/40 pt-2">
                      <span>Time: <strong className="text-white font-mono">{latestTask.cloud_time}s</strong></span>
                      <span>Trust Score: <strong className={`font-mono ${
                        latestTask.cloud_trust_score >= 90 ? 'text-emerald-400' : latestTask.cloud_trust_score >= 60 ? 'text-yellow-400' : 'text-red-400'
                      }`}>{latestTask.cloud_trust_score}/100</strong></span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}


          {/* DYNAMIC PIPELINE ANALYTICS METRICS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* STATS A: Compression metrics */}
            <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5">
              <h4 className="text-xs uppercase text-gray-400 font-bold mb-3 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                Payload stats
              </h4>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-400">Total Refined Payload Size:</span>
                    <span className="text-white font-mono font-bold">
                      {latestTask ? latestTask.refined_size : 0} KB
                    </span>
                  </div>
                  <div className="w-full bg-[#0B0F17] rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-blue-500 h-full transition-all duration-500"
                      style={{ width: `${latestTask ? Math.min(100, (latestTask.refined_size / (latestTask.original_size || 1)) * 100) : 0}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-[#0B0F17] p-2 border border-[#1F2A44]/65 rounded">
                    <span className="text-[9px] text-gray-400 block">Bandwidth Saved</span>
                    <span className="text-sm font-bold text-emerald-400 font-mono mt-0.5 block">
                      {stats.bandwidthSavedKb.toFixed(1)} KB
                    </span>
                  </div>
                  <div className="bg-[#0B0F17] p-2 border border-[#1F2A44]/65 rounded">
                    <span className="text-[9px] text-gray-400 block">Avg Payload Reduction</span>
                    <span className="text-sm font-bold text-emerald-400 font-mono mt-0.5 block">
                      {stats.avgCompression.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* STATS B: Scoring metrics */}
            <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5">
              <h4 className="text-xs uppercase text-gray-400 font-bold mb-3 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-yellow-400" />
                Scoring & Route
              </h4>
              
              {latestTask ? (
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-0.5">
                    <span className="text-gray-400">Sensitivity Score:</span>
                    <span className={`font-bold ${latestTask.sensitivity_score > 75 ? 'text-red-400' : 'text-white'}`}>
                      {latestTask.sensitivity_score}/100
                    </span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-gray-400">Complexity Score:</span>
                    <span className="font-bold text-white">{latestTask.complexity_score}/100</span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-gray-400">Lane Decision:</span>
                    <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] uppercase ${
                      latestTask.lane === 'cloud' 
                        ? 'bg-blue-500/10 border border-blue-500/30 text-blue-400' 
                        : latestTask.lane === 'hybrid'
                          ? 'bg-purple-500/15 border border-purple-500/30 text-purple-400 font-bold'
                          : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                    }`}>
                      {latestTask.lane}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-500 leading-tight italic truncate">
                    Reason: {latestTask.routing_reason}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic mt-6 text-center">No tasks evaluated</p>
              )}
            </div>

            {/* STATS C: Verification metrics */}
            <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5">
              <h4 className="text-xs uppercase text-gray-400 font-bold mb-3 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Verification Status
              </h4>
              
              {latestTask ? (
                <div className="space-y-3.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Trust Score:</span>
                    <span className={`font-mono font-bold text-sm ${
                      latestTask.trust_score >= 90 ? 'text-emerald-400' : latestTask.trust_score >= 60 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {latestTask.trust_score}/100
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-center text-[10px]">
                    <div className="bg-[#0B0F17] p-1.5 border border-[#1F2A44]/60 rounded">
                      <span className="text-gray-400 block">Retries</span>
                      <span className="font-bold text-white font-mono">{latestTask.retry_count}</span>
                    </div>
                    <div className="bg-[#0B0F17] p-1.5 border border-[#1F2A44]/60 rounded">
                      <span className="text-gray-400 block">Model Match</span>
                      <span className="font-bold text-white font-mono truncate block" title={latestTask.second_model_result}>
                        {latestTask.second_model_result}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic mt-6 text-center">No verifications executed</p>
              )}
            </div>

          </div>

          {/* ACTIVE EXECUTION MONITOR & TIMELINE */}
          <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <BarChart3 className="w-4.5 h-4.5 text-blue-400" />
              Execution Monitor Queue
            </h3>

            {tasks.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-[#1F2A44] rounded-lg">
                <Clock className="w-8 h-8 mx-auto mb-2 text-gray-600" />
                <p className="text-xs text-gray-500">Execution monitor empty. Submit a task above.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {tasks.map(task => {
                  let statusColor = 'text-gray-400';
                  let statusBg = 'bg-gray-500/10 border-gray-500/25';
                  
                  if (task.status === 'completed') {
                    statusColor = 'text-emerald-400';
                    statusBg = 'bg-emerald-500/10 border-emerald-500/25';
                  } else if (task.status === 'failed') {
                    statusColor = 'text-red-400';
                    statusBg = 'bg-red-500/10 border-red-500/25';
                  } else if (task.status === 'escalated') {
                    statusColor = 'text-yellow-500';
                    statusBg = 'bg-yellow-500/10 border-yellow-500/25';
                  } else if (task.stage_status === 'processing') {
                    statusColor = 'text-blue-400';
                    statusBg = 'bg-blue-500/10 border-blue-500/25 animate-pulse';
                  }

                  return (
                    <div 
                      key={task.id} 
                      onClick={() => setExpandedTaskId(expandedTaskId === task.id ? null : task.id)}
                      className="bg-[#0B0F17] border border-[#1F2A44] rounded-lg p-3 flex flex-col cursor-pointer hover:border-blue-500/35 transition-all text-xs"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-2.5 h-2.5 rounded-full ${
                            task.lane === 'cloud' 
                              ? 'bg-blue-400' 
                              : task.lane === 'hybrid'
                                ? 'bg-purple-400'
                                : 'bg-emerald-400'
                          }`} title={task.lane} />
                          <div>
                            <p className="font-semibold text-white">{task.name}</p>
                            <p className="text-[10px] text-gray-500 font-mono">
                              {task.file_name} • {(task.original_size).toFixed(2)}KB ➔ {task.refined_size}KB
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-[10px] text-gray-400">Model: <strong className="text-gray-300 font-mono font-normal">{task.selected_model}</strong></p>
                            <p className="text-[10px] text-gray-500">Inference: {task.execution_time_sec}s</p>
                          </div>

                          <span className={`px-2 py-0.5 rounded border text-[10px] uppercase font-bold ${statusBg} ${statusColor}`}>
                            {task.stage_status === 'processing' ? `Stage ${task.stage}: ${task.stage_status}` : task.status}
                          </span>
                        </div>
                      </div>

                      {/* Expandable output section */}
                      {expandedTaskId === task.id && (
                        <div className="mt-3 pt-3 border-t border-[#1F2A44] space-y-3 cursor-default" onClick={(e) => e.stopPropagation()}>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="bg-[#151C2C]/50 p-2.5 rounded border border-[#1F2A44]/55">
                              <div className="flex justify-between text-[10px] text-gray-400 mb-1 border-b border-[#1F2A44]/50 pb-1">
                                <span>Local Pi 5 LLM Output ({task.local_model || "Ollama"})</span>
                                <span className="text-emerald-400 font-bold">Score: {task.local_trust_score || task.trust_score}/100</span>
                              </div>
                              <pre className="text-[11px] font-mono text-gray-300 whitespace-pre-wrap max-h-32 overflow-y-auto mt-1 bg-[#0B0F17] p-2 rounded">
                                {task.local_output || task.output || "No local output generated"}
                              </pre>
                            </div>
                            <div className="bg-[#151C2C]/50 p-2.5 rounded border border-[#1F2A44]/55">
                              <div className="flex justify-between text-[10px] text-gray-400 mb-1 border-b border-[#1F2A44]/50 pb-1">
                                <span>Cloud LLM Output ({task.cloud_model || "Cloud"})</span>
                                <span className="text-blue-400 font-bold">Score: {task.cloud_trust_score || task.trust_score}/100</span>
                              </div>
                              <pre className="text-[11px] font-mono text-gray-300 whitespace-pre-wrap max-h-32 overflow-y-auto mt-1 bg-[#0B0F17] p-2 rounded">
                                {task.cloud_output || task.output || "No cloud output generated"}
                              </pre>
                            </div>
                          </div>
                          {task.warnings && task.warnings.length > 0 && (
                            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] p-2 rounded flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>Warnings: {task.warnings.join(", ")}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* TWO PANEL ANALYTICS: Cloud Cost Saved and Logs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* PANEL 1: CLOUD COST SAVED & BANDWIDTH SAVED */}
            <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5">
              <h3 className="font-semibold text-white mb-4 flex items-center justify-between">
                <span>Cloud Offload & Savings</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </h3>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-400">Total Cloud Offload Saved Cost:</span>
                  <span className="text-lg font-mono font-bold text-emerald-400">
                    ${stats.costSaved.toFixed(4)}
                  </span>
                </div>

                {/* Simulated Custom SVG Pie Chart showing Cloud vs Local ratio */}
                <div className="flex justify-around items-center py-2 bg-[#0B0F17] border border-[#1F2A44]/60 rounded-lg">
                  <div className="relative w-24 h-24">
                    <svg viewBox="0 0 36 36" className="w-full h-full">
                      {/* Grey background circle */}
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#1F2A44" strokeWidth="3" />
                      
                      {/* Green (Local) portion */}
                      {stats.localCount + stats.cloudCount > 0 && (
                        <circle 
                          cx="18" 
                          cy="18" 
                          r="15.915" 
                          fill="none" 
                          stroke="#10B981" 
                          strokeWidth="3.5" 
                          strokeDasharray={`${(stats.localCount / (stats.localCount + stats.cloudCount)) * 100} ${100 - (stats.localCount / (stats.localCount + stats.cloudCount)) * 100}`}
                          strokeDashoffset="25" 
                        />
                      )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col justify-center items-center">
                      <span className="text-[10px] text-gray-400">Local Tasks</span>
                      <span className="text-sm font-bold text-white font-mono">
                        {stats.localCount + stats.cloudCount > 0 
                          ? Math.round((stats.localCount / (stats.localCount + stats.cloudCount)) * 100) 
                          : 0}%
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded bg-emerald-500" />
                      <span className="text-gray-400">Edge/Pi 5 Lane: <strong>{stats.localCount} tasks</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded bg-blue-500" />
                      <span className="text-gray-400">Cloud Lane: <strong>{stats.cloudCount} tasks</strong></span>
                    </div>
                    <div className="text-gray-500 border-t border-[#1F2A44]/60 pt-1 leading-tight">
                      Refinement prevents sending credit cards/SSNs to cloud.
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* PANEL 2: TASK SYSTEM LOGS */}
            <div className="bg-[#151C2C] border border-[#1F2A44] rounded-xl p-5 flex flex-col h-[230px]">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="font-semibold text-white text-xs uppercase tracking-wider">System Orchestrator Logs</h3>
                <select 
                  value={logsFilter}
                  onChange={(e) => setLogsFilter(e.target.value)}
                  className="bg-[#0B0F17] border border-[#1F2A44] text-[10px] text-gray-300 rounded px-2 py-0.5 focus:outline-none"
                >
                  <option value="all">Active Task Logs</option>
                  <option value="chromadb">Stage 5 ChromaDB History</option>
                </select>
              </div>

              <div className="flex-1 bg-[#0B0F17] border border-[#1F2A44] rounded-lg p-3 font-mono text-[10px] overflow-y-auto space-y-1.5">
                {logsFilter === 'all' ? (
                  latestTask ? (
                    latestTask.logs.map((log, index) => (
                      <p key={index} className="text-blue-300/90 leading-normal">{log}</p>
                    ))
                  ) : (
                    <p className="text-gray-600 italic">No logs generated. Run a preset task to begin.</p>
                  )
                ) : (
                  history.length > 0 ? (
                    history.map((record, index) => (
                      <p key={record.id || index} className="text-emerald-400/90 leading-tight">
                        [{record.routing_decision}] - {record.task_type} (Score: {record.verification_score}, Cost: ${record.cost})
                      </p>
                    ))
                  ) : (
                    <p className="text-gray-600 italic">No long-term memories stored. Run a task to write to ChromaDB.</p>
                  )
                )}
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-[#1F2A44] py-4 px-6 text-center text-[10px] text-gray-500">
        © 2026 TrustRoute Orchestrator Platform. Powered by Raspberry Pi 5 Edge Computing, Ollama local model execution, and ChromaDB vector logs.
      </footer>

    </div>
  );
}
