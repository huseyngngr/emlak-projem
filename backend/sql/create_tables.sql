-- ==============================================
-- EmlakDB Veritabanı ve Tablo Oluşturma
-- PostgreSQL (Render.com için uyumlu)
-- ==============================================

-- 1. LISTINGS TABLOSU
CREATE TABLE IF NOT EXISTS Listings (
    Id          SERIAL PRIMARY KEY,
    Title       VARCHAR(200) NOT NULL,
    Description TEXT,
    Price       NUMERIC(18,2) NOT NULL,
    PriceNote   VARCHAR(50) DEFAULT '',
    "Type"      VARCHAR(20) NOT NULL,
    Category    VARCHAR(50) NOT NULL,
    City        VARCHAR(100) NOT NULL,
    District    VARCHAR(100),
    M2          INT,
    Rooms       VARCHAR(20),
    Floor       VARCHAR(30),
    Bathrooms   VARCHAR(10),
    BuildingAge VARCHAR(20),
    Features    TEXT,
    Images      TEXT,
    Status      VARCHAR(20) DEFAULT 'active',
    IsFeatured  BOOLEAN     DEFAULT FALSE,
    CreatedAt   TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt   TIMESTAMP   DEFAULT CURRENT_TIMESTAMP
);

-- 2. MESSAGES TABLOSU
CREATE TABLE IF NOT EXISTS Messages (
    Id        SERIAL PRIMARY KEY,
    Name      VARCHAR(100) NOT NULL,
    Phone     VARCHAR(30)  NOT NULL,
    Email     VARCHAR(150),
    Subject   VARCHAR(200),
    "Message" TEXT         NOT NULL,
    IsRead    BOOLEAN      DEFAULT FALSE,
    CreatedAt TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- 3. USERS TABLOSU
CREATE TABLE IF NOT EXISTS Users (
    Id           SERIAL PRIMARY KEY,
    Name         VARCHAR(100) NOT NULL,
    Email        VARCHAR(150) NOT NULL UNIQUE,
    PasswordHash VARCHAR(512) NOT NULL,
    Phone        VARCHAR(30),
    Role         VARCHAR(20)  DEFAULT 'admin',
    CreatedAt    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);
