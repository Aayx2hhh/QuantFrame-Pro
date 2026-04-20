from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import requests
import yfinance as yf
import re

# 1. Initialize FastAPI Engine
app = FastAPI(title="QuantFrame Local & Live API")

# 2. CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 3. OLLAMA CONFIGURATION
OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "qwen2.5-coder:7b" 

class QuestionRequest(BaseModel):
    firm: str
    topic: str
    difficulty: str

class EvaluationRequest(BaseModel):
    firm: str
    question: str
    answer: str

# --- ENDPOINT 1: GENERATE (TEMPLATE METHOD) ---
@app.post("/api/generate")
async def generate_question(req: QuestionRequest):
    prompt = f"""
    Act as a senior quant interviewer at {req.firm}. Generate a {req.difficulty} technical question on {req.topic}.

    YOU MUST STRICTLY FOLLOW THIS EXACT FORMAT TEMPLATE:
    
    QUESTION:
    [Write your question here. Wrap EVERY mathematical expression inside single $ symbols. Example: $dS_t = \mu dt$. NEVER use () or [] to wrap equations.]

    SOLUTION:
    [Write your step-by-step mathematical solution here. Wrap EVERY equation inside $ symbols. Example: $\frac{{\partial V}}{{\partial t}}$. NEVER use () or [] to wrap equations.]

    ```mermaid
    graph TD;
    Start[Analyze Problem] --> Step1[Apply Ito Lemma];
    Step1 --> Step2[Compute Partial Derivatives];
    Step2 --> Final[Derive Final SDE];
    ```
    (Note: Replace the mermaid nodes above with the actual conceptual steps of your specific solution. Use PLAIN ENGLISH ONLY inside the flowchart brackets, NO math symbols).
    """
    try:
        payload = {
            "model": OLLAMA_MODEL, 
            "prompt": prompt, 
            "stream": False,
            "options": {
                "num_predict": 800,
                "temperature": 0.2, # Lowered even more to force strict template adherence
                "top_p": 0.9
            }
        }
        
        response = requests.post(OLLAMA_URL, json=payload)
        response.raise_for_status()
        full_text = response.json()["response"]
        
        if "SOLUTION:" in full_text:
            parts = full_text.split("SOLUTION:")
            question_text = parts[0].replace("QUESTION:", "").strip()
            solution_text = parts[1].strip()
        else:
            question_text = full_text.replace("QUESTION:", "").strip()
            solution_text = "Detailed solution or flowchart unavailable for this generation."
            
        return {
            "question": question_text,
            "solution": solution_text
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ollama Error: {str(e)}")
    
    
        # Split the text into Question and Solution
        if "SOLUTION:" in full_text:
            parts = full_text.split("SOLUTION:")
            question_text = parts[0].replace("QUESTION:", "").strip()
            solution_text = parts[1].strip()
        else:
            question_text = full_text.replace("QUESTION:", "").strip()
            solution_text = "Detailed solution or flowchart unavailable for this generation."
            
        return {
            "question": question_text,
            "solution": solution_text
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ollama Error: {str(e)}")

# --- ENDPOINT 2: EVALUATE (OLLAMA) ---
@app.post("/api/evaluate")
async def evaluate_answer(req: EvaluationRequest):
    eval_p = f"""
    Critique this response for {req.firm}. 
    Question: {req.question}
    Answer: {req.answer}
    End with 'FINAL_SCORE: X/10'.
    """
    try:
        payload = {
            "model": OLLAMA_MODEL, 
            "prompt": eval_p, 
            "stream": False,
            "options": {
                "temperature": 0.2
            }
        }
        response = requests.post(OLLAMA_URL, json=payload)
        res_text = response.json()["response"]
        score_match = re.search(r"FINAL_SCORE:\s*(\d+)", res_text)
        return {"feedback": res_text, "score": int(score_match.group(1)) if score_match else 5}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- ENDPOINT 3: LIVE MARKET DATA + HISTORY ---
@app.get("/api/market-data")
async def get_market_data():
    tickers = ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'META', 'AMZN', 'TSLA', 'JPM', 'GS', 'UNH', 'LLY', 'WMT']
    
    meta = {
        'AAPL': {'sector': 'Technology', 'weight': 10, 'name': 'Apple Inc.'},
        'MSFT': {'sector': 'Technology', 'weight': 9, 'name': 'Microsoft'},
        'NVDA': {'sector': 'Technology', 'weight': 8, 'name': 'NVIDIA'},
        'GOOGL': {'sector': 'Technology', 'weight': 6, 'name': 'Alphabet'},
        'META': {'sector': 'Technology', 'weight': 4, 'name': 'Meta Platforms'},
        'JPM': {'sector': 'Financials', 'weight': 5, 'name': 'JPMorgan Chase'},
        'GS': {'sector': 'Financials', 'weight': 2, 'name': 'Goldman Sachs'},
        'UNH': {'sector': 'Healthcare', 'weight': 4, 'name': 'UnitedHealth'},
        'LLY': {'sector': 'Healthcare', 'weight': 3, 'name': 'Eli Lilly'},
        'AMZN': {'sector': 'Consumer', 'weight': 6, 'name': 'Amazon'},
        'TSLA': {'sector': 'Consumer', 'weight': 4, 'name': 'Tesla'},
        'WMT': {'sector': 'Consumer', 'weight': 3, 'name': 'Walmart'},
    }

    live_results = []
    
    try:
        data = yf.download(tickers, period="7d", interval="1d", group_by='ticker', progress=False, threads=True)
        
        for ticker in tickers:
            if ticker in data.columns.levels[0]:
                ticker_df = data[ticker].dropna()
                
                prev_close = ticker_df['Close'].iloc[-2]
                current_price = ticker_df['Close'].iloc[-1]
                pct_change = ((current_price - prev_close) / prev_close) * 100
                
                history = []
                for date, row in ticker_df.iterrows():
                    history.append({
                        "date": date.strftime('%m/%d'),
                        "price": round(row['Close'], 2)
                    })
                
                info = yf.Ticker(ticker).fast_info
                
                live_results.append({
                    "ticker": ticker,
                    "name": meta[ticker]['name'],
                    "sector": meta[ticker]['sector'],
                    "weight": meta[ticker]['weight'],
                    "change": round(pct_change, 2),
                    "history": history,  
                    "cap": f"${round(info.market_cap / 1e12, 1)}T" if info.market_cap > 1e12 else f"${round(info.market_cap / 1e9, 1)}B",
                    "vol": f"{round(info.last_volume / 1e6, 1)}M",
                })
        return live_results
    except Exception as e:
        print(f"Error: {e}")
        return []