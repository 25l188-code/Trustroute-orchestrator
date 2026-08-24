package core

fun main() {
    println("======================================================================")
    println("TRUSTROUTE CORE ENGINE: MULTI-AGENT ORCHESTRATION & ROUTING TEST SUITE")
    println("======================================================================\n")

    val localInference = LocalInferenceWrapper()
    val router = TrustRouteRouter()
    val privacyAgent = PrivacyAgent()
    val orchestrator = AgentManager(localInference, router, privacyAgent)

    // Benchmark the local models first
    println("--- BENCHMARKING ON-DEVICE LOCAL MODELS ---")
    val phiBenchmark = localInference.initializeModel("Phi-3-Mini (3B)")
    println("Model: ${phiBenchmark.modelName}")
    println("  RAM Footprint: ${phiBenchmark.memoryUsageMb} MB")
    println("  First-Token Latency: ${phiBenchmark.firstTokenLatencyMs} ms")
    println("  Speed: ${phiBenchmark.tokensPerSecond} tok/sec")
    println("  Thermal Delta: +${phiBenchmark.thermalDeltaCelsius}°C\n")

    val qwenBenchmark = localInference.initializeModel("Qwen-2.5-7B-Instruct (Quantized)")
    println("Model: ${qwenBenchmark.modelName}")
    println("  RAM Footprint: ${qwenBenchmark.memoryUsageMb} MB")
    println("  First-Token Latency: ${qwenBenchmark.firstTokenLatencyMs} ms")
    println("  Speed: ${qwenBenchmark.tokensPerSecond} tok/sec")
    println("  Thermal Delta: +${qwenBenchmark.thermalDeltaCelsius}°C\n")

    // SCENARIO 1: Offline Image OCR (Typical phone-only period task)
    println("--- SCENARIO 1: OFFLINE MEDICAL PRESCRIPTION OCR (RED LIGHT WINDOW) ---")
    val request1 = TaskRequest(
        id = "TASK-001",
        content = "Prescription image upload. Contain prescription info.",
        type = TaskType.IMAGE_OCR,
        estimatedComplexity = 5,
        dataSensitivityLevel = 8 // High sensitivity because it contains health/patient data
    )
    val device1 = DeviceStatus(
        batteryPercentage = 85,
        temperatureCelsius = 34.5f,
        isNetworkAvailable = false, // OFFLINE
        availableRamMb = 3200
    )
    runAndPrintTrace(orchestrator, request1, device1)

    // SCENARIO 2: Low Battery, Online
    println("--- SCENARIO 2: LOW BATTERY WITH CLOUD OFFLOAD ---")
    val request2 = TaskRequest(
        id = "TASK-002",
        content = "Explain the pharmacological difference between Amoxicillin and penicillin.",
        type = TaskType.TEXT_QUERY,
        estimatedComplexity = 6,
        dataSensitivityLevel = 3 // General query
    )
    val device2 = DeviceStatus(
        batteryPercentage = 8, // CRITICAL BATTERY
        temperatureCelsius = 36.0f,
        isNetworkAvailable = true,
        availableRamMb = 4100
    )
    runAndPrintTrace(orchestrator, request2, device2)

    // SCENARIO 3: Highly Sensitive Data, Online Hybrid Routing
    println("--- SCENARIO 3: SENSITIVE HEALTH DATA + COMPLEX QUERY (HYBRID PIPELINE) ---")
    val request3 = TaskRequest(
        id = "TASK-003",
        content = "Patient John Doe, Email: john.doe@email.com, Phone: 9876543210. Patient ID: PID-10293. Review medication Amoxicillin 500mg.",
        type = TaskType.TEXT_QUERY,
        estimatedComplexity = 8, // Complex analysis
        dataSensitivityLevel = 9 // Extremely sensitive
    )
    val device3 = DeviceStatus(
        batteryPercentage = 75,
        temperatureCelsius = 38.0f,
        isNetworkAvailable = true,
        availableRamMb = 3800
    )
    runAndPrintTrace(orchestrator, request3, device3)

    // SCENARIO 4: Offline with Extreme Thermal Throttling
    println("--- SCENARIO 4: OFFLINE DEV STATE WITH HIGH THERMAL LOAD ---")
    val request4 = TaskRequest(
        id = "TASK-004",
        content = "Summarize medical report findings.",
        type = TaskType.DOCUMENT_SUMMARY,
        estimatedComplexity = 4,
        dataSensitivityLevel = 4
    )
    val device4 = DeviceStatus(
        batteryPercentage = 50,
        temperatureCelsius = 47.5f, // OVERHEATING (> 45°C)
        isNetworkAvailable = false, // OFFLINE, must run local
        availableRamMb = 2900
    )
    runAndPrintTrace(orchestrator, request4, device4)
}

fun runAndPrintTrace(orchestrator: AgentManager, request: TaskRequest, device: DeviceStatus) {
    val trace = orchestrator.execute(request, device)
    
    println("TaskId: ${trace.taskId}")
    println("Network: ${if (device.isNetworkAvailable) "ONLINE" else "OFFLINE"} | Battery: ${device.batteryPercentage}% | Temp: ${device.temperatureCelsius}°C")
    println("Routing Decision: ${trace.routingDecision.mode} (${trace.routingDecision.targetModel})")
    println("Reason: ${trace.routingDecision.reason}")
    println("Payload Size: Original = ${trace.originalSize} chars ➔ Minimized = ${trace.minimizedSize} chars (Reduction: ${((trace.originalSize - trace.minimizedSize).toDouble() / trace.originalSize * 100).toInt()}%)")
    println("Response: ${trace.finalResponse}")
    println("Verification confidence: ${trace.verificationConfidence * 100}%")
    println("Execution Trace:")
    trace.agentLogs.forEach { log ->
        println("  - [${log.agentName}] [${log.status}] (took ${log.durationMs}ms)")
        println("      In:  ${log.inputSummary}")
        println("      Out: ${log.outputSummary}")
    }
    println("Total Processing Latency: ${trace.totalDurationMs} ms")
    println("======================================================================\n")
}
