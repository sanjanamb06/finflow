-- ============================================================
--  FinFlow Database Schema — Phase 2 (Full)
--  Run this entire script fresh in phpMyAdmin > SQL tab
--  XAMPP default: root / (blank password) on port 3306
-- ============================================================

DROP DATABASE IF EXISTS finflow_db;        -- clean slate
CREATE DATABASE finflow_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE finflow_db;

-- ----------------------------------------------------------
-- 1. USERS
-- ----------------------------------------------------------
CREATE TABLE users (
  id              INT           AUTO_INCREMENT PRIMARY KEY,
  full_name       VARCHAR(100)  NOT NULL,
  email           VARCHAR(150)  NOT NULL UNIQUE,
  username        VARCHAR(50)   NULL UNIQUE,       -- for /pay/@username links
  password_hash   VARCHAR(255)  NOT NULL,
  account_type    ENUM('PERSONAL','BUSINESS') NOT NULL DEFAULT 'PERSONAL',
  business_name   VARCHAR(150)  NULL,           -- only for BUSINESS accounts
  created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- 2. WALLETS  (1-to-1 with users)
-- ----------------------------------------------------------
CREATE TABLE wallets (
  id        INT            AUTO_INCREMENT PRIMARY KEY,
  user_id   INT            NOT NULL UNIQUE,
  balance   DECIMAL(19,4)  NOT NULL DEFAULT 0.0000,
  CONSTRAINT fk_wallet_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_balance_non_negative
    CHECK (balance >= 0)
);

-- ----------------------------------------------------------
-- 3. TRANSACTIONS  (immutable ledger)
-- ----------------------------------------------------------
CREATE TABLE transactions (
  id          INT            AUTO_INCREMENT PRIMARY KEY,
  sender_id   INT,
  receiver_id INT,
  amount      DECIMAL(19,4)  NOT NULL,
  type        ENUM('DEPOSIT','TRANSFER','PAYMENT_REQUEST') NOT NULL,
  status      ENUM('PENDING','COMPLETED','FAILED') NOT NULL DEFAULT 'PENDING',
  description VARCHAR(255),
  timestamp   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tx_sender
    FOREIGN KEY (sender_id)   REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_tx_receiver
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ----------------------------------------------------------
-- 4. PAYMENT REQUESTS  (send money via email link)
-- ----------------------------------------------------------
CREATE TABLE payment_requests (
  id              INT            AUTO_INCREMENT PRIMARY KEY,
  requester_id    INT            NOT NULL,
  payer_email     VARCHAR(150)   NOT NULL,
  amount          DECIMAL(19,4)  NOT NULL,
  description     VARCHAR(255),
  token           VARCHAR(64)    NOT NULL UNIQUE,  -- one-time secure token
  status          ENUM('PENDING','PAID','EXPIRED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  expires_at      DATETIME       NOT NULL,
  paid_at         DATETIME       NULL,
  created_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pr_requester
    FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 5. INVOICES  (Business only)
-- ----------------------------------------------------------
CREATE TABLE invoices (
  id              INT            AUTO_INCREMENT PRIMARY KEY,
  owner_id        INT            NOT NULL,         -- the business user who issues it
  client_name     VARCHAR(150)   NOT NULL,
  client_email    VARCHAR(150)   NOT NULL,
  due_date        DATE           NOT NULL,
  status          ENUM('DRAFT','SENT','PAID','OVERDUE') NOT NULL DEFAULT 'DRAFT',
  notes           TEXT           NULL,
  total_amount    DECIMAL(19,4)  NOT NULL DEFAULT 0.0000,
  created_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inv_owner
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 6. INVOICE ITEMS
-- ----------------------------------------------------------
CREATE TABLE invoice_items (
  id          INT            AUTO_INCREMENT PRIMARY KEY,
  invoice_id  INT            NOT NULL,
  description VARCHAR(255)   NOT NULL,
  quantity    DECIMAL(10,2)  NOT NULL DEFAULT 1,
  unit_price  DECIMAL(19,4)  NOT NULL,
  CONSTRAINT fk_item_invoice
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 7. LOANS  (Business only)
-- ----------------------------------------------------------
CREATE TABLE loans (
  id               INT            AUTO_INCREMENT PRIMARY KEY,
  borrower_id      INT            NOT NULL,
  lender_name      VARCHAR(150)   NULL,            -- user-defined lender
  amount_requested DECIMAL(19,4)  NOT NULL,
  amount_approved  DECIMAL(19,4)  NULL,
  interest_rate    DECIMAL(5,2)   NOT NULL DEFAULT 10.00,  -- annual %
  tenure_months    INT            NOT NULL DEFAULT 12,
  emi_amount       DECIMAL(19,4)  NULL,
  status           ENUM('PENDING','APPROVED','ACTIVE','CLOSED','REJECTED') NOT NULL DEFAULT 'PENDING',
  purpose          VARCHAR(255)   NULL,
  applied_at       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_at      DATETIME       NULL,
  CONSTRAINT fk_loan_borrower
    FOREIGN KEY (borrower_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- 8. LOAN REPAYMENTS
-- ----------------------------------------------------------
CREATE TABLE loan_repayments (
  id          INT            AUTO_INCREMENT PRIMARY KEY,
  loan_id     INT            NOT NULL,
  amount_paid DECIMAL(19,4)  NOT NULL,
  paid_at     DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_repay_loan
    FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE
);
