# Relatório de Testes Beta (Usabilidade, Acessibilidade e Jornadas E2E) — GuiaSense

**Data da Análise:** 30/11/2026  
**Escopo:** Jornadas por persona, acessibilidade assistiva (TalkBack / `aria-live` / rótulos), responsividade mobile (390 px), mensagens de erro e análise de lacunas funcionais.

---

## 1. Cobertura e Status por Tipo de Execução

| Área | Artefato no Repositório | Status neste Ambiente |
|---|---|---|
| Suíte E2E Web (Cypress) | `AUTOMATION/cypress/e2e/guiasense_painel.cy.js` | **Escrita e pronta para execução** (Cypress não instalado localmente para evitar downloads pesados; runner CDP existente no Repo 1 documentado em `GuiaSense/docs/TESTES.md`) |
| Casos de Teste de Personas & E2E | `TEST_CASES/beta/TC_BETA_01_personas_e_jornadas_e2e.md` | **Documentados (`BET-01-01` a `BET-01-06`)** |
| Acessibilidade Assistiva | `TEST_CASES/beta/TC_BETA_02_acessibilidade_assistiva.md` | **Revisão estática concluída** (`index.html`, `styles.css`, `MainActivity.kt`, `AcessibilidadeTest.kt`) |
| Compatibilidade e Recuperação | `TEST_CASES/beta/TC_BETA_03_compatibilidade_mensagens_recuperacao.md` | **Revisão estática concluída** |

---

## 2. Achados de Beta e Usabilidade

1. **Evolução Web (`GuiaSense` vs. `GuiaSense_N.Ediney`):**
   - `GuiaSense/index.html` corrigiu rótulos `<label for="sim_distance">` e `<label for="seekbar_alcance">`, adicionou `role="status"`, `aria-live="polite"`, `aria-live="assertive"` e `:focus-visible`, além de explicitar `(simulado)` quando o óculos está offline.
   - `GuiaSense_N.Ediney/index.html` carece de todos esses atributos assistivos e exibe controles sem rótulo associado.
2. **Achado de Contraste WCAG (`styles.css:5`):**
   - A cor `--muted: #888` sobre cards brancos (`#FFFFFF`) tem contraste ~3,54:1, abaixo do mínimo 4,5:1 (WCAG 2.1 AA) para textos de apoio. Recomenda-se alterar para `#595959` (7,0:1).
3. **Limitação Cross-Browser (`navigator.vibrate`):**
   - `script.js:81` usa `navigator.vibrate`, suportado no Chrome/Android, mas ignorado silenciosamente em Safari/iOS (sem erro).
4. **Lacuna Funcional (Escopo v1.0 vs. Multi-usuário):**
   - O sistema atual possui apenas **autenticação anônima automática**, não possuindo telas de cadastro nominal, login/logout, recuperação de senha ou gestão de perfil. Esses fluxos estão mapeados em `BET-01-06` como requisitos para a v2.0.
5. **Testes Manuais Pendentes:**
   - Teste assistido com leitor de tela **TalkBack** em dispositivo físico, pareamento Bluetooth com **Galaxy Watch / Wear OS**, e execução de `./gradlew connectedDebugAndroidTest` em emulador Android.
