'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // IMPORTANTE: garanta que as tabelas 'alunos', 'turmas', 'responsaveis' e 'documentos_upload'
    // já existam antes desta migration.

    await queryInterface.createTable('matriculas', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },

      aluno_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'alunos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },

      turma_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'turmas', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },

      // apenas 'matricula' | 'rematricula'
      tipo_matricula: {
        type: Sequelize.ENUM('matricula', 'rematricula'),
        allowNull: false,
        defaultValue: 'matricula',
      },

      // fk para responsaveis
      responsavel_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'responsaveis', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },

      // fks para documentos (sua tabela se chama 'documentos_upload')
      identificacao_doc_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'documentos_upload', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },

      carteira_vacinacao_doc_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'documentos_upload', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },

      observacoes: { type: Sequelize.TEXT, allowNull: true },

      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
  },

  async down(queryInterface, Sequelize) {
    // Para MySQL não precisa dropar tipo ENUM manualmente; para Postgres exigiria drop type.
    await queryInterface.dropTable('matriculas').catch(() => {});
  },
};
