
const Matricula = require('../models/matriculaModel');
const db = require('../config/db');

exports.criarMatricula = async (req, res) => {
  console.log('Requisição recebida em /api/aluno/matricula');
  console.log(' Dados recebidos:', req.body);

  const { aluno_id, turma_id } = req.body;

  try {
    const resultado = await Matricula.buscarPorAlunoETurma(aluno_id, turma_id);

    if (resultado.length > 0) {
      console.log('Matrícula já existe para aluno e turma');
      return res.status(400).json({ mensagem: 'Aluno já matriculado nessa turma.' });
    }

    const novaMatricula = await Matricula.criar(req.body);
    console.log(' Matrícula criada com sucesso:', novaMatricula.insertId);

    res.status(201).json({
      mensagem: 'Matrícula realizada com sucesso!',
      id: novaMatricula.insertId
    });

  } catch (err) {
    console.error(' Erro ao criar matrícula:', err);
    res.status(500).json({ erro: err.message });
  }
};

exports.listarMatriculas = async (req, res) => {
  try {
    const resultados = await Matricula.listarTodas();
    res.status(200).json(resultados);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
};

exports.buscarMatriculaPorId = async (req, res) => {
  const id = req.params.id;

  try {
    const resultado = await Matricula.buscarPorId(id);

    if (!resultado) {
      return res.status(404).json({ mensagem: 'Matrícula não encontrada.' });
    }

    res.status(200).json(resultado);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
};

exports.atualizarMatricula = async (req, res) => {
  const id = req.params.id;
  const dadosAtualizados = req.body;

  try {
    await Matricula.atualizar(id, dadosAtualizados);
    res.status(200).json({ mensagem: 'Matrícula atualizada com sucesso!' });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
};

exports.deletarMatricula = async (req, res) => {
  const id = req.params.id;

  try {
    await Matricula.deletar(id);
    res.status(200).json({ mensagem: 'Matrícula excluída com sucesso!' });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
};

exports.buscarUltimaPorAluno = async (req, res) => {
  try {
    const alunoId = Number(req.params.alunoId);
    if (!alunoId) return res.status(400).json({ mensagem: "alunoId inválido." });

    // 1) matrícula mais recente do aluno
    const [rows] = await db.query(
      `SELECT
         m.id,
         m.aluno_id,
         m.turma_id,
         m.tipo_matricula,
         m.responsavel_id,
         m.observacoes,
         m.createdAt
       FROM matriculas m
       WHERE m.aluno_id = ?
       ORDER BY m.id DESC
       LIMIT 1`,
      [alunoId]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ mensagem: "Matrícula anterior não encontrada." });
    }

    const m = rows[0];

    // 2) turma (apenas para exibir)
    let turma = null;
    if (m.turma_id) {
      const [tRows] = await db.query(
        `SELECT id, nome, turno FROM turmas WHERE id = ?`,
        [m.turma_id]
      );
      turma = tRows[0] || null;
    }

    // 3) responsável (apenas para exibir/preencher)
    let responsavel = null;
    if (m.responsavel_id) {
      const [rRows] = await db.query(
        `SELECT id, nome FROM responsaveis WHERE id = ?`,
        [m.responsavel_id]
      );
      responsavel = rRows[0] || null;
    }

    // 4) DOCUMENTO DE IDENTIFICAÇÃO:
    //    Como ainda NÃO temos coluna 'tipo', pegamos o documento mais recente do aluno.
    let idDocIdentificacao = null;
    let nomeDocIdentificacao = null;

    const [docRows] = await db.query(
      `SELECT id, nome_arquivo, caminho_arquivo, createdAt, updatedAt, data_upload
         FROM documentos_upload
        WHERE aluno_id = ?
        ORDER BY COALESCE(updatedAt, createdAt, data_upload) DESC, id DESC
        LIMIT 1`,
      [alunoId]
    );

    const doc = docRows[0];
    if (doc) {
      idDocIdentificacao = doc.id;
      nomeDocIdentificacao =
        doc.nome_arquivo ||
        (doc.caminho_arquivo ? String(doc.caminho_arquivo).split("/").pop() : null) ||
        `documento-${doc.id}`;
    }

    // 5) NÃO retornamos carteira de vacinação automática na rematrícula
    return res.json({
      id: m.id,
      idTurma: m.turma_id,
      turno: turma?.turno || null,
      turma,
      responsavel,
      observacoes: m.observacoes || "",
      idDocIdentificacao,
      nomeDocIdentificacao,
      idDocCarteiraVacinacao: null,
      nomeDocCarteiraVacinacao: null,
      dataMatricula: m.createdAt,
    });
  } catch (e) {
    console.error("Erro em buscarUltimaPorAluno:", e);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};