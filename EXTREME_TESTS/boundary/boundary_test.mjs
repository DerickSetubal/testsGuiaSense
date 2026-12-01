import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function resolverAlertaJs() {
  const candidatos = [
    process.env.GUIASENSE_REPO && path.join(process.env.GUIASENSE_REPO, 'alerta.js'),
    path.resolve(process.cwd(), '../GuiaSense/alerta.js'),
    'C:/Users/aluno.fsa/.gemini/antigravity/brain/a8a9c906-6979-4be6-a71c-c9727de9238f/scratch/GuiaSense/alerta.js',
  ].filter(Boolean);

  for (const p of candidatos) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('alerta.js do repositório GuiaSense não encontrado. Defina GUIASENSE_REPO.');
}

const alertaPath = resolverAlertaJs();
const A = require(alertaPath);

console.log(`[Boundary Test] Alvo carregado: ${alertaPath}`);

const resultados = [];
function caso(nome, fn) {
  try {
    fn();
    resultados.push({ nome, status: 'PASSOU' });
  } catch (err) {
    resultados.push({ nome, status: 'FALHOU (BUG/DESVIO)', detalhe: err.message });
  }
}

// 1. Limites exatos de classificação
caso('BND-01: Fronteiras exatas 40% e 70% em 1.00m', () => {
  assert.equal(A.classificar(0, 1), 'Forte');
  assert.equal(A.classificar(0.3999, 1), 'Forte');
  assert.equal(A.classificar(0.4, 1), 'Media');
  assert.equal(A.classificar(0.6999, 1), 'Media');
  assert.equal(A.classificar(0.7, 1), 'Leve');
  assert.equal(A.classificar(0.9999, 1), 'Leve');
  assert.equal(A.classificar(1.0, 1), 'Nenhuma');
});

// 2. Entradas nulas, vazias, caracteres especiais, emojis, textos gigantes
caso('BND-02: Entradas malformadas e tipos inesperados em classificar()', () => {
  const entradas = [null, undefined, '', '   ', '🚀🔥', '<script>alert(1)</script>', 'x'.repeat(10000), -Infinity, Infinity, NaN, {}, [], true];
  for (const e of entradas) {
    assert.equal(A.classificar(e, 1.0), 'Nenhuma', `Falhou para entrada: ${String(e).slice(0, 30)}`);
  }
});

// 3. Limites do alcance configurável
caso('BND-03: limitarAlcance com extremos numéricos e strings', () => {
  assert.equal(A.limitarAlcance(-1e308), 1.0);
  assert.equal(A.limitarAlcance(0), 1.0);
  assert.equal(A.limitarAlcance(-0), 1.0);
  assert.equal(A.limitarAlcance(0.499999), 0.5);
  assert.equal(A.limitarAlcance(0.5), 0.5);
  assert.equal(A.limitarAlcance(2.0), 2.0);
  assert.equal(A.limitarAlcance(2.000001), 2.0);
  assert.equal(A.limitarAlcance(Infinity), 1.0);
  assert.equal(A.limitarAlcance('   '), 1.0);
  assert.equal(A.limitarAlcance('🤖'), 1.0);
  assert.equal(A.limitarAlcance('1.75'), 1.75);
});

// 4. Bug conhecido: intensidade(NaN, 1)
caso('BND-04 [BUG CONHECIDO]: intensidade(NaN, 1) deve retornar 0 (sem NaN%)', () => {
  const val = A.intensidade(NaN, 1.0);
  assert.ok(Number.isFinite(val) && val === 0, `Retornou ${val} (geraria width: NaN% na UI!)`);
});

// 5. Bug conhecido: intensidade(Infinity, 1)
caso('BND-05: intensidade(Infinity, 1) deve retornar 0', () => {
  assert.equal(A.intensidade(Infinity, 1.0), 0);
});

// 6. Bug conhecido: estaOnline com limiteMs = 0
caso('BND-06 [BUG CONHECIDO]: estaOnline(10000, 10001, 0) deve ser false', () => {
  assert.equal(A.estaOnline(10000, 10001, 0), false, 'limiteMs=0 caiu no fallback 5000ms por causa do operador ||');
});

// 7. Timestamp no futuro (clock skew / payload manipulado)
caso('BND-07 [ALERTA DE BORDA]: estaOnline com timestamp futuro (1h à frente)', () => {
  const agora = 1_700_000_000_000;
  const futuro = agora + 3_600_000;
  // Documenta que o código atual aceita timestamps futuros como "online"
  const resultado = A.estaOnline(futuro, agora);
  assert.equal(resultado, false, `Timestamp futuro (+1h) foi considerado online=${resultado} porque delta < 0 <= 5000`);
});

console.table(resultados);
const falhas = resultados.filter((r) => r.status !== 'PASSOU');
console.log(`\nResumo Boundary: ${resultados.length - falhas.length}/${resultados.length} passaram, ${falhas.length} achado(s)/bug(s) detectado(s).`);
