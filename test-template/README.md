# Herbruikbare Playwright-testtemplate

Deze map is een startpakket voor browser- en regressietests in nieuwe webapps. De huidige Mijn Noodpakket-tests zijn het praktijkvoorbeeld; deze template maakt de basis los van de specifieke app.

## Wat zit erin?

- `playwright.config.js`: drie vaste schermformaten (390, 768 en 1440 px), Chromium, screenshots en traces bij fouten.
- `tests/smoke.spec.js`: algemene controles voor laden, JavaScript-fouten en horizontale overflow.
- `tests/app.spec.example.js`: voorbeelden voor navigatie, formulieren, opslaan en verwijderen. Pas selectors en verwachtingen aan de nieuwe app aan.
- `TESTPLAN.md`: checklist om routes, functies en acceptatiecriteria per app vast te leggen.
- `playwright.yml.example`: GitHub Actions workflow die tests uitvoert en het rapport bewaart.

## Installeren in een nieuwe repository

1. Kopieer de inhoud van deze map naar de hoofdmap van de nieuwe repository. Zet de voorbeeldbestanden op de aangegeven locaties.
2. Voeg Playwright toe:
   ```bash
   npm install --save-dev @playwright/test
   npx playwright install chromium
   ```
3. Voeg aan `package.json` toe:
   ```json
   { "scripts": { "test": "playwright test" } }
   ```
4. Pas in `playwright.config.js` de `webServer.command` aan zodat die jouw app start. Voorbeeld: `npm run dev -- --host 127.0.0.1`. Zorg dat `webServer.url` en `baseURL` overeenkomen.
5. Zet de voorbeeldtests om naar echte tests voor de app. Gebruik bij voorkeur stabiele `data-testid`-attributen of toegankelijke namen/rollen; vermijd kwetsbare selectors op basis van CSS-opmaak.
6. Kopieer `playwright.yml.example` naar `.github/workflows/playwright.yml`.
7. Commit en push. GitHub Actions voert de tests dan automatisch uit.

## Belangrijke afspraken

- Wacht op waarneembare uitkomsten (`expect(...).toBeVisible()`, gewijzigde tekst, bevestigde opslag), niet met vaste `waitForTimeout`-pauzes.
- Gebruik geïsoleerde testdata en maak tests onafhankelijk van elkaar.
- Simuleer externe API's waar nodig met `page.route()`; test externe diensten apart.
- Test elke kritieke gebruikersroute op alle drie viewportprojecten.
- Een testfout wordt onderzocht: bepaal eerst of de app of de test fout is. Verzwak een test niet alleen om een groene build te krijgen.
- Laat deployment afhangen van de testjob door in de deploy-job `needs: test` te gebruiken.

## Hoe spreek je de template aan in een nieuw ChatGPT-project?

Voeg aan de Projectinstructies toe dat de projectcode de template uit deze map moet gebruiken en dat geen enkele functie als klaar geldt zonder passende tests. Geef bij de start van een nieuwe app deze opdracht:

> Gebruik de herbruikbare Playwright-testtemplate uit https://github.com/developer8779/mijn-noodpakket-web/tree/main/test-template. Richt de tests in voor deze app, inventariseer eerst alle schermen, knoppen en gebruikersroutes, en laat tests automatisch draaien via GitHub Actions. Herstel echte fouten en voer de volledige regressietest opnieuw uit. Publiceer alleen als de verplichte tests slagen. Rapporteer aantallen, fouten, reparaties en deploystatus.

De template is een startbasis, geen magische universele test: elke app heeft eigen tests nodig voor zijn specifieke functies.
