// src/models/alunoModel.js
const db = require("../config/db");

// Helpers
function csvToTerms(csv) {
  if (!csv) return [];
  return String(csv)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeBool(v) {
  if (v === true || v === false) return v;
  if (v == null) return null;
  const s = String(v).toLowerCase().trim();
  if (s === "true" || s === "1" || s === "sim") return true;
  if (s === "false" || s === "0" || s === "nao" || s === "não") return false;
  return null;
}

function monthsToIntArray(meses) {
  let arr = Array.isArray(meses) ? meses : csvToTerms(meses);
  arr = arr
    .map((m) => parseInt(String(m).padStart(2, "0"), 10))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 12);
  return [...new Set(arr)];
}

const Aluno = {
  // ---------- CRUD ----------
  criar: async (dados) => {
    const valores = [
      dados.nome ?? null,
      dados.cpf ?? null,
      dados.rg ?? null,
      dados.nascimento ?? null,
      dados.certidao_nascimento ?? null,
      dados.nis ?? null,
      dados.bolsa_familia ?? null,
      dados.alergias ?? null,
      dados.deficiencia ?? null,
      dados.sexo ?? null,
      dados.cor_raca ?? null,
      dados.nacionalidade ?? null,
      dados.naturalidade ?? null,
      dados.endereco ?? null,
      dados.telefone ?? null,
      dados.nome_social ?? null,
      dados.nome_afetivo ?? null,
      dados.filiacao_pai ?? null,
      dados.filiacao_mae ?? null,
    ];

    // são 19? Vamos contar as colunas do INSERT logo abaixo:
    // nome, cpf, rg, nascimento, certidao_nascimento, nis, bolsa_familia,
    // alergias, deficiencia, sexo, cor_raca, nacionalidade, naturalidade,
    // endereco, telefone, nome_social, nome_afetivo, filiacao_pai, filiacao_mae
    if (valores.length !== 19) {
      throw new Error(`Número incorreto de valores: esperado 19, recebido ${valores.length}`);
    }

    const sql = `
      INSERT INTO alunos (
        nome, cpf, rg, nascimento, certidao_nascimento, nis, bolsa_familia,
        alergias, deficiencia, sexo, cor_raca, nacionalidade, naturalidade,
        endereco, telefone, nome_social, nome_afetivo, filiacao_pai, filiacao_mae
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [resultado] = await db.query(sql, valores);
    return resultado;
  },

  listarTodos: async () => {
    const [resultados] = await db.query("SELECT * FROM alunos");
    return resultados;
  },

  buscarPorId: async (id) => {
    const [resultado] = await db.query("SELECT * FROM alunos WHERE id = ?", [id]);
    return resultado;
  },

    async buscarIdPorNome(nome) {
    const termo = `%${String(nome).trim()}%`;
    const [rows] = await db.query(
      `SELECT id, nome 
         FROM alunos 
        WHERE nome LIKE ?
        ORDER BY nome ASC 
        LIMIT 10`,
      [termo]
    );
    // retorna um array simples [{id, nome}, ...]
    return rows;
  },

  atualizar: async (id, dados) => {
    const campos = [
      "nome",
      "cpf",
      "rg",
      "nascimento",
      "certidao_nascimento",
      "nis",
      "bolsa_familia",
      "alergias",
      "deficiencia",
      "sexo",
      "cor_raca",
      "nacionalidade",
      "naturalidade",
      "endereco",
      "telefone",
      "nome_social",
      "nome_afetivo",
      "filiacao_pai",
      "filiacao_mae",
    ];

    const valores = campos.map((campo) => dados[campo] ?? null);
    valores.push(id);

    const sql = `
      UPDATE alunos SET
        nome = ?, cpf = ?, rg = ?, nascimento = ?, certidao_nascimento = ?, nis = ?, bolsa_familia = ?,
        alergias = ?, deficiencia = ?, sexo = ?, cor_raca = ?, nacionalidade = ?, naturalidade = ?,
        endereco = ?, telefone = ?, nome_social = ?, nome_afetivo = ?, filiacao_pai = ?, filiacao_mae = ?
      WHERE id = ?
    `;

    const [resultado] = await db.query(sql, valores);
    return resultado;
  },

  deletar: async (id) => {
    const [resultado] = await db.query("DELETE FROM alunos WHERE id = ?", [id]);
    return resultado;
  },

  // ---------- FILTROS AVANÇADOS ----------
  /**
   * Filtros suportados:
   * - nome, nome_social, nome_afetivo, nacionalidade: LIKE
   * - nascimento_range: [de, ate] (ambos YYYY-MM-DD)  -> entre datas (inclusivo)
   * - meses_aniversario: ["01","02",...]              -> MONTH(nascimento) IN (...)
   * - bolsa_familia: "true" | "false" | boolean      -> filtro exato
   * - alergias: CSV de termos (OU)                    -> (alergias LIKE ? OR ...)
   * - deficiencia: CSV de termos (OU)                 -> (deficiencia LIKE ? OR ...)
   * Paginação e ordenação:
   * - limit, offset, orderBy, order
   */
 
  listarAvancado: async (args) => {
    const {
      // textos
      nome = "",
      nome_social = "",
      nome_afetivo = "",
      nacionalidade = "",
      telefone = "",

      // datas
      nascimento = "",
      nascimento_de = "",
      nascimento_ate = "",

      // meses (array ou CSV, virá do controller como array)
      meses = [],

      // bolsa família
      bolsa_familia,

      // tags CSV (OR)
      alergiasCSV = "",
      deficienciaCSV = "",

      // paginação/ordem
      limit = 20,
      offset = 0,
      orderBy = "nome",
      order = "ASC",
    } = args;

    const allowedCols = new Set(["id", "nome", "telefone", "nascimento", "createdAt"]);
    const col = allowedCols.has(String(orderBy)) ? orderBy : "nome";
    const dir = String(order).toUpperCase() === "DESC" ? "DESC" : "ASC";

    const where = [];
    const params = [];

    // textos
    if (nome)          { where.push("a.nome LIKE ?");          params.push(`%${nome}%`); }
    if (nome_social)   { where.push("a.nome_social LIKE ?");   params.push(`%${nome_social}%`); }
    if (nome_afetivo)  { where.push("a.nome_afetivo LIKE ?");  params.push(`%${nome_afetivo}%`); }
    if (nacionalidade) { where.push("a.nacionalidade LIKE ?"); params.push(`%${nacionalidade}%`); }
    if (telefone)      { where.push("a.telefone LIKE ?");      params.push(`%${telefone}%`); }

    // datas
    if (nascimento_de && nascimento_ate) {
      where.push("DATE(a.nascimento) BETWEEN ? AND ?");
      params.push(nascimento_de, nascimento_ate);
    } else if (nascimento_de) {
      where.push("DATE(a.nascimento) >= ?");
      params.push(nascimento_de);
    } else if (nascimento_ate) {
      where.push("DATE(a.nascimento) <= ?");
      params.push(nascimento_ate);
    } else if (nascimento) {
      where.push("DATE(a.nascimento) = ?");
      params.push(nascimento);
    }

    // meses de aniversário
    const mesesClean = monthsToIntArray(meses); // aceita array ou CSV
    if (mesesClean.length > 0) {
      const placeholders = mesesClean.map(() => "?").join(",");
      where.push(`MONTH(a.nascimento) IN (${placeholders})`);
      params.push(...mesesClean);
    }

    // bolsa família
    const bf = normalizeBool(bolsa_familia);
    if (typeof bf === "boolean") {
      where.push("a.bolsa_familia = ?");
      params.push(bf ? 1 : 0);
    }

    // Alergias (OR)
    const alergiasTerms = csvToTerms(alergiasCSV);
    if (alergiasTerms.length > 0) {
      const group = alergiasTerms.map(() => "a.alergias LIKE ?").join(" OR ");
      where.push(`(${group})`);
      params.push(...alergiasTerms.map((t) => `%${t}%`));
    }

    // Deficiência (OR)
    const defTerms = csvToTerms(deficienciaCSV);
    if (defTerms.length > 0) {
      const group = defTerms.map(() => "a.deficiencia LIKE ?").join(" OR ");
      where.push(`(${group})`);
      params.push(...defTerms.map((t) => `%${t}%`));
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    // DEBUG (temporário): confira query final
    // console.log("WHERE:", whereSql);
    // console.log("PARAMS:", params);

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total
         FROM alunos a
         ${whereSql}`,
      params
    );

    const [rows] = await db.query(
      `SELECT
         a.id,
         a.nome,
         a.telefone,
         DATE_FORMAT(a.nascimento, '%Y-%m-%d') AS nascimento,
         a.bolsa_familia,
         a.alergias,
         a.deficiencia,
         a.nacionalidade,
         a.nome_social,
         a.nome_afetivo,
         a.createdAt
       FROM alunos a
       ${whereSql}
       ORDER BY ${col} ${dir}
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    return { total, alunos: rows };
  },
};

module.exports = Aluno;
