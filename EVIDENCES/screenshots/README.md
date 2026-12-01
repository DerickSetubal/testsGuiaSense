# Evidências Visuais (Screenshots)

Esta pasta destina-se ao armazenamento das capturas de tela geradas durante a execução E2E do painel web e testes instrumentados do Android.

## Como gerar os screenshots automatizados localmente

1. **Via Cypress (Painel Web):**
   ```bash
   npx cypress run --config-file AUTOMATION/cypress/cypress.config.js
   ```
   Em caso de falha ou captura explícita (`cy.screenshot()`), as imagens são salvas em `AUTOMATION/cypress/screenshots/` e podem ser arquivadas aqui.

2. **Via Chrome CDP (Runner original do repositório `GuiaSense`):**
   ```bash
   "C:/Program Files/Google/Chrome/Application/chrome.exe" --remote-debugging-port=9333 --user-data-dir=%TEMP%/chrome-teste
   node tests/e2e/teste-site.mjs corrigido
   ```
   As capturas de cada um dos 10–11 passos (`publicado_01.png` .. `corrigido_10.png`) são gravadas em `tests/e2e/saida/` no repositório principal.

3. **Via Android Emulator (Espresso / Accessibility Test Framework):**
   Executar `./gradlew connectedDebugAndroidTest` no diretório `GuiaSense.app` e exportar os relatórios HTML/screenshots de `app/build/reports/androidTests/connected/`.
