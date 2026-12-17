describe("Başvuru dosyası, takvim ve gizlilik", () => {
  it("başvuru dosyası hak sahibi adına dilekçe ve belge listesi içerir, yazdırılabilir", () => {
    cy.ornekHane();
    cy.window().then((win) => cy.stub(win, "print").as("yazdir"));
    cy.kart("yasli-ayligi").find("[data-cy=basvuru-dosyasi]").click();
    cy.get("dialog [data-cy=dosya]").within(() => {
      cy.contains("h1", "65 yaş aylığı");
      cy.contains("Hak sahibi: Hasan Yılmaz");
      cy.contains("Babam Hasan Yılmaz adına");
      cy.get("[data-cy=muhatap]").should("have.text", "İLKADIM SOSYAL YARDIMLAŞMA VE DAYANIŞMA VAKFI BAŞKANLIĞINA");
      cy.contains("☑ Vukuatlı nüfus kayıt örneği");
      cy.contains("☐ Tapu ve araç kaydı dökümü");
      cy.contains("4 kişilik hanemizin aylık toplam geliri 12.000,00 TL");
    });
    cy.get("[data-cy=yazdir]").click();
    cy.get("@yazdir").should("have.been.calledOnce");
  });

  it("takvim .ics olarak indirilir ve geçerli bir takvim dosyasıdır", () => {
    cy.ornekHane();
    cy.get("[data-cy=sekme-takvim]").click();
    cy.get("[data-cy=olay]").should("have.length.greaterThan", 5);
    cy.get("[data-cy=ics]").click();
    cy.readFile("cypress/downloads/hak-cuzdani-takvim.ics").then((ics) => {
      expect(ics).to.match(/^BEGIN:VCALENDAR/);
      expect(ics).to.contain("SUMMARY:Yenile: T.C. kimlik kartı");
      expect(ics).to.contain("TRIGGER:-P3D");
    });
  });

  it("hiçbir istek başka bir sunucuya gitmez (veriler cihazda kalır)", () => {
    const disariGiden = [];
    // Tüm istekleri dinle (engelleme yok), uygulamanın kendi sunucusu dışındakileri kaydet.
    cy.intercept("**", (req) => {
      if (!req.url.startsWith(Cypress.config("baseUrl"))) disariGiden.push(req.url);
    });
    cy.ornekHane();
    cy.get("[data-cy=sekme-hane]").click();
    cy.get("[data-cy=sekme-cuzdan]").click();
    cy.get("[data-cy=sekme-takvim]").click();
    cy.wrap(disariGiden).should("have.length", 0);
  });

  it("profil dışa aktarılıp başka cihazda içe aktarılabilir", () => {
    cy.ornekHane();
    cy.contains("button", "Profili dışa aktar").click();
    cy.readFile("cypress/downloads/hak-cuzdani-profil.json").then((profil) => {
      expect(profil.hane.uyeler).to.have.length(4);
      cy.clearLocalStorage();
      cy.visit("/");
      cy.get("input[data-eylem=ice-aktar]").selectFile(
        { contents: Cypress.Buffer.from(JSON.stringify(profil)), fileName: "profil.json", mimeType: "application/json" },
        { force: true },
      );
      cy.get("[data-cy=ozet-uygun]").should("have.text", "5");
    });
  });

  it("bozuk dosya içe aktarılırsa uygulama çökmez, uyarı verir", () => {
    cy.visit("/");
    cy.get("input[data-eylem=ice-aktar]").selectFile(
      { contents: Cypress.Buffer.from('{"hane": 42}'), fileName: "bozuk.json", mimeType: "application/json" },
      { force: true },
    );
    cy.get("#bildirim").should("contain", "İçe aktarılamadı");
    cy.contains("h1", "Belgeni bir kez kanıtla");
  });

  it("'Tüm verileri sil' onaydan sonra her şeyi siler", () => {
    cy.ornekHane();
    cy.on("window:confirm", () => true);
    cy.get("[data-cy=hepsini-sil]").click();
    cy.contains("h1", "Belgeni bir kez kanıtla");
    cy.window().then((win) => expect(win.localStorage.getItem("hak-cuzdani:v1")).to.contain('"uyeler":[]'));
  });
});
