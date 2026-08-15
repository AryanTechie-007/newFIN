# FinMate AI — Personal Financial Coaching Platform (FinHack)

**FinMate AI** is a full-stack, multi-agent AI financial coaching platform built for **FinHack**. It pairs users with a Master AI Financial Coach (**John**) supported by four specialized underlying AI agents (**Iris**, **Atlas**, **Nova**, and **Sentinel**).

---

## 🤖 Master Agent Architecture & Multi-Agent AI Engine

```
                                 USER INTERACTION
                                        |
                                        v
                             JOHN (Master AI Coach)
                          [Master Orchestration Engine]
                                        |
       +--------------------------------+--------------------------------+
       |                                |                                |
       v                                v                                v
SENTINEL (Predictor)  --->    IRIS (Advisor)        ---> ATLAS (Strategist) & NOVA (Guardian)
(Hidden background           (Spending habit             (Goal planning & budget discipline)
 forecasting engine)          optimization)
```

1. **John — Master Financial Coach (`JohnCoachDashboard.jsx`)**:
   - **Role**: Central AI orchestrator synthesizing multi-agent reasoning into unified, actionable financial advice.
   - **Backend AI Engine**: Powered by Google Gemini 1.5 via secure backend proxy (`POST /api/ai/chat`). Zero client-side API key exposure.
   - **Multi-Agent Reasoning Traces**: Renders transparent step-by-step trace accordions (`Sentinel → Iris → Atlas → Nova`) showing agent insights.
   - **User-Consent Goal Proposals**: Detects savings recommendations in chat and renders interactive **Proposal Cards** (`[ Accept & Create Goal ]` / `[ Decline ]`) that dynamically push goals to the backend database and update Atlas.
   - **Product Price Scraper**: Automatically inspects e-commerce pricing signals for targeted user goals (e.g. *iPhone 16 Purchase Reserve*).

2. **Iris — Smart Spending Advisor (`IrisAdvisorView.jsx`)**:
   - **Role**: Behavioral habit auditor isolating wasteful spending spikes (e.g., food delivery & subscription bloat).
   - **Interactive Feature**: "Before vs. After" Cost Savings Simulator with an adjustable delivery frequency slider calculating real-time monthly and annual savings.

3. **Atlas — Personalized Saving Strategist (`AtlasStrategistView.jsx`)**:
   - **Role**: Goal-based wealth planner and SIP compound growth calculator.
   - **Interactive Feature**: Dynamic **Goal Editing & Adding Funds** modal allowing users to edit target amounts, rename goals, change priorities, or deposit money directly into goals (`+ Add Extra Money`) synced with the backend database.

4. **Nova — Real-Time Budget Guardian (`NovaGuardianView.jsx`)**:
   - **Role**: Enforces category spending caps with warning thresholds.
   - **Interactive Feature**: Live expense logger recalculating category percentages and cash flow surplus in real-time.

5. **Sentinel — Observer & Expense Predictor (`SentinelPredictorView.jsx`)**:
   - **Role**: Time-series forecasting and Risk Radar engine detecting upcoming bills and cash flow fluctuations. Operates as a background intelligence engine feeding signals into John's orchestrator.

6. **Transaction Intelligence & Auto Categorizer (`TransactionCategorizerView.jsx`)**:
   - **Role**: Natural language bank statement classifier parsing raw transactions into structured categories and spend distribution percentages.

7. **Financial Wellness Scorecard (`FinancialHealthView.jsx`)**:
   - **Role**: Diagnostic score across Saving Behavior, Budget Discipline, Spending Control, and Future Planning with interactive improvement roadmaps.

---

## 🎨 UI / UX Design System

- **Palette**: Modern light/emerald theme (`#F4F6F8` background, `#FFFFFF` cards, `#005F41` emerald primary actions, `#0F172A` Slate headings, `#E2E8F0` borders).
- **Typography**:
  - **Body & UI Controls**: `'Arial', sans-serif`
  - **Headings & Financial Figures**: `'Times New Roman', serif`
- **Page Layout**: Consistent sticky top header, responsive navigation sidebar with dynamic user profile header and instant logout trigger.

---

## 🔐 Authentication, Security & Onboarding

- **JWT Authentication (`AuthView.jsx`)**: Secure login and account registration backed by Node/Express JWT auth (`/api/auth`).
- **Interactive Onboarding Questionnaire (`OnboardingView.jsx`)**: Captures user details (Name, Occupation, Monthly Income, Fixed Housing Costs, Financial Goal, Risk Strategy) upon account creation to establish personalized baseline data.
- **Backend API Key Shielding**: All Gemini API interactions pass through the backend proxy (`src/services/geminiService.js` → `/api/ai/chat`). `GEMINI_API_KEY` is strictly confined to the backend server.
- **Error Boundary Protection**: Top-level `ErrorBoundary` in `App.jsx` prevents component crashes from interrupting user workflows.

---

## 📁 Codebase Architecture

```
FINHACK/
├── backend/                             # Express.js REST API Server
│   ├── src/
│   │   ├── db.js                        # SQLite Database & Schema Initialization
│   │   ├── index.js                     # Express App & Server Listener
│   │   ├── middleware/                  # JWT Authentication Middleware
│   │   ├── routes/
│   │   │   ├── auth.js                  # User Register, Login, Logout, /me
│   │   │   ├── budget.js                # Category Budgets & Expenses
│   │   │   ├── coach.js                 # Gemini AI Chat & Multi-Agent Orchestrator
│   │   │   ├── goals.js                 # Savings Goals CRUD
│   │   │   ├── insights.js              # Sentinel Financial Forecasts
│   │   │   ├── transactions.js          # Transaction History & Categorization
│   │   │   └── users.js                 # User Profile & Settings
│   │   ├── services/
│   │   │   └── priceScraper.js          # Live E-commerce Price Scraper
│   │   └── seed.js                      # Database Seeder
│   └── package.json                     # Backend Dependencies (express, sqlite, jsonwebtoken, cors)
│
├── src/                                 # React + Vite Frontend App
│   ├── components/
│   │   ├── AuthView.jsx                 # Log In & Sign Up Screen
│   │   ├── OnboardingView.jsx           # Financial Details Setup Questionnaire
│   │   ├── JohnCoachDashboard.jsx       # Master Agent John Chat & Multi-Agent Interface
│   │   ├── AtlasStrategistView.jsx      # Atlas Goal Strategist & Add Funds Modal
│   │   ├── NovaGuardianView.jsx         # Nova Budget Guardian & Live Logger
│   │   ├── IrisAdvisorView.jsx          # Iris Advisor & Cost Simulator
│   │   ├── SentinelPredictorView.jsx    # Sentinel Predictor & Risk Radar
│   │   ├── TransactionCategorizerView.jsx # NLP Bank Statement Classifier
│   │   ├── FinancialHealthView.jsx      # Wellness Scorecard & Timeline
│   │   ├── SettingsView.jsx             # User Profile & Budget Limits Editor
│   │   ├── Sidebar.jsx                  # Navigation Sidebar
│   │   └── Header.jsx                   # Top Header Bar
│   ├── data/
│   │   └── mockFinancialData.js         # Fallback Baseline Data & Helper Utilities
│   ├── services/
│   │   ├── api.js                       # Base HTTP Axios Client (`VITE_API_BASE_URL`)
│   │   ├── authService.js               # Auth API Endpoints
│   │   ├── goalService.js               # Goal Management Endpoints
│   │   ├── profileService.js            # User Profile & Health Endpoints
│   │   ├── transactionService.js        # Transaction & Budget Endpoints
│   │   ├── conversationService.js       # AI Chat Session Persistence Endpoints
│   │   └── geminiService.js             # Client AI Gateway to Backend Proxy
│   ├── App.jsx                          # Root Application & State Orchestrator
│   └── index.css                        # Global CSS Tokens & Design System
├── .env                                 # Frontend Environment Variables (`VITE_API_BASE_URL`)
├── vite.config.js                       # Vite Bundler Setup
└── package.json                         # Frontend Dependencies
```

---

## 🚀 Running Locally

### 1. Backend Server Setup
```bash
cd backend
npm install
# Configure backend environment variables if needed (.env)
npm run dev
# Backend runs at http://localhost:5000
```

### 2. Frontend Application Setup
```bash
# In the root project directory:
npm install
npm run dev
# Frontend runs at http://localhost:5173
```

---

## 🛠️ Verification & Build Commands

- **Build Production Bundle**:
  ```bash
  npm run build
  ```
- **Lint / Code Quality**:
  ```bash
  npx oxlint
  ```
