# Plano Mestre de Testes, Qualidade e Segurança — GuiaSense

## 1. Visão Geral do Ecossistema Analisado

O sistema **GuiaSense (Óculos Sensorial)** é uma solução de tecnologia assistiva para pessoas com deficiência visual composta por 4 camadas integradas:

1. **Firmware Embarcado (ESP32-C3 Super Mini + sensor laser VL53L0X)** — lê distâncias via I2C (~30 Hz), classifica o nível de risco e publica o estado no Firebase Realtime Database.
2. **Backend / Canal em Tempo Real (Firebase Realtime Database + Firebase Authentication Anônima)** — sincroniza `estado_dispositivo` (telemetria do óculos) e `configuracoes/usuario_id` (alcance máximo configurado). *(Firestore, Storage e Cloud Functions não são utilizados na arquitetura atual, mas devem estar bloqueados preventivamente).*
3. **App Android (Kotlin / Material 3 / Foreground Service `MonitorService`)** — escuta o RTDB em primeiro plano/segundo plano, gera notificações com padrões táteis distintos espelhadas para smartwatch (Galaxy Watch / Wear OS) e permite configurar o alcance.
4. **Painel Web (HTML/CSS/JS + Firebase JS SDK v8)** — permite acompanhamento ao vivo por familiares/demonstração e ajuste remoto do alcance máximo.

### Repositórios Originais Auditados

| Repositório | Papel no Ecossistema | Situação Encontrada |
|---|---|---|
| `https://github.com/GuiaSense/GuiaSense.git` | Repositório principal/evoluído (firmware PlatformIO/Arduino, app Android completo, painel web corrigido, `database.rules.json`, testes unitários e E2E CDP) | Contém correções das falhas #1–#27 documentadas em `docs/FALHAS-CORRIGIDAS.md`, porém ainda apresenta riscos de segregação multiusuário no Firebase (`auth != null` global), portal Wi-Fi AP aberto, ausência de CSP/SRI na web, `allowBackup="true"` no Android e bugs de borda (`intensidade(NaN)`, `limiteMs = 0`, falha permanente de auth offline no `MonitorService`). |
| `https://github.com/EdineySantos/GuiaSense_N.Ediney.git` | Repositório legado/pessoal divergente (8 arquivos na raiz: `sketch.ino`, `MainActivity.kt`, `FrontApp.txt`, `index.html`, `script.js`, `styles.css`, `README.md`, `.gitignore`) | Contém falhas graves: hardcode de senha Wi-Fi pessoal em `sketch.ino`, erro de sintaxe que impede compilação de `sketch.ino` (chave `}` ausente em `setup()`), gravação de `credenciais_wifi` em texto puro no RTDB via `script.js`, `set()` destrutivo em `configuracoes`, regras de alerta divergentes (50%/75% vs 60%/80% vs 40%/70%), ausência de timestamp de heartbeat e barra de intensidade invertida. |

---

## 2. Objetivos e Critérios de Aceitação

| Nível | Objetivo | Critério de Saída / Cobertura |
|---|---|---|
| **Alfa (Alpha)** | Validar funções puras de classificação, conversão de sensor, limites de alcance, lógica de offline/online e componentes isolados (Firmware, Android, Web). | 100% de concordância da regra `40% / 70% / 100%` entre `alerta.h`, `AlertaVibracao.kt` e `alerta.js`; cobertura ≥ 80% nos módulos críticos de negócio. |
| **Beta (Beta)** | Validar jornadas reais por persona (usuário cego/baixa visão com TalkBack + smartwatch, familiar/cuidador no painel web, visitante/admin), acessibilidade WCAG/ATF, responsividade e mensagens amigáveis. | 0 falhas de acessibilidade no Accessibility Test Framework (Android) e 0 inputs sem rótulo / regiões sem `aria-live` (Web); 0 overflow horizontal em 390 px. |
| **Sistemas (System)** | Validar integração ponta-a-ponta Hardware/Wokwi ↔ Firebase RTDB ↔ Android `MonitorService` ↔ Web, latência (< 1 s), expiração offline (> 5 s), build e deploy de homologação. | Todas as gravações usando caminho contratual `configuracoes/usuario_id` via `update()`, timestamp de servidor `{".sv":"timestamp"}`, builds `esp32c3`, `wokwi`, `native` e `assembleDebug` sem erros. |
| **Extremo (Extreme)** | Submeter regras, parsers, concorrência, rede e validação de entrada a limites máximos/mínimos, `NaN`/`Infinity`, flood de gravações, offline prolongado e tentativas de abuso de esquema/IDOR. | Nenhum crash (`NaN%`, `DatabaseException`, divisão por zero, trava infinita), bloqueio de gravações fora do contrato nas Security Rules e degradação graciosa sob queda de rede. |
| **Segurança & Firebase** | Mapear vulnerabilidades SAST/DAST conceituais, auditar `database.rules.json`, eliminar credenciais expostas e aplicar princípio do mínimo privilégio. | 0 segredos/senhas em texto puro, regras `firestore.rules` e `storage.rules` em *deny-all*, `realtime.rules` com isolamento por `$uid` e validação estrita de tipos/faixas/timestamps. |

---

## 3. Perfis de Acesso, Personas e Matriz de Risco

### Personas

1. **Usuário Principal (Pessoa com Deficiência Visual):** Opera o óculos ESP32-C3 e o app Android via TalkBack + notificações vibratórias no smartwatch. Precisa de feedback imediato, mensagens claras em português sem entidades HTML (`&lt;`), e zero falsos alertas quando o óculos desliga.
2. **Familiar / Cuidador:** Acompanha o painel web para monitorar status ao vivo e ajustar o alcance (0,50 m a 2,00 m) sem sobrescrever configurações existentes.
3. **Dispositivo IoT (ESP32-C3):** Autentica no Firebase, publica `estado_dispositivo` a cada mudança de nível (mín. 150 ms) ou heartbeat (1 s) e lê `configuracoes/usuario_id/alcance_maximo` a cada 2 s.
4. **Atacante / Usuário Anônimo Externo (Ameaça):** Obtém `apiKey` e `databaseURL` públicos no HTML/APK, autentica via `signInAnonymously()` e tenta ler/sobrescrever `estado_dispositivo`, forjar timestamps ou injetar nós arbitrários (`credenciais_wifi`).

### Riscos Prioritários (Classificação)

| ID | Risco | Severidade | Mitigação Planejada |
|---|---|---|---|
| R1 | Autenticação anônima global (`auth != null`) permite que qualquer usuário na internet leia/altere o único nó compartilhado (`estado_dispositivo` e `configuracoes/usuario_id`). | **Crítica** | Segregar dados por `dispositivos/$deviceId` + vínculo de proprietário (`auth.uid`) e Custom Claims / roles (`device` vs `viewer`), além de restringir chaves no GCP. |
| R2 | Código legado (`GuiaSense_N.Ediney`) com senha Wi-Fi hardcoded em `sketch.ino` e gravação de `credenciais_wifi` em texto puro no mesmo projeto Firebase. | **Crítica** | Desativar deploy legado, remover nó `credenciais_wifi` no console, rotacionar senha do hotspot e aplicar `database.rules.json` bloqueando nós desconhecidos (`$outro: false`). |
| R3 | Portal cativo `GuiaSense-Setup` em Wi-Fi AP aberto (`HTTP` sem senha nem CSRF token). | **Alta** | Exigir senha WPA2 no SoftAP (derivada do MAC/PIN impresso no óculos), token CSRF por sessão e timeout curto. |
| R4 | Ausência de CSP e Subresource Integrity (SRI) na web + `allowBackup="true"` no Android. | **Média** | Adicionar `<meta http-equiv="Content-Security-Policy">`, hashes SRI nos scripts `gstatic.com` (ou migrar para SDK v10/v11 modular com bundle), e `allowBackup="false"` no Android. |
| R5 | Falhas de resiliência e borda: `MonitorService` não retenta `signInAnonymously()` após falha offline; `intensidade(NaN)` retorna `NaN` na web; `estaOnline(..., 0)` ignora `limiteMs=0`. | **Média** | Implementar retry com backoff exponencial no `MonitorService`, checar `isFinite(distanciaM)` em `alerta.js` e usar `limiteMs ?? LIMITE_OFFLINE_MS`. |

---

## 4. Estratégia de Execução: Automatizado vs. Manual

| Categoria | Execução Automatizada (neste repositório) | Execução Manual / Hardware Real |
|---|---|---|
| Lógica de alerta cross-layer (JS/C++/especificação Kotlin) | Jest (`AUTOMATION/jest/`), C++ `g++` (`AUTOMATION/cpp/test_alerta_extremo.cpp`) | Execução de `./gradlew testDebugUnitTest` com Android SDK instalado |
| Testes Extremos (Limites, Concorrência, Carga, Rede, Validação) | Scripts Node em `EXTREME_TESTS/*/` executáveis via `npm run test:extreme` | Stress real no ESP32-C3 físico + Wokwi e medição de consumo de bateria |
| Varredura SAST de segredos e antipadrões nos 2 repos | `python VULNERABILITIES/sast_scanner.py` | Revisão manual do histórico Git (`git log -p`) e console Firebase/GCP |
| Regras de Segurança Firebase | Simulador lógico em `AUTOMATION/jest/rtdb_rules_simulator.test.js` + suíte para Firebase Emulator (`AUTOMATION/firebase_emulator/`) | Publicação e validação final no Console Firebase de produção/homologação |
| E2E Web & Acessibilidade | Cypress (`AUTOMATION/cypress/`) + referência ao runner CDP de `GuiaSense` | Teste manual com leitor de tela TalkBack (Android) + NVDA/VoiceOver (Web) + Galaxy Watch pareado |

---

## 5. Cronograma Lógico de Execução (Fases)

1. **Fase 1 — Alfa:** Testes unitários e de contrato entre firmware (`alerta.h`), Android (`AlertaVibracao.kt`, `EstadoOculos.kt`) e web (`alerta.js`).
2. **Fase 2 — Segurança & Auditoria Firebase:** Varredura SAST nos dois repositórios, revisão de `database.rules.json` e criação das regras defensivas (`realtime.rules`, `firestore.rules`, `storage.rules`).
3. **Fase 3 — Testes Extremos:** Execução dos scripts de Boundary, Concorrência, Carga/Estresse, Falha de Rede e Validação/Injeção.
4. **Fase 4 — Beta & Sistemas:** Validação dos fluxos E2E por persona, acessibilidade, compatibilidade e pipeline de CI/CD.
5. **Fase 5 — Relatórios & Remediação:** Consolidação de evidências em `EVIDENCES/logs/` e entrega dos relatórios em `REPORTS/`.
