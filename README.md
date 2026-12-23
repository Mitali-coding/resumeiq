# ResumeIQ — AI-Powered Resume Parsing & Job-Matching Platform

ResumeIQ is a full-stack **MERN** web application powered by **Google Gemini Flash** that parses PDF/DOCX resumes into structured JSON, evaluates job description match scores, audits ATS friendliness, rewrites weak bullet points, and provides a role-based **Recruiter Mode** to batch-rank candidates.

---

## Features

### Core Features
- **Authentication & RBAC:** JWT authentication, bcrypt password hashing (cost 12), and protected routes for `user` (Job Seeker) and `recruiter` roles.
- **Resume Upload & Extraction:** Drag-and-drop PDF/DOCX upload (max 5 MB), strict MIME & extension validation, live progress bar, text extraction via `pdf-parse` / `mammoth`, and automatic temp-file cleanup.
- **AI Structured Parsing:** Converts raw resume text into strict JSON (`name`, `email`, `phone`, `location`, `links`, `summary`, `skills`, `education`, `experience`, `projects`, `certifications`).
- **Job Match Analysis:** Compare any resume against a job description to get a 0–100 match score, matched vs. missing skills, prioritized suggestions, and keyword recommendations.
- **History & Editable Profiles:** All resumes and analyses are stored in MongoDB with search, delete confirmation, and editable parsed fields.

### AI Features
- **Bullet Point Improver:** Rewrite a weak bullet into 3 stronger, metric-driven, action-verb-led alternatives with one-click copy.
- **ATS-Friendliness Audit:** Score plus severity-ranked issues (`critical`, `warning`, `info`) with concrete fixes.
- **Strength Radar Chart:** Interactive Recharts radar chart visualizing section-wise scores (`Summary`, `Skills`, `Experience`, `Education`, `Projects`).

### Recruiter Mode (`role: recruiter`)
- **Batch Ranking:** Upload up to 20 resumes against one job description and automatically rank candidates by match score.
- **Pipeline Filters:** Filter by job batch, minimum score, skill, status (`pending` / `shortlisted` / `rejected`), or search query.
- **Shortlist / Reject:** Update candidate status directly in MongoDB.
- **Side-by-Side Compare:** Select any 2 candidates to compare scores, matched/missing skills, and summaries in a modal.
- **CSV Export:** Download the ranked candidate list as a clean CSV.

### Extra Polish
- Download parsed resume data as **JSON** or **CSV**, or print a **PDF Report**.
- Persisted **Dark / Light mode** with glassmorphism cards in dark mode.
- Dedicated rate limiting on auth and AI endpoints (`express-rate-limit`), plus `helmet`, `cors`, and `express-validator`.
- React `ErrorBoundary`, lazy-loaded routes, skeleton loaders, toast notifications, and empty states.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19 (Vite), JavaScript (JSX), Tailwind CSS, React Router, Axios, Recharts, Framer Motion, react-hot-toast, lucide-react |
| **Backend** | Node.js, Express 5, MongoDB (Mongoose), JWT, bcryptjs |
| **File Processing** | Multer v2, pdf-parse, mammoth |
| **AI** | Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite`) — backend only, strict JSON output |
| **Security** | helmet, cors, express-rate-limit, express-validator, dotenv |

---

## Screenshots

> Add your screenshots inside `docs/screenshots/` and update the links below.

| Landing Page | Candidate Dashboard |
| --- | --- |
| ![Landing Page](docs/screenshots/landing.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Match Results & Radar Chart | Recruiter Ranking Mode |
| --- | --- |
| ![Results](docs/screenshots/results.png) | ![Recruiter](docs/screenshots/recruiter.png) |

---

## Project Structure

```text
resumeiq/
├── server/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── resumeController.js
│   │   ├── analysisController.js
│   │   └── recruiterController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   ├── rateLimiter.js
│   │   ├── upload.js
│   │   └── validate.js
│   ├── models/
│   │   ├── User.js
│   │   └── Resume.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── resumes.js
│   │   ├── analysis.js
│   │   └── recruiter.js
│   ├── services/
│   │   ├── extractText.js
│   │   └── gemini.js
│   ├── utils/generateToken.js
│   ├── .env.example
│   ├── render.yaml
│   └── server.js
└── client/
    ├── src/
    │   ├── components/
    │   │   ├── layout/ (Navbar, Sidebar, DashboardLayout, ProtectedRoute)
    │   │   └── ui/ (Button, Card, Input, Badge, Modal, Skeleton, ScoreGauge, FileDropzone, ErrorBoundary)
    │   ├── context/ (AuthContext, ThemeContext)
    │   ├── pages/ (LandingPage, LoginPage, RegisterPage, DashboardPage, UploadPage, ResumeDetailPage, BulletImproverPage, RecruiterPage)
    │   ├── services/api.js
    │   ├── utils/ (cn, export)
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── vercel.json
    └── vite.config.js
```

---

## Local Setup

### Prerequisites
- Node.js 18+ (tested on Node 24)
- MongoDB (local or MongoDB Atlas)
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env   # On PowerShell: Copy-Item .env.example .env
```

Edit `server/.env`:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/resumeiq
JWT_SECRET=your_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
CLIENT_URL=http://localhost:5173
```

Start the API server:
```bash
npm run dev
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
The frontend runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

---

## API Documentation

### Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a `user` or `recruiter` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT |
| `GET` | `/api/auth/me` | Private | Get logged-in user profile |

### Resumes (`/api/resumes`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/resumes/upload` | Private (AI limited) | Upload PDF/DOCX (`resume` field), extract text, parse with Gemini |
| `GET` | `/api/resumes` | Private | List user's resumes (supports `?search=`) |
| `GET` | `/api/resumes/:id` | Private | Fetch a single resume |
| `PUT` | `/api/resumes/:id` | Private | Update edited `parsedData` fields |
| `DELETE` | `/api/resumes/:id` | Private | Delete a resume |
| `POST` | `/api/resumes/:id/analyze` | Private (AI limited) | Match resume against `jobTitle` + `jobDescription` |
| `POST` | `/api/resumes/:id/ats-check` | Private (AI limited) | Run ATS-friendliness audit |

### AI Utilities (`/api/ai`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/ai/dashboard` | Private | Aggregated stats, top skills, recent analyses |
| `POST` | `/api/ai/improve-bullet` | Private (AI limited) | Rewrite a weak bullet into 3 stronger options |

### Recruiter Mode (`/api/recruiter`) — `role: recruiter`
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/recruiter/rank` | Recruiter (AI limited) | Upload multiple PDF/DOCX (`resumes[]`) + `jobDescription` |
| `GET` | `/api/recruiter/candidates` | Recruiter | List ranked candidates (`batchId`, `minScore`, `skill`, `status`, `search`) |
| `PATCH` | `/api/recruiter/candidates/:id/status` | Recruiter | Set status (`pending`, `shortlisted`, `rejected`) |
| `DELETE` | `/api/recruiter/candidates/:id` | Recruiter | Delete candidate record |
| `GET` | `/api/recruiter/export` | Recruiter | Export ranked candidates as CSV |

### Health Check
- `GET /api/health` → `{ "success": true, "service": "ResumeIQ API", "status": "ok" }`

---

## Deployment Guide

### 1. Database — MongoDB Atlas
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Add a database user and allow network access (`0.0.0.0/0` for Render, or specific IPs).
3. Copy your connection string (`mongodb+srv://...`).

### 2. Backend — Render
1. Push the repository to GitHub.
2. On [Render](https://render.com/), create a **New Web Service** pointing to the `server/` root directory.
3. Build command: `npm install` | Start command: `npm start`
4. Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, `CLIENT_URL=https://your-vercel-app.vercel.app`.
5. Note your deployed API URL (e.g., `https://resumeiq-api.onrender.com`).

### 3. Frontend — Vercel
1. On [Vercel](https://vercel.com/), import the GitHub repo and set **Root Directory** to `client`.
2. Add environment variable: `VITE_API_URL=https://resumeiq-api.onrender.com/api`.
3. `client/vercel.json` is already included to handle client-side routing on refresh.
4. Deploy and copy your Vercel URL back into Render's `CLIENT_URL` env var.

---

## Security Notes
- Never commit `.env` files or expose `GEMINI_API_KEY` on the client.
- All AI calls run exclusively on the backend and are protected by JWT + rate limiting.
- Users can only read, update, or delete their own resumes and candidates.
- Uploaded resume files are stored temporarily for extraction and deleted immediately in a `finally` block.
