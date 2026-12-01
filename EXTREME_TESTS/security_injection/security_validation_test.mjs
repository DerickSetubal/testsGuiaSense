import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function resolverRepo() {
  const candidatos = [
    process.env.GUIASENSE_REPO,
    path.resolve(process.cwd(), '../GuiaSense'),
    'C:/Users/aluno.fsa/.gemini/antigravity/brain/a8a9c906-6979-4be6-a71c-c9727de9238f/scratch/GuiaSense',
  ].filter(Boolean);
  for (const p of candidatos) if (fs.existsSync(path.join(p, 'alerta.js'))) return p;
  throw new Error('Repositório GuiaSense não encontrado.');
}

const repoDir = resolverRepo();
const A = require(path.join(repoDir, 'alerta.js'));
const scriptSrc = fs.readFileSync(path.join(repoDir, 'script.js'), 'utf8');
const indexSrc = fs.readFileSync(path.join(repoDir, 'index.html'), 'utf8');

// 1. Verificar ausência de sinks perigosos de XSS em script.js
const dangerousSinks = ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function'];
const foundSinks = dangerousSinks.filter((s) => scriptSrc.includes(s));
assert.equal(foundSinks.length, 0, `Sinks perigosos encontrados em script.js: ${foundSinks.join(', ')}`);
console.log('[SEC-01] script.js livre de innerHTML/eval/document.write.');

// 2. Verificar comportamento de rotulo() contra strings arbitrárias e chaves de Object.prototype
const inputsMalformados = ['<img src=x onerror=alert(1)>', '__proto__', 'constructor', 'toString', '{"$ne":null}'];
const achadosRotulo = [];
for (const inp of inputsMalformados) {
  const r = A.rotulo(inp);
  if (r !== 'Nenhuma ⚪') {
    achadosRotulo.push({ entrada: inp, retorno: String(r) });
  }
}
if (achadosRotulo.length > 0) {
  console.log('[SEC-02] ACHADO REAL em alerta.js:rotulo() — lookup sem Object.hasOwn() vaza propriedades de Object.prototype:', achadosRotulo);
} else {
  console.log('[SEC-02] GuiaSenseAlerta.rotulo() resistente a prototype lookup.');
}

// Prova da correção proposta com Object.hasOwn()
const ROTULOS_SEGUROS = { Forte: 'Forte 🔴', Media: 'Média 🟠', Leve: 'Leve 🟡', Nenhuma: 'Nenhuma ⚪' };
const rotuloSeguro = (nivel) => (Object.hasOwn(ROTULOS_SEGUROS, nivel) ? ROTULOS_SEGUROS[nivel] : ROTULOS_SEGUROS.Nenhuma);
for (const inp of inputsMalformados) {
  assert.equal(rotuloSeguro(inp), 'Nenhuma ⚪');
}
console.log('[SEC-02b] Correção rotuloSeguro() com Object.hasOwn() validada para todas as entradas.');

// 3. Verificar cabeçalhos de hardening ausentes em index.html (SRI e CSP)
const temCSP = /http-equiv=["']Content-Security-Policy["']/i.test(indexSrc);
const scriptsExternos = [...indexSrc.matchAll(/<script[^>]+src=["'](https:\/\/[^"']+)["'][^>]*>/gi)];
const scriptsSemSRI = scriptsExternos.filter((m) => !/integrity=/i.test(m[0])).map((m) => m[1]);

console.log(`[SEC-03] CSP meta tag presente em index.html? ${temCSP ? 'SIM' : 'NÃO (Achado: recomenda-se adicionar)'}`);
console.log(`[SEC-04] Scripts externos sem SRI (integrity=...): ${scriptsSemSRI.length}`, scriptsSemSRI);

// 4. Validação de SSID (proposta de sanitização contra caracteres de controle para GuiaSense.ino)
function validarSsidSeguro(ssid) {
  if (typeof ssid !== 'string') return false;
  const trimmed = ssid.trim();
  if (trimmed.length === 0 || Buffer.byteLength(trimmed, 'utf8') > 32) return false;
  // Bloqueia caracteres de controle ASCII (0x00-0x1F e 0x7F)
  return !/[\x00-\x1F\x7F]/.test(trimmed);
}

assert.equal(validarSsidSeguro('Casa_WiFi_2.4G'), true);
assert.equal(validarSsidSeguro('Rede\r\nInjetada'), false);
assert.equal(validarSsidSeguro(''), false);
assert.equal(validarSsidSeguro('A'.repeat(33)), false);
console.log('[SEC-05] Função de validação estrita de SSID (contra CRLF/controle e >32 bytes) verificada.');
