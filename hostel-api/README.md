# Hostel Management System – REST API

## Setup

```bash
cd hostel-api
cp .env.example .env          # fill in your DB credentials
npm install
npm run dev                   # starts on http://localhost:5000
```

## Authentication
All routes (except `/api/health` and `/api/auth/login`) require a Bearer token.

```
Authorization: Bearer <token>
```

### Login Credentials (Demo)
| Role    | ID           | Password             |
|---------|-------------|----------------------|
| Admin   | `admin`     | `admin123`           |
| Student | `1024031113`| Last 4 digits of contact no. e.g. `1001` |
| Staff   | `1`         | `staff1`             |

---

## Endpoints

### AUTH
| Method | Endpoint          | Body                              |
|--------|-------------------|-----------------------------------|
| POST   | /api/auth/login   | `{ id, password, role }`          |

---

### DASHBOARD  *(admin only)*
| Method | Endpoint                         | Description                    |
|--------|----------------------------------|--------------------------------|
| GET    | /api/dashboard/summary           | Key stats (students, rooms…)   |
| GET    | /api/dashboard/hostel-stats      | Per-hostel occupancy           |
| GET    | /api/dashboard/complaint-trend   | Monthly complaint chart data   |
| GET    | /api/dashboard/allocation-rank?gender=M | Priority ranking list   |

---

### STUDENTS
| Method | Endpoint                            | Access      |
|--------|-------------------------------------|-------------|
| GET    | /api/students                       | Admin       |
| GET    | /api/students/:studentId            | Self/Admin  |
| GET    | /api/students/:studentId/room       | Self/Admin  |
| GET    | /api/students/:studentId/complaints | Self/Admin  |
| POST   | /api/students                       | Admin       |
| PUT    | /api/students/:studentId            | Admin       |

**Query params for GET /api/students:**
- `dept` – filter by dept_code e.g. `CSE`
- `gender` – `M` or `F`
- `year` – study year e.g. `2`
- `unallocated=true` – only students without a room

---

### HOSTELS
| Method | Endpoint                              | Description             |
|--------|---------------------------------------|-------------------------|
| GET    | /api/hostels                          | All hostels with stats  |
| GET    | /api/hostels/:hostelId/availability   | Bed availability        |
| GET    | /api/hostels/:hostelId/rooms          | All rooms in hostel     |

---

### ROOMS
| Method | Endpoint                      | Description              |
|--------|-------------------------------|--------------------------|
| GET    | /api/rooms                    | All rooms (filterable)   |
| GET    | /api/rooms/:roomId/occupants  | Who's in the room        |
| POST   | /api/rooms                    | Add new room (admin)     |
| PUT    | /api/rooms/:roomId/status     | Change room status       |

**Query params:** `hostel_id`, `status`, `floor`

---

### ALLOCATIONS  *(admin only)*
| Method | Endpoint                               | Description                      |
|--------|----------------------------------------|----------------------------------|
| GET    | /api/allocations                       | All active allocations           |
| POST   | /api/allocations/bulk                  | `{ gender: "M"|"F" }` – run SP  |
| POST   | /api/allocations/manual                | `{ student_id, room_id }`        |
| PUT    | /api/allocations/transfer              | `{ student_id, new_room_id }`    |
| PUT    | /api/allocations/vacate                | `{ student_id }`                 |
| GET    | /api/allocations/history/:studentId    | Full allocation history          |

---

### COMPLAINTS
| Method | Endpoint                          | Description                |
|--------|-----------------------------------|----------------------------|
| GET    | /api/complaints                   | All complaints (admin)     |
| GET    | /api/complaints/:id               | Single complaint           |
| POST   | /api/complaints                   | File a complaint (student) |
| PUT    | /api/complaints/:id/assign        | Assign staff (admin)       |
| PUT    | /api/complaints/:id/status        | Update status (staff/admin)|
| GET    | /api/complaints/stats/summary     | Chart data (admin)         |

**POST body:** `{ student_id, complaint_type, description }`  
**Complaint types:** `Electrical` | `Plumbing` | `Carpentry` | `Cleanliness` | `Network` | `Other`

---

### STAFF  *(admin only)*
| Method | Endpoint                            | Description         |
|--------|-------------------------------------|---------------------|
| GET    | /api/staff                          | All staff           |
| PUT    | /api/staff/:staffId/availability    | Toggle availability |

**Query params:** `available=true`, `role`, `hostel_id`

---

## Error Responses
All errors return:
```json
{ "success": false, "message": "...", "detail": "..." }
```

| HTTP | Meaning                                |
|------|----------------------------------------|
| 400  | Bad request / missing fields           |
| 401  | Not authenticated                      |
| 403  | Not authorized                         |
| 404  | Record not found                       |
| 409  | Conflict (full room, duplicate, etc.)  |
| 422  | Validation / constraint failure        |
| 500  | Server error                           |
