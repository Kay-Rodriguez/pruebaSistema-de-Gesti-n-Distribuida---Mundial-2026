const express = require("express");
const mysql = require("mysql2/promise");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const servidor = process.env.SERVER_NAME || "APP";

const dbConfig = {
  host: process.env.DB_HOST || "mysql-master",
  user: process.env.DB_USER || "appuser",
  password: process.env.DB_PASSWORD || "apppass",
  database: process.env.DB_NAME || "selecciones_db",
  port: process.env.DB_PORT || 3306,
  charset: "utf8mb4",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

let pool;

async function conectarDB() {
  let intentos = 0;

  while (intentos < 20) {
    try {
      pool = mysql.createPool(dbConfig);

      const connection = await pool.getConnection();
      await connection.query("SET NAMES utf8mb4");
      connection.release();

      console.log(`[${servidor}] Conectado correctamente a MySQL Master`);
      return;
    } catch (error) {
      intentos++;
      console.log(
        `[${servidor}] Esperando MySQL Master... intento ${intentos}/20`
      );
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }

  console.error(`[${servidor}] No se pudo conectar a MySQL Master`);
}

async function asegurarTabla() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS selecciones (
      id INT PRIMARY KEY,
      nombre VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
      entrenador VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
      ranking_fifa INT,
      participaciones INT,
      campeonatos INT
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);
}

function limpiarTexto(valor) {
  if (valor === null || valor === undefined) return "";
  return String(valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

app.get("/", async (req, res) => {
  try {
    await asegurarTabla();

    const [rows] = await pool.query(
      "SELECT * FROM selecciones ORDER BY id ASC"
    );

    let tablaHtml = rows
      .map((s) => {
        const id = limpiarTexto(s.id);
        const nombre = limpiarTexto(s.nombre);
        const entrenador = limpiarTexto(s.entrenador || "N/A");
        const ranking = limpiarTexto(s.ranking_fifa || 0);
        const participaciones = limpiarTexto(s.participaciones || 0);
        const campeonatos = limpiarTexto(s.campeonatos || 0);

        return `
          <tr>
            <td><strong>${id}</strong></td>
            <td>${nombre}</td>
            <td>${entrenador}</td>
            <td><span class="badge fifa">${ranking}</span></td>
            <td>${participaciones}</td>
            <td><span class="badge cups">${campeonatos}🏆</span></td>
            <td>
              <div class="actions">
                <button 
                  class="btn btn-edit"
                  onclick="cargarFormulario(
                    '${id}',
                    '${nombre}',
                    '${entrenador}',
                    '${ranking}',
                    '${participaciones}',
                    '${campeonatos}'
                  )"
                >
                  Editar
                </button>

                <form 
                  action="/selecciones/delete/${id}" 
                  method="POST" 
                  style="margin:0;" 
                  onsubmit="return confirm('¿Seguro que deseas eliminar esta selección?')"
                >
                  <button type="submit" class="btn btn-delete">Eliminar</button>
                </form>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    res.send(`
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Panel de Control - Mundial 2026</title>

  <style>
    :root {
      --primary: #1e3a8a;
      --accent: #2563eb;
      --danger: #dc2626;
      --success: #16a34a;
      --bg: #f8fafc;
      --text: #1e293b;
      --border: #e2e8f0;
    }

    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: var(--bg);
      margin: 0;
      padding: 20px;
      color: var(--text);
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
    }

    header {
      background: var(--primary);
      color: white;
      padding: 20px 24px;
      border-radius: 12px;
      margin-bottom: 25px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.15);
    }

    header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 800;
    }

    .server-tag {
      background: rgba(255,255,255,0.22);
      padding: 8px 15px;
      border-radius: 20px;
      font-weight: bold;
      border: 1px solid rgba(255,255,255,0.45);
    }

    .grid {
      display: grid;
      grid-template-columns: 1fr 3fr;
      gap: 25px;
    }

    @media(max-width: 900px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }

    .card {
      background: white;
      padding: 20px;
      border-radius: 12px;
      box-shadow: 0 1px 4px rgb(0 0 0 / 0.12);
      border: 1px solid var(--border);
    }

    .card h3 {
      margin-top: 0;
      color: var(--primary);
      border-bottom: 2px solid #f1f5f9;
      padding-bottom: 12px;
      font-size: 20px;
    }

    .form-group {
      margin-bottom: 15px;
    }

    .form-group label {
      display: block;
      font-weight: 600;
      margin-bottom: 6px;
      font-size: 14px;
    }

    .form-group input {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      box-sizing: border-box;
      font-size: 14px;
    }

    .form-group input:focus {
      border-color: var(--accent);
      outline: none;
      box-shadow: 0 0 0 2px rgba(37,99,235,0.15);
    }

    .btn {
      padding: 8px 16px;
      border: none;
      border-radius: 6px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.2s, transform 0.1s;
      font-size: 14px;
    }

    .btn:hover {
      transform: translateY(-1px);
    }

    .btn-primary {
      background: var(--accent);
      color: white;
      width: 100%;
    }

    .btn-primary:hover {
      background: #1d4ed8;
    }

    .btn-edit {
      background: #e2e8f0;
      color: #334155;
    }

    .btn-edit:hover {
      background: #cbd5e1;
    }

    .btn-delete {
      background: var(--danger);
      color: white;
    }

    .btn-delete:hover {
      background: #b91c1c;
    }

    .btn-cancel {
      display: none;
      width: 100%;
      margin-top: 8px;
      background: #ef4444;
      color: white;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }

    th, td {
      padding: 12px;
      border-bottom: 1px solid var(--border);
      font-size: 14px;
      vertical-align: middle;
    }

    th {
      background: #f1f5f9;
      color: #475569;
      font-weight: 800;
    }

    tr:hover {
      background: #f8fafc;
    }

    .badge {
      padding: 5px 9px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: bold;
      display: inline-block;
    }

    .badge.fifa {
      background: #e0f2fe;
      color: #0369a1;
    }

    .badge.cups {
      background: #fef9c3;
      color: #854d0e;
    }

    .actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .empty {
      text-align: center;
      color: #64748b;
      padding: 30px;
    }

    .summary {
      margin-bottom: 15px;
      font-size: 14px;
      color: #475569;
    }

    .summary strong {
      color: var(--primary);
    }
  </style>
</head>

<body>
  <div class="container">
    <header>
      <h1>Sistema de Gestión Distribuida - Mundial 2026</h1>
      <div class="server-tag">Nodo Activo: ${servidor}</div>
    </header>

    <div class="grid">
      <div class="card">
        <h3 id="form-title">Agregar Selección</h3>

        <form id="crud-form" action="/selecciones" method="POST">
          <div class="form-group">
            <label for="id">ID de Selección</label>
            <input type="number" id="id" name="id" required placeholder="Ej: 31">
          </div>

          <div class="form-group">
            <label for="nombre">Nombre del País</label>
            <input type="text" id="nombre" name="nombre" required placeholder="Ej: Ecuador">
          </div>

          <div class="form-group">
            <label for="entrenador">Director Técnico</label>
            <input type="text" id="entrenador" name="entrenador" required placeholder="Ej: Sebastián Beccacece">
          </div>

          <div class="form-group">
            <label for="ranking_fifa">Ranking FIFA</label>
            <input type="number" id="ranking_fifa" name="ranking_fifa" required placeholder="Ej: 27">
          </div>

          <div class="form-group">
            <label for="participaciones">Participaciones Mundiales</label>
            <input type="number" id="participaciones" name="participaciones" required placeholder="Ej: 4">
          </div>

          <div class="form-group">
            <label for="campeonatos">Copas del Mundo</label>
            <input type="number" id="campeonatos" name="campeonatos" required placeholder="Ej: 0">
          </div>

          <button type="submit" id="btn-submit" class="btn btn-primary">
            Guardar Registro
          </button>

          <button type="button" id="btn-cancel" class="btn btn-cancel" onclick="resetearFormulario()">
            Cancelar Edición
          </button>
        </form>
      </div>

      <div class="card" style="overflow-x: auto;">
        <h3>Registros en Infraestructura Distribuida (MySQL Master)</h3>

        <div class="summary">
          Total de registros cargados: <strong>${rows.length}</strong>
        </div>

        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>País</th>
              <th>Entrenador</th>
              <th>Ranking FIFA</th>
              <th>Part.</th>
              <th>Títulos</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            ${
              tablaHtml ||
              '<tr><td colspan="7" class="empty">No hay registros cargados.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <script>
    function cargarFormulario(id, nombre, entrenador, ranking_fifa, participaciones, campeonatos) {
      document.getElementById("form-title").innerText = "Editar Selección #" + id;
      document.getElementById("crud-form").action = "/selecciones/update/" + id;

      document.getElementById("id").value = id;
      document.getElementById("id").readOnly = true;

      document.getElementById("nombre").value = nombre;
      document.getElementById("entrenador").value = entrenador;
      document.getElementById("ranking_fifa").value = ranking_fifa;
      document.getElementById("participaciones").value = participaciones;
      document.getElementById("campeonatos").value = campeonatos;

      document.getElementById("btn-submit").innerText = "Actualizar Registro";
      document.getElementById("btn-cancel").style.display = "block";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function resetearFormulario() {
      document.getElementById("form-title").innerText = "Agregar Selección";
      document.getElementById("crud-form").action = "/selecciones";
      document.getElementById("crud-form").reset();
      document.getElementById("id").readOnly = false;
      document.getElementById("btn-submit").innerText = "Guardar Registro";
      document.getElementById("btn-cancel").style.display = "none";
    }
  </script>
</body>
</html>
    `);
  } catch (err) {
    res.status(500).send(`Error cargando el panel: ${err.message}`);
  }
});

app.get("/selecciones", async (req, res) => {
  try {
    await asegurarTabla();

    const [rows] = await pool.query(
      "SELECT * FROM selecciones ORDER BY id ASC"
    );

    res.json({
      servidor,
      total: rows.length,
      datos: rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/selecciones/:id", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      "SELECT * FROM selecciones WHERE id = ?",
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        servidor,
        mensaje: "Selección no encontrada",
      });
    }

    res.json({
      servidor,
      dato: rows[0],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/selecciones", async (req, res) => {
  const { id, nombre, entrenador, ranking_fifa, participaciones, campeonatos } =
    req.body;

  const query = `
    INSERT INTO selecciones
    (id, nombre, entrenador, ranking_fifa, participaciones, campeonatos)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  try {
    await pool.execute(query, [
      id,
      nombre,
      entrenador,
      ranking_fifa,
      participaciones,
      campeonatos,
    ]);

    res.redirect("/");
  } catch (err) {
    res.status(500).send(`Error al guardar: ${err.message}`);
  }
});

app.post("/selecciones/update/:id", async (req, res) => {
  const { id } = req.params;
  const { nombre, entrenador, ranking_fifa, participaciones, campeonatos } =
    req.body;

  const query = `
    UPDATE selecciones
    SET nombre = ?, entrenador = ?, ranking_fifa = ?, participaciones = ?, campeonatos = ?
    WHERE id = ?
  `;

  try {
    await pool.execute(query, [
      nombre,
      entrenador,
      ranking_fifa,
      participaciones,
      campeonatos,
      id,
    ]);

    res.redirect("/");
  } catch (err) {
    res.status(500).send(`Error al actualizar: ${err.message}`);
  }
});

app.post("/selecciones/delete/:id", async (req, res) => {
  const { id } = req.params;

  try {
    await pool.execute("DELETE FROM selecciones WHERE id = ?", [id]);
    res.redirect("/");
  } catch (err) {
    res.status(500).send(`Error al eliminar: ${err.message}`);
  }
});

app.listen(3000, async () => {
  console.log(`[${servidor}] iniciado en el puerto 3000`);
  await conectarDB();

  if (pool) {
    await asegurarTabla();
  }
});