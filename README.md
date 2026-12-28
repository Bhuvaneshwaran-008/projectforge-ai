# ProjectForge AI
**"From Idea to Build-Ready Project"**

> An AI-powered engineering project blueprint generator that turns raw engineering ideas into structured, build-ready project plans with Bill of Materials (BOM), circuit guidance, sample firmware code, budget optimization, and market analysis.

---

## 🌟 Key Features

- **AI-Powered Blueprint Generation**: Powered by Google Gemini API with fallback dynamic synthesis.
- **Project Requirements**: Functional, non-functional, hardware, and software requirements extraction.
- **Bill of Materials (BOM) & Costs**: Realistic component estimations in INR (₹) with budget analysis.
- **Circuit Guidance & Pin Mapping**: Interactive SVG pin-connection schematic and directional signal flow cards.
- **Implementation Checklist**: Step-by-step assembly and testing checklist with interactive tracking.
- **Ready-to-Flash Firmware**: Arduino C++ and Python templates with download and one-click copy.
- **Market Gap Analysis**: Analysis of existing solutions, identified gaps, and innovation opportunities.
- **Regenerate Analysis**: Re-run analysis on the same inputs without re-typing.
- **Multi-Format Export**: Download blueprint as Markdown (`.md`), structured JSON (`.json`), or print-ready PDF.
- **Zero Emojis**: Clean, professional SaaS user interface styled with Lucide SVG icons.

---

## 🛠️ Technology Stack

- **Backend**: Python 3, Flask, Gunicorn
- **Frontend**: HTML5, CSS3 (Modern Dark SaaS Theme), JavaScript (SPA Router)
- **Icons**: Lucide SVG Icons
- **AI**: Google Gemini API (`gemini-3.6-flash`) via REST API
- **Deployment**: Render, Railway, Vercel, or Docker

---

## 🚀 Local Development Setup

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/projectforge-ai.git
cd projectforge-ai
```

### 2. Create and activate a virtual environment
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables
```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```
Edit `.env` and add your Google Gemini API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
SECRET_KEY=projectforge-secret-2024
```
*(Note: Without an API key, ProjectForge AI operates in intelligent Demo Mode!)*

### 5. Run the Application
```bash
python app.py
```
Open **http://localhost:5000** in your browser.

---

## 🌐 Public Cloud Deployment Guide (Render)

### Step 1: Push Code to GitHub
1. Create a new GitHub repository named `projectforge-ai` (set to Public or Private).
2. In your terminal:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of ProjectForge AI"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/projectforge-ai.git
   git push -u origin main
   ```
   *(Note: `.gitignore` automatically prevents your `.env` and API keys from being uploaded)*

### Step 2: Deploy on Render
1. Go to **[Render.com](https://render.com)** and sign in with your GitHub account.
2. Click **New +** &rarr; Select **Web Service**.
3. Choose **Build and deploy from a Git repository** and connect your `projectforge-ai` repo.
4. Configure settings:
   - **Name**: `projectforge-ai`
   - **Language**: `Python 3`
   - **Branch**: `main`
   - **Region**: Any (e.g. *Oregon / Frankfurt / Singapore*)
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app`
   - **Instance Type**: `Free`
5. Click **Advanced** &rarr; **Add Environment Variable**:
   - Key: `GEMINI_API_KEY`
   - Value: *Your actual Google Gemini API key*
   - Key: `PYTHON_VERSION`
   - Value: `3.11.8`
6. Click **Create Web Service**.

### Step 3: Access Public URL
Once Render completes building (~2 minutes), your public HTTPS URL will be live at:
`https://projectforge-ai-xxxx.onrender.com`

---

## 🔒 Security Best Practices
- The `GEMINI_API_KEY` is strictly handled on the Flask backend and is **never** sent to the client browser.
- `.env` is listed in `.gitignore` to prevent secret leakage.
- Production uses Gunicorn WSGI server with debug mode disabled.

---

## 📄 License
MIT License. Built with ProjectForge AI.
