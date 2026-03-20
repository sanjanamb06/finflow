# FinFlow

FinFlow is a centralized, full-stack digital wallet and peer-to-peer (P2P) payment platform for India. It allows users to securely store funds in Indian Rupees (₹), transfer money instantly via usernames or email, request payments, track custom loans, and manage business invoices. 

Built with a strict emphasis on data integrity, FinFlow leverages MySQL's native ACID transactions to ensure secure money movement and prevents floating-point precision errors.

![FinFlow App](https://via.placeholder.com/800x400?text=FinFlow+Wallet)

## Features

- **P2P Transfers**: Send money to anyone instantly using their email or unique `@username`.
- **Passive Payment Links**: Share your personal `finflow.app/pay/@username` link to receive funds without revealing your email address.
- **Custom Deposits**: Instantly add arbitrary amounts of cash to your wallet.
- **Invoice Management (Business)**: Generate itemized bills and send payment requests automatically to clients.
- **Loan Tracker**: Manage and track custom capital loans, define lender names, interest rates, and automatically calculate structured EMTs (Equated Monthly Installments).
- **Business Dashboard**: Real-time analytical data showing total transaction counts and net cash flow trends for business accounts.
- **Bank-Grade Architecture**: Bcrypt hashing, JWT authentication, DNS MX record email validation, and strict row-level SQL locking to prevent race conditions during concurrent transactions.

## Tech Stack

### Frontend
- **React.js 18** (via Vite)
- **React Router v6** (Nested Routing)
- **Axios** (API communication)
- Custom Vanilla CSS (Design System)

### Backend
- **Node.js & Express** 
- **MySQL2** (Relational Data Mapping)
- **JSON Web Tokens (JWT)**
- **Express-Validator** & **Bcrypt**
- **Nodemailer**
- **Cors & Helmet** (Security)

---

## Local Development Setup

### 1. Prerequisites
- Node.js (v18+)
- MySQL Base Server (or XAMPP)

### 2. Database Initialization
1. Ensure your local MySQL server is running.
2. Form a connection as `root` and execute the schema initialization script to create the `finflow` database:
```bash
mysql -u root < backend/database/schema.sql
```

### 3. Backend Setup
Navigate to the backend directory, install dependencies, and configure your environment variables:

```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory:
```env
# Server details
PORT=5000

# Database Connection
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=finflow

# JWT Secret (Generate a strong randomized string)
JWT_SECRET=super_secret_dev_key

# Email configuration (Required for notifications)
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
EMAIL_FROM=FinFlow Team <your_email@gmail.com>
```

Start the backend development server:
```bash
npm run dev
```

### 4. Frontend Setup
Navigate to the frontend directory, install dependencies, and start the Vite client:

```bash
cd frontend
npm install
npm run dev
```

The app will become available at `http://localhost:5173`.

---

## Project Architecture

```
finflow/
├── backend/
│   ├── config/          # DB connection pool & Nodemailer setup
│   ├── controllers/     # Core business logic (Auth, Wallet, Tx, Invoices, Analytics)
│   ├── database/        # Contains schema.sql structure
│   ├── middleware/      # JWT verification & Error handlers
│   ├── routes/          # Express API route mapping
│   ├── utils/           # HTML email templates and DNS domain validators
│   ├── server.js        # Main Express app root file
│   └── .env             # Backend secrets
├── frontend/
│   ├── src/
│   │   ├── api/         # Axios instance configurations
│   │   ├── components/  # Reusable UI (Navbar, Layout wrappers)
│   │   ├── context/     # React Context for global Auth state
│   │   ├── pages/       # Next.js-style folder structure for all routes
│   │   ├── App.jsx      # Router configuration
│   │   └── index.css    # Global styling & design system
│   ├── package.json     # Client dependencies
│   └── vite.config.js   # Vite configuration
└── .gitignore           # Ignored system and build files
```

---

## Authors & License
Built by the [FinFlow Team]. Educational use cases only. MIT License.
