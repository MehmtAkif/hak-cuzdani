const { defineConfig } = require("cypress");

module.exports = defineConfig({
  e2e: {
    baseUrl: "http://localhost:8091",
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: "cypress/support/e2e.js",
    viewportWidth: 390, // telefon genişliği: kullanıcıların çoğu başvuruyu telefondan yapar
    viewportHeight: 844,
    video: false,
    screenshotOnRunFailure: true,
    downloadsFolder: "cypress/downloads",
  },
});
