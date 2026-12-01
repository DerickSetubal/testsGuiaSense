# Relatório de Testes Alfa (Alpha) — GuiaSense

**Data da Execução:** 30/11/2026  
**Escopo:** Validação unitária, regras de negócio (`40% / 70% / 100%`), contrato entre camadas (`alerta.h`, `AlertaVibracao.kt`, `alerta.js`) e regressão contra o repositório legado (`GuiaSense_N.Ediney`).

---

## 1. Resumo de Execução

| Suíte | Comando | Resultado Observado | Log de Evidência |
|---|---|---|---|
| Testes Unitários JS + Contrato Cross-Layer + Simulador Rules | `npm test` (`node --test AUTOMATION/jest/*.test.js`) | **10/10 passaram** (`ALPHA-01..05` e `FBR-00..11`) | [unit_and_rules_test.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/unit_and_rules_test.log) |
| Testes Nativos C++ (`firmware/GuiaSense/alerta.h`) | `npm run test:cpp` (`g++ -std=c++17 -Wall -Wextra -O2`) | **Passou (Exit 0)** — 0 warnings, todos os asserts Alfa e extremos aprovados | [cpp_firmware_test.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/cpp_firmware_test.log) |
| Testes Android JUnit (`AlertaVibracaoTest.kt`) | `./gradlew testDebugUnitTest` | **Não executado localmente** (Android SDK não configurado neste ambiente; código-fonte revisado estaticamente) | — |

---

## 2. Achados Técnicos nos Testes Alfa

1. **Paridade entre camadas (`GuiaSense`):**
   - `alerta.h`, `AlertaVibracao.kt` e `alerta.js` compartilham exatamente `FRACAO_FORTE = 0.40`, `FRACAO_MEDIA = 0.70`, `ALCANCE_MIN_M = 0.50`, `ALCANCE_MAX_M = 2.00`, `ALCANCE_PADRAO_M = 1.00`.
2. **Desvio de precisão IEEE-754 detectado em `ALPHA-02`:**
   - Para `alcance = 1.50` e `distancia = 0.60`, `1.5 * 0.4 === 0.6000000000000001` em ponto flutuante `binary64`. Logo `0.60 < 1.5 * 0.4` resulta em `'Forte'` em vez de `'Media'` (`0.61` retorna `'Media'`).
3. **Divergência confirmada no repositório legado (`GuiaSense_N.Ediney`):**
   - `GuiaSense_N.Ediney/script.js` e `MainActivity.kt` usavam faixas inconsistentes (`< 0.60 / < 0.80` para `1.00 m`; `< 0.40 / < 0.80` para `1.50 m`), enquanto `sketch.ino` usava `50% / 75%`.
   - `GuiaSense_N.Ediney/sketch.ino` possui desbalanceamento de chaves (`{` vs `}`): falta fechar `setup()` antes de `void loop()` (linha 149–150), impedindo compilação.
4. **Bugs residuais no App Android / Web identificados em revisão Alfa:**
   - `alerta.js:51` (`intensidade`) não checa `!isFinite(distanciaM)`.
   - `alerta.js:38` (`estaOnline`) falha quando `limiteMs === 0`.
   - `MonitorService.kt:141-146` não agenda nova tentativa quando `signInAnonymously()` falha por falta de internet na inicialização.
