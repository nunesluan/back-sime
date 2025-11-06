'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkDelete('matriculas', null, {});

    await queryInterface.bulkInsert('matriculas', [
      {
        aluno_id: 1,
        turma_id: 1,
        tipo_matricula: 'matricula',
        responsavel_id: 1,             // opcional, mas deve existir em 'responsaveis'
        identificacao_doc_id: null,     // opcional, deve existir em 'documentos_upload' se não for null
        carteira_vacinacao_doc_id: null,
        observacoes: 'Matrícula inicial do aluno 1',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ], {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('matriculas', null, {});
  },
};
