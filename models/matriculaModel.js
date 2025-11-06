// models/matriculaModel.js
const db = require('../config/db');

// Tipos permitidos (mantém coerência com ENUM da migration)
const TIPOS = new Set(['matricula', 'rematricula']);

// Normaliza string para o ENUM
function normalizarTipo(tipo) {
  if (!tipo) return null;
  const t = String(tipo).trim().toLowerCase();
  return TIPOS.has(t) ? t : null;
}

const Matricula = {
  /**
   * Cria uma matrícula
   * Espera:
   * {
   *   aluno_id (obrigatório),
   *   turma_id (obrigatório),
   *   tipo_matricula ("matricula" | "rematricula") (obrigatório),
   *   responsavel_id (opcional, FK responsaveis),
   *   identificacao_doc_id (opcional, FK documentos_upload),
   *   carteira_vacinacao_doc_id (opcional, FK documentos_upload),
   *   observacoes (opcional)
   * }
   */
  criar: async (dados) => {
    const tipo = normalizarTipo(dados?.tipo_matricula);
    if (!dados?.aluno_id || !dados?.turma_id) {
      throw new Error('aluno_id e turma_id são obrigatórios.');
    }
    if (!tipo) {
      throw new Error('tipo_matricula inválido. Use "matricula" ou "rematricula".');
    }

    const sql = `
      INSERT INTO matriculas (
        aluno_id,
        turma_id,
        tipo_matricula,
        responsavel_id,
        identificacao_doc_id,
        carteira_vacinacao_doc_id,
        observacoes
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const valores = [
      dados.aluno_id,
      dados.turma_id,
      tipo,
      dados.responsavel_id ?? null,
      dados.identificacao_doc_id ?? null,
      dados.carteira_vacinacao_doc_id ?? null,
      dados.observacoes ?? null,
    ];

    const [resultado] = await db.query(sql, valores);
    return resultado; // resultado.insertId
  },

  /**
   * Lista todas as matrículas (sem JOINs)
   */
  listarTodas: async () => {
    const [rows] = await db.query('SELECT * FROM matriculas ORDER BY id DESC');
    return rows;
  },

  /**
   * Lista com relacionamentos (JOINs) — opcional para exibir nomes no front
   * Retorna: dados da matrícula + aluno_nome, turma_nome, responsavel_nome
   */
  listarComRelacionamentos: async () => {
    const [rows] = await db.query(`
      SELECT
        m.*,
        a.nome AS aluno_nome,
        t.nome AS turma_nome,
        r.nome AS responsavel_nome
      FROM matriculas m
      JOIN alunos a ON a.id = m.aluno_id
      JOIN turmas t ON t.id = m.turma_id
      LEFT JOIN responsaveis r ON r.id = m.responsavel_id
      ORDER BY m.id DESC
    `);
    return rows;
  },

  /**
   * Busca matrícula por ID (sem JOINs)
   */
  buscarPorId: async (id) => {
    const [rows] = await db.query('SELECT * FROM matriculas WHERE id = ?', [id]);
    return rows[0];
  },

  /**
   * Busca matrícula por ID com relacionamentos — opcional
   */
  buscarPorIdDetalhado: async (id) => {
    const [rows] = await db.query(`
      SELECT
        m.*,
        a.nome AS aluno_nome,
        t.nome AS turma_nome,
        r.nome AS responsavel_nome
      FROM matriculas m
      JOIN alunos a ON a.id = m.aluno_id
      JOIN turmas t ON t.id = m.turma_id
      LEFT JOIN responsaveis r ON r.id = m.responsavel_id
      WHERE m.id = ?
      LIMIT 1
    `, [id]);
    return rows[0];
  },

  /**
   * Atualiza matrícula (apenas campos enviados)
   * Aceita o mesmo shape de criar(), mas tudo opcional aqui.
   */
  atualizar: async (id, dados) => {
    if (!id) throw new Error('ID é obrigatório.');

    const sets = [];
    const params = [];

    if (dados.aluno_id != null) { sets.push('aluno_id = ?'); params.push(dados.aluno_id); }
    if (dados.turma_id != null) { sets.push('turma_id = ?'); params.push(dados.turma_id); }

    if (dados.tipo_matricula != null) {
      const tipo = normalizarTipo(dados.tipo_matricula);
      if (!tipo) throw new Error('tipo_matricula inválido. Use "matricula" ou "rematricula".');
      sets.push('tipo_matricula = ?'); params.push(tipo);
    }

    if (dados.responsavel_id !== undefined) {
      sets.push('responsavel_id = ?'); params.push(dados.responsavel_id ?? null);
    }
    if (dados.identificacao_doc_id !== undefined) {
      sets.push('identificacao_doc_id = ?'); params.push(dados.identificacao_doc_id ?? null);
    }
    if (dados.carteira_vacinacao_doc_id !== undefined) {
      sets.push('carteira_vacinacao_doc_id = ?'); params.push(dados.carteira_vacinacao_doc_id ?? null);
    }
    if (dados.observacoes !== undefined) {
      sets.push('observacoes = ?'); params.push(dados.observacoes ?? null);
    }

    if (sets.length === 0) {
      // nada a atualizar
      return { affectedRows: 0, warningStatus: 0 };
    }

    const sql = `
      UPDATE matriculas
      SET ${sets.join(', ')}
      WHERE id = ?
    `;
    params.push(id);

    const [resultado] = await db.query(sql, params);
    return resultado;
  },

  /**
   * Exclui matrícula
   */
  deletar: async (id) => {
    const [resultado] = await db.query('DELETE FROM matriculas WHERE id = ?', [id]);
    return resultado;
  },

  /**
   * Busca por combinação aluno/turma (para checar duplicidade, por ex.)
   */
  buscarPorAlunoETurma: async (aluno_id, turma_id) => {
    const [rows] = await db.query(
      'SELECT * FROM matriculas WHERE aluno_id = ? AND turma_id = ?',
      [aluno_id, turma_id]
    );
    return rows;
  },
};

module.exports = Matricula;
