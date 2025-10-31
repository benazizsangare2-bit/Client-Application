# CreditJambo - Savings Management System

## Admin Backend — Saving Management System

A lightweight Go backend for the Saving Management System. It exposes admin and client APIs, handles authentication via middleware, and connects to a database initialized under `database/`.

### Tech Stack

- **Language**: Go (Go modules)
- **Structure**: MVC-style (`controllers`, `routes`, `middleware`)
- **Database**: Initialized in `database/` (see `db.go`, `schema.go`)

### Project Structure

```
admin-backend/
  main.go               # App entrypoint
  controllers/          # Request handlers (admin, client)
  routes/               # Route registration (admin, client)
  middleware/           # Auth middlewares for admin/client
  database/             # DB connection + schema
  utils/                # Helpers (hashing)
```

### Prerequisites

- Go 1.21+ installed
- A running database instance made with postgreSQL (configure connection in `database/db.go` or environment)
- Replace the respectives password and user name in the .env file

### Setup & Run

1. Install dependencies:
   ```bash
   go mod download or go mod tidy
   ```
2. Configure database connection (environment variables or `database/db.go`).
3. Start the server:
   ```bash
   go run main.go
   ```

### Key Components

- `controllers/admin` and `controllers/client`: Business logic for admin and client actions
- `routes/adminRoutes.go` and `routes/clientRoutes.go`: URL to controller wiring
- `middleware/adminAuth.go` and `middleware/clientAuth.go`: Auth guards
- `utils/hash.go`: Password hashing utilities

### API Overview (high-level)

### Security Headers

- Global secure HTTP headers are set via `middleware/securityHeaders.go` (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, CSP). HSTS is applied only when requests are over HTTPS.

- Admin endpoints under admin routes (secured by `adminAuth`)
- Client endpoints under client routes (secured by `clientAuth`)

Explore the `routes/` and `controllers/` directories to discover available endpoints and request/response structures.

### Development Tips

- Keep business rules inside `controllers/`
- Add new endpoints in `routes/` and protect them via appropriate middleware in `middleware/`
- Update schema or migrations in `database/schema.go`

### Usage

- Set up the database localy and use the AdminRegister function to create a new admin that you will use to log in the application.

- You can use Postman to create the admin by using the url http://localhost:5050/api/admin/register then use your credentials to log in the application

## 🚧 Project Status & Completion Note

**Note to Recruiter:** Due to the 5-day time constraint, this project represents a **partial implementation** focusing on core functionality. I prioritized delivering working, well architected features over complete coverage of all requirements.

### ✅ Completed Features

- User registration & authentication with JWT
- Device verification system
- Deposit functionality (full stack)
- Withdrawal functionality (full stack)
- Balance management
- Basic admin dashboard
- Secure API architecture

### ⏳ Partially Implemented

- Push notifications setup (infrastructure ready)
- Advanced admin analytics
- Some UI polish and edge cases

### 🔄 What I'd Complete Given More Time

- Comprehensive error handling
- Full test coverage
- Mobile app (The reste of the screens)
- API documentation (fully documented)
- Performance optimizations

The code demonstrates my approach to **scalable architecture, security, and clean code practices** within the given timeframe.
