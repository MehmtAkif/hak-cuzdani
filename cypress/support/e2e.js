// Her testten önce IndexedDB'deki belge dosyalarını da temizle (localStorage'ı Cypress zaten temizler).
beforeEach(() => {
  cy.window().then(
    (win) =>
      new Promise((coz) => {
        const istek = win.indexedDB.deleteDatabase("hak-cuzdani-dosyalar");
        istek.onsuccess = istek.onerror = istek.onblocked = () => coz();
      }),
  );
});

Cypress.Commands.add("ornekHane", () => {
  cy.visit("/");
  cy.get("[data-cy=ornek-yukle]").click();
  cy.get("[data-cy=ozet]").should("be.visible");
});

Cypress.Commands.add("kart", (programId) => cy.get(`[data-cy=sonuc][data-program=${programId}]`));
