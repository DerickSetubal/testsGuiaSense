const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'https://guiasense.github.io/GuiaSense',
    viewportWidth: 1280,
    viewportHeight: 820,
    video: false,
    screenshotOnRunFailure: true,
    specPattern: 'AUTOMATION/cypress/e2e/**/*.cy.js',
    supportFile: false,
  },
});
