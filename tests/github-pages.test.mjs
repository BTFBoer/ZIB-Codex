import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('De website voor GitHub Pages is compleet en beveiligd', () => {
  const map = mkdtempSync(path.join(tmpdir(), 'zib-pages-'));
  const doel = path.join(map, 'site');
  try {
    execFileSync(process.execPath, ['scripts/build-pages.mjs', doel], { stdio: 'pipe' });
    const pagina = readFileSync(path.join(doel, 'index.html'), 'utf8');
    assert.match(pagina, /<title>InCoyle \| Zakelijk inkomen<\/title>/);
    assert.match(readFileSync(path.join(doel, 'favicon.svg'), 'utf8'), /<title[^>]*>InCoyle/);
    assert.match(pagina, /http-equiv="Content-Security-Policy"/);
    assert.match(pagina, /script-src 'self'/);
    assert.match(pagina, /noindex, nofollow/);
    assert.equal(readFileSync(path.join(doel, '404.html'), 'utf8'), pagina);
    assert.ok(existsSync(path.join(doel, '.nojekyll')));
    assert.ok(existsSync(path.join(doel, 'js/main.js')));
    assert.equal(existsSync(path.join(doel, '_headers')), false);
    // Alle verwijzingen zijn relatief, zodat de site ook onder /ZIB/ werkt.
    assert.equal(/(?:src|href)="\//.test(pagina), false);
  } finally {
    rmSync(map, { recursive: true, force: true });
  }
});

test('De workflow test main en publiceert alleen na een handmatige start en geslaagde tests', () => {
  const workflow = readFileSync('.github/workflows/pages.yml', 'utf8');
  assert.match(workflow, /branches: \[main\]/);
  assert.match(workflow, /needs: test/);
  assert.match(workflow, /publiceren:[\s\S]*?if: github\.event_name == 'workflow_dispatch'/);
  assert.match(workflow, /node scripts\/build-pages\.mjs/);
  assert.match(workflow, /actions\/deploy-pages@v4/);
});
