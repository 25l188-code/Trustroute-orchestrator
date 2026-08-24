package core

enum class RoutingMode {
    LOCAL,
    CLOUD,
    HYBRID
}

enum class TaskType {
    TEXT_QUERY,
    IMAGE_OCR,
    DOCUMENT_SUMMARY,
    REASONING_MATH
}

data class TaskRequest(
    val id: String,
    val content: String,
    val type: TaskType,
    val estimatedComplexity: Int, // Scale 1-10
    val dataSensitivityLevel: Int // Scale 1-10
)

data class DeviceStatus(
    val batteryPercentage: Int,
    val temperatureCelsius: Float,
    val isNetworkAvailable: Boolean,
    val availableRamMb: Long
)

data class RoutingDecision(
    val mode: RoutingMode,
    val targetModel: String,
    val reason: String
)

data class AgentLog(
    val agentName: String,
    val status: String,
    val inputSummary: String,
    val outputSummary: String,
    val durationMs: Long
)

data class ExecutionTrace(
    val taskId: String,
    val originalSize: Int,
    val minimizedSize: Int,
    val routingDecision: RoutingDecision,
    val agentLogs: List<AgentLog>,
    val finalResponse: String,
    val verificationConfidence: Float, // Scale 0.0 - 1.0
    val totalDurationMs: Long,
    val deviceStatus: DeviceStatus
)
