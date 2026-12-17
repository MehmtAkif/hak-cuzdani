// Sıfırdan bir haneyi formlarla kuran kullanıcı yolculuğu.
const kisiEkle = ({ ad, yakinlik, yas, guvence, gelir }) => {
  cy.get("[data-cy=uye-ekle]").click();
  cy.get("[data-cy=uye-formu]").within(() => {
    cy.get("[data-cy=f-ad]").type(ad);
    if (yakinlik) cy.get("[data-cy=f-yakinlik]").select(yakinlik);
    cy.get("[data-cy=f-yas]").type(String(yas));
    cy.get("[data-cy=f-guvence]").select(guvence);
    cy.get("[data-cy=f-gelir]").type(String(gelir));
    cy.get("[data-cy=f-kaydet]").click();
  });
};

describe("Hanem: sıfırdan profil", () => {
  it("kişi ekledikçe haklar ve hane hesabı canlı güncellenir", () => {
    cy.visit("/");
    cy.get("[data-cy=baslat]").click();
    cy.get("[data-cy=il]").type("Samsun").blur();

    kisiEkle({ ad: "Zeynep Kaya", yas: 38, guvence: "yok", gelir: 8000 });
    cy.get("[data-cy=uye]").should("have.length", 1);
    cy.get("[data-cy=kisi-basi]").should("have.text", "8.000,00 TL");

    kisiEkle({ ad: "Mehmet Kaya", yakinlik: "baba", yas: 72, guvence: "yok", gelir: 0 });
    cy.get("[data-cy=kisi-basi]").should("have.text", "4.000,00 TL");

    cy.get("[data-cy=sekme-haklar]").click();
    cy.kart("yasli-ayligi").should("have.attr", "data-sonuc", "uygun").and("contain", "Mehmet Kaya");
    cy.kart("gss-gelir-testi").should("have.attr", "data-sonuc", "uygun");
  });

  it("gelir değişince hak kaybı anında görünür (eşik üstü → uygun değil)", () => {
    cy.visit("/");
    cy.get("[data-cy=baslat]").click();
    kisiEkle({ ad: "Zeynep Kaya", yas: 38, guvence: "calisan", gelir: 30000 });
    kisiEkle({ ad: "Mehmet Kaya", yakinlik: "baba", yas: 72, guvence: "yok", gelir: 0 });
    cy.get("[data-cy=sekme-haklar]").click();
    cy.kart("yasli-ayligi").should("not.exist");
    cy.get("[data-cy=degil-goster]").check();
    cy.kart("yasli-ayligi").find(".k-false").should("contain", "15.000,00 TL / eşik 9.358,50 TL");
  });

  it("veriler sayfa yenilenince kalır (localStorage)", () => {
    cy.visit("/#hane");
    kisiEkle({ ad: "Kalıcı Kişi", yas: 30, guvence: "yok", gelir: 1000 });
    cy.reload();
    cy.get("[data-cy=uye]").should("contain", "Kalıcı Kişi");
  });

  it("kullanıcı girdisi HTML olarak çalıştırılmaz (XSS)", () => {
    const kotu = '<img src=x onerror="window.__xss=1">';
    cy.visit("/#hane");
    kisiEkle({ ad: kotu, yas: 30, guvence: "yok", gelir: 1000 });
    cy.get("[data-cy=uye]").should("contain.text", kotu).find("img").should("not.exist");
    cy.window().its("__xss").should("be.undefined");
  });
});
