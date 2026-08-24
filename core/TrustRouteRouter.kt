package core

class TrustRouteRouter {

    fun routeTask(request: TaskRequest, status: DeviceStatus): RoutingDecision {
        // Rule 1: Forced offline mode
        if (!status.isNetworkAvailable) {
            val selectedModel = if (status.batteryPercentage < 20 || status.temperatureCelsius > 42.0f) {
                "Phi-3-Mini (3B) - Low-Power"
            } else {
                "Qwen-2.5-7B-Instruct (Quantized)"
            }
            return RoutingDecision(
                mode = RoutingMode.LOCAL,
                targetModel = selectedModel,
                reason = "Network offline. Executing locally using optimized on-device model."
            )
        }

        // Rule 2: High Sensitivity Data (PII/Health/Financial)
        if (request.dataSensitivityLevel >= 7) {
            return if (request.estimatedComplexity >= 7) {
                RoutingDecision(
                    mode = RoutingMode.HYBRID,
                    targetModel = "Local (Privacy Redactor) + Cloud (Deep Reasoning LLM)",
                    reason = "High sensitivity & high complexity. Redacting PII locally, sending anonymized payload to Cloud."
                )
            } else {
                RoutingDecision(
                    mode = RoutingMode.LOCAL,
                    targetModel = "Qwen-2.5-7B-Instruct (Quantized)",
                    reason = "High sensitivity, moderate complexity. Restricting execution entirely to on-device hardware."
                )
            }
        }

        // Rule 3: Extreme Thermal or Low Battery Constraints
        if (status.batteryPercentage < 15) {
            return RoutingDecision(
                mode = RoutingMode.CLOUD,
                targetModel = "Cloud Reasoning LLM",
                reason = "Device battery critical (${status.batteryPercentage}%). Offloading inference execution to save power."
            )
        }

        if (status.temperatureCelsius > 45.0f) {
            return RoutingDecision(
                mode = RoutingMode.CLOUD,
                targetModel = "Cloud Reasoning LLM",
                reason = "Device thermal state critical (${status.temperatureCelsius}°C). Offloading to prevent hardware throttling."
            )
        }

        // Rule 4: Task Complexity Decisions
        if (request.estimatedComplexity >= 8) {
            return RoutingDecision(
                mode = RoutingMode.CLOUD,
                targetModel = "Cloud Heavy Reasoning LLM (GPT-4o/Claude-3.5)",
                reason = "Highly complex reasoning task. Leveraging cloud models for optimal output."
            )
        }

        // Rule 5: Standard execution defaults to local to maximize privacy and offline capability
        return RoutingDecision(
            mode = RoutingMode.LOCAL,
            targetModel = "Qwen-2.5-7B-Instruct (Quantized)",
            reason = "Standard task. Defaulting to local model to minimize bandwidth and preserve cloud quota."
        )
    }
}
