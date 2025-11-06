"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("turmas", {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      nome: { type: Sequelize.STRING(100), allowNull: false },
      turno: {
        type: Sequelize.ENUM("manha", "tarde", "noite"),
        allowNull: false,
      },
      createdAt: { type: Sequelize.DATE, defaultValue: Sequelize.fn("NOW") },
      updatedAt: { type: Sequelize.DATE, defaultValue: Sequelize.fn("NOW") },
    });
    await queryInterface.addIndex("turmas", ["nome"]);
  },
  async down(queryInterface) {
    await queryInterface.dropTable("turmas");
  },
};
