const Turma = require("../models/turmaModel");

// GET /api/turma/turmas?nome=&page=1&limit=50
exports.listarTurmas = async (req, res) => {
  try {
    const { nome = "", page = 1, limit = 100, orderBy = "nome", order = "asc" } = req.query;
    const offset = (Math.max(parseInt(page, 10) || 1, 1) - 1) * (parseInt(limit, 10) || 100);

    const { total, turmas } = await Turma.listar({
      nome,
      limit: parseInt(limit, 10) || 100,
      offset,
      orderBy,
      order,
    });

    res.set("X-Total-Count", String(total));
    return res.json({ items: turmas, total, page: Number(page), limit: Number(limit) });
  } catch (e) {
    console.error("Erro ao listar turmas:", e);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};

// GET /api/turma/buscar-id?nome=...
exports.buscarTurmasPorNome = async (req, res) => {
  try {
    const nome = (req.query.nome || "").trim();
    if (nome.length < 1) return res.json([]);
    const lista = await Turma.buscarParaAutocomplete(nome);
    return res.json(lista); // array {id, nome, turno}
  } catch (e) {
    console.error("Erro ao buscar turmas:", e);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};

// POST /api/turma/turmas
exports.criarTurma = async (req, res) => {
  try {
    const { nome, turno } = req.body;
    const nova = await Turma.criar({ nome, turno }); // <- { id, nome, turno }
    return res.status(201).json({
      mensagem: "Turma criada com sucesso.",
      turma: nova, // precisa ter turno
    });
  } catch (e) {
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};

