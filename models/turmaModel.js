const db = require("../config/db");

const Turma = {
  criar: async ({ nome, turno }) => {
    const sql = `INSERT INTO turmas (nome, turno) VALUES (?, ?)`;
    const [res] = await db.execute(sql, [nome, turno]);
    return { id: res.insertId, nome, turno };
  },

  listar: async ({ nome, limit = 100, offset = 0, orderBy = "nome", order = "ASC" }) => {
    const allowedCols = new Set(["id", "nome", "turno", "createdAt"]);
    const col = allowedCols.has(orderBy) ? orderBy : "nome";
    const dir = String(order).toUpperCase() === "DESC" ? "DESC" : "ASC";

    const where = [];
    const params = [];
    if (nome) { where.push("nome LIKE ?"); params.push(`%${nome}%`); }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [[{ total }]] = await db.query(`SELECT COUNT(*) total FROM turmas ${whereSql}`, params);
    const [rows] = await db.query(
      `SELECT id, nome, turno, createdAt, updatedAt
         FROM turmas ${whereSql}
         ORDER BY ${col} ${dir}
         LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );
    return { total, turmas: rows };
  },

  buscarParaAutocomplete: async (nome) => {
    const [rows] = await db.query(
      `SELECT id, nome, turno FROM turmas WHERE nome LIKE ? ORDER BY nome LIMIT 20`,
      [`%${nome}%`]
    );
    return rows;
  },
};

module.exports = Turma;
