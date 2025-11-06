'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Cria a tabela completa, já com a coluna `tipo`
    await queryInterface.createTable('documentos_upload', {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },

      aluno_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'alunos',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },

      // tipo do documento: 'identificacao' | 'carteira_vacinacao'
      // Se preferir STRING em vez de ENUM, troque por Sequelize.STRING(32)
      tipo: {
        type: Sequelize.ENUM('identificacao', 'carteira_vacinacao'),
        allowNull: false,
        defaultValue: 'identificacao',
      },

      nome_arquivo: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },

      caminho_arquivo: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },

      data_upload: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },

      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },

      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    // Índices úteis
    await queryInterface.addIndex('documentos_upload', ['aluno_id'], {
      name: 'idx_documentos_upload_aluno',
    });

    // Para buscas do "último doc por aluno/tipo"
    await queryInterface.addIndex('documentos_upload', ['aluno_id', 'tipo', 'createdAt'], {
      name: 'idx_documentos_upload_aluno_tipo_created',
    });
  },

  async down(queryInterface) {
    // Se usou ENUM, em alguns bancos é recomendável remover o ENUM manualmente depois do drop (MySQL trata automaticamente).
    // Remove índices (caso necessário) e derruba a tabela.
    try { await queryInterface.removeIndex('documentos_upload', 'idx_documentos_upload_aluno_tipo_created'); } catch (_) {}
    try { await queryInterface.removeIndex('documentos_upload', 'idx_documentos_upload_aluno'); } catch (_) {}

    await queryInterface.dropTable('documentos_upload');

    // Em MySQL, o ENUM é removido junto com a tabela; em Postgres, ENUM persiste e deveria ser removido:
    // await queryInterface.sequelize.query("DROP TYPE IF EXISTS \"enum_documentos_upload_tipo\";");
  },
};
