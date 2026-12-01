# Especificação de Testes das Security Rules (Firebase Emulator Suite)

Estes cenários são executados automaticamente contra o modelo de regras em `AUTOMATION/jest/rtdb_rules_simulator.test.js` e preparados para execução no Firebase Emulator Suite (`AUTOMATION/firebase_emulator/`):

| ID | Ator (`auth`) | Operação | Caminho | Payload | Resultado Esperado |
|---|---|---|---|---|---|
| `FBR-01` | Não autenticado (`null`) | `read` | `/dispositivos/oculos_01/estado_dispositivo` | — | **NEGADO** (`PERMISSION_DENIED`) |
| `FBR-02` | Não autenticado (`null`) | `write` | `/dispositivos/oculos_01/configuracoes` | `{ alcance_maximo: 1.5, timestamp: now }` | **NEGADO** (`PERMISSION_DENIED`) |
| `FBR-03` | Usuário anônimo atacante (`uid_invasor`) | `read` | `/dispositivos/oculos_01/estado_dispositivo` | — | **NEGADO** (não é `owner_uid` nem está em `leitores`) |
| `FBR-04` | Usuário anônimo atacante (`uid_invasor`) | `write` | `/dispositivos/oculos_01/configuracoes` | `{ alcance_maximo: 0.5, timestamp: now }` | **NEGADO** (`PERMISSION_DENIED`) |
| `FBR-05` | Proprietário (`owner_uid = uid_dono`) | `update` | `/dispositivos/oculos_01/configuracoes` | `{ alcance_maximo: 1.5, timestamp: now }` | **PERMITIDO** |
| `FBR-06` | Proprietário (`uid_dono`) | `update` | `/dispositivos/oculos_01/configuracoes` | `{ alcance_maximo: 3.5, timestamp: now }` | **NEGADO** (fora da faixa `0.5..2.0`) |
| `FBR-07` | Proprietário (`uid_dono`) | `set` | `/credenciais_wifi` | `{ ssid: "x", password: "y" }` | **NEGADO** (nó proibido na raiz) |
| `FBR-08` | Dispositivo (`token.device_id = oculos_01`) | `update` | `/dispositivos/oculos_01/estado_dispositivo` | `{ ultima_distancia: 0.35, vibracao_atual: "Forte", alcance_maximo: 1.0, conectado: true, ultima_atualizacao: now }` | **PERMITIDO** |
| `FBR-09` | Dispositivo (`oculos_01`) | `update` | `/dispositivos/oculos_01/estado_dispositivo` | `{ ultima_atualizacao: now + 60000 }` | **NEGADO** (timestamp futuro rejeitado por `<= now`) |
| `FBR-10` | Leitor autorizado (`leitores[uid_familiar] = true`) | `read` | `/dispositivos/oculos_01/estado_dispositivo` | — | **PERMITIDO** (somente leitura) |
| `FBR-11` | Leitor autorizado (`uid_familiar`) | `write` | `/dispositivos/oculos_01/configuracoes` | `{ alcance_maximo: 1.0, timestamp: now }` | **NEGADO** (leitor não altera alcance) |
