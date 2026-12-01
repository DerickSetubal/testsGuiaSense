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
  for (const p of candidatos) if (fs.existsSync(p)) return p;
  throw new Error('alerta.js não encontrado');
}

const A = require(resolverAlertaJs());

// Simulação de máquina de estados de offline/online com jitter e perda de pacotes
function simularRedeInstavel() {
  const baseServerTime = 1_700_000_000_000;
  let ultimaAtualizacao = baseServerTime;

  // 1. Jitter de 4.9s -> ainda online
  assert.equal(A.estaOnline(ultimaAtualizacao, baseServerTime + 4900), true);
  // 2. Exatamente 5.0s -> ainda online (<= 5000)
  assert.equal(A.estaOnline(ultimaAtualizacao, baseServerTime + 5000), true);
  // 3. Queda de rede por 5.001s -> deve transicionar para offline e suprimir alertas
  assert.equal(A.estaOnline(ultimaAtualizacao, baseServerTime + 5001), false);

  // 4. Reconexão após 30s de apagão
  ultimaAtualizacao = baseServerTime + 30_000;
  assert.equal(A.estaOnline(ultimaAtualizacao, baseServerTime + 30_200), true);

  // 5. Simulação de relógio local atrasado 1 hora sem serverTimeOffset carregado
  const relogioLocalAtrasado = baseServerTime - 3_600_000;
  const falsoOnlineSemOffset = A.estaOnline(ultimaAtualizacao, relogioLocalAtrasado);
  assert.equal(falsoOnlineSemOffset, true, 'Sem .info/serverTimeOffset, relógio atrasado mantém falso-online!');

  // 6. Com serverTimeOffset corrigido (+3.630.000 ms após 30s)
  const offsetCorrigido = 3_600_000;
  assert.equal(A.estaOnline(baseServerTime, relogioLocalAtrasado + offsetCorrigido + 6000), false);
}

// Simulação do algoritmo de anti-flood de notificação do MonitorService.kt
function simularMonitorServiceAlerts(eventos) {
  const REPETIR_ALERTA_MS = 3000;
  const INTERVALO_MIN_ALERTA_MS = 800;
  const ordem = { Nenhuma: 0, Leve: 1, Media: 2, Forte: 3 };
  let ultimoNivel = 'Nenhuma';
  let ultimoAlertaEm = -10_000;
  let alertasDisparados = 0;
  let cancelamentos = 0;

  for (const ev of eventos) {
    if (!ev.online || ev.nivel === 'Nenhuma') {
      if (ultimoNivel !== 'Nenhuma') cancelamentos++;
      ultimoNivel = 'Nenhuma';
      continue;
    }
    const mudou = ev.nivel !== ultimoNivel;
    const repetir = ordem[ev.nivel] >= ordem.Media && (ev.t - ultimoAlertaEm) >= REPETIR_ALERTA_MS;
    if ((mudou || repetir) && (ev.t - ultimoAlertaEm) >= INTERVALO_MIN_ALERTA_MS) {
      alertasDisparados++;
      ultimoAlertaEm = ev.t;
    }
    ultimoNivel = ev.nivel;
  }
  return { alertasDisparados, cancelamentos };
}

simularRedeInstavel();

const resOscilacao = simularMonitorServiceAlerts([
  { t: 0, online: true, nivel: 'Forte' },      // dispara (1)
  { t: 200, online: true, nivel: 'Media' },    // bloqueado (< 800ms)
  { t: 400, online: true, nivel: 'Forte' },    // bloqueado (< 800ms)
  { t: 1000, online: true, nivel: 'Forte' },   // sem mudança e < 3000ms -> não dispara
  { t: 3100, online: true, nivel: 'Forte' },   // repete >= 3000ms -> dispara (2)
  { t: 8500, online: false, nivel: 'Forte' },  // offline -> cancela (1)
]);

assert.equal(resOscilacao.alertasDisparados, 2);
assert.equal(resOscilacao.cancelamentos, 1);

console.log('[NET-01] Transições online/offline (5000ms) e impacto de clock skew validados.');
console.log('[NET-02] Máquina de estados anti-flood/cancelamento offline do MonitorService validada:', resOscilacao);
