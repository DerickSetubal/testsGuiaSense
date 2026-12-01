const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function localizarRepo(nome, envVar) {
  const candidatos = [
    process.env[envVar],
    path.resolve(process.cwd(), `../${nome}`),
    `C:/Users/aluno.fsa/.gemini/antigravity/brain/a8a9c906-6979-4be6-a71c-c9727de9238f/scratch/${nome}`,
  ].filter(Boolean);
  for (const p of candidatos) if (fs.existsSync(p)) return p;
  throw new Error(`Repositório ${nome} não encontrado. Defina ${envVar}.`);
}

const repoPrincipal = localizarRepo('GuiaSense', 'GUIASENSE_REPO');
const repoLegado = localizarRepo('GuiaSense_N.Ediney', 'GUIASENSE_LEGACY_REPO');
const A = require(path.join(repoPrincipal, 'alerta.js'));

// Espelho fiel da lógica de GuiaSense_N.Ediney/script.js:43-57 para prova de regressão
function classificarLegadoWeb(d, alcanceMaximo) {
  if (alcanceMaximo === 1.0) {
    if (d < 0.6) return 'Forte';
    if (d < 0.8) return 'Media';
    if (d < 1.0) return 'Leve';
    return 'Nenhuma';
  }
  if (alcanceMaximo === 1.5) {
    if (d < 0.4) return 'Forte';
    if (d < 0.8) return 'Media';
    if (d < 1.5) return 'Leve';
    return 'Nenhuma';
  }
  if (d < alcanceMaximo * 0.4) return 'Forte';
  if (d < alcanceMaximo * 0.7) return 'Media';
  if (d < alcanceMaximo) return 'Leve';
  return 'Nenhuma';
}

test('ALPHA-01: Paridade da regra 40% / 70% / 100% em GuiaSense/alerta.js (alcance 1,00 m)', () => {
  assert.equal(A.classificar(0.0, 1.0), 'Forte');
  assert.equal(A.classificar(0.39, 1.0), 'Forte');
  assert.equal(A.classificar(0.4, 1.0), 'Media');
  assert.equal(A.classificar(0.69, 1.0), 'Media');
  assert.equal(A.classificar(0.7, 1.0), 'Leve');
  assert.equal(A.classificar(0.99, 1.0), 'Leve');
  assert.equal(A.classificar(1.0, 1.0), 'Nenhuma');
});

test('ALPHA-02: Escala proporcional para 0,50 m, 1,50 m e 2,00 m (incluindo achado IEEE-754)', () => {
  assert.equal(A.classificar(0.19, 0.5), 'Forte');
  assert.equal(A.classificar(0.2, 0.5), 'Media');
  assert.equal(A.classificar(0.59, 1.5), 'Forte');
  // Achado real de ponto flutuante IEEE-754: em binary64, 1.5 * 0.4 === 0.6000000000000001, logo 0.6 < 1.5 * 0.4 -> 'Forte'
  assert.equal(A.classificar(0.6, 1.5), 'Forte');
  assert.equal(A.classificar(0.61, 1.5), 'Media');
  assert.equal(A.classificar(1.04, 1.5), 'Media');
  assert.equal(A.classificar(1.05, 1.5), 'Leve');
  assert.equal(A.classificar(0.79, 2.0), 'Forte');
  assert.equal(A.classificar(1.4, 2.0), 'Leve');
});

test('ALPHA-03: Constantes idênticas em alerta.h, AlertaVibracao.kt e alerta.js', () => {
  const alertaH = fs.readFileSync(path.join(repoPrincipal, 'firmware/GuiaSense/alerta.h'), 'utf8');
  const alertaKt = fs.readFileSync(path.join(repoPrincipal, 'GuiaSense.app/app/src/main/java/com/guiasense/dehjp/AlertaVibracao.kt'), 'utf8');

  assert.match(alertaH, /FRACAO_FORTE\s*=\s*0\.40f/);
  assert.match(alertaH, /FRACAO_MEDIA\s*=\s*0\.70f/);
  assert.match(alertaKt, /FRACAO_FORTE\s*=\s*0\.40/);
  assert.match(alertaKt, /FRACAO_MEDIA\s*=\s*0\.70/);
  assert.equal(A.FRACAO_FORTE, 0.4);
  assert.equal(A.FRACAO_MEDIA, 0.7);
});

test('ALPHA-04: Prova de divergência do repositório legado GuiaSense_N.Ediney', () => {
  // Em 1,00m, a 0,50m o oficial (40%/70%) classifica 'Media', mas o legado web classificava 'Forte'!
  assert.equal(A.classificar(0.5, 1.0), 'Media');
  assert.equal(classificarLegadoWeb(0.5, 1.0), 'Forte');

  // Em 1,50m, a 0,50m o oficial classifica 'Forte' (< 0,60m), mas o legado web classificava 'Media'!
  assert.equal(A.classificar(0.5, 1.5), 'Forte');
  assert.equal(classificarLegadoWeb(0.5, 1.5), 'Media');

  // Confirma erro de sintaxe conhecido em GuiaSense_N.Ediney/sketch.ino (chaves desbalanceadas)
  const sketch = fs.readFileSync(path.join(repoLegado, 'sketch.ino'), 'utf8');
  const opens = (sketch.match(/\{/g) || []).length;
  const closes = (sketch.match(/\}/g) || []).length;
  assert.notEqual(opens, closes, 'Esperado desbalanceamento de chaves em sketch.ino legado');
});

test('ALPHA-05: Contrato de caminhos Firebase em script.js e MainActivity.kt (Repo 1)', () => {
  const webScript = fs.readFileSync(path.join(repoPrincipal, 'script.js'), 'utf8');
  const ktMain = fs.readFileSync(path.join(repoPrincipal, 'GuiaSense.app/app/src/main/java/com/guiasense/dehjp/MainActivity.kt'), 'utf8');

  assert.match(webScript, /PATH_ESTADO\s*=\s*'estado_dispositivo'/);
  assert.match(webScript, /PATH_CONFIG\s*=\s*'configuracoes\/usuario_id'/);
  assert.match(webScript, /\.update\(\{\s*alcance_maximo:/);
  assert.match(ktMain, /updateChildren\(dados\)/);
});
