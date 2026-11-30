# QuantFrame Pro

A privacy-first, AI-powered interview preparation engine for quantitative finance. Everything runs locally on your machine, so your data and questions never touch a cloud server.

<img width="1568" height="753" alt="QuantFrame Pro interview desk" src="https://github.com/user-attachments/assets/06a44e89-f540-4fdc-aca2-5b4d5e08593b" />

---

## Features

**Dynamic Scenario Generation**
Pick a target firm (e.g. J.P. Morgan, Jane Street), a topic (e.g. Stochastic Calculus, Option Pricing) and a difficulty. The backend adjusts the prompt to simulate a senior interviewer at that firm.

<img width="1568" height="750" alt="Scenario generation" src="https://github.com/user-attachments/assets/1afccc60-1076-433b-af44-e3df18927480" />

**Concept Graph with Research Papers** *(new)*
An interactive graph of 15 core quant topics (Stochastic Calculus → Itô's Lemma → Black-Scholes PDE → Greeks, and more). Click any node to open a landmark research paper on that topic in a new tab. The bottom panel shows the paper's title, authors and year, with an **Open Paper** button and a **Generate Question** button that jumps to the Interview Desk with that topic selected. Nodes are colour-coded by domain and draggable. Dragging no longer triggers a click.
<img width="1917" height="918" alt="image" src="https://github.com/user-attachments/assets/de07bd7c-1929-4d8b-945f-c88cfa95f7e8" />


**Greeks Simulator**
An interactive Black-Scholes playground. Adjust Stock Price, Strike, Volatility, Time to Maturity and Risk-Free Rate, and watch the Call/Put prices and the Greeks update in real time alongside a live pricing curve.

<img width="1568" height="754" alt="Greeks simulator" src="https://github.com/user-attachments/assets/51dcfd8d-8a8e-4423-a0fb-36a22d7c1740" />

**Live Market Heatmap**
Pulls price data through `yfinance` and shows a colour-coded heatmap for major tickers (AAPL, MSFT, NVDA, GS, JPM and more).
<img width="1915" height="916" alt="image" src="https://github.com/user-attachments/assets/2930ea7e-4cce-43e4-ae24-0f845e61f34f" />


**MD Feedback Log**
Submit your answer and the local AI critiques your methodology against the ideal solution and scores you out of 10.

**Resilient Output Parsing**
A strict prompt template plus fallback components catch bad LaTeX or Mermaid output from the model and show clean text instead of crashing the page.

**Session History**
A sidebar checklist tracks generated scenarios. Mark questions complete, follow your overall progress bar, and reload any earlier question.

**Activity Heatmap Tracker**
A GitHub-style 52-week calendar of daily practice with a streak counter, saved in `localStorage` so it survives page refreshes.
<img width="1913" height="912" alt="image" src="https://github.com/user-attachments/assets/cf1b6173-5cd5-48ee-b35f-4676d487ef9f" />


**Command Palette**
Press `Ctrl+K` (`⌘K` on Mac) to fuzzy-search tabs, firm/topic presets and history items from the keyboard.

**Community Question Bank**
A curated library of senior-level questions with worked solutions (Kelly Criterion, Feynman-Kac, Heston model, VaR backtesting, cointegration and more). Filter by firm, topic and difficulty, load any question into the terminal, or share it by link. To contribute, add an entry to `quant-ui/src/data/questionBank.json` and open a pull request.

**Share a Question Link**
Every generated question has a share button that encodes the question, solution and metadata into a URL parameter. Opening that link loads the question into your local app.

---

## Concept Graph Papers

| Node | Paper | Link type |
|---|---|---|
| Probability & Statistics | Mandelbrot (1963), *The Variation of Certain Speculative Prices* | Scholar search |
| Linear Algebra | Laloux et al. (1999), *Noise Dressing of Financial Correlation Matrices* | Scholar search |
| Stochastic Calculus | Harrison & Pliska (1981), *Martingales and Stochastic Integrals in the Theory of Continuous Trading* | Scholar search |
| Itô's Lemma | Itô (1944), *On Stochastic Integral* | Scholar search |
| Black-Scholes PDE | Black & Scholes (1973), *The Pricing of Options and Corporate Liabilities* | DOI |
| Greeks | Broadie & Glasserman (1996), *Estimating Security Price Derivatives Using Simulation* | Scholar search |
| Option Pricing | Heston (1993), *A Closed-Form Solution for Options with Stochastic Volatility* | DOI |
| Monte Carlo | Boyle (1977), *Options: A Monte Carlo Approach* | DOI |
| Fourier Methods | Carr & Madan (1999), *Option Valuation Using the Fast Fourier Transform* | Scholar search |
| Numerical Methods | Longstaff & Schwartz (2001), *Valuing American Options by Simulation* | DOI |
| Machine Learning | Gu, Kelly & Xiu (2020), *Empirical Asset Pricing via Machine Learning* | DOI |
| Portfolio Theory | Markowitz (1952), *Portfolio Selection* | DOI |
| Risk Management | Artzner et al. (1999), *Coherent Measures of Risk* | Scholar search |
| VaR / CVaR | Rockafellar & Uryasev (2000), *Optimization of Conditional Value-at-Risk* | Scholar search |
| C++ & Low Latency | Hasbrouck & Saar (2013), *Low-Latency Trading* | Scholar search |

"DOI" links go straight to the publisher. "Scholar search" links open a Google Scholar search for the exact title. To point a node at a specific PDF, edit its `url` in the `PAPERS` list at the top of `quant-ui/src/ConceptGraph.jsx`.

---

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, Recharts, `react-markdown` with `rehype-katex` for LaTeX, Mermaid for flowcharts
- **Backend:** FastAPI (Python), `requests`, `yfinance`
- **AI engine:** [Ollama](https://ollama.com) running `qwen2.5-coder:7b` locally

The frontend, backend and AI engine run as three separate processes and talk to each other over localhost.

---

## Setup

### Prerequisites

- [Python](https://www.python.org/downloads/) 3.9+ (tick "Add Python to PATH" on Windows)
- [Node.js](https://nodejs.org) (LTS)
- [Ollama](https://ollama.com), about 4–5 GB for the model and roughly 8 GB of free RAM

### 1. Get the code

```bash
git clone https://github.com/Aayx2hhh/QuantFrame-Pro.git
cd QuantFrame-Pro
```

### 2. Download the model

```bash
ollama pull qwen2.5-coder:7b
```

### 3. Install the backend

```bash
python -m venv venv
venv\Scripts\activate          # Mac/Linux: source venv/bin/activate
pip install fastapi uvicorn yfinance requests
```

### 4. Install the frontend

Tailwind is installed from the project root, so install there first and then in `quant-ui`:

```bash
npm install
cd quant-ui
npm install
```

### 5. Run it

**Windows one-click (recommended):** double-click `Start-QuantFrame.bat` in the project root. It starts Ollama if needed, launches the backend and frontend in minimized windows, waits for the site and opens `http://localhost:5173`. Run `Stop-QuantFrame.bat` to shut it all down.

**Manual (any OS):** use three terminals.

```bash
# 1. Ollama (skip if the desktop app is already running)
ollama serve

# 2. Backend, from the project root
uvicorn api:app --reload

# 3. Frontend
cd quant-ui
npm run dev
```

Then open `http://localhost:5173`.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot find module '../lightningcss.win32-x64-msvc.node'` | The `node_modules` came from another OS. Delete the root `node_modules` folder (and `package-lock.json` if needed), then run `npm install` again from the project root. |
| "Ollama Error" in the app | Ollama isn't running or the model isn't downloaded. Check `ollama list` and open `http://localhost:11434`, which should say "Ollama is running". |
| Questions are very slow | A 7B model on CPU can take a minute or more. Close heavy apps, or use a smaller model such as `qwen2.5-coder:3b` and update `OLLAMA_MODEL` in `api.py`. |
| Market heatmap is empty | Yahoo Finance data needs an internet connection and is sometimes rate-limited. Wait a minute and refresh. |
| Clicking a graph node opens nothing | Allow pop-ups for `localhost:5173`, or use the **Open Paper** button in the bottom panel. |
| Launcher opens the wrong page | Another app is using port 5173, so Vite picked a different port. Close the other app and restart. |

---

## Project Structure

```
QuantFrame-Pro/
├── api.py                  # FastAPI backend (Ollama + yfinance)
├── quant-ui/               # React frontend (Vite)
│   └── src/
│       ├── App.jsx
│       ├── ConceptGraph.jsx
│       ├── Simulator.jsx
│       ├── Heatmap.jsx
│       ├── ActivityHeatmap.jsx
│       ├── CommandPalette.jsx
│       ├── QuestionBank.jsx
│       └── data/questionBank.json
├── Start-QuantFrame.bat    # One-click launcher (Windows)
├── Stop-QuantFrame.bat     # Stops backend and frontend
├── app.py                  # Older Streamlit version (uses Gemini, not needed)
├── test_api.py             # Gemini connection test (not needed)
├── quant-frontend/         # Earlier copy of the UI (not used)
└── requirements.txt        # Full dependency snapshot (UTF-16, includes Streamlit/Gemini)
```

---

## Security Note

The legacy Streamlit app (`app.py`) reads a `GEMINI_API_KEY` from a local `.env` file. The main app does not need it. **Never commit a `.env` file or API key.** It is listed in `.gitignore`, but that only protects files that haven't already been committed. If a key was ever pushed, revoke it and create a new one.

---

## Lessons Learned

Getting a local LLM to produce consistently structured output (valid LaTeX, valid Mermaid and a parseable score in one response) is hard. The fix was a rigid prompt template that gives the model little room to improvise, trading creative freedom for reliability. Output quality depends heavily on how specific your constraints are.

The share-link feature has no backend. Base64-encoding the whole question into the URL keeps it serverless and zero-infrastructure.

---

## Roadmap

- [x] Activity Heatmap with streak counter
- [x] Command Palette (`Ctrl+K`)
- [x] Concept Graph
- [x] Community Question Bank with share links
- [x] Research paper links from the Concept Graph
- [x] One-click Windows launcher
- [ ] SQLite persistence for session history
- [ ] Pomodoro timer that stamps the activity tracker
- [ ] Mock Interview Mode with timed sessions and a scored report card
- [ ] Extended Greeks Simulator showing how Delta, Gamma and Theta react over time

---

## Contributing

Pull requests are welcome, especially new entries for the question bank and better paper links for the Concept Graph.
