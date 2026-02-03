## ✨ Project Pegasus: Logistics and Tracking Platform

This document details the environment, stack, and step-by-step guide to configure and initiate local development of the Pegasus Platform.

**Repository:** `https://github.com/samuelsilva-flow/sistema_logistica.git`

---

## 🚀 1. Project Overview

The Pegasus Project is a logistics and tracking management platform focused on integrating with Shopify and utilizing a credit system for sending tracking codes to final customers.

| Component            | Technology                  | Function                                          |
| :------------------- | :-------------------------- | :------------------------------------------------ |
| **Frontend/Backend** | **Next.js 14 (App Router)** | UI (Dashboard) and API Routes (Backend Services). |
| **Language**         | **TypeScript**              | Static typing across the entire project.          |
| **Database**         | **PostgreSQL**              | Storage for orders, users, and tracking data.     |
| **ORM**              | **Prisma**                  | Database access and management.                   |
| **Styling**          | **Material UI (MUI)**       | Components and Design System.                     |
| **Containerization** | **Docker**                  | Local PostgreSQL execution.                       |

---

## 🛠️ 2. Local Environment Setup

### 2.1. Prerequisites

Install the following software on your machine:

- **Node.js** (Version 18+)
- **npm** (or Yarn/pnpm, as preferred)
- **Docker** and **Docker Compose** (Required to run PostgreSQL)

### 2.2. Repository Cloning and Navigation

```bash
git clone https://github.com/samuelsilva-flow/sistema_logistica.git
cd sistema_logistica/web  # Navigate to the main project folder
```

### 2.3. Dependency Installation

Install the project's main dependencies:

```bash
npm install
```

---

## 🔑 3. Configuration and Database Setup

### 3.1. 🔑 Generating the JWT Secret

The `JWT_SECRET` is **essential for signing and verifying all authentication tokens**. Generate a unique, strong, 64-character secret key using the terminal:

```bash
# Use OpenSSL (Linux/macOS) to generate a cryptographically secure string:
openssl rand -base64 64
```

**Copy the resulting string.**

### 3.2. Environment Variables File (`.env`)

Create the file **`.env`** in the root of the `web` folder and insert the following configurations, **pasting the generated `JWT_SECRET`**:

```bash
# .env

# Docker Database Variables (as defined in docker-compose.yml)
DB_USER=pegasus_user
DB_PASSWORD=mudar123
DB_NAME=pegasus_db
DB_HOST=localhost
DB_PORT=5432

# Full Connection URL for Prisma
DATABASE_URL="postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}?schema=public"

# 🔑 JWT_SECRET - ESSENTIAL FOR AUTHENTICATION
# PASTE THE GENERATED STRING HERE:
JWT_SECRET="COLE_A_CHAVE_SECRETA_GERADA_AQUI"
```

### 3.3. PostgreSQL Initialization via Docker

Start the PostgreSQL container (requires `docker-compose.yml`):

```bash
docker-compose up -d
```

The database will be running on port `5432`.

### 3.4. Prisma Scripts Configuration and Migration

Ensure your `package.json` contains the `dotenv-cli` scripts to load the `DATABASE_URL`. Then, apply the migrations and generate the Prisma Client types:

1.  **Apply Database Migrations:**

    ```bash
    # This creates the tables (User, Order, etc.) in the PostgreSQL Docker container.
    npm run prisma:migrate -- --name initial_setup
    ```

2.  **Generate Prisma Client Types (TypeScript):**

    ```bash
    # This updates the types for User, Order, etc., from @prisma/client.
    npm run prisma:generate
    ```

---

## 💻 4. Project Execution

After all configurations are complete, start the Next.js development server:

```bash
npm run dev
```

The project will be accessible at `http://localhost:3000`.

### Main Endpoints (API Routes):

- **Login:** `POST /api/auth/login` (Requires `email` and `password`)
- **Dashboard:** `GET /dashboard` (Requires authentication)

---

## 🗄️ 5. Useful Developer Commands

| Command                   | Description                                           | Where to Execute |
| :------------------------ | :---------------------------------------------------- | :--------------- |
| `npm install`             | Installs dependencies.                                | `web/`           |
| `npm run dev`             | Starts the Next.js server in development mode.        | `web/`           |
| `npm run prisma:migrate`  | Applies new changes from `schema.prisma` to the DB.   | `web/`           |
| `npm run prisma:generate` | Generates the TypeScript types for the Prisma Client. | `web/`           |
| `npm run prisma:studio`   | Opens the visual interface for the local database.    | `web/`           |
| `docker-compose up -d`    | Starts the PostgreSQL container.                      | Project Root     |
| `docker-compose stop`     | Stops the PostgreSQL container.                       | Project Root     |
