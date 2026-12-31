// Rode com: node --test
const test = require('node:test');
const assert = require('node:assert');
const B = require('./logic.js');

test('sorteia todos os números de 1 a 75 sem repetir', () => {
  const drawn = [];
  let n;
  while ((n = B.draw(1, 75, drawn)) !== null) drawn.push(n);
  assert.strictEqual(drawn.length, 75);
  assert.strictEqual(new Set(drawn).size, 75);
  assert.ok(drawn.every((x) => x >= 1 && x <= 75));
});

test('colunas B I N G O de 1 a 75', () => {
  const cols = B.columns(1, 75);
  assert.deepStrictEqual(cols.map((c) => c.numbers[0]), [1, 16, 31, 46, 61]);
  assert.strictEqual(B.letterOf(75, 1, 75), 'O');
});

test('intervalo diferente continua cobrindo tudo', () => {
  assert.strictEqual(B.columns(1, 92).flatMap((c) => c.numbers).length, 92);
});

test('confere os números de quem gritou bingo', () => {
  assert.deepStrictEqual(B.check('3, 18 44;3', [3, 44]), { hits: [3, 44], missing: [18] });
});

test('recusa intervalos inválidos', () => {
  assert.ok(B.validRange(1, 75));
  assert.ok(!B.validRange(10, 5));
  assert.ok(!B.validRange(1, 500));
  assert.ok(!B.validRange(1.5, 75));
});
