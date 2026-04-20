import streamlit as st
import google.generativeai as genai
import os
import re
import pandas as pd
from dotenv import load_dotenv

# --- 1. Pro-Tier Configuration ---
load_dotenv()
API_KEY = os.getenv("GEMINI_API_KEY")
genai.configure(api_key=API_KEY)
model = genai.GenerativeModel('gemini-2.5-flash')

st.set_page_config(page_title="QuantPro | Institutional Grade", page_icon="💎", layout="wide")

# Custom CSS to mimic a modern React/Tailwind SaaS aesthetic
st.markdown("""
<style>
    /* 1. Hide default Streamlit branding */
    #MainMenu {visibility: hidden;}
    footer {visibility: hidden;}
    header {visibility: hidden;}

    /* 2. Global Background & Typography (Inter/Helvetica style) */
    .stApp { 
        background-color: #050505; /* Deep SaaS Black */
        color: #A1A1AA; /* Muted gray for reading comfort */
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; 
    }
    
    /* Headers */
    h1, h2, h3 { 
        color: #FAFAFA !important; /* Crisp white headers */
        font-weight: 600;
        letter-spacing: -0.02em;
    }

    /* 3. Sidebar Styling */
    div[data-testid="stSidebar"] { 
        background-color: #0A0A0A; 
        border-right: 1px solid #1F1F22; 
    }

    /* 4. Button Styling (High contrast, modern rounded corners) */
    .stButton>button { 
        background-color: #FAFAFA; 
        color: #050505; 
        border-radius: 6px; 
        border: none;
        font-weight: 600; 
        transition: all 0.2s ease;
        padding: 0.5rem 1rem;
    }
    .stButton>button:hover {
        background-color: #E4E4E7;
        color: #000000;
        border-color: transparent;
    }

    /* Primary Button Override */
    button[kind="primary"] {
        background-color: #2563EB !important; /* QuantFrame/Modern Blue */
        color: white !important;
    }
    button[kind="primary"]:hover {
        background-color: #1D4ED8 !important;
    }

    /* 5. Input Boxes and Text Areas */
    .stTextArea textarea, div[data-baseweb="select"] > div {
        background-color: #0A0A0A !important;
        border: 1px solid #27272A !important;
        color: #FAFAFA !important;
        border-radius: 6px !important;
    }
    .stTextArea textarea:focus {
        border-color: #2563EB !important;
        box-shadow: 0 0 0 1px #2563EB !important;
    }

    /* 6. Metric Cards & Expanders */
    div[data-testid="stMetric"], .streamlit-expanderHeader { 
        background-color: #0A0A0A; 
        border: 1px solid #1F1F22; 
        border-radius: 8px; 
        padding: 15px; 
    }
    
    /* 7. Alerts / Info Boxes */
    div[data-testid="stAlert"] {
        background-color: #0A0A0A;
        border: 1px solid #1F1F22;
        color: #E4E4E7;
        border-radius: 8px;
    }
</style>
""", unsafe_allow_html=True)

# --- 2. State Management ---
if "history" not in st.session_state: st.session_state.history = []
if "curr_q" not in st.session_state: st.session_state.curr_q = ""
if "curr_eval" not in st.session_state: st.session_state.curr_eval = ""

# --- 3. Navigation ---
page = st.sidebar.radio("PLATFORM SECURE ACCESS", ["🖥️ TRADE DESK (WORKSPACE)", "📊 PERFORMANCE ANALYTICS", "🗺️ QUANT ROADMAP"])

# ==========================================
# PAGE 1: TRADE DESK
# ==========================================
if page == "🖥️ TRADE DESK (WORKSPACE)":
    # Header Metrics for "Pro" Feel
    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Current Accuracy", f"{sum([x['score'] for x in st.session_state.history])/len(st.session_state.history)*10 if st.session_state.history else 0:.1f}%")
    m2.metric("Target Firm", "J.P. Morgan")
    m3.metric("Market Status", "SIMULATION ACTIVE", delta="LIVE")
    m4.metric("Risk Level", "HIGH")

    st.sidebar.title("Configuration")
    firm = st.sidebar.selectbox("Select Institution", ["J.P. Morgan", "Goldman Sachs", "Citadel", "Jane Street"])
    topic = st.sidebar.selectbox("Asset Class/Domain", ["Derivatives Pricing", "Market Microstructure", "High-Frequency Data", "Risk Management"])
    
    col1, col2 = st.columns([1.5, 1])

    with col1:
        if st.button("INITIATE INTERVIEW SESSION", type="primary", use_container_width=True):
            with st.spinner("Accessing firm-specific data banks..."):
                prompt = f"Generate a technical quant question for {firm}. Subject: {topic}. Format: Complex math scenario. Use LaTeX."
                try:
                    st.session_state.curr_q = model.generate_content(prompt).text
                    st.session_state.curr_eval = ""
                except Exception as e:
                    st.error(f"API Error: {e}")

        if st.session_state.curr_q:
            st.markdown(f"### [ {firm} // {topic.upper()} ]")
            st.info(st.session_state.curr_q)
            
            ans = st.text_area("CANDIDATE RESPONSE TERMINAL", height=300, placeholder="Enter derivation or Python logic...")
            
            if st.button("SUBMIT TO MD FOR REVIEW", use_container_width=True):
                with st.spinner("Executing evaluation algorithm..."):
                    eval_p = f"Evaluate this response for {firm}. Question: {st.session_state.curr_q}. Answer: {ans}. Return strict feedback and end with 'FINAL_SCORE: X/10'."
                    try:
                        res = model.generate_content(eval_p).text
                        st.session_state.curr_eval = res
                        score_match = re.search(r"FINAL_SCORE:\s*(\d+)", res)
                        score = int(score_match.group(1)) if score_match else 5
                        st.session_state.history.append({"firm": firm, "score": score, "topic": topic})
                    except Exception as e:
                        st.error(f"API Error: {e}")

    with col2:
        st.subheader("MD FEEDBACK LOG")
        if st.session_state.curr_eval:
            st.markdown(st.session_state.curr_eval)
        else:
            st.caption("Awaiting signal from Trade Desk...")

# ==========================================
# PAGE 2: ANALYTICS
# ==========================================
elif page == "📊 PERFORMANCE ANALYTICS":
    st.title("Portfolio Performance & Skill Mapping")
    if st.session_state.history:
        df = pd.DataFrame(st.session_state.history)
        st.line_chart(df['score'])
        st.table(df)
    else:
        st.warning("No session data detected. Complete a session on the Trade Desk first.")

# ==========================================
# PAGE 3: QUANT ROADMAP
# ==========================================
elif page == "🗺️ QUANT ROADMAP":
    st.title("🗺️ The Ultimate Quant Career Roadmap")
    st.markdown("A structured, step-by-step path to breaking into Quantitative Finance as a Researcher, Trader, or Developer.")
    
    st.markdown("---")
    
    # Phase 1
    st.markdown("### 🔹 Phase 1: Mathematical Foundations")
    with st.expander("1. Probability & Statistics (The Core)", expanded=True):
        st.markdown("""
        * **Probability Theory:** Random variables, distributions (Normal, Poisson, Binomial), conditional probability, Bayes' Theorem.
        * **Statistics:** Hypothesis testing (p-values, t-tests, ANOVA), Maximum Likelihood Estimation (MLE), confidence intervals.
        * **Stochastic Processes:** Random walks, Markov Chains, Martingales.
        """)
    with st.expander("2. Linear Algebra & Calculus"):
        st.markdown("""
        * **Linear Algebra:** Matrices, Eigenvalues/Eigenvectors, Singular Value Decomposition (SVD), PCA.
        * **Calculus:** Multivariate calculus, Taylor series expansion, optimization, partial differential equations (PDEs).
        """)

    # Phase 2
    st.markdown("### 🔹 Phase 2: Computer Science & Data")
    with st.expander("3. Programming Languages (Python & C++)"):
        st.markdown("""
        * **Python (Research):** Pandas, NumPy, SciPy, Scikit-learn. Vectorization and performance profiling.
        * **C++ (Execution):** Low-latency systems, memory management, pointers, multi-threading.
        """)
    with st.expander("4. Algorithms & Data Structures"):
        st.markdown("""
        * **Core:** Big O Notation, Hash Maps, Trees, Graphs, Sorting algorithms.
        * **Dynamic Programming:** Critical for optimizing recursive financial formulas.
        """)

    # Phase 3
    st.markdown("### 🔹 Phase 3: Financial Markets & Instruments")
    with st.expander("5. Market Mechanics"):
        st.markdown("""
        * **Asset Classes:** Equities, Fixed Income, FX, Commodities.
        * **Microstructure:** Limit Order Books (LOB), bid-ask spread, liquidity, dark pools.
        """)
    with st.expander("6. Derivatives & Pricing"):
        st.markdown("""
        * **Options Theory:** Calls, Puts, European vs. American options.
        * **Models:** Binomial pricing model, The Black-Scholes-Merton model, Ito's Lemma.
        * **The Greeks:** Delta, Gamma, Theta, Vega, Rho.
        """)

    # Phase 4
    st.markdown("### 🔹 Phase 4: Quantitative Modeling & Strategy")
    with st.expander("7. Time Series Analysis"):
        st.markdown("""
        * Stationarity, Autocorrelation, ARIMA models, GARCH/ARCH for volatility modeling.
        * Cointegration vs. Correlation (Pairs Trading).
        """)
    with st.expander("8. Machine Learning in Finance"):
        st.markdown("""
        * **Supervised:** Ridge/Lasso Regression, Random Forests, XGBoost for alpha generation.
        * **Unsupervised:** K-Means clustering, Autoencoders for anomaly detection.
        * **Deep Learning:** LSTMs for time series, Reinforcement Learning for order execution.
        """)
    
    # Phase 5
    st.markdown("### 🔹 Phase 5: Portfolio Construction & Risk")
    with st.expander("9. Backtesting & Execution"):
        st.markdown("""
        * Building a robust backtester (handling survivorship bias, lookahead bias).
        * Transaction costs, slippage, and market impact modeling.
        """)
    with st.expander("10. Risk Management"):
        st.markdown("""
        * Modern Portfolio Theory (Markowitz), Efficient Frontier.
        * Value at Risk (VaR) and Expected Shortfall (CVaR).
        * Kelly Criterion for position sizing.
        """)