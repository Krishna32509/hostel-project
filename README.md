# Hostel Management System

A full-stack hostel management application built with React (frontend) and Node.js/Express (backend), using PostgreSQL as the database.

## Project Structure
hostel-project/
├── db/ # SQL schema, seeds, queries, procedures
├── hostel-api/ # Node.js + Express REST API
└── hostel-frontend/ # React + Vite frontend

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, Recharts, Lucide Icons
- **Backend:** Node.js, Express, JWT Auth, bcryptjs
- **Database:** PostgreSQL

## Setup Instructions

### 1. Database
```sql
-- Run files in this order:
psql -U postgres -f db/schema.sql
psql -U postgres -f db/seed.sql
```

### 2. Backend
```bash
cd hostel-api
npm install
cp .env.example .env   # Fill in your DB credentials
npm start
```

### 3. Frontend
```bash
cd hostel-frontend
npm install
npm run dev
```

## Features
- Student registration and room allocation
- Staff management portal
- Complaint tracking system
- Dashboard with analytics
- JWT-based authentication
