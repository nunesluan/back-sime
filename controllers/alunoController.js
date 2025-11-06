// src/controllers/alunoController.js
// Recebe os dados da requisição e chama o model.

const Aluno = require("../models/alunoModel");

// ----------------- CRUD BÁSICO -----------------
// src/controllers/alunoController.js
function toISODateString(input) {
  if (!input) return null;
  const s = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; // já está bom
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); // dd/mm/aaaa
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return null; // formato inválido → não força nada
}

// criar
exports.criarAluno = async (req, res) => {
  try {
    if (req.body.nascimento) {
      req.body.nascimento = toISODateString(req.body.nascimento) || req.body.nascimento;
    }
    const resultado = await Aluno.criar(req.body);
    return res.status(201).json({
      success: true,
      mensagem: "Aluno cadastrado com sucesso!",
      aluno: { id: resultado.insertId, nome: req.body.nome }
    });
  } catch (err) {
    console.error("Erro ao criar aluno:", err);
    return res.status(500).json({ success: false, mensagem: "Erro interno do servidor." });
  }
};

// atualizar
exports.atualizarAluno = async (req, res) => {
  try {
    const { id } = req.params;
    if (req.body.nascimento) {
      req.body.nascimento = toISODateString(req.body.nascimento) || req.body.nascimento;
    }
    const resultado = await Aluno.atualizar(id, req.body);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ success: false, mensagem: "Aluno não encontrado para atualizar" });
    }
    return res.status(200).json({ success: true, mensagem: "Aluno atualizado com sucesso!" });
  } catch (err) {
    console.error("Erro ao atualizar aluno:", err);
    return res.status(500).json({ success: false, mensagem: "Erro interno do servidor." });
  }
};


exports.buscarAlunoPorId = async (req, res) => {
  const id = req.params.id;
  try {
    const resultado = await Aluno.buscarPorId(id);
    if (!resultado || resultado.length === 0) {
      return res.status(404).json({ success: false, mensagem: "Aluno não encontrado" });
    }
    res.status(200).json({ success: true, aluno: resultado[0] });
  } catch (err) {
    console.error("Erro ao buscar aluno por id:", err);
    res.status(500).json({ success: false, mensagem: "Erro interno do servidor." });
  }
};

exports.deletarAluno = async (req, res) => {
  const id = req.params.id;
  try {
    const resultado = await Aluno.deletar(id);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ success: false, mensagem: "Aluno não encontrado para exclusão" });
    }
    res.status(200).json({ success: true, mensagem: "Aluno deletado com sucesso!" });
  } catch (err) {
    console.error("Erro ao deletar aluno:", err);
    res.status(500).json({ success: false, mensagem: "Erro interno do servidor." });
  }
};

// ----------------- BUSCA RÁPIDA (autocomplete) -----------------
exports.buscarIdPorNome = async (req, res) => {
  const { nome } = req.query;

  if (!nome || String(nome).trim().length < 3) {
    return res
      .status(400)
      .json({ mensagem: "Informe pelo menos 3 caracteres." });
  }

  try {
    const resultados = await Aluno.buscarIdPorNome(nome);

    // ✅ responde um array direto, como o service espera
    return res.status(200).json(resultados);
  } catch (err) {
    console.error("Erro ao buscar ID por nome:", err);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};


// ----------------- CONSULTA DETALHADA (join com matrícula, etc.) -----------------
exports.consultaDetalhada = async (req, res) => {
  const id = req.params.id;
  try {
    const resultado = await Aluno.consultaDetalhada(id);
    if (!resultado || resultado.length === 0) {
      return res.status(404).json({ success: false, mensagem: "Aluno não encontrado ou sem dados relacionados" });
    }
    res.status(200).json({ success: true, dados: resultado });
  } catch (err) {
    console.error("Erro na consulta detalhada:", err);
    res.status(500).json({ success: false, mensagem: "Erro interno do servidor." });
  }
};

// ----------------- LISTAGEM SIMPLES (tela Alunos) -----------------
/**
 * GET /api/aluno/alunos
 * Filtros suportados (iguais aos usados na tela AlunosPage):
 * - nome, telefone, nascimento (exato yyyy-mm-dd), nome_social
 * - alergias (CSV → OR), deficiencia (CSV → OR)
 * Paginação: page, limit
 */
// controllers/alunoController.js
// ----------------- LISTAGEM SIMPLES (tela Alunos) -----------------
exports.listarAlunos = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,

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

      // meses (pode vir como CSV "01,02" OU múltiplos params ?meses=1&meses=2)
      meses,

      // bolsa família ("true" | "false")
      bolsa_familia = "",

      // tags CSV
      alergias = "",
      deficiencia = "",

      orderBy = "nome",
      order = "asc",
    } = req.query;

    const pagina = Math.max(parseInt(page, 10) || 1, 1);
    const limite = Math.max(parseInt(limit, 10) || 20, 1);
    const offset = (pagina - 1) * limite;

    // --- meses → array de inteiros 1..12 ---
    let mesesArray = [];
    const qMeses = req.query.meses; // pode ser string CSV, array, undefined
    if (Array.isArray(qMeses)) {
      // ?meses=1&meses=2&meses=12
      mesesArray = qMeses
        .map((v) => Number(String(v).trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 12);
    } else if (typeof qMeses === "string" && qMeses.trim()) {
      // ?meses=01,02,12
      mesesArray = qMeses
        .split(",")
        .map((v) => Number(String(v).trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 12);
    }
    // console.log("Controller mesesArray =>", mesesArray);

    // --- bolsa_familia → boolean | undefined ---
    let bf;
    if (String(bolsa_familia) === "true") bf = true;
    else if (String(bolsa_familia) === "false") bf = false;
    else bf = undefined;

    const { total, alunos } = await Aluno.listarAvancado({
      nome,
      nome_social,
      nome_afetivo,
      nacionalidade,
      telefone,
      nascimento,
      nascimento_de,
      nascimento_ate,
      meses: mesesArray,           // <<<<<< AQUI garantimos array de inteiros
      bolsa_familia: bf,
      alergiasCSV: alergias,
      deficienciaCSV: deficiencia,
      limit: limite,
      offset,
      orderBy,
      order,
    });

    res.set("X-Total-Count", String(total));
    return res.json({
      items: alunos,
      total,
      page: pagina,
      limit: limite,
    });
  } catch (e) {
    console.error("Erro ao listar alunos (controller):", e);
    return res.status(500).json({ mensagem: "Erro interno do servidor." });
  }
};



// ----------------- LISTAGEM AVANÇADA (Relatórios) -----------------
/**
 * GET /api/aluno/relatorio
 * Query:
 *  - page, limit
 *  - nome, nome_social, nome_afetivo, nacionalidade
 *  - bolsa_familia: "true" | "false"
 *  - meses: "01,02,06" (ou repasse array em body .meses_aniversario)
 *  - alergias: "Leite,Ovo" (OR)
 *  - deficiencia: "TEA,Auditiva" (OR)
 *  - telefone (opcional)
 *
 * Body (opcional, se preferir POST): { nascimento_range: ["YYYY-MM-DD","YYYY-MM-DD"], meses_aniversario?: string[] }
 * Obs: Se quiser tudo em GET, você pode enviar "de" e "ate" na query e aqui montar o array.
 */
exports.listarRelatorio = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      nome,
      nome_social,
      nome_afetivo,
      nacionalidade,
      bolsa_familia,
      meses,         // CSV de "01,02"
      alergias,
      deficiencia,
      telefone,
      orderBy = "nome",
      order = "asc",
      // opcionalmente você pode aceitar de/ate via query
      de,
      ate,
    } = req.query;

    // nascimento_range: preferimos receber via body como array;
    // se vier "de" e "ate" como query, montamos aqui.
    let nascimento_range = req.body?.nascimento_range;
    if (!nascimento_range && (de || ate)) {
      if (de && ate) nascimento_range = [de, ate];
    }

    // também aceitamos meses_aniversario via body como array;
    // se vier "meses" CSV na query, passamos como está.
    const meses_aniversario = req.body?.meses_aniversario || meses;

    const pagina = Math.max(parseInt(page, 10) || 1, 1);
    const limite = Math.max(parseInt(limit, 10) || 50, 1);
    const offset = (pagina - 1) * limite;

    const { total, alunos } = await Aluno.listarAvancado({
      nome,
      nome_social,
      nome_afetivo,
      nacionalidade,
      bolsa_familia,
      meses_aniversario,
      alergias,
      deficiencia,
      telefone,          // opcional – se o Model já suportar, ele aplica LIKE
      nascimento_range,  // ["YYYY-MM-DD","YYYY-MM-DD"]
      limit: Number(limite),
      offset: Number(offset),
      orderBy,
      order,
    });

    res.set("X-Total-Count", String(total));
    return res.json({
      success: true,
      alunos,
      total,
      page: pagina,
      limit: limite,
    });
  } catch (e) {
    console.error("Erro ao listar alunos (relatório):", e);
    return res.status(500).json({ success: false, mensagem: "Erro interno do servidor." });
  }
};
