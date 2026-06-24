const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const DB_HOST = process.env.DB_HOST || "mysql-master";
const DB_USER = process.env.DB_USER || "appuser";
const DB_PASSWORD = process.env.DB_PASSWORD || "apppass";
const DB_NAME = process.env.DB_NAME || "selecciones_db";

let pool;

async function conectarDB() {
  pool = mysql.createPool({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  console.log("CRUD conectado a MySQL Master");
}

app.get("/", (req, res) => {
  res.json({
    mensaje: "API CRUD funcionando correctamente",
    servicio: "app-crud",
  });
});

app.get("/selecciones", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM selecciones");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/selecciones/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM selecciones WHERE id = ?",
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ mensaje: "Selección no encontrada" });
    }

    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/selecciones", async (req, res) => {
  try {
    const { nombre, continente, copas_mundiales, entrenador } = req.body;

    const [result] = await pool.query(
      `INSERT INTO selecciones 
      (nombre, continente, copas_mundiales, entrenador) 
      VALUES (?, ?, ?, ?)`,
      [nombre, continente, copas_mundiales, entrenador]
    );

    res.status(201).json({
      mensaje: "Selección creada correctamente",
      id: result.insertId,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/selecciones/:id", async (req, res) => {
  try {
    const { nombre, continente, copas_mundiales, entrenador } = req.body;

    const [result] = await pool.query(
      `UPDATE selecciones 
      SET nombre = ?, continente = ?, copas_mundiales = ?, entrenador = ?
      WHERE id = ?`,
      [nombre, continente, copas_mundiales, entrenador, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ mensaje: "Selección no encontrada" });
    }

    res.json({ mensaje: "Selección actualizada correctamente" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/selecciones/:id", async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM selecciones WHERE id = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ mensaje: "Selección no encontrada" });
    }

    res.json({ mensaje: "Selección eliminada correctamente" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

conectarDB().then(() => {
  app.listen(4000, () => {
    console.log("Servidor CRUD ejecutándose en puerto 4000");
  });
});