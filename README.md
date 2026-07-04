# BeFluent

BeFluent is an AI-powered speaking evaluation tool that helps users practice spoken English. A user records or uploads a spoken response to a prompt, the system transcribes and evaluates it, and provides a results screen with scores and inline grammar corrections.

## Project Structure

This repository contains both the frontend and the backend applications:

- [`/frontend`](./frontend) - React + Vite + Tailwind CSS Single Page Application.
- [`/backend`](./backend) - FastAPI + Python + MongoDB backend handling audio transcription and AI evaluation (via Groq/Llama 3).

## Prerequisites

- Node.js (v18+)
- Python (3.10+)
- MongoDB Atlas account (or local MongoDB)
- Groq API Key

## Getting Started

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment and install dependencies:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```
3. Set up environment variables:
   Create a `.env` file in the `backend` directory (do not commit this file) with the following variables:
   ```env
   GROQ_API_KEY=your_groq_api_key
   MONGODB_URI=your_mongodb_connection_string
   MONGODB_DB_NAME=FluentAI
   CORS_ORIGINS=http://localhost:5173
   ```
4. Run the backend server:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   Create a `.env.local` file (or just rely on the fallback) if you want to override the API base URL.
   ```env
   VITE_API_BASE_URL=http://localhost:8000
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:5173`.

## Deployment

- **Backend (Railway)**: Deploy the `backend` folder as a Python app. Set the custom start command to `uvicorn app.main:app --host 0.0.0.0 --port $PORT` and add your `.env` variables to the Railway dashboard.
- **Frontend (Vercel)**: Deploy the `frontend` folder as a Vite app. Add `VITE_API_BASE_URL` pointing to your Railway backend URL. Remember to add your Vercel URL to `CORS_ORIGINS` in Railway.
