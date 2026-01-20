Abby Agent Application (Frontend + Backend)

Structure
- backend: Express API with versioned routes and health check
- frontend: React (Vite) app with Axios API client

Getting Started
1) Backend
   - cd backend
   - Create a .env file with:
     - NODE_ENV=development
     - PORT=5000
     - CORS_ORIGIN=http://localhost:5173
     - OPENAI_API_KEY=your_openai_api_key_here
   - npm install
   - npm run dev
   - Health endpoints:
     - http://localhost:5001/api/v1/health

2) Frontend
   - cd frontend
   - Optionally create a .env with:
     - VITE_API_BASE_URL=http://localhost:5001/api
   - npm install
   - npm run dev
   - App runs at http://localhost:5173

Notes
- The frontend uses Axios with baseURL from VITE_API_BASE_URL (or defaults to http://localhost:5001/api).
- The backend exposes versioned routes under /api/v1 and includes basic error and 404 handlers.
- Priority-aware notifications: POST /api/notifications/generate now accepts an optional `userId`. The agent infers notification priority for check-ins (3 = urgent follow-ups, 2 = standard reminders, 1 = gentle nudges) and uses persisted schedules to reschedule lower-priority notifications whenever a new high-priority event appears.
