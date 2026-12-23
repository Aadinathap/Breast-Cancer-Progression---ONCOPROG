# Clinical Survival & Treatment Risk Assessment Dashboard

An interactive web application built with React, TypeScript, and Vite for patient survival risk scoring, ensemble model attribution, and treatment planning. It supports both individual patient assessments and bulk CSV batch processing.

> **Disclaimer:** This software is intended for research, educational, and clinical decision-support prototyping only. It is not a substitute for professional medical diagnosis or clinical judgment.

---

## ✨ Key Features

- **Individual Patient Assessment (`AssessmentView` & `PatientInputPanel`):** Input clinical parameters or load built-in presets to calculate real-time risk scores.
- **Survival Curve Visualization (`SurvivalCurveChart`):** Interactive Kaplan-Meier / predicted survival curves tailored to patient profiles.
- **Model Explainability (`AttributionChart` & `EnsembleWeightsChart`):** Visual breakdowns of feature attributions and ensemble model weight contributions.
- **Treatment Recommendations (`TreatmentPlanView`):** Automated generation of personalized treatment plans based on clinical scoring thresholds.
- **Batch CSV Processing (`BatchCsvView`):** Upload, parse, score, and export multi-patient datasets via CSV.
- **Model Architecture & Pipeline Guide (`ModelGuideView` & `PipelineDiagram`):** Built-in documentation illustrating the scoring engine workflow and model specifications.

---

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript
- **Build Tool:** Vite
- **Styling:** CSS (`src/index.css`)
- **Reference / Model Assets:** Python modeling script (`public/assets/aistudio/novartis_frontier_program_934deddf.py`)

---

## 📂 Project Structure

```text
├── public/
│   └── assets/aistudio/
│       └── novartis_frontier_program_934deddf.py  # Reference Python modeling script
├── src/
│   ├── components/
│   │   ├── AssessmentView.tsx        # Main single-patient scoring interface
│   │   ├── AttributionChart.tsx      # Feature importance & risk attribution chart
│   │   ├── BatchCsvView.tsx          # Bulk CSV upload and batch scoring view
│   │   ├── EnsembleWeightsChart.tsx  # Ensemble model weight visualization
│   │   ├── ModelGuideView.tsx        # Interactive documentation & model guide
│   │   ├── PatientInputPanel.tsx     # Clinical parameter form & presets
│   │   ├── PipelineDiagram.tsx       # Visual data & scoring pipeline diagram
│   │   ├── SurvivalCurveChart.tsx    # Time-to-event survival curve plot
│   │   └── TreatmentPlanView.tsx     # Clinical treatment recommendation display
│   ├── engine/
│   │   ├── csv.ts                    # CSV parsing and export utilities
│   │   ├── modelSpec.ts              # Model parameters, weights, and constants
│   │   ├── presets.ts                # Pre-configured sample patient profiles
│   │   ├── recommendations.ts        # Rule-based treatment recommendation logic
│   │   ├── scoring.ts                # Core survival and risk scoring engine
│   │   └── types.ts                  # TypeScript interfaces and data models
│   ├── App.tsx                       # Root application layout and navigation
│   ├── index.css                     # Global styles
│   └── main.tsx                      # Application entry point
├── .env.example                      # Environment variable template
├── index.html                        # HTML entry template
├── package.json                      # Dependencies and scripts
├── tsconfig.json                     # TypeScript configuration
└── vite.config.ts                    # Vite bundler configuration
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18 or higher recommended)
- **npm** or **yarn**

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com<your-username>/<your-repo-name>.git
   cd <your-repo-name>
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in any required API keys or configuration values:
   ```bash
   cp .env.example .env
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open the local URL shown in your terminal (typically `http://localhost:5173`).

---

## 📦 Building for Production

To create an optimized production build:

```bash
npm run build
```

You can preview the production build locally using:

```bash
npm run preview
```

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
