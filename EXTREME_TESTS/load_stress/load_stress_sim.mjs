import assert from 'node:assert/strict';

/**
 * Simulador de Carga e Estresse — Throttling do ESP32 + Consumo de Cota Firebase RTDB
 * Espelha as constantes reais de GuiaSense/firmware/GuiaSense/GuiaSense.ino:
 *   INTERVALO_HEARTBEAT_MS = 1000
 *   INTERVALO_MIN_ENVIO_MS = 150
 *   INTERVALO_CONFIG_MS    = 2000
 */

const INTERVALO_HEARTBEAT_MS = 1000;
const INTERVALO_MIN_ENVIO_MS = 150;
const INTERVALO_CONFIG_MS = 2000;

function classificar(d, alcance = 1.0) {
  if (d < 0 || alcance <= 0) return 'Nenhuma';
  if (d < alcance * 0.4) return 'Forte';
  if (d < alcance * 0.7) return 'Media';
  if (d < alcance) return 'Leve';
  return 'Nenhuma';
}

function simularRajada(duracaoMs, passoMs, modoOscilacao) {
  let ultimoNivelEnviado = 'Nenhuma';
  let jaEnviouAlgo = false;
  let ultimoEnvio = 0;
  let ultimaLeituraConfig = 0;
  let leiturasSensor = 0;
  let enviosRTDB = 0;
  let leiturasConfigRTDB = 0;

  for (let agora = 0; agora <= duracaoMs; agora += passoMs) {
    leiturasSensor++;
    // Oscila exatamente em torno da fronteira 0.40m para provocar pior caso de troca de nível
    const d = modoOscilacao
      ? (leiturasSensor % 2 === 0 ? 0.39 : 0.41)
      : 0.85;
    const nivel = classificar(d, 1.0);

    const mudou = !jaEnviouAlgo || nivel !== ultimoNivelEnviado;
    if ((mudou && agora - ultimoEnvio >= INTERVALO_MIN_ENVIO_MS) ||
        agora - ultimoEnvio >= INTERVALO_HEARTBEAT_MS) {
      enviosRTDB++;
      ultimoNivelEnviado = nivel;
      jaEnviouAlgo = true;
      ultimoEnvio = agora;
    }

    if (agora - ultimaLeituraConfig >= INTERVALO_CONFIG_MS) {
      leiturasConfigRTDB++;
      ultimaLeituraConfig = agora;
    }
  }

  return { leiturasSensor, enviosRTDB, leiturasConfigRTDB };
}

// 1. Pior caso: oscilação de fronteira a 30 Hz durante 60 segundos (~1800 leituras)
const piorCaso = simularRajada(60_000, 33, true);
assert.ok(piorCaso.enviosRTDB <= 410, `Esperado <= 410 envios em 60s com throttle 150ms, obteve ${piorCaso.enviosRTDB}`);

// 2. Regime estável durante 60 segundos
const estavel = simularRajada(60_000, 33, false);
assert.ok(estavel.enviosRTDB <= 62, `Esperado ~61 heartbeats em 60s, obteve ${estavel.enviosRTDB}`);

// 3. Benchmark de throughput da função de classificação (100.000 chamadas)
const t0 = performance.now();
for (let i = 0; i < 100_000; i++) {
  classificar((i % 250) / 100, 1.5);
}
const elapsedMs = performance.now() - t0;

// 4. Estimativa de payload & cota diária (8h de uso contínuo)
const bytesPorUpdate = Buffer.byteLength(JSON.stringify({
  ultima_distancia: 0.45,
  vibracao_atual: 'Media',
  alcance_maximo: 1.5,
  conectado: true,
  ultima_atualizacao: 1700000000000,
}));
const kbPorMinutoEstavel = (estavel.enviosRTDB * bytesPorUpdate) / 1024;
const mb8hPiorCaso = ((piorCaso.enviosRTDB * bytesPorUpdate) * 60 * 8) / (1024 * 1024);

console.log('[LOAD-01] Oscilação extrema 30Hz/60s:', piorCaso, `-> redução de ${(100 - (piorCaso.enviosRTDB / piorCaso.leiturasSensor) * 100).toFixed(1)}% de requisições`);
console.log('[LOAD-02] Regime estável 30Hz/60s:', estavel);
console.log(`[LOAD-03] 100.000 classificações em ${elapsedMs.toFixed(2)} ms`);
console.log(`[LOAD-04] Payload=${bytesPorUpdate} B | Estável=${kbPorMinutoEstavel.toFixed(2)} KB/min | Pior caso 8h=${mb8hPiorCaso.toFixed(2)} MB (Plano Spark: 10 GB/mês)`);
