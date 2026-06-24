const axios = require("axios");
const mysql = require("mysql2/promise");

const DB_HOST = process.env.DB_HOST || "mysql-master";
const DB_USER = process.env.DB_USER || "appuser";
const DB_PASSWORD = process.env.DB_PASSWORD || "apppass";
const DB_NAME = process.env.DB_NAME || "selecciones_db";
const API_URL = process.env.API_URL || "http://172.31.118.15:3000/selecciones";

async function esperarMySQL(intentos = 20) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const connection = await mysql.createConnection({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        database: DB_NAME,
        charset: "utf8mb4",
      });

      console.log("MySQL Master disponible.");
      return connection;
    } catch (error) {
      console.log(`Esperando MySQL... intento ${i}/${intentos}`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }

  throw new Error("MySQL no estuvo disponible despues de varios intentos.");
}

async function cargarDatos() {
  let connection;

  try {
    console.log("Conectando a MySQL Master...");
    connection = await esperarMySQL();

    await connection.execute("SET NAMES utf8mb4");

    console.log("Creando tabla si no existe...");

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS selecciones (
        id INT PRIMARY KEY,
        nombre VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
        entrenador VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
        ranking_fifa INT,
        participaciones INT,
        campeonatos INT
      ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    `);

    console.log("Consultando API externa...");
    const response = await axios.get(API_URL);

    const selecciones = Array.isArray(response.data)
      ? response.data
      : response.data.data || response.data.selecciones || [];

    console.log("Cantidad de registros recibidos:", selecciones.length);

    for (const item of selecciones) {
      await connection.execute(
        `INSERT INTO selecciones 
        (id, nombre, entrenador, ranking_fifa, participaciones, campeonatos)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          nombre = VALUES(nombre),
          entrenador = VALUES(entrenador),
          ranking_fifa = VALUES(ranking_fifa),
          participaciones = VALUES(participaciones),
          campeonatos = VALUES(campeonatos)`,
        [
          item.id,
          item.nombre,
          item.entrenador,
          item.ranking_fifa,
          item.participaciones,
          item.campeonatos,
        ]
      );
    }

    console.log("Carga de datos finalizada correctamente.");
  } catch (error) {
    console.error("Error cargando datos:", error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

cargarDatos();