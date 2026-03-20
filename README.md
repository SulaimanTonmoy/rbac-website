# RBAC System - Role-Based Access Control

A full-stack Role-Based Access Control system built with Next.js 14 and NestJS, featuring dynamic permission routing, user management, and audit trails.

## Features

- **Dynamic Permission Routing**: Pages are accessible based on user permissions, not roles
- **Grant Ceiling Enforcement**: Users can only grant permissions they possess
- **JWT Authentication**: Secure authentication with refresh tokens
- **Audit Trail**: Complete audit log of all administrative actions
- **Responsive Design**: Fully responsive across all devices
- **Real-time Sidebar**: Dynamic navigation based on user permissions
- **User Management**: Complete CRUD operations for users
- **Permission Management**: Visual permission editor with role hierarchy

## Tech Stack

### Frontend
- **Next.js 14** with App Router
- **TypeScript**
- **Tailwind CSS**
- **Heroicons**
- **Lucide React**

### Backend
- **NestJS**
- **TypeScript**
- **PostgreSQL** with TypeORM
- **JWT Authentication**
- **bcrypt** for password hashing

## Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- npm or yarn

### Database Setup

1. **Install PostgreSQL** if not already installed
2. **Create a database**:
   ```sql
   CREATE DATABASE rbac_system;
   ```

### Backend Setup

1. **Navigate to backend directory**:
   ```bash
   cd rbac-backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Seed the database** (creates initial users and permissions):
   ```bash
   npm run seed
   ```

4. **Start the backend server**:
   ```bash
   npm run start:dev
   ```

The backend will run on `http://localhost:3001`

### Frontend Setup

1. **Navigate to frontend directory**:
   ```bash
   cd rbac-frontend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the frontend server**:
   ```bash
   npm run dev
   ```

The frontend will run on `http://localhost:3000`

## Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | admin123 |
| Manager | manager@example.com | manager123 |
| Agent | agent@example.com | agent123 |
| Customer | customer@example.com | customer123 |

## Permission Structure

### Admin
- All permissions including user management and permission management

### Manager  
- View/create/edit users, leads, tasks, reports
- View audit log and settings
- Cannot manage permissions or delete users

### Agent
- View/create/edit leads and tasks
- View dashboard
- Limited to operational activities

### Customer
- Access to customer portal only
- Self-service functionality

## Configuration

The system uses default configuration values that work out of the box. You can customize:

### Backend Configuration
Default values are used for:
- Database: `localhost:5432` with `postgres/password`
- JWT Secret: Auto-generated default
- Port: 3001

### Frontend Configuration  
Default values are used for:
- API URL: `http://localhost:3001`
- JWT Secret: Matches backend

## Project Structure

```
rbac-system/
├── rbac-frontend/          # Next.js frontend
│   ├── src/
│   │   ├── app/           # App Router pages
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts
│   │   ├── lib/           # Utilities and API
│   │   └── config/        # Configuration
│   └── package.json
├── rbac-backend/           # NestJS backend
│   ├── src/
│   │   ├── auth/          # Authentication module
│   │   ├── users/         # User management
│   │   ├── entities/      # Database entities
│   │   ├── config/        # Configuration
│   │   └── seeds/         # Database seeding
│   └── package.json
└── README.md
```

## Key Features Explained

### Dynamic Permission Routing
Every page requires a specific permission atom. Access is determined by:
1. User's direct permissions
2. Permissions inherited from roles
3. Runtime validation via Next.js middleware

### Grant Ceiling Enforcement
The system enforces that users can only grant permissions they possess:
- A Manager cannot grant "manage_permissions" if they don't have it
- This prevents privilege escalation
- Enforced at both backend and frontend

### Audit Trail
All administrative actions are logged:
- User creation/modification/deletion
- Permission grants/revokes  
- Login/logout events
- Includes IP address and user agent

## Development

### Running Tests
```bash
# Backend
cd rbac-backend
npm run test

# Frontend (if added)
cd rbac-frontend
npm run test
```

### Building for Production
```bash
# Backend
cd rbac-backend
npm run build

# Frontend
cd rbac-frontend
npm run build
```

## API Endpoints

### Authentication
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `POST /auth/logout` - User logout
- `POST /auth/refresh` - Refresh access token
- `GET /auth/profile` - Get user profile

### Users
- `GET /users` - List all users
- `POST /users` - Create user
- `GET /users/:id` - Get user by ID
- `PATCH /users/:id` - Update user
- `DELETE /users/:id` - Delete user
- `POST /users/:id/suspend` - Suspend user
- `POST /users/:id/ban` - Ban user
- `POST /users/:id/activate` - Activate user

### Permissions
- `POST /users/:id/permissions/:permissionId` - Grant permission
- `DELETE /users/:id/permissions/:permissionId` - Revoke permission
- `GET /users/:id/permissions` - Get user permissions

## Security Features

- **JWT Tokens**: Short-lived access tokens (15 min) + refresh tokens (7 days)
- **Password Hashing**: bcrypt with salt rounds
- **Permission Guards**: Route-level permission checking
- **Audit Logging**: Complete audit trail
- **CORS Protection**: Configurable CORS settings
- **Rate Limiting**: Brute force protection on login

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the UNLICENSED license.
