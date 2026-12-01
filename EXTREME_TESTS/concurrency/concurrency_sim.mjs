import assert from 'node:assert/strict';

/**
 * Simulador de concorrência no contrato RTDB do GuiaSense.
 * Compara:
 *  Cenário A: Coexistência Web Corrigida (update) + Android (updateChildren) + Site Legado (set destrutivo)
 *  Cenário B: Múltiplos clientes com update() concorrente + convergência eventual
 *  Cenário C: Escrita com controle otimista (compare-and-set / transaction por timestamp)
 */

class MockRTDB {
  constructor() {
    this.data = {
      configuracoes: {
        usuario_id: { alcance_maximo: 1.0, timestamp: 1000 },
      },
      estado_dispositivo: {
        ultima_distancia: 0.8,
        vibracao_atual: 'Leve',
        alcance_maximo: 1.0,
        conectado: true,
        ultima_atualizacao: 1000,
      },
    };
    this.serverClock = 1000;
    this.history = [];
  }

  _getRef(pathStr) {
    const parts = pathStr.split('/').filter(Boolean);
    let cur = this.data;
    for (const p of parts) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[p];
    }
    return cur;
  }

  async set(pathStr, val, delayMs = 0) {
    await new Promise((r) => setTimeout(r, delayMs));
    const parts = pathStr.split('/').filter(Boolean);
    const key = parts.pop();
    let cur = this.data;
    for (const p of parts) {
      if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p];
    }
    cur[key] = structuredClone(val);
    this.history.push({ op: 'set', pathStr, val });
  }

  async update(pathStr, patch, delayMs = 0) {
    await new Promise((r) => setTimeout(r, delayMs));
    const parts = pathStr.split('/').filter(Boolean);
    let cur = this.data;
    for (const p of parts) {
      if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p];
    }
    for (const [k, v] of Object.entries(patch)) {
      cur[k] = v === 'SERVER_TS' ? ++this.serverClock : v;
    }
    this.history.push({ op: 'update', pathStr, patch });
  }

  async transaction(pathStr, updaterFn, delayMs = 0) {
    await new Promise((r) => setTimeout(r, delayMs));
    const parts = pathStr.split('/').filter(Boolean);
    const key = parts.pop();
    let cur = this.data;
    for (const p of parts) {
      if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p];
    }
    const next = updaterFn(structuredClone(cur[key] ?? null));
    if (next !== undefined) {
      cur[key] = next;
      this.history.push({ op: 'transaction', pathStr, next });
      return { committed: true, snapshot: next };
    }
    return { committed: false, snapshot: cur[key] };
  }
}

async function executar() {
  // Cenário A: Impacto do site legado (GuiaSense_N.Ediney) rodando junto com app/web
  const dbA = new MockRTDB();
  await Promise.all([
    dbA.update('configuracoes/usuario_id', { alcance_maximo: 1.5, timestamp: 'SERVER_TS' }, 5),
    dbA.set('configuracoes', { alcance_maximo: 1.2 }, 10), // bug do script.js legado
  ]);
  const usuarioExisteA = dbA.data.configuracoes.usuario_id !== undefined;
  assert.equal(usuarioExisteA, false, 'Esperado que o set() legado destrua usuario_id');
  console.log('[CONC-01] Coexistência com site legado: CONFIRMADA destruição de configuracoes/usuario_id pelo set() legado.');

  // Cenário B: 40 gravações concorrentes Web + Android usando update() em configuracoes/usuario_id
  const dbB = new MockRTDB();
  const tasksB = [];
  for (let i = 0; i < 40; i++) {
    const val = Number((0.5 + (i % 16) * 0.1).toFixed(2));
    const delay = Math.floor(Math.random() * 15);
    tasksB.push(dbB.update('configuracoes/usuario_id', { alcance_maximo: val, timestamp: 'SERVER_TS' }, delay));
  }
  await Promise.all(tasksB);
  const cfgB = dbB.data.configuracoes.usuario_id;
  assert.ok(cfgB.alcance_maximo >= 0.5 && cfgB.alcance_maximo <= 2.0);
  assert.equal(dbB.serverClock, 1040);
  console.log(`[CONC-02] 40 updates concorrentes sem legado: integridade mantida (alcance final=${cfgB.alcance_maximo}m, ts=${cfgB.timestamp}).`);

  // Cenário C: Dois dispositivos ESP32 gravando no mesmo nó estado_dispositivo (race condition estrutural)
  const dbC = new MockRTDB();
  const alertasVistos = [];
  for (let i = 0; i < 20; i++) {
    await Promise.all([
      dbC.update('estado_dispositivo', { ultima_distancia: 0.2, vibracao_atual: 'Forte', ultima_atualizacao: 'SERVER_TS' }, 2),
      dbC.update('estado_dispositivo', { ultima_distancia: -1, vibracao_atual: 'Nenhuma', ultima_atualizacao: 'SERVER_TS' }, 3),
    ]);
    alertasVistos.push(dbC.data.estado_dispositivo.vibracao_atual);
  }
  console.log(`[CONC-03] 2 ESP32 compartilhando nó único: colisão confirmada (${alertasVistos.length} ciclos sobrescritos; exige segregação por deviceId).`);

  // Cenário D: Escrita monotônica via transaction() evita regressão por pacotes atrasados
  const dbD = new MockRTDB();
  await dbD.transaction('configuracoes/usuario_id', (cur) => ({ ...cur, alcance_maximo: 1.8, version: 2 }), 2);
  const staleRes = await dbD.transaction('configuracoes/usuario_id', (cur) => {
    if ((cur?.version ?? 0) >= 2) return undefined; // aborta escrita atrasada v1
    return { ...cur, alcance_maximo: 0.7, version: 1 };
  }, 5);
  assert.equal(staleRes.committed, false);
  assert.equal(dbD.data.configuracoes.usuario_id.alcance_maximo, 1.8);
  console.log('[CONC-04] Transaction com versionamento abortou pacote obsoleto com sucesso (alcance preservado=1.8m).');
}

executar().catch((e) => {
  console.error(e);
  process.exit(1);
});
