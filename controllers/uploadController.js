const Documento = require('../models/documentoModel');
const path = require('path');
const db = require('../config/db');

exports.enviarDocumento = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ erro: 'Nenhum arquivo enviado' });
    }

    const { aluno_id, tipo } = req.body; // <-- agora vem do front
    if (!aluno_id) {
      return res.status(400).json({ erro: 'aluno_id é obrigatório.' });
    }
    if (!tipo || !['identificacao', 'carteira_vacinacao'].includes(String(tipo).toLowerCase())) {
      return res.status(400).json({ erro: 'tipo inválido. Use "identificacao" ou "carteira_vacinacao".' });
    }

    const dados = {
      aluno_id: parseInt(aluno_id, 10),
      tipo: String(tipo).toLowerCase(),
      nome_arquivo: req.file.filename,
      caminho_arquivo: req.file.path,
      data_upload: new Date()
    };

    const resultado = await Documento.salvar(dados);

    res.status(201).json({
      mensagem: 'Documento enviado e registrado com sucesso!',
      documento: {
        id: resultado.insertId,
        aluno_id: dados.aluno_id,
        tipo: dados.tipo,
        nome_arquivo: req.file.filename,
        caminho_arquivo: req.file.path
      }
    });
  } catch (err) {
    console.error('Erro ao salvar documento:', err);
    res.status(500).json({ erro: err.message });
  }
};

exports.deletarDocumento = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.execute(
      'SELECT caminho_arquivo FROM documentos_upload WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ erro: 'Documento não encontrado' });
    }

    const caminhoCompleto = path.join(__dirname, '..', rows[0].caminho_arquivo);
    await Documento.deletar(id, caminhoCompleto);

    res.status(200).json({ mensagem: 'Documento apagado com sucesso!' });
  } catch (err) {
    console.error('Erro ao apagar documento:', err);
    res.status(500).json({ erro: err.message });
  }
};

// GET /api/aluno/documentos?aluno_id=...&tipo=identificacao
exports.listarDocumentosPorAlunoTipo = async (req, res) => {
  try {
    const alunoId = Number(req.query.aluno_id);
    const tipo = String(req.query.tipo || '').toLowerCase();

    if (!alunoId) return res.status(400).json({ mensagem: 'aluno_id é obrigatório.' });
    if (!['identificacao', 'carteira_vacinacao'].includes(tipo)) {
      return res.status(400).json({ mensagem: 'tipo inválido. Use "identificacao" ou "carteira_vacinacao".' });
    }

    const [rows] = await db.query(
      `SELECT id, nome_arquivo, caminho_arquivo, tipo, data_upload, createdAt, updatedAt
         FROM documentos_upload
        WHERE aluno_id = ? AND tipo = ?
        ORDER BY COALESCE(updatedAt, createdAt, data_upload) DESC, id DESC
        LIMIT 1`,
      [alunoId, tipo]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ mensagem: 'Documento não encontrado.' });
    }

    return res.json(rows[0]);
  } catch (e) {
    console.error('Erro em listarDocumentosPorAlunoTipo:', e);
    return res.status(500).json({ mensagem: 'Erro interno do servidor.' });
  }
};

// GET /api/aluno/documentos/ultimo?aluno_id=...&tipo=identificacao
exports.obterUltimoDocumento = async (req, res) => {
  try {
    const aluno_id = Number(req.query.aluno_id);
    const tipo = String(req.query.tipo || '').toLowerCase();

    if (!aluno_id || !tipo) {
      return res.status(400).json({ mensagem: 'aluno_id e tipo são obrigatórios.' });
    }

    const doc = await Documento.obterUltimoPorAlunoTipo(aluno_id, tipo);
    if (!doc) {
      return res.status(404).json({ mensagem: 'Documento não encontrado.' });
    }
    return res.json({ documento: doc });
  } catch (e) {
    console.error('Erro ao obter último documento:', e);
    return res.status(500).json({ mensagem: 'Erro interno do servidor.' });
  }
};
