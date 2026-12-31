// Regras do bingo, sem nada de tela, para poder testar no Node.
(function (root) {
  const LETTERS = ['B', 'I', 'N', 'G', 'O'];

  function validRange(min, max) {
    return Number.isInteger(min) && Number.isInteger(max) &&
      min >= 0 && max <= 200 && max - min >= 9;
  }

  // Sorteio sem viés usando o gerador criptográfico do navegador.
  function randomIndex(n) {
    const limit = Math.floor(0x100000000 / n) * n;
    const box = new Uint32Array(1);
    do { root.crypto.getRandomValues(box); } while (box[0] >= limit);
    return box[0] % n;
  }

  function remaining(min, max, drawn) {
    const used = new Set(drawn);
    const list = [];
    for (let n = min; n <= max; n++) if (!used.has(n)) list.push(n);
    return list;
  }

  function draw(min, max, drawn) {
    const left = remaining(min, max, drawn);
    return left.length ? left[randomIndex(left.length)] : null;
  }

  // Divide o intervalo em 5 colunas (B I N G O) do jeito mais igual possível.
  function columns(min, max) {
    const total = max - min + 1;
    let start = min;
    return LETTERS.map((letter, i) => {
      const size = Math.floor(total / 5) + (i < total % 5 ? 1 : 0);
      const numbers = Array.from({ length: size }, (_, k) => start + k);
      start += size;
      return { letter, numbers };
    });
  }

  function letterOf(n, min, max) {
    const col = columns(min, max).find((c) => c.numbers.includes(n));
    return col ? col.letter : '';
  }

  function check(text, drawn) {
    const typed = [...new Set((String(text).match(/\d+/g) || []).map(Number))];
    const used = new Set(drawn);
    return {
      hits: typed.filter((n) => used.has(n)),
      missing: typed.filter((n) => !used.has(n)),
    };
  }

  const api = { LETTERS, validRange, remaining, draw, columns, letterOf, check };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Bingo = api;
})(typeof window !== 'undefined' ? window : globalThis);
