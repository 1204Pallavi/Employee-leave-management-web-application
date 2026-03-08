# LeaveFlow — Leave Management System

A full-stack leave management web application where employees can apply for leave and employers can approve or reject those requests.

**Live Demo:** `<your-deployed-url-here>`  
**GitHub:** `<your-github-repo-url>`

---

## 📋 Features

### Employee
- Sign up and log in with JWT authentication
- Apply for leave (Sick, Casual, Annual, Maternity, Paternity, Unpaid)
- View leave status (Pending / Approved / Rejected)
- Cancel pending leave requests
- Dashboard stats (total, pending, approved, rejected)

### Employer
- Sign up and log in
- View all employee leave requests in a table
- Filter by status; search by name/department
- Approve or reject requests with an optional review note
- Dashboard stats overview

---

## 🛠 Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Frontend  | Vue 3, Tailwind CSS, Pinia, Vite  |
| Backend   | Node.js, Express.js               |
| Database  | MongoDB Atlas                     |
| Auth      | JWT (jsonwebtoken + bcryptjs)     |
| Validation| express-validator                 |

---

## 📁 Folder Structure

```
leave-app/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js              # MongoDB connection
│   │   ├── middleware/
│   │   │   └── auth.js            # JWT protect + role restrictTo
│   │   ├── models/
│   │   │   ├── User.js            # User model (employee/employer)
│   │   │   └── Leave.js           # Leave model
│   │   ├── routes/
│   │   │   ├── auth.js            # /api/auth (signup, login, me)
│   │   │   └── leaves.js          # /api/leaves (CRUD + approve/reject)
│   │   └── app.js                 # Express app entry point
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── index.js           # Axios instance with interceptors
│   │   ├── store/
│   │   │   └── auth.js            # Pinia auth store
│   │   ├── router/
│   │   │   └── index.js           # Vue Router with guards
│   │   ├── components/
│   │   │   └── Navbar.vue
│   │   ├── views/
│   │   │   ├── Login.vue
│   │   │   ├── Signup.vue
│   │   │   ├── EmployeeDashboard.vue
│   │   │   └── EmployerDashboard.vue
│   │   ├── App.vue
│   │   ├── main.js
│   │   └── style.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── .env.example
│   └── package.json
│
└── README.md
```

---

## ⚙️ Local Setup

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (free tier works)

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd leave-app
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`:
```
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/leave_management?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

```bash
npm run dev   # starts on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env
```

Edit `.env`:
```
VITE_API_BASE_URL=http://localhost:5000/api
```

```bash
npm run dev   # starts on http://localhost:3000
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint          | Access  | Description          |
|--------|-------------------|---------|----------------------|
| POST   | /api/auth/signup  | Public  | Register user        |
| POST   | /api/auth/login   | Public  | Login, get JWT token |
| GET    | /api/auth/me      | Private | Get current user     |

**Signup Body:**
```json
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "password": "secret123",
  "role": "employee",
  "department": "Engineering"
}
```

**Login Body:**
```json
{ "email": "jane@example.com", "password": "secret123" }
```

**Token Response:**
```json
{ "success": true, "token": "<jwt>", "user": { "id": "...", "name": "...", "role": "employee" } }
```

> All protected routes require: `Authorization: Bearer <token>`

### Leaves
| Method | Endpoint                   | Role     | Description                  |
|--------|----------------------------|----------|------------------------------|
| POST   | /api/leaves                | Employee | Apply for leave              |
| GET    | /api/leaves/my             | Employee | Get own leave requests       |
| DELETE | /api/leaves/:id            | Employee | Cancel a pending request     |
| GET    | /api/leaves                | Employer | Get all leave requests       |
| PATCH  | /api/leaves/:id/status     | Employer | Approve or reject a request  |

**Apply Leave Body:**
```json
{
  "leaveType": "sick",
  "startDate": "2025-07-10",
  "endDate": "2025-07-12",
  "reason": "Feeling unwell and need rest"
}
```

**Update Status Body:**
```json
{ "status": "approved", "reviewNote": "Approved. Get well soon!" }
```

**Leave Types:** `sick` | `casual` | `annual` | `maternity` | `paternity` | `unpaid`

---

## 🚀 Deployment

### Option A: Render (Recommended — Free Tier)

**Backend:**
1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your repo → select `backend/` root
4. Build command: `npm install`
5. Start command: `node src/app.js`
6. Add environment variables from `.env`

**Frontend:**
1. New Static Site on Render → connect repo → select `frontend/` root
2. Build command: `npm install && npm run build`
3. Publish directory: `dist`
4. Add env var: `VITE_API_BASE_URL=https://<your-backend>.onrender.com/api`

### Option B: Railway + Vercel

**Backend → Railway:**
```bash
# Install Railway CLI
npm install -g @railway/cli
railway login
cd backend && railway init && railway up
```
Set env vars in Railway dashboard.

**Frontend → Vercel:**
```bash
npm install -g vercel
cd frontend
vercel --prod
```
Set `VITE_API_BASE_URL` in Vercel environment variables.

### Option C: AWS (EC2 + S3/CloudFront)
1. Launch EC2 t2.micro (free tier)
2. Install Node.js, clone repo, run backend with PM2
3. Build frontend (`npm run build`) and host `dist/` on S3 with CloudFront

### CORS Configuration
In backend `.env`, set:
```
FRONTEND_URL=https://your-frontend-domain.com
```

---

## 🔒 Security Features
- Passwords hashed with bcrypt (salt rounds: 12)
- JWT tokens (7-day expiry)
- Role-based access control (employee vs employer routes)
- Input validation on all endpoints (express-validator)
- Overlap detection for leave dates
- Past-date prevention for leave applications

---

## 📝 Notes
- JWT tokens are stored in `localStorage` on the frontend
- The Pinia store persists auth state across page refreshes
- Route guards redirect unauthorized users to the login page
- All sensitive config is stored in `.env` (never committed to git)

---

## 🧪 Testing the App

1. Sign up as an **Employee** → Apply for leave → Track status
2. Sign up as an **Employer** → View the leave table → Approve/Reject with notes
3. Log back in as Employee → See updated status with review note
