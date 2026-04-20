# QuantFrame Pro

A privacy-first, AI-powered interview preparation engine engineered for the quantitative finance industry. Run 100% locally — your data never touches a cloud server.

**Live Demo:** *(local deployment only — see setup below)*

<img width="1568" height="753" alt="image" src="https://github.com/user-attachments/assets/06a44e89-f540-4fdc-aca2-5b4d5e08593b" />


---

## How It's Made

**Tech used:** React (Vite), Tailwind CSS, FastAPI (Python), Ollama (qwen2.5-coder:7b), yfinance

QuantFrame Pro is built on a modern, decoupled architecture where the frontend, backend, and AI engine all run independently and communicate seamlessly.

**The AI Engine** runs on Ollama with the `qwen2.5-coder:7b` model — a locally-hosted 7B parameter LLM that guarantees zero latency from cloud API calls and ensures proprietary questions or firm-specific data never leave your machine.

**The Backend** is a FastAPI server handling all data routing and AI communication. It uses `yfinance` to pull live market data from Yahoo Finance, `requests` to talk to the local Ollama instance, and `re` for parsing structured outputs (like scores) from raw AI responses. FastAPI's async support is critical here — it lets the app wait on the LLM while simultaneously fetching live stock data without freezing the UI.

**The Frontend** is a React SPA built with Vite and styled with Tailwind CSS to achieve a "Bloomberg Terminal" dark-mode aesthetic. The heavy lifters are `react-markdown` + `rehype-katex` for rendering LaTeX mathematical equations (essential for Stochastic Calculus problems), and `mermaid` for converting text-based logic steps into visual algorithm flowcharts.

---

## Features

**Dynamic Scenario Generation** — Select a target firm (e.g., J.P. Morgan, Jane Street), a topic (e.g., Stochastic Calculus, Option Pricing), and a difficulty level. The backend dynamically adjusts the prompt to simulate a senior interviewer at that specific firm.

<img width="1568" height="750" alt="image" src="https://github.com/user-attachments/assets/1afccc60-1076-433b-af44-e3df18927480" />


**Greeks Simulator** — An interactive Black-Scholes playground. Adjust sliders for Stock Price, Strike Price, Volatility, Time to Maturity, and Risk-Free Rate and watch the Call/Put prices and all four Greeks (Δ, Γ, Θ, ν) update in real time alongside a live pricing curve.

<img width="1568" height="754" alt="image" src="https://github.com/user-attachments/assets/51dcfd8d-8a8e-4423-a0fb-36a22d7c1740" />


**Live Market Heatmap** — Pulls real-time price data via `yfinance` and displays a color-coded heatmap for major tickers (AAPL, MSFT, NVDA, GS, JPM, etc.) so theoretical models are always grounded in live market context.

**MD Feedback Log** — Submit your answer to a generated question and the local AI evaluates your logic against the ideal solution, critiques your methodology, and scores you out of 10.

**"Bulletproof" Logic Parsing** — Custom-engineered prompts ("The Draconian Template") paired with React fallback components ("Graceful Degradation") silently catch AI hallucinations or bad Mermaid syntax and display clean text logic instead of crashing the app.

**Encrypted Session History** — A sidebar checklist tracks all generated scenarios. Toggle questions as complete, monitor global mastery progress via a visual progress bar, and reload any previous question instantly.

---

## Optimizations

The trickiest performance challenge was coordinating two slow, independent processes simultaneously: waiting on the local LLM to generate complex math, and pulling live stock data from an external API. By leaning into FastAPI's async architecture, both operations run concurrently rather than sequentially — cutting perceived load time significantly.

The "Graceful Degradation" fallback system was also a key optimization for UX. Rather than letting a crashed Mermaid render block the entire page, the component catches errors at the boundary and falls back to formatted plain text. Users never see a broken state.

---

## Lessons Learned

Getting a local LLM to output *consistently structured* content — valid LaTeX, valid Mermaid syntax, and a parseable score all in the same response — is genuinely hard. The solution was "The Draconian Template": a rigidly formatted system prompt that gives the model almost no flexibility in how it structures its output, trading creative freedom for reliability. This was the single biggest lesson: with LLMs, the quality of your output is almost entirely determined by the specificity of your constraints.

---

## Roadmap

- **SQLite Persistence** — Move session history from temporary React state to a local SQLite database so progress survives page refreshes.
- **Extended Greeks Simulator** — Expand the playground to visualize how Delta, Gamma, and Theta react dynamically to market movements over time.

---

## Setup

**Prerequisites:** Node.js, Python 3.9+, [Ollama](https://ollama.com)

```bash
# 1. Pull the local model
ollama pull qwen2.5-coder:7b

# 2. Start the backend
cd backend
pip install fastapi uvicorn yfinance requests
uvicorn main:app --reload

# 3. Start the frontend
cd frontend
npm install
npm run dev
```

Then open `http://localhost:5173` in your browser.
