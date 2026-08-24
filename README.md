# TrustRoute: Dynamic Multi-Agent AI Platform & Dashboard

TrustRoute is an on-device/hybrid local AI routing simulation dashboard. It simulates a client-side multi-agent routing system (Orchestrator, Media Extractor, Directory Surfer) that monitors physical device sensors (RAM, temperature, battery, network) to choose the optimal local LLM (Qwen, Phi-3, Gemma) or offload complex queries securely to the Cloud.

This repository is optimized for **native local runs (file://)**, **GitHub Pages**, and **Vercel** deployments.

---

## 1. System Architecture: The Three Core Agents
We designed the system around **three specialized AI Agents** optimized for local and hybrid mobile runtimes:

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

---

## 2. Key Codebase Features

1.  **Grand Cinematic Introduction**:
    *   Features a responsive canvas particle starfield background.
    *   Floating neon name title: **TEAM SUSTAINOVATORS** with member details:
        *   *Priyadharshan K (Leader)*
        *   *Vijay Manirathinam*
        *   *Thulasi Madhava*
2.  **Robust Event Delegator Architecture**:
    *   Configured primary tab navigation (`switchPhoneScreen`), simulator triggers, and modal handlers directly in the HTML `<head>`.
    *   Ensures 100% cache-immunity and immediate execution, eliminating blank screen lockouts.
3.  **High-Fidelity SVG Fallback Graphs**:
    *   Embedded vector-based SVG graphs directly inside the HTML templates for the **Health** and **Device** tabs.
    *   Guarantees visual graphs display instantly under any condition (even if offline or if CDNs are blocked).
    *   *If Chart.js is loaded, it seamlessly hides the SVG and initiates dynamic interactive canvas graphs.*
4.  **Automatic Routing & Doctor Specialists**:
    *   Triggering the `🩺 Dr Directory Surf` preset triggers the Orchestrator to mask PII data, lookup nearby specialists, and automatically shift the active view to the **Doctors** tab.
    *   All specialist cards feature **`⚠️ (Simulation Only)`** tags next to phone numbers for strict safety compliance.
5.  **Clinical Disclaimer Prompts**:
    *   Every custom user query and preset answer in the chat screen automatically appends an official Medical Simulation note advising the user to check nearby specialist listings in the Doctors panel.

---

## 3. Directory Layout

All files are structured inside the `web` folder:

```text
TrustRoute/
├── README.md        # This documentation file
└── web/
    ├── index.html   # Main structure, Intro Screen, and Fail-safe Event Delegators
    ├── style.css    # Cinematic neon styles, layout adapters, and keyframe animations
    └── app.js       # Local LLM matrix physics engine, agent thinking animation, & fallbacks
```

---

## 4. How to Deploy to Vercel

Because TrustRoute is a static HTML5/CSS3/JS application, Vercel will build and host it with **zero configuration**:
1.  Go to [Vercel](https://vercel.com/) and click **Add New ➔ Project**.
2.  Import your GitHub repository.
3.  Set the **Root Directory** to `web` (or leave as project root if `index.html` is moved to the root).
4.  Click **Deploy**. Your site will be live on a secure HTTPS URL in seconds!

---

## 5. How to Deploy to GitHub Pages
1.  Go to your repository settings on GitHub.
2.  Navigate to **Pages** in the sidebar.
3.  Select **Deploy from a branch** (typically `main` or `master`), select `/ (root)` folder (or `/web` folder), and click **Save**.
