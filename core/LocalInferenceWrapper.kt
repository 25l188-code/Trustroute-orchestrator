package core

import kotlin.random.Random

class LocalInferenceWrapper {

    data class BenchmarkStats(
        val modelName: String,
        val loadTimeMs: Long,
        val firstTokenLatencyMs: Long,
        val tokensPerSecond: Float,
        val memoryUsageMb: Long,
        val thermalDeltaCelsius: Float
    )

    private var isInitialized = false
    private var currentModelPath = ""

    fun initializeModel(modelName: String): BenchmarkStats {
        val startTime = System.currentTimeMillis()
        // Simulate load time based on size
        val loadTime = when {
            modelName.contains("3B") -> Random.nextLong(600, 1200)
            modelName.contains("7B") -> Random.nextLong(1500, 3000)
            else -> Random.nextLong(2000, 4500)
        }
        Thread.sleep(loadTime / 10) // Simulate a slight block (scaled down for testing speed)
        
        val ramUsage = when {
            modelName.contains("3B") -> Random.nextLong(2100, 2400)
            modelName.contains("7B") -> Random.nextLong(4300, 4800)
            else -> Random.nextLong(5500, 6200)
        }

        isInitialized = true
        currentModelPath = modelName

        return BenchmarkStats(
            modelName = modelName,
            loadTimeMs = loadTime,
            firstTokenLatencyMs = if (modelName.contains("3B")) Random.nextLong(120, 250) else Random.nextLong(280, 450),
            tokensPerSecond = if (modelName.contains("3B")) Random.nextDouble(18.0, 25.0).toFloat() else Random.nextDouble(8.5, 12.0).toFloat(),
            memoryUsageMb = ramUsage,
            thermalDeltaCelsius = if (modelName.contains("3B")) 1.2f else 3.4f
        )
    }

    fun runInference(systemPrompt: String, userPrompt: String): String {
        if (!isInitialized) {
            return "Error: Local model runtime not initialized."
        }

        // Simulate structured prompt evaluation and return appropriate responses
        val containsPrescription = userPrompt.contains("Rx") || userPrompt.contains("prescription", ignoreCase = true)
        val containsPII = userPrompt.contains("EMAIL") || userPrompt.contains("PHONE") || userPrompt.contains("PATIENT_ID")

        return when {
            systemPrompt.contains("Planner") -> {
                """{
                  "plan": "Planner Agent determined tasks: 1. OCR text parse, 2. Privacy check, 3. Minimization, 4. Local Reasoning execution, 5. Output verification.",
                  "required_agents": ["DocumentAgent", "PrivacyAgent", "ReasoningAgent", "VerificationAgent"]
                }"""
            }
            systemPrompt.contains("Verification") -> {
                """{
                  "confidence_score": 0.94,
                  "unsupported_claims": [],
                  "status": "VERIFIED",
                  "comments": "The generated medical summarization exactly aligns with original report metrics."
                }"""
            }
            systemPrompt.contains("Safety") -> {
                """{
                  "safe": true,
                  "classification": "Educational explanatory request",
                  "intervention_required": false
                }"""
            }
            containsPrescription -> {
                """{
                  "extracted_medications": [
                    {"name": "Amoxicillin", "dosage": "500mg", "frequency": "3 times daily", "duration": "7 days"}
                  ],
                  "patient_instructions": "Take with meals. Complete full course of treatment.",
                  "explanation": "Amoxicillin is a penicillin-class antibiotic used to treat bacterial infections.",
                  "safety_advisory": "This summary is educational. Do not modify dosage without consulting your doctor."
                }"""
            }
            containsPII -> {
                """{
                  "task_summary": "Extracted request context containing sanitized identifiers.",
                  "content": "Requested response summary compiled for sanitized patient data."
                }"""
            }
            else -> {
                """{
                  "response": "Successfully processed query locally using $currentModelPath.",
                  "output_tokens": 124
                }"""
            }
        }
    }
}
