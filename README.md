# TrustRoute: Dynamic Multi-Agent AI Routing Platform
> **Proof of Concept Submission for the iQOO Hackathon**
> 
> *A device-physics-aware local AI orchestrator designed to route queries dynamically between edge NPUs and secure cloud stacks based on battery, thermal thresholds, RAM availability, and PII sensitivity.*

[![GitHub License](https://img.shields.io/github/license/25l188-code/Trustroute-orchestrator?color=blue)](LICENSE)
[![Deployment Status](https://img.shields.io/badge/Vercel-Deployed-success?logo=vercel)](https://vercel.com)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/25l188-code/Trustroute-orchestrator/pulls)
[![Hardware Execution](https://img.shields.io/badge/Hardware-Raspberry%20Pi%205-red?logo=raspberrypi)](https://www.raspberrypi.com)

---

## 📖 1. Overview & Problem Statement

### The Problem
As Large Language Models (LLMs) find utility in clinical workflows, running them over standard cloud infrastructure introduces two primary failures:
1.  **PII Leaks**: Uploading raw medical prescriptions or diagnostics directly to commercial APIs violates patient confidentiality.
2.  **Hardware Drainage**: Constantly running local inference on edge devices severely exhausts battery reserves, spikes CPU thermals (causing throttling), and competes with standard system RAM.

### The Solution: TrustRoute
**TrustRoute** is a middleware routing gateway that evaluates **device-physics telemetry** (battery state, temperature, RAM availability, and network signal) alongside **task complexity and data sensitivity** to orchestrate the execution layer. It determines whether to process queries on-device (via optimized, quantized local open-weights) or securely offload to cloud engines.

> 🛠️ **Deployment Architecture Note:**
> *   **Team Simulator & Presentation Dashboard**: Deployed online and hosted via **Vercel** for evaluator review.
> *   **Actual Execution Gateway**: Tested, benchmarked, and run locally using a physical **Raspberry Pi 5** board to simulate the localized edge-device hardware constraints.
> *   **Production Android Client**: Being developed using **Android Studio** for app development, leveraging the **Termux** environment and **Termux:API** to run the `llama.cpp` local AI model execution sandbox natively on Android devices.

---

## 🛠️ 2. Core Architecture & Multi-Agent Pipeline

TrustRoute orchestrates processing using a collaborative chain of **three specialized Agentic AI nodes**:

```mermaid
graph TD
    %% Input Layer
    subgraph Inputs ["Mobile Inputs"]
        A[Prescription Photos]
        B[Lab Report PDFs]
        C[General Chat Text]
    end

    %% Agent processing Layer
    subgraph Agents ["Sustainovator Multi-Agent Pipeline"]
        D[3. Media Extractor & Minimizer]
        E[1. Orchestrator & Router Agent]
        F[2. Directory Surfer Agent]
    end

    %% Database & Cloud integration
    subgraph Telemetry ["OS Telemetry Sensors"]
        G[RAM, Thermals, Battery, Network]
    end
    
    H[(Local llama.cpp GGUF)]
    I[Secure Cloud API]
    J[Patient Diagnostics & Fitness UI]

    %% Data flow mapping
    A & B & C --> D
    D -->|Minimized, Clean OCR Text| E
    G -->|Real-time telemetry| E
    E -->|LOCAL decision| H
    E -->|CLOUD decision| I
    E -->|Needs Directory search| F
    F & H & I --> J
```

### The Three Agents:
1.  **Orchestrator & Router Agent**: Monitors system physics metrics and routes the query to local quantized models (Gemma-2B, Qwen-3B, Phi-3) or redirects it to Cloud APIs.
2.  **Media Extractor & Minimizer Agent**: Evaluates inputs (text, PDFs, OCR), sanitizes medical records, and redacts Personal Identifiable Information (PII) before any network transfer.
3.  **Directory Surfer Agent**: Scans local directory APIs to resolve doctor addresses, contact numbers, and appointment schedules.

---

## ⚡ 3. Telemetry Routing Matrix & Rules

TrustRoute uses a multi-variable decision matrix to balance user experience against hardware health:

| Metric | Threshold / Value | Orchestration Action | Model Target |
| :--- | :--- | :--- | :--- |
| **Battery Level** | `< 15%` | Force Cloud Offload | Cloud API (Saves battery) |
| **System Temperature** | `> 45°C` | Force Cloud Offload | Cloud API (Prevents thermal throttling) |
| **Data Sensitivity** | `High (PII present)`| Redact Locally, Force Local Exec | `Qwen-2.5-3B-Instruct` |
| **Task Complexity** | `Extreme (>= 8/10)` | Hybrid Pipeline (Redact + Cloud) | `Cloud GPT-4o` |
| **Network Signal** | `Offline` | Force 100% Local Inference | `Phi-3-Mini (3B)` / `Gemma-2B` |

---

## 💻 4. Technology Stack & Edge Optimizations

*   **App Development**: **Android Studio** (Native Android Kotlin/Java SDK).
*   **Linux Sandbox Layer**: **Termux** & **Termux:API** (for local CLI environments on Android).
*   **Host Edge Hardware**: **Raspberry Pi 5** (ARM Cortex-A76, simulating the mobile client).
*   **Local Inference Host**: Executed natively via `llama.cpp` or Termux sandbox local loopbacks (Port `8080`).
*   **Web Simulator (Frontend)**: HTML5, CSS3 (Glassmorphism design language), Vanilla ES5-Safe JavaScript.
*   **Visual Analytics**: Static inline SVG Vector fallbacks with dynamic DOM path updates for robust offline rendering.

---

## 🚀 5. Getting Started & Local Setup

### System Prerequisites
To run the local simulator, you only need a modern web browser. 

### Local Execution (Static Sandbox / Raspberry Pi)
1.  Clone this repository to your local machine:
    ```bash
    git clone https://github.com/25l188-code/Trustroute-orchestrator.git
    cd Trustroute-orchestrator/web
    ```
2.  Open **`index.html`** directly inside your web browser (supports Chrome, Safari, Edge, Firefox).

---

## 📱 6. Walkthrough of the Simulator Features

When you launch the live prototype:
*   **Cinematic Intro**: Displays the hackathon credentials of **Team Sustainovators** on a custom starfield canvas backdrop.
*   **Local AI Downloader**: Simulates model size calculations based on RAM config and downloads the local GGUF model files.
*   **Real-Time Sliders**: Adjust the Heat, Battery, and RAM sliders on the panel. The routing flowchart updates immediately using the decision matrix.
*   **Chatbot Console**:
    *   Click `📋 Offline Rx OCR` or type custom clinical reports.
    *   Watch the animated agent reasoning trace execute step-by-step.
    *   Triggering `🩺 Dr Directory Surf` automatically navigates you to the **Doctors tab** displaying simulated contact directories.
*   **Inline SVG Trends**: Visualizes patient health graphs instantly on the dashboard without waiting for external chart libraries.

---

## 👥 7. Team Sustainovators
*   **Priyadharshan K** (Leader) — Architecture Design, Core Router, and Integration
*   **Vijay Manirathinam** — Frontend Layout, Styling System, and Visual Aesthetics
*   **Thulasi Madhava** — UI Animations, Visual Fallbacks, and Telemetry Matrix

---

## 📄 8. License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
