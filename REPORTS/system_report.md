# Relatório de Testes de Sistemas — GuiaSense

**Data da Análise:** 30/11/2026  
**Escopo:** Integração completa ESP32-C3 ↔ Firebase RTDB/Auth ↔ App Android ↔ Smartwatch ↔ Painel Web, desempenho/latência, recuperação de desastre e pipeline CI/CD.

---

## 1. Validação Sistêmica Realizada

| Componente / Contrato | Verificação Executada | Resultado |
|---|---|---|
| Contrato de caminhos RTDB (`estado_dispositivo` e `configuracoes/usuario_id`) | `ALPHA-05` (`npm test`) | **Aprovado** — `GuiaSense/script.js` usa `update()`, `GuiaSense/MainActivity.kt` usa `updateChildren()`, e `GuiaSense.ino` usa `updateNodeSilent` + `getFloat`. |
| Conflito sistêmico com Repo 2 (`GuiaSense_N.Ediney`) | `CONC-01` (`npm run test:concurrency`) + análise estática | **Risco Crítico Confirmado** — `GuiaSense_N.Ediney/script.js` executa `.ref('configuracoes').set(...)`, destruindo `configuracoes/usuario_id` no banco compartilhado. |
| Config do Firebase Emulator Suite | `AUTOMATION/firebase_emulator/firebase.json` + `seed_rtdb.json` | **Provisionado** para Auth (9099), RTDB (9000), Firestore (8080), Storage (9199) e UI (4000). *(Firebase CLI não instalado neste host).* |
| Pipeline CI/CD | `AUTOMATION/ci_cd/github_actions.yml` | **Criado e alinhado** aos scripts `npm test`, `npm run test:extreme`, `npm run test:cpp` e `npm run scan:sast`. |

---

## 2. Desempenho, Latência e Recuperação Offline

- **Tráfego em Regime Estável (simulado por `load_stress_sim.mjs`):** 59 updates/minuto de 123 bytes (~7,09 KB/min).
- **Tráfego sob Oscilação Contínua 30 Hz (pior caso):** o throttle `INTERVALO_MIN_ENVIO_MS = 150 ms` reduz de 1819 leituras/min para **363 envios/min (redução de 80,0%)**, totalizando ~20,44 MB em 8h contínuas de pior caso (compatível com o plano Firebase Spark de 10 GB/mês).
- **Expiração Offline:** validado via `network_failure_sim.mjs` que o limite de `5000 ms` com `.info/serverTimeOffset` interrompe alertas obsoletos e previne notificações falsas no relógio.
- **Pendências Manuais de Sistema:** compilação real no PlatformIO (`pio run -e esp32c3` e `wokwi`), `./gradlew assembleDebug` e teste integrado em bancada física (ESP32-C3 + VL53L0X + Galaxy Watch).
