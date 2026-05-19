const express = require('express');
const sql = require('mssql');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(__dirname)); // Servir archivos estáticos del frontend

// Configuración de la conexión a SQL Server
const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE,
    options: {
        encrypt: true, // Para Azure
        trustServerCertificate: true // Para desarrollo local
    }
};

// Conectar a SQL Server
async function connectDB() {
    try {
        await sql.connect(dbConfig);
        console.log('Conectado a SQL Server');
    } catch (err) {
        console.error('Error de conexión:', err);
    }
}
connectDB();

// --- API ENDPOINTS ---

// 1. Servicios
app.get('/api/services', async (req, res) => {
    try {
        const result = await sql.query('SELECT * FROM services');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Barberos
app.get('/api/barbers', async (req, res) => {
    try {
        const result = await sql.query('SELECT * FROM barbers');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/barbers', async (req, res) => {
    const { id, name, specialty, rating, avatar } = req.body;
    try {
        await sql.query`
            MERGE INTO barbers AS target
            USING (SELECT ${id} AS id) AS source
            ON (target.id = source.id)
            WHEN MATCHED THEN
                UPDATE SET name = ${name}, specialty = ${specialty}, rating = ${rating}, avatar = ${avatar}
            WHEN NOT MATCHED THEN
                INSERT (id, name, specialty, rating, avatar)
                VALUES (${id}, ${name}, ${specialty}, ${rating}, ${avatar});
        `;
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/barbers/:id', async (req, res) => {
    try {
        await sql.query`DELETE FROM barbers WHERE id = ${req.params.id}`;
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Productos
app.get('/api/products', async (req, res) => {
    try {
        const result = await sql.query('SELECT * FROM products');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products', async (req, res) => {
    const { id, name, price, category, image } = req.body;
    try {
        await sql.query`
            MERGE INTO products AS target
            USING (SELECT ${id} AS id) AS source
            ON (target.id = source.id)
            WHEN MATCHED THEN
                UPDATE SET name = ${name}, price = ${price}, category = ${category}, image = ${image}
            WHEN NOT MATCHED THEN
                INSERT (id, name, price, category, image)
                VALUES (${id}, ${name}, ${price}, ${category}, ${image});
        `;
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. Usuarios
app.get('/api/users', async (req, res) => {
    try {
        const result = await sql.query('SELECT * FROM users');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/users', async (req, res) => {
    const { id, name, email } = req.body;
    try {
        await sql.query`
            MERGE INTO users AS target
            USING (SELECT ${id} AS id) AS source
            ON (target.id = source.id)
            WHEN MATCHED THEN
                UPDATE SET name = ${name}, email = ${email}
            WHEN NOT MATCHED THEN
                INSERT (id, name, email)
                VALUES (${id}, ${name}, ${email});
        `;
        const result = await sql.query`SELECT * FROM users WHERE id = ${id}`;
        res.json(result.recordset[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Citas (Appointments)
app.get('/api/appointments', async (req, res) => {
    try {
        const result = await sql.query('SELECT * FROM appointments');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/appointments', async (req, res) => {
    const { code, serviceId, barberId, userId, date, time, status } = req.body;
    try {
        await sql.query`
            MERGE INTO appointments AS target
            USING (SELECT ${code} AS code) AS source
            ON (target.code = source.code)
            WHEN MATCHED THEN
                UPDATE SET serviceId = ${serviceId}, barberId = ${barberId}, userId = ${userId}, date = ${date}, time = ${time}, status = ${status}
            WHEN NOT MATCHED THEN
                INSERT (code, serviceId, barberId, userId, date, time, status)
                VALUES (${code}, ${serviceId}, ${barberId}, ${userId}, ${date}, ${time}, ${status});
        `;
        const result = await sql.query`SELECT * FROM appointments WHERE code = ${code}`;
        res.json(result.recordset[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 6. Órdenes
app.get('/api/orders', async (req, res) => {
    try {
        const result = await sql.query('SELECT * FROM orders');
        // El campo items es un string JSON, el frontend lo manejará
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/orders', async (req, res) => {
    const { id, userId, total, items, date, status } = req.body;
    const itemsStr = JSON.stringify(items);
    try {
        await sql.query`
            INSERT INTO orders (id, userId, total, items, date, status)
            VALUES (${id}, ${userId}, ${total}, ${itemsStr}, ${date}, ${status})
        `;
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor API corriendo en http://localhost:${PORT}`);
});
