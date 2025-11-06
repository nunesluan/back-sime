const Responsavel = require("../models/responsavelModel");

// GET /api/responsavel/responsaveis?nome=&page=1&limit=20
exports.listarResponsaveis = async (req, res) => {
  try {
    const { nome = "", page = 1, limit = 20, orderBy = "nome", order = "asc" } = req.query;
    const offset = (Math.max(parseInt(page, 10) || 1, 1) - 1) * (parseInt(limit, 10) || 20);

    const { total, responsaveis } = await Responsavel.listar({
      nome,
      limit: parseInt(limit, 10) || 20,
      offset,
      orderBy,
      order,
    });

    res.set("X-Total-Count", String(total));
    return res.json({ items: responsaveis, total, page: Number(page), limit: Number(limit) });
  } catch (e) {
    console.error("Erro ao listar responsáveis:", e);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};

// GET /api/responsavel/buscar-id?nome=...
exports.buscarResponsaveisPorNome = async (req, res) => {
  try {
    const nome = (req.query.nome || "").trim();
    if (nome.length < 3) {
      return res.status(400).json({ mensagem: "Informe ao menos 3 caracteres." });
    }
    const lista = await Responsavel.buscarPorNomeMin3(nome);
    return res.json(lista); // array {id, nome, cpf, telefone}
  } catch (e) {
    console.error("Erro ao buscar responsáveis:", e);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};

// POST /api/responsavel/responsaveis
exports.criarResponsavel = async (req, res) => {
  try {
    const { nome, cpf, telefone } = req.body;
    if (!nome) return res.status(400).json({ mensagem: "Informe o nome." });
    const novo = await Responsavel.criar({ nome, cpf, telefone });
    return res.status(201).json({ mensagem: "Responsável criado.", responsavel: novo });
  } catch (e) {
    console.error("Erro ao criar responsável:", e);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};

// PUT /api/responsavel/responsaveis/:id
exports.atualizarResponsavel = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ mensagem: "ID inválido." });

    const { nome, cpf, telefone } = req.body;
    if (!nome) return res.status(400).json({ mensagem: "Informe o nome." });

    const atualizado = await Responsavel.atualizar(id, { nome, cpf, telefone });
    if (!atualizado) return res.status(404).json({ mensagem: "Responsável não encontrado." });

    return res.json({ mensagem: "Responsável atualizado.", responsavel: atualizado });
  } catch (e) {
    console.error("Erro ao atualizar responsável:", e);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};

// GET /api/aluno/responsavel/por-aluno/:alunoId
exports.buscarPorAluno = async (req, res) => {
  try {
    const alunoId = Number(req.params.alunoId);
    if (!alunoId) return res.status(400).json({ mensagem: "alunoId inválido." });

    // Versão com FK em alunos.responsavel_id
    const [rows] = await db.query(
      `SELECT r.id, r.nome, r.cpf, r.telefone
         FROM alunos a
         JOIN responsaveis r ON r.id = a.responsavel_id
        WHERE a.id = ?
        LIMIT 1`,
      [alunoId]
    );

    // // Versão com tabela de junção aluno_responsaveis(aluno_id, responsavel_id, principal)
    // const [rows] = await db.query(
    //   `SELECT r.id, r.nome, r.cpf, r.telefone
    //      FROM aluno_responsaveis ar
    //      JOIN responsaveis r ON r.id = ar.responsavel_id
    //     WHERE ar.aluno_id = ?
    //     ORDER BY ar.principal DESC, r.nome ASC
    //     LIMIT 1`,
    //   [alunoId]
    // );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ mensagem: "Responsável não associado a este aluno." });
    }
    return res.json(rows[0]); // {id, nome, cpf, telefone}
  } catch (e) {
    console.error("Erro em buscarPorAluno:", e);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};
