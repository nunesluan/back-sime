"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("responsaveis", {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      nome: { type: Sequelize.STRING(120), allowNull: false },
      cpf: { type: Sequelize.STRING(20), allowNull: true, unique: true },
      telefone: { type: Sequelize.STRING(30), allowNull: true },
      createdAt: { type: Sequelize.DATE, defaultValue: Sequelize.fn("NOW") },
      updatedAt: { type: Sequelize.DATE, defaultValue: Sequelize.fn("NOW") },
    });
    await queryInterface.addIndex("responsaveis", ["nome"]);
  },
  async down(queryInterface) {
    await queryInterface.dropTable("responsaveis");
  },
};
