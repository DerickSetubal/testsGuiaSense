# testsGuiaSense — Repositório de Qualidade, Testes e Segurança do Ecossistema GuiaSense

Repositório dedicado exclusivamente a **QA, Testes (Alfa, Beta, Sistemas e Extremos), Auditoria Firebase e Análise de Segurança** para o ecossistema **GuiaSense (Óculos Sensorial)**, originado da análise conjunta de dois repositórios:

- **Repositório Principal:** [GuiaSense/GuiaSense](https://github.com/GuiaSense/GuiaSense.git)
- **Repositório Legado / Pessoal:** [EdineySantos/GuiaSense_N.Ediney](https://github.com/EdineySantos/GuiaSense_N.Ediney.git)

> **Princípio de Isolamento:** Nenhum código de produção foi alterado; todo o plano de testes, automações, regras endurecidas do Firebase, varreduras SAST, evidências e propostas de remediação residem neste repositório.

---

## Estrutura do Repositório

```text
testsGuiaSense/
├── README.md
├── package.json
├── TEST_PLAN.md                         # Plano mestre de testes, riscos e estratégia
├── TEST_CASES/
│   ├── alpha/                           # Regras de negócio, firmware, Android, web
│   ├── beta/                            # Personas E2E, acessibilidade, compatibilidade
│   └── system/                          # Integração, latência/offline, build/deploy
├── EXTREME_TESTS/
│   ├── boundary/                        # Limites numéricos, NaN, Infinity, strings extremas
│   ├── concurrency/                     # Corrida entre Web, Android, Legado e ESP32
│   ├── load_stress/                     # Rajada 30 Hz, throttle 150 ms e cota RTDB
│   ├── network_failure/                 # Offline > 5s, clock skew e anti-flood
│   └── security_injection/              # XSS sinks, prototype lookup, validação SSID, CSP/SRI
├── FIREBASE/
│   ├── security_rules/
│   │   ├── realtime.rules               # Regras RTDB endurecidas (segregação por deviceId)
│   │   ├── firestore.rules              # Deny-all preventivo + modelo v2
│   │   └── storage.rules                # Deny-all preventivo + modelo v2
│   ├── validation_rules/                # Especificação de contrato e matriz FBR-01..11
│   └── audit_report.md                  # Auditoria completa Firebase
├── VULNERABILITIES/
│   ├── sast_scanner.py                  # Scanner SAST automatizado para os 2 repositórios
│   ├── scan_report.md                   # Catálogo de vulnerabilidades (Crítica..Baixa)
│   └── remediation_proposals/           # Patches completos prontos para aplicação
├── AUTOMATION/
│   ├── jest/                            # Testes automatizados cross-layer e regras RTDB
│   ├── cpp/                             # Suíte C++17 Alfa + Extremos para alerta.h
│   ├── cypress/                         # Suíte E2E e acessibilidade Web (Cypress)
│   ├── firebase_emulator/               # Configuração Firebase Emulator Suite + seed
│   └── ci_cd/github_actions.yml         # Pipeline CI/CD contínuo
├── REPORTS/
│   ├── alpha_report.md
│   ├── beta_report.md
│   ├── system_report.md
│   ├── extreme_report.md
│   └── security_report.md
└── EVIDENCES/
    ├── screenshots/
    └── logs/                            # Logs reais das execuções locais
```

---

## Como Executar as Suítes Automatizadas

Defina `GUIASENSE_REPO` e `GUIASENSE_LEGACY_REPO` apontando para os clones locais dos dois repositórios (se estiverem na pasta irmã `../GuiaSense` e `../GuiaSense_N.Ediney`, são detectados automaticamente):

```bash
# 1. Testes unitários cross-layer + simulador de Security Rules RTDB
npm test

# 2. Suíte completa de Testes Extremos (Boundary, Concorrência, Carga, Rede, Validação)
npm run test:extreme

# 3. Compilação e execução dos testes C++ nativos do firmware (requer g++)
npm run test:cpp

# 4. Varredura SAST nos dois repositórios originais (requer Python 3)
npm run scan:sast
```

Para executar a suíte Cypress ou o Firebase Emulator Suite em ambiente com essas ferramentas instaladas:

```bash
# Cypress E2E (painel web)
npx cypress run --config-file AUTOMATION/cypress/cypress.config.js

# Firebase Emulator Suite
firebase emulators:start --config AUTOMATION/firebase_emulator/firebase.json --import AUTOMATION/firebase_emulator/seed_rtdb.json
```

---

## Checklist de Conclusão

### O que foi analisado e testado
- [x] Análise completa dos dois repositórios (`GuiaSense` e `GuiaSense_N.Ediney`) e mapeamento de divergências.
- [x] Plano de testes e casos detalhados para **Alfa**, **Beta**, **Sistemas** e **Testes ao Extremo**.
- [x] Execução automatizada de **10 testes unitários/regras** (`npm test`), **5 suítes extremas** (`npm run test:extreme`), **suíte C++17 do firmware** (`npm run test:cpp`) e **varredura SAST Python** (`npm run scan:sast`), com logs salvos em `EVIDENCES/logs/`.
- [x] Auditoria completa do Firebase e geração de regras endurecidas (`realtime.rules`, `firestore.rules`, `storage.rules`).
- [x] Identificação de novos defeitos reais ainda não listados em `FALHAS-CORRIGIDAS.md`:
  - `GuiaSense/alerta.js`: `intensidade(NaN, 1)` retorna `NaN`; `estaOnline(..., 0)` ignora `limiteMs = 0`; `estaOnline` aceita timestamps futuros; `rotulo('__proto__')` vaza propriedades de `Object.prototype`; precisão IEEE-754 em `1.5 * 0.4`.
  - `GuiaSense/MonitorService.kt`: não retenta `signInAnonymously()` caso o serviço inicie offline.
  - `GuiaSense/database.rules.json`: `auth != null` global com Auth Anônima permite IDOR/sobrescrita externa; `ultima_atualizacao` aceita timestamp futuro.
  - `GuiaSense/GuiaSense.ino`: SoftAP aberto sem senha/CSRF e sem filtro de caracteres de controle no SSID.
  - `GuiaSense_N.Ediney/sketch.ino`: erro de sintaxe (chave `}` ausente em `setup()`), senha Wi-Fi pessoal hardcoded e `credenciais_wifi` em texto puro no `script.js`.

### O que requer atenção e ação humana (Manual)
- [ ] **Console Firebase (`guiasense`):** apagar o nó `/credenciais_wifi`, publicar regras endurecidas (`FIREBASE/security_rules/realtime.rules` ou hotfix + `firestore.rules` + `storage.rules`), e restringir API keys no GCP.
- [ ] **GitHub (`EdineySantos/GuiaSense_N.Ediney`):** desativar o GitHub Pages antigo, rotacionar a senha do hotspot exposta em `sketch.ino` e limpar/arquivar o repositório legado.
- [ ] **Aplicar Remediações nos Repositórios de Produção:** aplicar os patches propostos em `VULNERABILITIES/remediation_proposals/01..05` no `GuiaSense`.
- [ ] **Execução em Hardware e Dispositivos Físicos:** rodar `./gradlew connectedDebugAndroidTest` (Android), `pio run -e esp32c3` + teste de bancada com VL53L0X e Galaxy Watch pareado com TalkBack ativo.
