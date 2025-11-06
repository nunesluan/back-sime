const db = require('../config/db');
const fs = require('fs');

const DOCUMENTO_TIPOS = new Set(['identificacao', 'carteira_vacinacao']);

const Documento = {
  salvar: async (dados) => {
    // dados: { aluno_id, tipo, nome_arquivo, caminho_arquivo, data_upload }
    if (!DOCUMENTO_TIPOS.has(String(dados.tipo).toLowerCase())) {
      throw new Error('Tipo de documento inválido. Use "identificacao" ou "carteira_vacinacao".');
    }

    const sql = `
      INSERT INTO documentos_upload (
        aluno_id, tipo, nome_arquivo, caminho_arquivo, data_upload
      ) VALUES (?, ?, ?, ?, ?)
    `;
    const valores = [
      dados.aluno_id,
      String(dados.tipo).toLowerCase(),
      dados.nome_arquivo,
      dados.caminho_arquivo,
      dados.data_upload
    ];

    const [resultado] = await db.execute(sql, valores);
    return resultado; // { insertId, ... }
  },

  listarTodos: async () => {
    const [rows] = await db.execute('SELECT * FROM documentos_upload');
    return rows;
  },

  obterUltimoPorAlunoTipo: async (alunoId, tipo) => {
    const t = String(tipo || '').toLowerCase();
    if (!DOCUMENTO_TIPOS.has(t)) return null;

    const [rows] = await db.query(
      `
      SELECT id, aluno_id, tipo, nome_arquivo, caminho_arquivo, createdAt, updatedAt, data_upload
      FROM documentos_upload
      WHERE aluno_id = ? AND tipo = ?
      ORDER BY COALESCE(updatedAt, createdAt, data_upload) DESC, id DESC
      LIMIT 1
      `,
      [alunoId, t]
    );
    return rows[0] || null;
  },

  deletar: async (id, caminho_arquivo) => {
    await db.execute('DELETE FROM documentos_upload WHERE id = ?', [id]);
    if (fs.existsSync(caminho_arquivo)) {
      fs.unlinkSync(caminho_arquivo);
    }
  }
};

module.exports = Documento;
