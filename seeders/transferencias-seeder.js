'use strict';

module.exports = {
  async up (queryInterface) {
    await queryInterface.bulkDelete('transferencias', null, {});
    await queryInterface.bulkInsert('transferencias', [
      {
        aluno_id: 1,
        motivo: 'Transferência de escola',
        nova_instituicao: 'Escola Estadual B',
        data_transferencia: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ], {});
  },

  async down (queryInterface) {
    await queryInterface.bulkDelete('transferencias', null, {});
  }
};
