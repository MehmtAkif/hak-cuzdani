describe("Haklarım ekranı", () => {
  it("ilk açılışta karşılama ekranı görünür, sonuç yoktur", () => {
    cy.visit("/");
    cy.contains("h1", "Belgeni bir kez kanıtla");
    cy.get("[data-cy=sonuc]").should("not.exist");
  });

  it("örnek hane: 5 uygun, 2 olası, 8 eksik/eski belge", () => {
    cy.ornekHane();
    cy.get("[data-cy=ozet-uygun]").should("have.text", "5");
    cy.get("[data-cy=ozet-olasi]").should("have.text", "2");
    cy.get("[data-cy=ozet-eksik-belge]").should("have.text", "8");
    cy.get("[data-cy=sonuc]").should("have.length", 7); // uygun olmayan gizli
  });

  it("her sonuç gerekçesini gösterir: kişi başı gelir ve eşik", () => {
    cy.ornekHane();
    cy.kart("gss-gelir-testi").within(() => {
      cy.get("[data-cy=sonuc-etiket]").should("have.text", "Uygun görünüyor");
      cy.contains("3.000,00 TL / eşik 11.010,00 TL");
      cy.contains("1.981,80 TL");
    });
    cy.kart("yasli-ayligi").should("contain", "Hasan Yılmaz").and("contain", "7.257,00 TL");
  });

  it("uygun olmayanlar istenirse gösterilir ve hangi şartın tutmadığı işaretlidir", () => {
    cy.ornekHane();
    cy.kart("engelli-ayligi").should("not.exist");
    cy.get("[data-cy=degil-goster]").check();
    cy.kart("engelli-ayligi")
      .should("have.attr", "data-sonuc", "degil")
      .find(".k-false")
      .should("contain", "18 yaşını doldurmuş");
  });

  it("kurum takdirindeki programlar 'olası' olarak ayrılır", () => {
    cy.ornekHane();
    cy.kart("sydv-periyodik").should("have.attr", "data-sonuc", "olasi").and("contain", "mütevelli heyetince");
    cy.kart("ornek-belediye").should("contain", "kurgusal örnek");
  });
});
