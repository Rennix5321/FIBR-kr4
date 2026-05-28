const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || "practice19",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "Rennix1311"
});

async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      first_name VARCHAR(100) NOT NULL,
      last_name VARCHAR(100) NOT NULL,
      age INTEGER NOT NULL CHECK (age >= 0),
      created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT,
      updated_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT
    );
  `);
}

app.get("/", (req, res) => {
  res.json({
    practice: 19,
    database: "PostgreSQL",
    endpoints: ["/api/users", "/api/users/:id"]
  });
});

app.post("/api/users", async (req, res) => {
  try {
    const { first_name, last_name, age } = req.body;

    if (!first_name || !last_name || age === undefined) {
      return res.status(400).json({ error: "Поля first_name, last_name и age обязательны" });
    }

    const result = await pool.query(
      `INSERT INTO users (first_name, last_name, age)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [first_name, last_name, Number(age)]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/users", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM users ORDER BY id");
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/users/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM users WHERE id = $1", [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Пользователь не найден" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/api/users/:id", async (req, res) => {
  try {
    const { first_name, last_name, age } = req.body;

    const current = await pool.query("SELECT * FROM users WHERE id = $1", [req.params.id]);
    if (current.rows.length === 0) {
      return res.status(404).json({ error: "Пользователь не найден" });
    }

    const oldUser = current.rows[0];

    const result = await pool.query(
      `UPDATE users
       SET first_name = $1,
           last_name = $2,
           age = $3,
           updated_at = EXTRACT(EPOCH FROM NOW())::BIGINT
       WHERE id = $4
       RETURNING *`,
      [
        first_name ?? oldUser.first_name,
        last_name ?? oldUser.last_name,
        age !== undefined ? Number(age) : oldUser.age,
        req.params.id
      ]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/users/:id", async (req, res) => {
  try {
    const result = await pool.query("DELETE FROM users WHERE id = $1 RETURNING *", [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Пользователь не найден" });
    }

    res.json({
      message: "Пользователь удалён",
      deletedUser: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Practice 19 PostgreSQL API started: http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database initialization error:", error.message);
    process.exit(1);
  });
