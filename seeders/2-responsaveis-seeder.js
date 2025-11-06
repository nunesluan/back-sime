"use strict";
module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkDelete("responsaveis", null, {});
    await queryInterface.bulkInsert("responsaveis", [
      { nome: "Ana Paula Souza", cpf: "123.456.789-10", telefone: "(51) 99999-1111", createdAt: new Date(), updatedAt: new Date() },
      { nome: "Carlos Lima", cpf: "987.654.321-00", telefone: "(51) 98888-2222", createdAt: new Date(), updatedAt: new Date() },
    ]);
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete("responsaveis", null, {});
  },
};
