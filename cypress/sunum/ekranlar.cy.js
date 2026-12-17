// README'deki ekran görüntülerini üretir: npm run ekranlar  → docs/ekranlar/*.png
const cek = (ad) => cy.screenshot(ad, { capture: "viewport", overwrite: true });

describe("Sunum ekranları", () => {
  it("telefon akışı", () => {
    cy.visit("/");
    cek("1-karsilama");
    cy.get("[data-cy=ornek-yukle]").click();
    cy.get("#bildirim").should("not.have.class", "gorunur");
    cek("2-haklarim");
    cy.kart("yasli-ayligi").scrollIntoView({ offset: { top: -70 } });
    cek("3-gerekce-ve-belgeler");
    cy.kart("yasli-ayligi").find("[data-cy=basvuru-dosyasi]").click();
    cy.get("dialog .dosya-onizleme").scrollTo("bottom");
    cek("4-basvuru-dosyasi");
    cy.get("dialog [data-eylem=kapat]").click();
    cy.get("[data-cy=sekme-hane]").click();
    cy.get("[data-cy=hane-hesap]").scrollIntoView({ offset: { top: -70 } });
    cek("5-hane-hesabi");
    cy.get("[data-cy=sekme-cuzdan]").click();
    cek("6-belge-cuzdani");
    cy.get("[data-cy=sekme-takvim]").click();
    cek("7-takvim");
  });
});
