-- SCRIPT DE CREACIÓN DE BASE DE DATOS PARA THE REACH BARBERSHOP (SQL SERVER)

-- 1. Crear las tablas si no existen
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'services')
BEGIN
    CREATE TABLE services (
        id VARCHAR(50) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        duration NVARCHAR(50),
        description NVARCHAR(MAX)
    );
END

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'barbers')
BEGIN
    CREATE TABLE barbers (
        id VARCHAR(50) PRIMARY KEY,
        name NVARCHAR(=100) NOT NULL,
        specialty NVARCHAR(200),
        rating FLOAT,
        avatar NVARCHAR(MAX)
    );
END

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'products')
BEGIN
    CREATE TABLE products (
        id VARCHAR(50) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        category NVARCHAR(100),
        image NVARCHAR(MAX)
    );
END

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'users')
BEGIN
    CREATE TABLE users (
        id VARCHAR(50) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL,
        email NVARCHAR(255) NOT NULL UNIQUE
    );
END

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'appointments')
BEGIN
    CREATE TABLE appointments (
        id INT IDENTITY(1,1) PRIMARY KEY,
        code VARCHAR(50) NOT NULL UNIQUE,
        serviceId VARCHAR(50),
        barberId VARCHAR(50),
        userId VARCHAR(50),
        date DATE,
        time VARCHAR(50),
        status VARCHAR(50) DEFAULT 'active'
    );
END

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'orders')
BEGIN
    CREATE TABLE orders (
        id VARCHAR(50) PRIMARY KEY,
        userId VARCHAR(50),
        total DECIMAL(10, 2),
        items NVARCHAR(MAX), -- Guardado como JSON string
        date DATETIME DEFAULT GETDATE(),
        status VARCHAR(50) DEFAULT 'Procesando'
    );
END

-- 2. Insertar datos por defecto (Opcional)
INSERT INTO services (id, name, price, duration, description) VALUES
('s1', 'Corte Estándar', 25.00, '30 min', 'Corte clásico con acabado perfecto.'),
('s2', 'Corte y Barba', 40.00, '60 min', 'Corte y perfilado de barba con toalla caliente.'),
('s3', 'Mantenimiento Premium', 60.00, '90 min', 'Corte premium, mascarilla facial y masaje capilar.')
ON DEVIATION IGNORE; -- Nota: SQL Server no tiene ON CONFLICT directo como PG, pero esto es un ejemplo.

INSERT INTO barbers (id, name, specialty, rating, avatar) VALUES
('b1', 'Alejandro', 'Especialista en degradados', 4.9, 'https://api.dicebear.com/7.x/bottts/svg?seed=Alejandro&backgroundColor=d97725'),
('b2', 'Carlos', 'Maestro Barbero', 4.8, 'https://api.dicebear.com/7.x/bottts/svg?seed=Carlos&backgroundColor=d97725'),
('b3', 'Miguel', 'Precisión técnica', 4.7, 'https://api.dicebear.com/7.x/bottts/svg?seed=Miguel&backgroundColor=d97725');

INSERT INTO products (id, name, price, category, image) VALUES
('p1', 'Pomada Premium', 15.00, 'Pomadas', 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?q=80&w=600&auto=format&fit=crop'),
('p2', 'Aceite para Barba', 22.00, 'Aceite', 'https://images.unsplash.com/photo-1626285861696-9f0bf5a49c6d?q=80&w=600&auto=format&fit=crop'),
('p3', 'Shampoo Especial', 18.00, 'Shampoo', 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?q=80&w=600&auto=format&fit=crop');

-- 3. Datos de prueba para el Dashboard
INSERT INTO users (id, name, email) VALUES 
('u1', 'Cliente de Prueba', 'prueba@ejemplo.com');

INSERT INTO appointments (code, serviceId, barberId, userId, date, time, status) VALUES
('RES-TEST1', 's1', 'b1', 'u1', '2026-05-15', '10:00', 'active'),
('RES-TEST2', 's2', 'b2', 'u1', '2026-05-16', '14:30', 'active');

INSERT INTO orders (id, userId, total, items, date, status) VALUES
('ORD-1001', 'u1', 37.00, '[{"id":"p1","name":"Pomada Premium","price":15},{"id":"p2","name":"Aceite para Barba","price":22}]', GETDATE(), 'Completado');
