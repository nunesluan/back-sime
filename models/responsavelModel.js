const db = require("../config/db");

const Responsavel = {
  criar: async ({ nome, cpf, telefone }) => {
    const sql = `INSERT INTO responsaveis (nome, cpf, telefone) VALUES (?, ?, ?)`;
    const [res] = await db.execute(sql, [nome, cpf, telefone]);
    return { id: res.insertId, nome, cpf, telefone };
  },

  atualizar: async (id, { nome, cpf, telefone }) => {
    const [row] = await db.query(`SELECT id FROM responsaveis WHERE id = ?`, [id]);
    if (row.length === 0) return null;

    const sql = `UPDATE responsaveis SET nome = ?, cpf = ?, telefone = ?, updatedAt = NOW() WHERE id = ?`;
    await db.execute(sql, [nome, cpf, telefone, id]);
    return { id, nome, cpf, telefone };
  },

  listar: async ({ nome, limit = 20, offset = 0, orderBy = "nome", order = "ASC" }) => {
    const allowedCols = new Set(["id", "nome", "cpf", "telefone", "createdAt"]);
    const col = allowedCols.has(orderBy) ? orderBy : "nome";
    const dir = String(order).toUpperCase() === "DESC" ? "DESC" : "ASC";

    const where = [];
    const params = [];
    if (nome) { where.push("nome LIKE ?"); params.push(`%${nome}%`); }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [[{ total }]] = await db.query(`SELECT COUNT(*) total FROM responsaveis ${whereSql}`, params);
    const [rows] = await db.query(
      `SELECT id, nome, cpf, telefone, createdAt, updatedAt
         FROM responsaveis ${whereSql}
         ORDER BY ${col} ${dir}
         LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );
    return { total, responsaveis: rows };
  },

  buscarPorNomeMin3: async (nome) => {
    if (!nome || nome.trim().length < 3) return [];
    const [rows] = await db.query(
      `SELECT id, nome, cpf, telefone FROM responsaveis WHERE nome LIKE ? ORDER BY nome LIMIT 20`,
      [`%${nome}%`]
    );
    return rows;
  },
};

module.exports = Responsavel;
