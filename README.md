# Social Sentiment Dashboard

A premium, full-stack real-time analytics web dashboard that fetches social discussions (HackerNews, Reddit, NewsAPI), runs VADER sentiment analysis, groups relevant keywords, and alerts you when sentiment declines.

---

## Architecture & Features
* **Real-time Keyword Search**: Enter any phrase or brand. Returns an aggregate sentiment score index (-1 to +1), positive/negative ratios, source distributions, an interactive word cloud, and a filterable/sortable posts feed.
* **Side-by-Side Comparison**: Search two terms (e.g. `React` vs `Vue` or `iOS` vs `Android`) and view comparative gauge meters, combined trend lines, double tag clouds, and aligned feeds.
* **Saved Watchlist (Advanced)**: Pin target keywords to monitor continuously. A background worker (`APScheduler`) parses active platforms every 10 minutes and saves historical sentiment snapshots.
* **Threshold Warning Logs (Advanced)**: Configure threshold alerts for watched keywords. If the aggregate compound score drops below the threshold, a warning log is recorded (and mock emails are printed/sent).

---

## Tech Stack
* **Frontend**: React (Vite, TypeScript), Recharts, Lucide React, Axios, HSL glassmorphism design system.
* **Backend**: FastAPI (Python), SQLAlchemy (PostgreSQL / SQLite), APScheduler (background worker), VADER Sentiment (`vaderSentiment`).
* **Cache & DB**: Redis (caching), PostgreSQL (production/Docker history database).

---

## Getting Started

### Method 1: Running with Docker (Recommended)
Make sure you have Docker installed, then run the following in the root folder:

```bash
docker compose up --build
```

1. **Dashboard UI**: [http://localhost:5173](http://localhost:5173)
2. **FastAPI Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

### Method 2: Running Locally (Without Docker)

The backend features **intelligent fallbacks**:
* If PostgreSQL is not active, it automatically initializes a local **SQLite** file (`sentiment_dashboard.db`).
* If Redis is not running, it falls back to an **in-memory thread-safe dictionary cache**.
* If Reddit or NewsAPI credentials are not specified, the fetchers will automatically generate **natural sentiment-balanced mock posts** alongside live HackerNews API data, ensuring a beautiful, immediate demo experience.

#### 1. Setup Backend
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI server:
   ```bash
   python main.py
   ```
   *The server starts on `http://127.0.0.1:8000`*

#### 2. Setup Frontend
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The client opens on `http://localhost:5173`*
