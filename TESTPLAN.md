# Bug- en testchecklist — Mijn Noodpakket

## Acceptatiecriteria (releaseblokkerend)
- [ ] Geen zichtbare knop, tab, tegel, checkbox, link of navigatie-element zonder aantoonbare actie.
- [ ] Geen placeholder-actie die alleen een melding toont zonder de beloofde taak uit te voeren.
- [ ] Elke gebruikersroute eindigt op het juiste scherm; terugnavigatie werkt.
- [ ] Toevoegen, wijzigen en verwijderen werken en blijven na verversen bewaard.
- [ ] Fouten en lege toestanden zijn begrijpelijk; er ontstaan geen JavaScript-fouten.
- [ ] Geen horizontale pagina-overloop op mobiel, tablet of desktop; bediening blijft bereikbaar.
- [ ] Elke test is gekoppeld aan een testresultaat in GitHub Actions.

## Schermformaten
Automatische Chromium-tests draaien voor:
- [ ] Mobiel: 390 × 844 px
- [ ] Tablet: 768 × 1024 px
- [ ] Desktop: 1440 × 900 px

## Knoppen- en route-inventaris
- [ ] Bovenbalk Instellingen → Meer/Instellingen.
- [ ] Onderste navigatie: Overzicht, Checklist, Voorraad, Houdbaarheid, Meer.
- [ ] Overzicht: Water, Eten & drinken, EHBO, Licht & communicatie, Hygiëne → juiste detailpagina en bijpassende voorraad.
- [ ] Checklist: alle onderdelen openen de bedoelde route; Product toevoegen opent formulier.
- [ ] Voorraad: zoeken, toevoegen, wijzigen, verwijderen.
- [ ] Productformulier: Handmatig/Barcode, barcode zoeken, categorie, hoeveelheid, inhoud, datum, locatie, foto-URL, opslaan en annuleren.
- [ ] Eten & drinken: Producten/Categorieën wisselen; product toevoegen.
- [ ] Houdbaarheid: Waarschuwingen/Alles wisselen; voorraad openen.
- [ ] Boodschappenlijst: afvinken, doorgestreept tonen, verwijderen, eigen artikel toevoegen/afvinken/verwijderen, lijst downloaden.
- [ ] Meer: gezin opslaan, voorkeuren schakelen en bewaren, opslaglocatie toevoegen/wijzigen/verwijderen, Boodschappenlijst, Back-up, Info & Tips.
- [ ] Info & Tips: Tips/Productinfo wisselen; productinformatie en toevoegen-route tonen.
- [ ] Back-up: exportbestand maken en import herstellen.
- [ ] Terugknoppen: keren terug naar het verwachte vorige/hoofscherm.

## Geautomatiseerde gebruikersscenario's
- [ ] Alle overzichtscategorieën tonen producten uit bijbehorende categorieën/naamvarianten.
- [ ] Product toevoegen → terug naar voorraad → wijzigen → verversen → wijziging blijft → verwijderen.
- [ ] Gezin en opslaglocaties aanpassen; wijzigingen blijven na verversen bestaan.
- [ ] Boodschappen afvinken en verwijderen; eigen item toevoegen en verwijderen; download levert bestand op.
- [ ] Producttab in Info & Tips toont voorraadproducten; Tips-tab werkt terug.
- [ ] Navigatie en kernacties blijven bruikbaar op alle drie schermformaten.
- [ ] Geen zichtbare knoppen zonder handler en geen horizontale overflow.

## Handmatige regressie / bewijs
- [ ] Testdatum:
- [ ] Geteste commit:
- [ ] Browser/versie:
- [ ] Mobiel resultaat + schermafbeelding:
- [ ] Tablet resultaat + schermafbeelding:
- [ ] Desktop resultaat + schermafbeelding:
- [ ] Openstaande bugs (met reproduceerstappen):
- [ ] Eindbesluit: GO / NO-GO

## Bugregistratie
Per bug noteren: uniek nummer, scherm/route, schermformaat, reproduceerstappen, verwacht resultaat, werkelijk resultaat, ernst (blokkerend/hoog/middel/laag), schermafbeelding of log, status en commit waarin opgelost.


## Aanvullende acceptatiecriteria — persoonlijke benodigdheden
- [ ] Baby-instelling uit: babyvoeding en luiers/babyverzorging worden niet getoond.
- [ ] Baby-instelling aan: babyvoeding en luiers/babyverzorging worden getoond.
- [ ] Huisdieren uit: dierenvoeding wordt niet getoond.
- [ ] Huisdieren aan: dierenvoeding wordt getoond.
- [ ] Drinkwater gebruikt dezelfde kaart- en lijstvormgeving als de overige checklistcategorieën.
- [ ] Alle adviesproducten hebben een herkenbaar productpictogram; het juiste pictogram verschijnt ook in het productformulier bij Toevoegen.
- [ ] Alle checklistcategorieën zijn ook beschikbaar als categorie in Mijn voorraad.
- [ ] Instellingen blijven bewaard na verversen en passen de benodigdheden direct aan.
