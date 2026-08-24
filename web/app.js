// -------------------------------------------------------------
// 1. STARS CANVAS BACKGROUND (CINEMATIC INTRO)
// -------------------------------------------------------------
const canvas = document.getElementById('stars-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;
let stars = [];
const starCount = 80;

function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initStars();
}

function initStars() {
    stars = [];
    for (let i = 0; i < starCount; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2,
            speedX: (Math.random() - 0.5) * 0.5,
            speedY: (Math.random() - 0.5) * 0.5
        });
    }
}

function drawStars() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(0, 242, 254, 0.4)';
    
    // Draw connecting lines
    for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();

        // Move stars
        star.x += star.speedX;
        star.y += star.speedY;

        // Boundaries check
        if (star.x < 0 || star.x > canvas.width) star.speedX *= -1;
        if (star.y < 0 || star.y > canvas.height) star.speedY *= -1;

        // Draw connections
        for (let j = i + 1; j < stars.length; j++) {
            const other = stars[j];
            const dx = star.x - other.x;
            const dy = star.y - other.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 120) {
                ctx.strokeStyle = `rgba(0, 242, 254, ${0.15 * (1 - dist / 120)})`;
                ctx.lineWidth = 0.5;
                ctx.beginPath();
                ctx.moveTo(star.x, star.y);
                ctx.lineTo(other.x, other.y);
                ctx.stroke();
            }
        }
    }
    requestAnimationFrame(drawStars);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
drawStars();

// -------------------------------------------------------------
// 2. INTRO TO MAIN SECTION TRANSITIONS
// -------------------------------------------------------------
const enterBtn = document.getElementById('enter-btn');
const introScreen = document.getElementById('intro-screen');
const navbar = document.querySelector('.navbar');
const mainContent = document.getElementById('main-content');

if (enterBtn) {
    enterBtn.addEventListener('click', () => {
        introScreen.classList.add('intro-inactive');
        navbar.classList.remove('hidden-on-intro');
        navbar.classList.add('visible-after-intro');
        mainContent.classList.remove('hidden-on-intro');
        mainContent.classList.add('visible-after-intro');
    });
}

// -------------------------------------------------------------
// 3. CONCEPT NODE MAP SELECTION
// -------------------------------------------------------------
const nodeDescriptions = {
    user: "<strong>User Input Layer:</strong> Parses camera frames, PDF reports, clinical text data, or spoken notes on-device to begin the diagnostic analysis.",
    router: "<strong>TrustRoute Telemetry Gateway:</strong> Evaluates hardware variables (RAM load, thermal state, battery mA, and network availability) alongside task attributes (complexity and sensitivity) to calculate the optimal execution mode.",
    analyzer: "<strong>Task Analyzer:</strong> Evaluates the query keywords to detect structure, medical terminology, and initial data size to determine processing requirements.",
    planner: "<strong>Agent Planner:</strong> Chains the necessary active agents dynamically, preventing unnecessary computational overhead by skipping unused routines.",
    agents: "<strong>Multi-Agent Chain:</strong> Runs system-specific instructions (Privacy redaction, Data minimization, Specialist search) using a single, local open-weight model via custom prompts.",
    exec: "<strong>Execution Engine:</strong> Executes the query locally inside Termux (port 8080), securely offloads sanitized data to the Cloud, or runs the Hybrid pipeline.",
    verify: "<strong>Verification Agent:</strong> Evaluates output facts against the raw source documentation to ensure medical disclaimers are intact and alerts user to hallucinations."
};

window.showNodeInfoImpl = function(nodeId) {
    const infoBox = document.getElementById('node-info-text');
    if (infoBox && nodeDescriptions[nodeId]) {
        infoBox.innerHTML = nodeDescriptions[nodeId];
        
        // Highlight active node
        document.querySelectorAll('.flow-node').forEach(node => {
            const clickAttr = node.getAttribute('onclick');
            if (clickAttr && clickAttr.includes(`'${nodeId}'`)) {
                node.classList.add('active-flow-node');
            } else {
                node.classList.remove('active-flow-node');
            }
        });
    }
}

// -------------------------------------------------------------
// 4. ARCHITECTURE BLUEPRINT SELECTION
// -------------------------------------------------------------
window.showBlueprintInfoImpl = function(title, description) {
    const infoBox = document.getElementById('blueprint-info-text');
    if (infoBox) {
        infoBox.innerHTML = `<strong>${title}:</strong> ${description}`;
    }
}

// -------------------------------------------------------------
// 5. DECISION ENGINE VISUALIZATION (HOW TRUSTROUTE THINKS)
// -------------------------------------------------------------
const matrixNetToggle = document.getElementById('matrix-net-toggle');
const matrixNetValue = document.getElementById('matrix-net-value');
const matrixBatterySlider = document.getElementById('matrix-battery-slider');
const matrixBatteryValue = document.getElementById('matrix-battery-value');
const matrixTempSlider = document.getElementById('matrix-temp-slider');
const matrixTempValue = document.getElementById('matrix-temp-value');
const matrixRamSlider = document.getElementById('matrix-ram-slider');
const matrixRamValue = document.getElementById('matrix-ram-value');
const matrixSensitivitySlider = document.getElementById('matrix-sensitivity-slider');
const matrixSensitivityValue = document.getElementById('matrix-sensitivity-value');
const matrixComplexitySlider = document.getElementById('matrix-complexity-slider');
const matrixComplexityValue = document.getElementById('matrix-complexity-value');

const matrixRoutingMode = document.getElementById('matrix-routing-mode');
const matrixRoutingModel = document.getElementById('matrix-routing-model');
const matrixRoutingReason = document.getElementById('matrix-routing-reason');
const matrixFlowDiagram = document.getElementById('routing-flow-diagram');

// Event binds
if (matrixNetToggle) matrixNetToggle.addEventListener('change', function() { window.updateDecisionEngineImpl(); });
if (matrixBatterySlider) {
    matrixBatterySlider.addEventListener('input', (e) => {
        matrixBatteryValue.innerText = `${e.target.value}%`;
        window.updateDecisionEngineImpl();
    });
}
if (matrixTempSlider) {
    matrixTempSlider.addEventListener('input', (e) => {
        matrixTempValue.innerText = e.target.value + '\u00B0C';
        window.updateDecisionEngineImpl();
    });
}
if (matrixRamSlider) {
    matrixRamSlider.addEventListener('input', (e) => {
        matrixRamValue.innerText = `${(e.target.value / 1000).toFixed(1)} GB`;
        window.updateDecisionEngineImpl();
    });
}
if (matrixSensitivitySlider) {
    matrixSensitivitySlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        matrixSensitivityValue.innerText = getScaleLabel(val);
        matrixSensitivityValue.className = `control-val ${getScaleColorClass(val)}`;
        window.updateDecisionEngineImpl();
    });
}
if (matrixComplexitySlider) {
    matrixComplexitySlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        matrixComplexityValue.innerText = getScaleLabel(val);
        matrixComplexityValue.className = `control-val ${getScaleColorClass(val)}`;
        window.updateDecisionEngineImpl();
    });
}

function getScaleLabel(val) {
    if (val <= 3) return `Low (${val}/10)`;
    if (val <= 6) return `Moderate (${val}/10)`;
    if (val <= 8) return `High (${val}/10)`;
    return `Extreme (${val}/10)`;
}

function getScaleColorClass(val) {
    if (val <= 3) return 'text-green';
    if (val <= 6) return 'text-yellow';
    return 'text-red';
}

window.updateDecisionEngineImpl = function() {
    if (!matrixNetToggle) return;
    const isOnline = matrixNetToggle.checked;
    const battery = parseInt(matrixBatterySlider.value);
    const temp = parseInt(matrixTempSlider.value);
    const ram = parseInt(matrixRamSlider.value);
    const sensitivity = parseInt(matrixSensitivitySlider.value);
    const complexity = parseInt(matrixComplexitySlider.value);

    // Update net badge
    if (isOnline) {
        matrixNetValue.innerText = 'ONLINE';
        matrixNetValue.className = 'badge bg-green';
    } else {
        matrixNetValue.innerText = 'OFFLINE';
        matrixNetValue.className = 'badge bg-red';
    }

    let mode = 'LOCAL';
    let model = 'Qwen-2.5-3B-Instruct (Quantized)';
    let reason = 'Device hardware healthy. Executing locally to guarantee medical report privacy.';
    let diagramHtml = '';

    if (!isOnline) {
        mode = 'LOCAL';
        if (battery < 20 || temp > 42) {
            model = 'Phi-3-Mini (3B) - Low-Power';
            reason = 'Network offline & battery low. Routing locally to low-power model to avoid shut down.';
            diagramHtml = `<div class="flow-node-badge cyan">PHONE</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge">Orchestrator</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge text-green">LOCAL PHI-3 (3B)</div>`;
        } else {
            model = 'Qwen-2.5-3B-Instruct (Quantized)';
            reason = 'Network is offline. Forcing local GGUF execution on-device.';
            diagramHtml = `<div class="flow-node-badge cyan">PHONE</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge">Orchestrator</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge text-green">LOCAL QWEN (3B)</div>`;
        }
    } else if (sensitivity >= 7) {
        if (complexity >= 7) {
            mode = 'HYBRID';
            model = 'MediaExtractor (Local) + Cloud GPT-4o';
            reason = 'Highly complex & sensitive. Redacting PII locally first, sending minimized payload to Cloud.';
            diagramHtml = `<div class="flow-node-badge cyan">PHONE</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge">MediaExtractor</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge text-cyan">CLOUD GPT-4o</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge">Verification</div>`;
        } else {
            mode = 'LOCAL';
            model = 'Qwen-2.5-3B-Instruct (Quantized)';
            reason = 'Sensitive local prescription. Retaining full execution locally to prevent data leaks.';
            diagramHtml = `<div class="flow-node-badge cyan">PHONE</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge">Orchestrator</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge text-green">LOCAL QWEN (3B)</div>`;
        }
    } else if (battery < 15) {
        mode = 'CLOUD';
        model = 'Cloud LLM';
        reason = 'Device battery critical (<15%). Offloading diagnostic computation to Cloud.';
        diagramHtml = `<div class="flow-node-badge cyan">PHONE</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge text-red">CLOUD LLM</div>`;
    } else if (temp > 45) {
        mode = 'CLOUD';
        model = 'Cloud LLM';
        reason = 'Thermal limit exceeded (>45\u00B0C). Offloading execution to prevent CPU throttling.';
        diagramHtml = `<div class="flow-node-badge cyan">PHONE</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge text-red">CLOUD LLM</div>`;
    } else if (complexity >= 8) {
        mode = 'CLOUD';
        model = 'Cloud Reasoning LLM (GPT-4o)';
        reason = 'Extremely complex reasoning. Leveraging high-parameter cloud model.';
        diagramHtml = `<div class="flow-node-badge cyan">PHONE</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge text-red">CLOUD GPT-4o</div>`;
    } else {
        mode = 'LOCAL';
        model = 'Qwen-2.5-3B-Instruct (Quantized)';
        reason = 'Standard prompt. Executing locally to save cloud usage quota.';
        diagramHtml = `<div class="flow-node-badge cyan">PHONE</div> <div class="flow-arrow-text">➔</div> <div class="flow-node-badge text-green">LOCAL QWEN (3B)</div>`;
    }

    matrixRoutingMode.innerText = mode;
    matrixRoutingModel.innerText = model;
    matrixRoutingReason.innerText = reason;
    matrixFlowDiagram.innerHTML = diagramHtml;

    // Apply color styling
    matrixRoutingMode.className = 'decision-mode';
    if (mode === 'LOCAL') {
        matrixRoutingMode.style.color = '#39ff14';
        matrixRoutingMode.style.textShadow = '0 0 15px rgba(57, 255, 20, 0.4)';
    } else if (mode === 'CLOUD') {
        matrixRoutingMode.style.color = '#ef4444';
        matrixRoutingMode.style.textShadow = '0 0 15px rgba(239, 68, 68, 0.4)';
    } else {
        matrixRoutingMode.style.color = '#00f2fe';
        matrixRoutingMode.style.textShadow = '0 0 15px rgba(0, 242, 254, 0.4)';
    }
}

window.updateDecisionEngineImpl();

// -------------------------------------------------------------
// 6. VIRTUAL SMARTPHONE MODAL HANDLER
// -------------------------------------------------------------
const openSimBtn = document.getElementById('open-sim-btn');
const phoneModal = document.getElementById('phone-modal');

if (openSimBtn) {
    openSimBtn.addEventListener('click', () => {
        phoneModal.className = 'phone-modal-active';
    });
}

window.closePhoneSimulator = function() {
    phoneModal.className = 'phone-modal-inactive';
}

// -------------------------------------------------------------
// 7. SMARTPHONE WORKFLOW STEP LOGIC
// -------------------------------------------------------------
const screenConfig = document.getElementById('screen-config');
const screenRecommendation = document.getElementById('screen-recommendation');
const screenDownload = document.getElementById('screen-download');
const screenDashboard = document.getElementById('screen-dashboard');
const appNavBar = document.getElementById('app-nav-bar');

// Variables for user settings
window.appRam = 16;
window.appBattery = 80;
window.appTemp = 32;
window.appNetwork = 'online';
let recommendedModel = '';

window.goToRecommendation = function() {
    window.appRam = parseInt(document.getElementById('setup-ram').value);
    window.appBattery = 80;
    window.appTemp = 32;
    window.appNetwork = 'online';

    // Model selection mapping logic (Suggest Qwen/Gemma)
    let modelName = '';
    let modelSize = '';
    let modelSpeed = '';
    let modelRam = '';

    if (appRam >= 16) {
        modelName = 'Phi-3.5-MoE (6B) - Mobile Native';
        modelSize = '3.8 GB';
        modelSpeed = '20 tokens/sec';
        modelRam = '4.5 GB';
    } else if (appRam >= 12) {
        modelName = 'Qwen-2.5-3B-Instruct (Quantized)';
        modelSize = '1.9 GB';
        modelSpeed = '26 tokens/sec';
        modelRam = '2.6 GB';
    } else {
        modelName = 'Gemma-2-2B-IT (Quantized)';
        modelSize = '1.6 GB';
        modelSpeed = '32 tokens/sec';
        modelRam = '2.2 GB';
    }

    // Set variables to display
    recommendedModel = modelName;
    document.getElementById('recommended-model-name').innerText = modelName;
    document.getElementById('rec-model-size').innerText = modelSize;
    document.getElementById('rec-model-speed').innerText = modelSpeed;
    document.getElementById('rec-model-ram').innerText = modelRam;

    // Register dynamic developer adjustments inside Phone Option tab
    window.updateDevTelemetryImpl = function() {
        const batterySelect = document.getElementById('dev-battery');
        const tempSelect = document.getElementById('dev-temp');
        const netSelect = document.getElementById('dev-network');

        if (batterySelect) window.appBattery = parseInt(batterySelect.value);
        if (tempSelect) window.appTemp = parseInt(tempSelect.value);
        if (netSelect) window.appNetwork = netSelect.value;

        // Sync App Dashboard status indicators
        const appBarRam = document.getElementById('app-bar-ram');
        const appBarTemp = document.getElementById('app-bar-temp');
        const appBarNet = document.getElementById('app-bar-net');

        if (appBarTemp) appBarTemp.innerText = appTemp + '\u00B0C';
        if (appBarNet) {
            appBarNet.innerText = appNetwork.toUpperCase();
            if (appNetwork === 'offline') {
                appBarNet.style.color = '#ef4444';
            } else {
                appBarNet.style.color = '#39ff14';
            }
        }

        // Sync Diagnostics Tab visual details
        const diagTemp = document.getElementById('diag-temp');
        const diagCpu = document.getElementById('diag-cpu');
        const diagTokens = document.getElementById('diag-tokens');
        if (diagTemp) diagTemp.innerText = appTemp + '\u00B0C';

        // Dynamic rule checklist feedback inside Device Tab
        const ruleSensitive = document.getElementById('dev-rule-sensitive');
        const rulePower = document.getElementById('dev-rule-power');
        const ruleBattery = document.getElementById('dev-rule-battery');

        if (appNetwork === 'offline') {
            if (ruleSensitive) ruleSensitive.innerHTML = 'FORCED LOCAL <span class="badge bg-green">OFFLINE LINK</span>';
            if (rulePower) rulePower.innerHTML = 'LOCAL INFERENCE ACTIVE';
        } else {
            if (ruleSensitive) ruleSensitive.innerHTML = 'SAFE ON DEVICE';
            if (rulePower) rulePower.innerHTML = 'OPTIMAL';
        }

        if (appBattery < 15) {
            if (ruleBattery) ruleBattery.innerHTML = 'CRITICAL (<span class="text-red">OFFLOAD CLOUD</span>)';
            if (diagCpu) diagCpu.innerText = '12%';
            if (diagTokens) diagTokens.innerText = '8 tok/sec';
        } else if (appTemp > 45) {
            if (ruleBattery) ruleBattery.innerHTML = 'THERMAL FALLBACK (<span class="text-red">OFFLOAD</span>)';
            if (diagCpu) diagCpu.innerText = '15%';
            if (diagTokens) diagTokens.innerText = '10 tok/sec';
        } else {
            if (ruleBattery) ruleBattery.innerHTML = 'SUFFICIENT';
            if (diagCpu) diagCpu.innerText = '42%';
            if (diagTokens) diagTokens.innerText = '18 tok/sec';
        }
    }

    // Update screen visibility
    screenConfig.className = 'phone-screen-hidden';
    screenRecommendation.className = 'phone-screen-active';
}

window.startModelDownload = function() {
    screenRecommendation.className = 'phone-screen-hidden';
    screenDownload.className = 'phone-screen-active';

    const progressBar = document.getElementById('model-download-progress');
    const downloadPct = document.getElementById('download-pct-value');
    const downloadStatus = document.getElementById('download-status');
    const chipStatus = document.getElementById('chip-status');

    let pct = 0;
    const interval = setInterval(() => {
        pct += 5;
        progressBar.style.width = `${pct}%`;
        downloadPct.innerText = `${pct}%`;

        if (pct === 35) downloadStatus.innerText = 'Unpacking weights...';
        if (pct === 70) downloadStatus.innerText = 'Initializing NPU engine...';
        if (pct === 90) downloadStatus.innerText = 'Benchmarking RAM state...';

        if (pct >= 100) {
            clearInterval(interval);
            chipStatus.innerText = 'READY';
            chipStatus.style.color = '#39ff14';
            downloadStatus.innerText = 'Local Model Initialized Successfully!';
            
            setTimeout(() => {
                // Open App Dashboard
                screenDownload.className = 'phone-screen-hidden';
                screenDashboard.className = 'phone-screen-active';
                appNavBar.style.display = 'flex';
                
                // Sync status bar
                document.getElementById('app-bar-ram').innerText = `RAM: 7.2GB`;
                document.getElementById('app-bar-temp').innerText = appTemp + '\u00B0C';
                document.getElementById('app-bar-net').innerText = appNetwork.toUpperCase();
                
                // Initial Chart rendering
                initMobileCharts();
            }, 800);
        }
    }, 100);
}

// Navigation handled inside index.html head script

// -------------------------------------------------------------
// 8. SIMULATED APP CHAT AND AGENT THINKING LOGIC
// -------------------------------------------------------------
const chatViewport = document.getElementById('chat-viewport');
const appChatInput = document.getElementById('app-chat-input');
const chatThinkingBox = document.getElementById('chat-thinking-box');

const appPresets = {
    1: {
        text: "Rx: Patient Sarah Smith. Email: sarah.smith@email.com. Fortis Hospital. Diagnosis: Bacterial bronchitis. Prescribed: Amoxicillin 500mg - 3 times daily for 7 days.",
        mode: "LOCAL",
        response: "Amoxicillin is a penicillin-class antibiotic recommended for bacterial bronchitis. Dose: 500mg 3x daily. Patient data sanitized locally.\n\n*(Note: This output is a clinical simulation for demonstration. Please refer to nearby specialist contacts under the Device/Doctors panel for official medical guidance.)*"
    },
    2: {
        text: "Explain the pharmacological differences between Amoxicillin and standard Penicillin.",
        mode: "CLOUD",
        response: "Penicillin has a narrow spectrum targeting Gram-positive bacteria, whereas Amoxicillin has a broader spectrum covering Gram-negative strains due to its amino group structure.\n\n*(Note: This output is a clinical simulation for demonstration. Please refer to nearby specialist contacts under the Device/Doctors panel for official medical guidance.)*"
    },
    3: {
        text: "Patient John Doe, DOB 12-05-1980. Find cardiologist nearby Bannerghatta Bangalore.",
        mode: "HYBRID",
        response: "PII mask complete. Directory Surfer Agent has located nearby Cardiologists: Dr. Arvind Kumar (+91 98450 12345) at Fortis Bannerghatta Road Bangalore.\n\n*(Note: This output is a clinical simulation for demonstration. Please refer to nearby specialist contacts under the Device/Doctors panel for official medical guidance.)*",
        showDoctors: true
    },
    4: {
        text: "Generate historical patient health summary log.",
        mode: "LOCAL",
        response: "Summary: Historical logs parsed locally. Key parameter trends indicate Hemoglobin is currently Low (9.2 g/dL) and Vitamin D3 is deficient (18 ng/mL).\n\n*(Note: This output is a clinical simulation for demonstration. Please refer to nearby specialist contacts under the Device/Doctors panel for official medical guidance.)*"
    }
};

window.triggerAppPresetImpl = function(id) {
    const data = appPresets[id];
    appendBubble('user', data.text);
    runAgentThinkingAnimation(data);
}

window.triggerCustomAppQueryImpl = function() {
    const query = appChatInput.value.trim();
    if (!query) return;

    appendBubble('user', query);
    appChatInput.value = '';

    // Calculate simulated routing based on query length/keywords
    let responseText = "Query compiled successfully. Data processed locally to keep parameters safe.";
    let mode = "LOCAL";
    let showDoctors = false;

    if (query.toLowerCase().includes("cardiologist") || query.toLowerCase().includes("doctor") || query.toLowerCase().includes("specialist")) {
        responseText = appPresets[3].response;
        mode = "HYBRID";
        showDoctors = true;
    } else if (query.toLowerCase().includes("pharmacological") || query.toLowerCase().includes("penicillin") || query.toLowerCase().includes("amoxicillin")) {
        responseText = appPresets[2].response;
        mode = window.appNetwork === 'offline' ? "LOCAL" : "CLOUD";
    } else if (query.toLowerCase().includes("summary") || query.toLowerCase().includes("history") || query.toLowerCase().includes("log")) {
        responseText = appPresets[4].response;
        mode = "LOCAL";
    }

    // Ensure disclaimer is appended
    if (!responseText.includes("simulation")) {
        responseText += "\n\n*(Note: This output is a clinical simulation for demonstration. Please refer to nearby specialist contacts under the Device/Doctors panel for official medical guidance.)*";
    }

    const data = {
        mode: mode,
        response: responseText,
        showDoctors: showDoctors
    };

    runAgentThinkingAnimation(data);
}

function appendBubble(sender, content) {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${sender}`;
    bubble.innerHTML = sender === 'user' ? `<strong>You:</strong> ${content}` : `<strong>Orchestrator:</strong> ${content}`;
    chatViewport.appendChild(bubble);
    chatViewport.scrollTop = chatViewport.scrollHeight;
}

function runAgentThinkingAnimation(data) {
    chatThinkingBox.classList.remove('hidden');
    
    const steps = [
        { id: 'step-task', label: '1. Task Analyzer ➔ ' },
        { id: 'step-orchestrator', label: '2. OrchestratorAgent ➔ ' },
        { id: 'step-extractor', label: '3. MediaExtractorAgent ➔ ' },
        { id: 'step-surfer', label: '4. DirectorySurferAgent ➔ ' },
        { id: 'step-routing', label: '5. Routing Engine ➔ ' },
        { id: 'step-reasoning', label: '6. ReasoningAgent ➔ ' },
        { id: 'step-safety', label: '7. Safety Agent ➔ ' },
        { id: 'step-verification', label: '8. Verification Agent ➔ ' }
    ];

    // Reset status labels
    steps.forEach(step => {
        document.getElementById(step.id).innerHTML = `${step.label}<span class="badge-waiting">WAITING</span>`;
    });

    let index = 0;
    
    function runNextStep() {
        if (index >= steps.length) {
            // Processing done
            setTimeout(() => {
                chatThinkingBox.classList.add('hidden');
                appendBubble('assistant', data.response);
                
                if (data.showDoctors) {
                    setTimeout(() => {
                        // Open Doctor layout page
                        switchPhoneScreen('doctors', document.querySelectorAll('.nav-item')[0]);
                    }, 1000);
                }
            }, 500);
            return;
        }

        const step = steps[index];
        const labelEl = document.getElementById(step.id);
        
        // Mark active
        labelEl.innerHTML = `${step.label}<span class="badge-running">RUNNING</span>`;

        let delay = 300;
        if (step.id === 'step-reasoning') delay = data.mode === 'LOCAL' ? 600 : 1200; // Cloud network lag

        setTimeout(() => {
            let badgeText = 'COMPLETE';
            
            if (step.id === 'step-routing') {
                badgeText = data.mode;
            } else if (step.id === 'step-surfer' && !data.showDoctors) {
                badgeText = 'SKIPPED';
            }

            labelEl.innerHTML = `${step.label}<span class="badge-complete">${badgeText}</span>`;
            index++;
            runNextStep();
        }, delay);
    }

    runNextStep();
}

window.goBackToDashboard = function() {
    switchPhoneScreen('dashboard', document.querySelectorAll('.nav-item')[0]);
}

// -------------------------------------------------------------
// 9. APP TABBED CHARTS (CHART.JS INITIATION)
// -------------------------------------------------------------
let mobileChartInstance = null;
let mobileReportsCount = 3;

window.initMobileCharts = function() {
    const chartContainer = document.querySelector('.mobile-chart-box');
    if (typeof Chart === 'undefined') {
        console.warn("Chart.js is offline or unavailable. Using HTML embedded SVG fallback chart.");
        initDeviceChart();
        return;
    }
    
    // Hide SVG element and show Canvas
    const fallbackSvg = document.getElementById('mobileFallbackSvg');
    if (fallbackSvg) fallbackSvg.style.display = 'none';
    
    const canvasEl = document.getElementById('mobileTrendChart');
    if (canvasEl) canvasEl.style.display = 'block';

    const ctx = canvasEl.getContext('2d');
    
    if (mobileChartInstance) {
        mobileChartInstance.destroy();
    }

    mobileChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Jan Log', 'Apr Log', 'Jul Log'],
            datasets: [{
                label: 'Hemoglobin (g/dL)',
                data: [12.8, 11.2, 9.2],
                borderColor: '#00f2fe',
                backgroundColor: 'rgba(0, 242, 254, 0.12)',
                borderWidth: 2,
                fill: true,
                tension: 0.3,
                pointRadius: 4,
                pointBackgroundColor: '#00f2fe'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8', font: { size: 9, family: 'Outfit' } }
                },
                y: {
                    min: 8, max: 15,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8', font: { size: 9, family: 'Outfit' } }
                }
            }
        }
    });

    // Also render tokens/sec chart in device tab
    initDeviceChart();
}

window.addMobileReportImpl = function() {
    const chartContainer = document.querySelector('.mobile-chart-box');
    
    // Reset status fields
    document.getElementById('hb-val-mobile').innerText = 'Optimal (13.1 g/dL)';
    document.getElementById('hb-val-mobile').className = 'param-status text-green font-bold';
    
    document.getElementById('vit-val-mobile').innerText = 'Optimal (32 ng/mL)';
    document.getElementById('vit-val-mobile').className = 'param-status text-green font-bold';

    document.getElementById('diag-note-mobile').innerHTML = "Historical trends resolved. Treatment course has successfully restored **Hemoglobin (13.1 g/dL)** and **Vitamin D3** parameters to clinical targets.";
    document.getElementById('mobile-add-btn').style.display = 'none';

    if (typeof Chart === 'undefined') {
        if (chartContainer) {
            chartContainer.innerHTML = `
                <svg viewBox="0 0 300 130" style="width: 100%; height: 100%; display: block;">
                    <!-- Grid Lines -->
                    <line x1="20" y1="10" x2="280" y2="10" stroke="rgba(255,255,255,0.03)" stroke-width="0.5"/>
                    <line x1="20" y1="40" x2="280" y2="40" stroke="rgba(255,255,255,0.03)" stroke-width="0.5"/>
                    <line x1="20" y1="70" x2="280" y2="70" stroke="rgba(255,255,255,0.03)" stroke-width="0.5"/>
                    <line x1="20" y1="100" x2="280" y2="100" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
                    
                    <!-- Line Path (12.8 -> 11.2 -> 9.2 -> 13.1) -->
                    <path d="M 40 30 L 110 60 L 180 100 L 250 25" fill="none" stroke="#00f2fe" stroke-width="2.5" />
                    
                    <!-- Area Fill -->
                    <path d="M 40 30 L 110 60 L 180 100 L 250 25 L 250 100 L 40 100 Z" fill="rgba(0, 242, 254, 0.08)" />
                    
                    <!-- Data Points -->
                    <circle cx="40" cy="30" r="4" fill="#00f2fe" />
                    <circle cx="110" cy="60" r="4" fill="#00f2fe" />
                    <circle cx="180" cy="100" r="4" fill="#ef4444" />
                    <circle cx="250" cy="25" r="4" fill="#39ff14" /> <!-- Recovered -->
                    
                    <!-- Labels -->
                    <text x="40" y="116" fill="#94a3b8" font-size="8" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif">Jan Log</text>
                    <text x="110" y="116" fill="#94a3b8" font-size="8" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif">Apr Log</text>
                    <text x="180" y="116" fill="#94a3b8" font-size="8" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif">Jul Log</text>
                    <text x="250" y="116" fill="#94a3b8" font-size="8" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif">Oct Log</text>
                    
                    <!-- Values -->
                    <text x="40" y="20" fill="#00f2fe" font-size="8" font-weight="700" text-anchor="middle" font-family="'JetBrains Mono', monospace">12.8</text>
                    <text x="110" y="50" fill="#00f2fe" font-size="8" font-weight="700" text-anchor="middle" font-family="'JetBrains Mono', monospace">11.2</text>
                    <text x="180" y="90" fill="#ef4444" font-size="8" font-weight="700" text-anchor="middle" font-family="'JetBrains Mono', monospace">9.2</text>
                    <text x="250" y="15" fill="#39ff14" font-size="8" font-weight="700" text-anchor="middle" font-family="'JetBrains Mono', monospace">13.1</text>
                </svg>
            `;
        }
        return;
    }

    mobileReportsCount++;
    mobileChartInstance.data.labels.push('Oct Log (Sim)');
    mobileChartInstance.data.datasets[0].data.push(13.1);
    mobileChartInstance.update();
}

// -------------------------------------------------------------
// 10. SMARTWATCH PAIRING TIMEOUT SIMULATION
// -------------------------------------------------------------
const watchModal = document.getElementById('watch-modal');
const stepsVal = document.getElementById('mobile-steps-val');
const hrVal = document.getElementById('mobile-hr-val');
const calorieVal = document.getElementById('mobile-cal-val');
const coachAdvice = document.getElementById('fitness-coach-advice');
const wearableLabel = document.getElementById('wearable-status-label');
const pairBtn = document.getElementById('pair-watch-btn');

window.pairWearableWatchImpl = function() {
    watchModal.className = 'watch-modal-active';
    
    setTimeout(() => {
        watchModal.className = 'watch-modal-inactive';
        
        // Sync paired state values
        stepsVal.innerText = '8,432';
        hrVal.innerText = '76 BPM';
        calorieVal.innerText = '480';
        wearableLabel.innerText = 'Connected: SustainoBand ✓';
        wearableLabel.style.color = '#39ff14';
        pairBtn.style.display = 'none';
        
        coachAdvice.innerText = "SustainoBand V1 Connected. Daily steps synced: 84% targets complete. Expending calories at 4.2 kcal/min. Active heart rate remains stable.";
    }, 2000);
}

window.updateFitnessTargetsImpl = function() {
    const stepsInput = parseInt(document.getElementById('target-steps-input').value);
    const stepsTargetText = document.querySelector('.fitness-stat-card p');
    if (stepsTargetText) {
        stepsTargetText.innerText = `Target: ${stepsInput}`;
    }
}

// -------------------------------------------------------------
// 11. DEVICE INFERENCE PERFORMANCE CHART
// -------------------------------------------------------------
let deviceChartInstance = null;

window.initDeviceChart = function() {
    const devChartWrapper = document.querySelector('.chart-wrapper');
    if (typeof Chart === 'undefined') {
        console.warn("Chart.js is offline or unavailable. Using HTML embedded SVG performance chart.");
        return;
    }
    
    // Hide SVG element and show Canvas
    const fallbackSvg = document.getElementById('deviceFallbackSvg');
    if (fallbackSvg) fallbackSvg.style.display = 'none';
    
    const canvasEl = document.getElementById('inferenceSpeedChart');
    if (canvasEl) canvasEl.style.display = 'block';

    const ctx = canvasEl.getContext('2d');
    
    if (deviceChartInstance) {
        deviceChartInstance.destroy();
    }

    deviceChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Token 1', 'Token 10', 'Token 20', 'Token 50', 'Token 100'],
            datasets: [{
                label: 'Tokens per Second',
                data: [4.2, 18.1, 18.3, 18.0, 18.2],
                backgroundColor: 'rgba(57, 255, 20, 0.25)',
                borderColor: '#39ff14',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', font: { size: 8, family: 'Outfit' } }
                },
                y: {
                    min: 0, max: 25,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8', font: { size: 8, family: 'Outfit' } }
                }
            }
        }
    });
}

// Initial triggers
window.addEventListener('DOMContentLoaded', () => {
    if (window.updateDecisionEngineImpl) window.updateDecisionEngineImpl();
});
