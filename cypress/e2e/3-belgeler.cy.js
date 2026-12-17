describe("Belge cüzdanı", () => {
  it("eksik belge karttan tek tıkla eklenir ve eksik sayısı düşer", () => {
    cy.ornekHane();
    cy.get("[data-cy=ozet-eksik-belge]").should("have.text", "8");
    cy.kart("gss-gelir-testi").contains("li", "Tapu ve araç kaydı").find("[data-cy=eksik-belge-ekle]").click();
    cy.get("[data-cy=belge-formu]").within(() => {
      cy.get("[data-cy=f-tur]").should("have.value", "malVarligi"); // form doğru türle açılır
      cy.get("[data-cy=f-kisi]").should("have.value", ""); // hane belgesi
      cy.get("input[name=dosya]").selectFile(
        { contents: Cypress.Buffer.from("%PDF-1.4 ornek"), fileName: "tapu.pdf", mimeType: "application/pdf" },
      );
      cy.get("[data-cy=f-belge-kaydet]").click();
    });
    cy.get("[data-cy=ozet-eksik-belge]").should("have.text", "7");
    cy.kart("gss-gelir-testi").should("contain", "✓ Tapu ve araç kaydı dökümü");
  });

  it("eskimiş ikametgâh işaretlenir; yenisi girilince geçerli olur", () => {
    cy.ornekHane();
    cy.get("[data-cy=sekme-cuzdan]").click();
    cy.get("[data-cy=belge][data-tur=yerlesimYeri]").as("ikamet").find("[data-cy=belge-durum]").should("have.text", "Eskimiş");
    cy.get("@ikamet").contains("button", "Düzenle").click();
    const bugun = new Date().toISOString().slice(0, 10);
    cy.get("[data-cy=f-belge-tarihi]").clear().type(bugun);
    cy.get("[data-cy=f-belge-kaydet]").click();
    cy.get("[data-cy=belge][data-tur=yerlesimYeri] [data-cy=belge-durum]").should("have.text", "Geçerli");
  });

  it("kimliğin bitişi yaklaşınca 'yakında yenile' uyarısı çıkar", () => {
    cy.ornekHane();
    cy.get("[data-cy=sekme-cuzdan]").click();
    cy.get("[data-cy=belge][data-tur=kimlik] [data-cy=belge-durum]").should("have.text", "Yakında yenile");
  });
});
