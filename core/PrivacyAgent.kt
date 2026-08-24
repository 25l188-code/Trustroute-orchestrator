package core

import java.util.regex.Pattern

class PrivacyAgent {

    // Redaction patterns
    private val emailPattern = Pattern.compile("[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}")
    private val phonePattern = Pattern.compile("(\\+?\\d{1,3}[- ]?)?\\d{10}")
    private val creditCardPattern = Pattern.compile("\\b\\d{4}[- ]?\\d{4}[- ]?\\d{4}[- ]?\\d{4}\\b")
    private val patientIdPattern = Pattern.compile("PID-\\d{5,8}")

    data class RedactionResult(
        val redactedText: String,
        val tokenMap: Map<String, String>,
        val originalSize: Int,
        val redactedSize: Int
    )

    fun redactPII(inputText: String): RedactionResult {
        val tokenMap = mutableMapOf<String, String>()
        var processedText = inputText
        var tokenCounter = 1

        // Redact Emails
        val emailMatcher = emailPattern.matcher(processedText)
        val emails = mutableListOf<String>()
        while (emailMatcher.find()) {
            emails.add(emailMatcher.group())
        }
        for (email in emails.distinct()) {
            val token = "[EMAIL_$tokenCounter]"
            tokenMap[token] = email
            processedText = processedText.replace(email, token)
            tokenCounter++
        }

        // Redact Phone Numbers
        val phoneMatcher = phonePattern.matcher(processedText)
        val phones = mutableListOf<String>()
        while (phoneMatcher.find()) {
            phones.add(phoneMatcher.group())
        }
        for (phone in phones.distinct()) {
            val token = "[PHONE_$tokenCounter]"
            tokenMap[token] = phone
            processedText = processedText.replace(phone, token)
            tokenCounter++
        }

        // Redact Credit Cards
        val ccMatcher = creditCardPattern.matcher(processedText)
        val ccs = mutableListOf<String>()
        while (ccMatcher.find()) {
            ccs.add(ccMatcher.group())
        }
        for (cc in ccs.distinct()) {
            val token = "[CARD_$tokenCounter]"
            tokenMap[token] = cc
            processedText = processedText.replace(cc, token)
            tokenCounter++
        }

        // Redact Patient IDs
        val pidMatcher = patientIdPattern.matcher(processedText)
        val pids = mutableListOf<String>()
        while (pidMatcher.find()) {
            pids.add(pidMatcher.group())
        }
        for (pid in pids.distinct()) {
            val token = "[PATIENT_ID_$tokenCounter]"
            tokenMap[token] = pid
            processedText = processedText.replace(pid, token)
            tokenCounter++
        }

        return RedactionResult(
            redactedText = processedText,
            tokenMap = tokenMap,
            originalSize = inputText.length,
            redactedSize = processedText.length
        )
    }

    /**
     * Minimizes the context by isolating task-specific data.
     * In a live app, this could use local heuristic clustering or a lightweight LLM task parser.
     */
    fun minimizeData(inputText: String, taskType: TaskType): String {
        return when (taskType) {
            TaskType.IMAGE_OCR -> {
                // Remove OCR noise, metadata, empty lines, and return only structured contents
                inputText.lines()
                    .map { it.trim() }
                    .filter { it.isNotEmpty() && !it.startsWith("#") && !it.startsWith("Page") }
                    .joinToString("\n")
            }
            TaskType.DOCUMENT_SUMMARY -> {
                // Exclude introductory disclaimers, license footers, and redundant legal boilerplates
                val lines = inputText.lines()
                val filteredLines = lines.filter { line ->
                    !line.contains("all rights reserved", ignoreCase = true) &&
                    !line.contains("terms of use", ignoreCase = true) &&
                    !line.contains("confidentiality notice", ignoreCase = true)
                }
                filteredLines.joinToString("\n")
            }
            else -> inputText
        }
    }

    fun restorePII(redactedResponse: String, tokenMap: Map<String, String>): String {
        var restoredText = redactedResponse
        for ((token, originalValue) in tokenMap) {
            restoredText = restoredText.replace(token, originalValue)
        }
        return restoredText
    }
}
