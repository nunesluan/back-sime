const db = require("../config/db");

/**
 * Lista usuários com filtros e paginação.
 * @param {Object} params
 * @param {string=} params.nome
 * @param {string=} params.email
 * @param {string=} params.cargo
 * @param {number} params.limit
 * @param {number} params.offset
 * @returns {Promise<{ total:number, usuarios:Array }>}
 */
async function listarComFiltros({ nome, email, cargo, limit, offset }) {
  const where = [];
  const params = [];

  if (nome) {
    where.push("nome LIKE ?");
    params.push(`%${nome}%`);
  }
  if (email) {
    where.push("email LIKE ?");
    params.push(`%${email}%`);
  }
  if (cargo) {
    where.push("cargo = ?");
    params.push(cargo);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  // total
  const [countRows] = await db.query(
    `SELECT COUNT(*) AS total FROM usuarios ${whereSql}`,
    params
  );
  const total = countRows[0]?.total ?? 0;

  // itens (não retornamos senha)
  const [rows] = await db.query(
    `
      SELECT id, nome, email, cargo
      FROM usuarios
      ${whereSql}
      ORDER BY nome ASC
      LIMIT ? OFFSET ?
    `,
    [...params, limit, offset]
  );

  return { total, usuarios: rows };
}

async function deletar(id) {
    const [rows] = await db.query("SELECT id FROM usuarios WHERE id = ?", [id]);
    if (!rows || rows.length === 0) return { notFound: true };

    await db.query("DELETE FROM usuarios WHERE id = ?", [id]);
    return { ok: true };
  }

module.exports = { listarComFiltros, deletar };
