import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { veldenPerKolom } from '../public/js/lijsten.js';

const veld = (kolom, positie, naam) => ({ kolom, positie, naam });

test('Tab loopt per jaar van boven naar beneden en gaat daarna naar het volgende jaar', () => {
  const pagina = [
    veld('2025', 1, 'omzet 2025'), veld('2024', 2, 'omzet 2024'), veld('2023', 3, 'omzet 2023'),
    veld('2025', 1, 'kosten 2025'), veld('2024', 2, 'kosten 2024'), veld('2023', 3, 'kosten 2023'),
  ];
  assert.deepEqual(veldenPerKolom(pagina).map((x) => x.naam), [
    'omzet 2025', 'kosten 2025', 'omzet 2024', 'kosten 2024', 'omzet 2023', 'kosten 2023',
  ]);
});

test('De kolomvolgorde volgt het scherm, ook als het oudste jaar links staat', () => {
  const pagina = [veld('2023', 1, 'a'), veld('2024', 2, 'b'), veld('2023', 1, 'c'), veld('2024', 2, 'd')];
  assert.deepEqual(veldenPerKolom(pagina).map((x) => x.naam), ['a', 'c', 'b', 'd']);
});

test('Een jaarkolom loopt door over meerdere tabellen op dezelfde pagina', () => {
  const pagina = [veld('2025', 1, 'activa 2025'), veld('2024', 2, 'activa 2024'), veld('2025', 1, 'passiva 2025'), veld('2024', 2, 'passiva 2024')];
  assert.deepEqual(veldenPerKolom(pagina).map((x) => x.naam), ['activa 2025', 'passiva 2025', 'activa 2024', 'passiva 2024']);
});

test('De Tab-toets is alleen gekoppeld aan de cijferroosters van de ViiZ-weergave', () => {
  const main = readFileSync('public/js/main.js', 'utf8');
  assert.match(main, /const VIIZ_ROOSTER = 'table\.rooster, \[data-kerninvoer\] table'/);
  assert.match(main, /e\.key === 'Tab' && !e\.ctrlKey && !e\.metaKey && !e\.altKey && isTabVeld\(e\.target\)/);
});
