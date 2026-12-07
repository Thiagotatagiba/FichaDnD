const test = require('node:test');
const assert = require('node:assert/strict');

test('converte as cinco moedas para qualquer denominação, sem incluir gemas', () => {
  const { calcularTotalMoedas } = require('../js/modules/total-moedas.js');
  const moedas = { PC: 1, PP: 1, PE: 1, PO: 1, PL: 1, Gemas: 99 };
  assert.equal(calcularTotalMoedas(moedas, 'PC'), 1161);
  assert.equal(calcularTotalMoedas(moedas, 'PP'), 116.1);
  assert.equal(calcularTotalMoedas(moedas, 'PE'), 23.22);
  assert.equal(calcularTotalMoedas(moedas, 'PO'), 11.61);
  assert.equal(calcularTotalMoedas(moedas, 'PL'), 1.161);
});

test('preserva a fração mínima de uma peça de cobre ao converter para platina', () => {
  const { calcularTotalMoedas, formatarTotalMoedas } = require('../js/modules/total-moedas.js');
  const total = calcularTotalMoedas({ PC: 1 }, 'PL');
  assert.equal(total, 0.001);
  assert.equal(formatarTotalMoedas(total), '0,001');
});
