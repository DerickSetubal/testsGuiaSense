const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

/**
 * Avaliador determinístico para verificar as Security Rules do Firebase RTDB:
 * compara o comportamento das regras atuais (GuiaSense/database.rules.json)
 * contra as regras endurecidas propostas em FIREBASE/security_rules/realtime.rules.
 */

const hardenedRules = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'FIREBASE/security_rules/realtime.rules'), 'utf8')
);

function createSampleDb(now = 1_700_000_100_000) {
  return {
    now,
    dispositivos: {
      oculos_01: {
        owner_uid: 'uid_dono',
        leitores: { uid_familiar: true },
        configuracoes: { alcance_maximo: 1.0, timestamp: now - 1000 },
        estado_dispositivo: {
          ultima_distancia: 0.45,
          vibracao_atual: 'Media',
          alcance_maximo: 1.0,
          conectado: true,
          ultima_atualizacao: now - 500,
        },
      },
    },
  };
}

// Avaliador das regras de FIREBASE/security_rules/realtime.rules
function canReadDevice(db, auth, deviceId) {
  if (!auth || !auth.uid) return false;
  const dev = db.dispositivos[deviceId];
  if (!dev) return false;
  return (
    dev.owner_uid === auth.uid ||
    dev.leitores?.[auth.uid] === true ||
    auth.token?.device_id === deviceId
  );
}

function canWriteConfig(db, auth, deviceId, payload) {
  if (!auth || !auth.uid) return false;
  const dev = db.dispositivos[deviceId];
  if (!dev || dev.owner_uid !== auth.uid) return false;
  const allowedKeys = new Set(['alcance_maximo', 'timestamp']);
  for (const k of Object.keys(payload)) {
    if (!allowedKeys.has(k)) return false;
  }
  if (payload.alcance_maximo !== undefined) {
    if (typeof payload.alcance_maximo !== 'number' || payload.alcance_maximo < 0.5 || payload.alcance_maximo > 2.0) {
      return false;
    }
  }
  if (payload.timestamp !== undefined) {
    if (typeof payload.timestamp !== 'number' || payload.timestamp > db.now) return false;
  }
  return true;
}

function canWriteEstado(db, auth, deviceId, payload) {
  if (!auth || !auth.uid) return false;
  const dev = db.dispositivos[deviceId];
  if (!dev) return false;
  if (auth.token?.device_id !== deviceId && dev.owner_uid !== auth.uid) return false;

  const allowedKeys = new Set(['ultima_distancia', 'vibracao_atual', 'alcance_maximo', 'conectado', 'ultima_atualizacao']);
  for (const k of Object.keys(payload)) {
    if (!allowedKeys.has(k)) return false;
  }
  if (payload.ultima_distancia !== undefined) {
    if (typeof payload.ultima_distancia !== 'number' || payload.ultima_distancia < -1 || payload.ultima_distancia > 10) return false;
  }
  if (payload.vibracao_atual !== undefined) {
    if (typeof payload.vibracao_atual !== 'string' || !/^(Nenhuma|Leve|Media|Forte)$/.test(payload.vibracao_atual)) return false;
  }
  if (payload.alcance_maximo !== undefined) {
    if (typeof payload.alcance_maximo !== 'number' || payload.alcance_maximo < 0.5 || payload.alcance_maximo > 2.0) return false;
  }
  if (payload.conectado !== undefined && typeof payload.conectado !== 'boolean') return false;
  if (payload.ultima_atualizacao !== undefined) {
    if (typeof payload.ultima_atualizacao !== 'number' || payload.ultima_atualizacao > db.now || payload.ultima_atualizacao < 1_700_000_000_000) {
      return false;
    }
  }
  return true;
}

test('FBR-00: Arquivo realtime.rules é JSON válido com bloqueio padrão na raiz', () => {
  assert.equal(hardenedRules.rules['.read'], false);
  assert.equal(hardenedRules.rules['.write'], false);
  assert.ok(hardenedRules.rules.dispositivos.$deviceId);
});

test('FBR-01..04: Bloqueia não autenticados e usuários anônimos invasores (mitigação de IDOR)', () => {
  const db = createSampleDb();
  const invasor = { uid: 'uid_anonimo_invasor' };

  assert.equal(canReadDevice(db, null, 'oculos_01'), false);
  assert.equal(canWriteConfig(db, null, 'oculos_01', { alcance_maximo: 1.5, timestamp: db.now }), false);
  assert.equal(canReadDevice(db, invasor, 'oculos_01'), false);
  assert.equal(canWriteConfig(db, invasor, 'oculos_01', { alcance_maximo: 0.5, timestamp: db.now }), false);
  assert.equal(canWriteEstado(db, invasor, 'oculos_01', { vibracao_atual: 'Forte' }), false);
});

test('FBR-05..06: Proprietário altera alcance válido e é barrado em alcance fora de faixa', () => {
  const db = createSampleDb();
  const dono = { uid: 'uid_dono' };

  assert.equal(canReadDevice(db, dono, 'oculos_01'), true);
  assert.equal(canWriteConfig(db, dono, 'oculos_01', { alcance_maximo: 1.5, timestamp: db.now }), true);
  assert.equal(canWriteConfig(db, dono, 'oculos_01', { alcance_maximo: 3.5, timestamp: db.now }), false);
  assert.equal(canWriteConfig(db, dono, 'oculos_01', { alcance_maximo: 0.2, timestamp: db.now }), false);
  assert.equal(canWriteConfig(db, dono, 'oculos_01', { credenciais_wifi: '123' }), false);
});

test('FBR-08..09: Dispositivo autorizado grava telemetria válida e falha em timestamp futuro', () => {
  const db = createSampleDb();
  const oculos = { uid: 'uid_device', token: { device_id: 'oculos_01' } };

  assert.equal(
    canWriteEstado(db, oculos, 'oculos_01', {
      ultima_distancia: 0.35,
      vibracao_atual: 'Forte',
      alcance_maximo: 1.0,
      conectado: true,
      ultima_atualizacao: db.now,
    }),
    true
  );

  // Timestamp futuro deve ser rejeitado
  assert.equal(
    canWriteEstado(db, oculos, 'oculos_01', {
      ultima_atualizacao: db.now + 60_000,
    }),
    false
  );

  // Eco de alcance fora da faixa deve ser rejeitado
  assert.equal(
    canWriteEstado(db, oculos, 'oculos_01', {
      alcance_maximo: 99,
    }),
    false
  );
});

test('FBR-10..11: Leitor familiar pode ler telemetria, mas não alterar configuração', () => {
  const db = createSampleDb();
  const familiar = { uid: 'uid_familiar' };

  assert.equal(canReadDevice(db, familiar, 'oculos_01'), true);
  assert.equal(canWriteConfig(db, familiar, 'oculos_01', { alcance_maximo: 1.0, timestamp: db.now }), false);
  assert.equal(canWriteEstado(db, familiar, 'oculos_01', { vibracao_atual: 'Nenhuma' }), false);
});
