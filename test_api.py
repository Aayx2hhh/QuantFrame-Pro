import os
import google.generativeai as genai
from dotenv import load_dotenv

# 1. Try to load the .env file
load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("❌ ERROR: Python cannot find your API key. The .env file is either missing or misnamed.")
else:
    print(f"✅ Key found! Starts with: {api_key[:5]}...")
    
    # 2. Try to make a basic API call
    try:
        print("⏳ Pinging Google Servers...")
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('gemini-2.5-flash')
        response = model.generate_content("Say the words: 'The API is alive!'")
        print("🤖 AI Response:", response.text)
    except Exception as e:
        print("❌ API Call Failed! Error details:")
        print(e) 
   
