"use strict";
module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkDelete("turmas", null, {});
    await queryInterface.bulkInsert("turmas", [
      { nome: "1º Ano A", turno: "manha", createdAt: new Date(), updatedAt: new Date() },
      { nome: "1º Ano B", turno: "tarde", createdAt: new Date(), updatedAt: new Date() },
      { nome: "2º Ano A", turno: "noite", createdAt: new Date(), updatedAt: new Date() },
    ]);
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete("turmas", null, {});
  },
};
