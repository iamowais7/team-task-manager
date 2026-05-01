# TaskFlow – Team Task Manager

A full-stack collaborative task management application built with Node.js, Express, Prisma, React, and PostgreSQL.

## Features

- **User Authentication** – Signup/login with JWT tokens
- **Project Management** – Create projects; creator becomes Admin
- **Role-Based Access** – Admin manages tasks/members; Members view and update their own tasks
- **Task Management** – Title, Description, Due Date, Priority (Low/Medium/High), Status (To Do / In Progress / Done)
- **Dashboard** – Total tasks, tasks by status (pie chart), tasks per user (bar chart), overdue tasks
- **Member Management** – Admins can add/remove members by email

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts |
| Backend | Node.js, Express.js |
| ORM | Prisma |
| Database | PostgreSQL |
| Auth | JWT (jsonwebtoken) |
| Deployment | Railway |

## Project Structure

```
team-task-manager/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma      # Database schema
│   ├── src/
│   │   ├── controllers/       # Business logic
│   │   ├── middleware/        # JWT auth middleware
│   │   ├── routes/            # Express routes
│   │   └── index.js           # App entry point
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/               # Axios instance
    │   ├── components/        # Shared UI components
    │   ├── context/           # Auth context
    │   └── pages/             # Route pages
    └── package.json
```

## Local Development Setup

### Prerequisites
- Node.js v18+
- PostgreSQL (or use [Railway](https://railway.app) PostgreSQL)

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd team-task-manager

# Install backend deps
cd backend && npm install

# Install frontend deps
cd ../frontend && npm install
```

### 2. Configure environment variables

```bash
cd backend
cp .env.example .env
# Edit .env with your database credentials
```

Required variables in `backend/.env`:
```
DATABASE_URL="postgresql://user:password@localhost:5432/taskmanager"
JWT_SECRET="your-secret-key-here"
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### 3. Set up the database

```bash
cd backend

# Run migrations
npx prisma migrate dev --name init

# Or push schema directly (faster for dev)
npx prisma db push
```

### 4. Start development servers

In two terminals:

```bash
# Terminal 1 – Backend
cd backend && npm run dev

# Terminal 2 – Frontend
cd frontend && npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- API Health: http://localhost:5000/api/health

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | List user's projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Get project details |
| PUT | `/api/projects/:id` | Update project (Admin) |
| DELETE | `/api/projects/:id` | Delete project (Admin) |
| GET | `/api/projects/:id/members` | List members |
| POST | `/api/projects/:id/members` | Add member (Admin) |
| DELETE | `/api/projects/:id/members/:userId` | Remove member (Admin) |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/my` | Get my assigned tasks |
| GET | `/api/tasks/project/:id` | Get project tasks |
| POST | `/api/tasks/project/:id` | Create task (Admin) |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task (Admin) |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | Get stats |

## Deploying to Railway

### Step 1 – Create a Railway project
1. Go to [railway.app](https://railway.app) and sign in
2. Click **New Project** → **Deploy from GitHub repo**
3. Select this repository

### Step 2 – Add PostgreSQL
1. In your Railway project, click **New** → **Database** → **Add PostgreSQL**
2. Railway will automatically set the `DATABASE_URL` environment variable

### Step 3 – Set environment variables
In Railway → your service → **Variables**, add:
```
JWT_SECRET=your-super-secret-key-here
NODE_ENV=production
PORT=8080
```

### Step 4 – Configure build/start commands
Railway will detect `nixpacks.toml` automatically. Or set manually:
- **Build Command**: `cd frontend && npm install && npm run build && cd ../backend && npm install && npx prisma generate`
- **Start Command**: `cd backend && npx prisma migrate deploy && node src/index.js`

### Step 5 – Deploy
Railway will build and deploy automatically. Your app will be live at the generated Railway URL.

## Role Permissions

| Action | Admin | Member |
|--------|-------|--------|
| Create/edit/delete tasks | ✅ | ❌ |
| Update task status | ✅ | ✅ (own tasks) |
| Add/remove members | ✅ | ❌ |
| View project | ✅ | ✅ |
| View dashboard | ✅ | ✅ |
