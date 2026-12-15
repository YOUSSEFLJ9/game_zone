# game_zone

> **Deploying for free** (Vercel + Render, no card): see [DEPLOY.md](DEPLOY.md).

A comprehensive full-stack web application featuring real-time multiplayer games, user authentication, chat functionality, and monitoring infrastructure. Built with modern technologies and microservices architecture.

## 🎮 Project Overview

**ft_transcendance** is an enterprise-grade platform that combines social features with interactive games. The project demonstrates advanced backend architecture with microservices, real-time communications, secure authentication, and comprehensive monitoring capabilities.

### Core Features

- **User Authentication & Management**
  - Secure registration with email verification
  - Two-Factor Authentication (2FA) with QR code generation
  - JWT-based session management
  - OAuth2 integration support

- **Real-Time Multiplayer Games**
  - **Ping-Pong**: Classic arcade-style game with tournament system
  - **Parcheesi**: Traditional board game implementation with 3D graphics
  - Real-time synchronization using WebSockets
  - Tournament management system

- **Chat System**
  - Real-time messaging with Socket.IO
  - File/Media uploads support
  - Message persistence

- **User Dashboard**
  - Profile management
  - Game statistics and rankings
  - User activity tracking
  - Performance metrics visualization

- **Monitoring & Analytics**
  - Real-time metrics collection with Prometheus
  - Grafana dashboards for visualization
  - Centralized logging with ELK stack (Elasticsearch, Logstash, Kibana)
  - Application performance monitoring

## 🏗️ Architecture

### Microservices Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (Next.js)                      │
├─────────────────────────────────────────────────────────────┤
│                    API Gateway (Port 5006)                   │
├──────────────┬──────────────┬──────────────┬────────────────┤
│  Auth        │ Chat Service │ Dashboard    │ User Service   │
│ (Port 5001)  │ (Port 5003)  │ (Port 5002)  │ (Port 5004)    │
├──────────────┼──────────────┼──────────────┼────────────────┤
│ Ping-Pong    │ Parcheesi    │ Database     │ Monitoring     │
│ (Port 5500)  │ (Port 5555)  │ (Port 5000)  │ Infrastructure │
└──────────────┴──────────────┴──────────────┴────────────────┘
```

### Services Description

| Service | Port | Purpose | Framework & libs |
|---------|------|---------|-----------|
| **Frontend** | 80/443 | Web UI with games and dashboard | Next.js 15, React 19, Babylon.js |
| **Gateway Service** | 5006 | API routing and request aggregation | Fastify |
| **Auth Service** | 5001 | User authentication and 2FA | Fastify, bcryptjs, speakeasy |
| **Chat Service** | 5003 | Real-time messaging | Fastify, Socket.IO |
| **Dashboard Service** | 5002 | User statistics and analytics | Fastify |
| **User Service** | 5004 | Profile management | Fastify |
| **Database Service** | 5000 | Centralized database interface | Fastify, SQLite |
| **Ping-Pong Service** | 5500 | Ping-pong game server | Fastify, Socket.IO |
| **Parcheesi Service** | 5555 | Parcheesi game server | Fastify, Socket.IO |
| **Nginx** | 80/443 | Reverse proxy and SSL termination | Nginx |

## 🛠️ Technology Stack

### Frontend
- **Framework**: Next.js 15 (with Turbopack for fast builds)
- **UI Library**: React 19
- **Styling**: Tailwind CSS 4
- **3D Graphics**: Babylon.js for game rendering
- **Real-time Communication**: Socket.IO Client
- **State Management**: React Context API
- **Animation**: Framer Motion
- **UI Components**: Heroicons, React Icons, Lucide React
- **Additional Tools**: WaveSurfer.js, Emoji Picker, Toast notifications

### Backend
- **Runtime**: Node.js
- **Language**: TypeScript
- **Web Framework**: Fastify 5 (all services)
- **Authentication**: 
  - JWT (@fastify/jwt)
  - OAuth2 (@fastify/oauth2)
  - 2FA (speakeasy, qrcode)
  - Password hashing (bcryptjs)
- **Database**: SQLite 3
- **Real-time**: Socket.IO
- **File Handling**: Multipart uploads, PDF processing
- **Validation**: Zod schema validation

### Infrastructure & Monitoring
- **Containerization**: Docker & Docker Compose
- **Metrics**: Prometheus + prom-client
- **Visualization**: Grafana
- **Centralized Logging**: ELK Stack (Elasticsearch, Logstash, Kibana)
- **Log Shipping**: Filebeat
- **Reverse Proxy**: Nginx with SSL/TLS

### Development Tools
- **Language**: TypeScript 5
- **Build**: tsc (TypeScript Compiler)
- **Dev Server**: Nodemon, ts-node
- **Linting**: ESLint
- **Package Manager**: npm
- **API Documentation**: Fastify with Zod schema to JSON schema

## 🚀 Getting Started

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for local development)
- npm/yarn

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ft_trancendance
   ```

2. **Build and start all services**
   ```bash
   make build
   make up
   ```

3. **Check service status**
   ```bash
   make ps
   ```

4. **Access the application**
   - **Frontend**: https://localhost (or http://localhost)
   - **Grafana**: http://localhost:3000 (monitoring)
   - **Prometheus**: http://localhost:9090 (metrics)
   - **Kibana**: http://localhost:5601 (logs)

### Makefile Commands

```bash
# Build services
make build

# Start all services
make up

# Stop all services
make down

# Restart all services
make restart

# View logs (all)
make logs

# View logs of specific service
make logs-frontend
make logs-auth-service
make logs-chat-service

# Show running containers
make ps

# Clean up (remove volumes and orphaned containers)
make clean
```

### Environment Setup

Each service may require environment variables. Create `.env` files in respective service directories:

```bash
# Example: backend/auth-service/.env
SECRET_KEY=your_secret_key_here
JWT_EXPIRY=7d
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /auth/register` - User registration
- `POST /auth/signin` - User login
- `POST /auth/verify-email` - Email verification
- `POST /auth/resend-code` - Resend verification code
- `POST /auth/2fa-setup` - Initialize two-factor authentication
- `POST /auth/2fa-enable` - Enable two-factor authentication

### Game Endpoints
- `GET /ping-pong/matches` - Get matches
- `POST /ping-pong/tournament` - Create tournament
- `GET /parcheesi/games` - Get games
- `POST /parcheesi/start` - Start new game

### Chat Endpoints
- Socket.IO events for real-time messaging
- File upload endpoints for media

### User Endpoints
- `GET /users/profile` - Get user profile
- `PUT /users/profile` - Update profile
- `GET /users/stats` - Get user statistics

## 🔐 Security Features

- **Authentication**: JWT tokens with secure cookie storage
- **Password Security**: Bcryptjs hashing with salt rounds
- **Two-Factor Authentication**: TOTP-based 2FA with QR code generation
- **Email Verification**: Verification codes with expiry
- **CORS Protection**: Fastify CORS middleware
- **Session Management**: Fastify session handling
- **SSL/TLS**: Nginx with HTTPS support

## 📊 Monitoring & Observability

### Prometheus Metrics
- Application performance metrics
- HTTP request/response times
- Error rates and frequencies
- Custom game-specific metrics

### Grafana Dashboards
- Real-time service health
- Performance analytics
- User activity graphs
- Game statistics

### ELK Stack Logging
- Centralized log aggregation
- Real-time log search and analysis
- Log persistence and retention
- Alert triggers on specific patterns

## 🎯 Project Structure

```
ft_trancendance/
├── frontend/                 # Next.js React application
│   ├── src/
│   │   ├── app/             # App routes and layout
│   │   ├── components/      # React components
│   │   ├── context/         # Context providers
│   │   ├── types/           # TypeScript types
│   │   └── utils/           # Utility functions
│   ├── public/              # Static assets, images, sounds
│   └── next.config.ts       # Next.js configuration
│
├── backend/
│   ├── auth-service/        # Authentication & Authorization
│   ├── chat-service/        # Real-time chat system
│   ├── dashboard-service/   # User dashboard & statistics
│   ├── db-service/          # Database abstraction layer
│   ├── gateway-service/     # API Gateway
│   ├── ping-pong-service/   # Ping-pong game server
│   ├── parcheesi-service/   # Parcheesi game server
│   └── User-Service/        # User profile management
│
├── nginx/                   # Reverse proxy configuration
├── prometheus_conf/         # Prometheus configuration
├── grafana/                 # Grafana provisioning & dashboards
├── logstash/                # Logstash pipeline configuration
├── filebeat/                # Filebeat configuration
├── docker-compose.yml       # Service orchestration
└── Makefile                 # Build automation
```

## 📝 Development Workflow

### Adding a New Service
1. Create service directory in `backend/`
2. Set up TypeScript and Fastify configuration
3. Implement service routes and controllers
4. Create Dockerfile
5. Add service to docker-compose.yml
6. Register routes in gateway-service

### Local Development
```bash
# Install dependencies for a service
cd backend/auth-service
npm install

# Run in development mode
npm run dev

# Build TypeScript
npm run build
```

## 🧪 Testing & Quality

- **Code Quality**: ESLint for linting
- **Type Safety**: Full TypeScript strict mode
- **Schema Validation**: Zod for runtime type checking
- **Error Handling**: Comprehensive error handling with proper status codes

## 🐛 Troubleshooting

### Services Won't Start
```bash
# Clear all containers and volumes
make clean

# Rebuild everything
make build
make up
```

### Check Service Logs
```bash
make logs-<service-name>
# Example: make logs-auth-service
```

### Port Conflicts
Ensure ports 80, 443, 5000-5555 are available on your system.

## 📈 Performance Considerations

- **Database**: SQLite for single-instance deployments (consider PostgreSQL for scaling)
- **Caching**: Socket.IO memory adapter (consider Redis for distributed deployments)
- **Load Balancing**: Nginx handles reverse proxy and load distribution
- **Resource Monitoring**: Prometheus tracks CPU, memory, and I/O metrics

## 🔮 Future Enhancements

- PostgreSQL migration for better scalability
- Redis caching layer
- Kubernetes deployment configuration
- Payment integration for premium features
- Advanced game AI
- Mobile application (React Native)



## 📞 Support

For issues or questions, please open an issue in the repository.

---
