const { test, expect } = require('@playwright/test');
const fixture = {
 family:{adults:2,children:1}, preferences:{notifications:true,reminder:true}, locations:['Voorraadkast','Garage'], extras:[], checked:[], shoppingChecked:[], shoppingRemoved:[], extraChecked:[],
 products:[
  {id:'water-1',name:'Drinkwater',category:'Water',quantity:3,amount:1,unit:'liter',expiry:'2027-12-01',location:'Voorraadkast'},
  {id:'ehbo-1',name:'Pleisterset',category:'EHBO',quantity:1,amount:1,unit:'stuks',expiry:'2027-12-01',location:'Voorraadkast'},
  {id:'licht-1',name:'Zaklamp',category:'Licht & communicatie',quantity:1,amount:1,unit:'stuks',expiry:'2027-12-01',location:'Garage'},
  {id:'hygiene-1',name:'Zeep',category:'Hygiëne',quantity:2,amount:100,unit:'gram',expiry:'2027-12-01',location:'Garage'},
  {id:'food-1',name:'Pasta',category:'Pasta, rijst & granen',quantity:2,amount:500,unit:'gram',expiry:'2027-12-01',location:'Voorraadkast'}
 ]
};
test.beforeEach(async({page})=>{
 await page.addInitScript(value=>{if(!localStorage.getItem('mijn-noodpakket-v3'))localStorage.setItem('mijn-noodpakket-v3',JSON.stringify(value))},fixture);
 await page.route('https://world.openfoodfacts.org/**',route=>route.abort()); await page.goto('/');
});
test('zichtbare knoppen hebben actie en viewport loopt niet horizontaal over',async({page})=>{
 const buttons=await page.locator('button:visible').evaluateAll(ns=>ns.map(b=>({text:b.innerText.trim(),type:b.type,handler:b.getAttribute('onclick')})));
 const missing=buttons.filter(b=>!b.handler&&b.type!=='submit'); expect(missing,JSON.stringify(missing)).toEqual([]);
 const placeholders=buttons.filter(b=>/^\s*alert\s*\(/.test(b.handler||'')); expect(placeholders,JSON.stringify(placeholders)).toEqual([]);
 const d=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth})); expect(d.s).toBeLessThanOrEqual(d.w);
});
test('hoofdnavigatie en instellingenroute werken',async({page})=>{
 for(const [label,heading] of [['Benodigdheden','Benodigdheden'],['Voorraad','Mijn voorraad'],['Houdbaarheid','Houdbaarheid'],['Meer','Instellingen']]){
  await page.locator('nav.bottom button').filter({hasText:label}).click(); await expect(page.locator('.screen.active h2')).toHaveText(heading);
 }
 await page.locator('header .right').click(); await expect(page.locator('#instellingen')).toHaveClass(/active/);
 await page.locator('nav.bottom button').filter({hasText:'Mijn noodpakket'}).click(); await expect(page.locator('#overzicht')).toHaveClass(/active/);
});
test('categoriekaarten openen juiste voorraad',async({page})=>{
 for(const [i,title,item] of [[0,'Water','Drinkwater'],[2,'EHBO & gezondheid','Pleisterset'],[3,'Licht & communicatie','Zaklamp'],[4,'Hygiëne','Zeep']]){
  await page.locator('#homeCategories .card').nth(i).click(); await expect(page.locator('#detailTitle')).toHaveText(title); await expect(page.locator('#detailContent')).toContainText(item); await page.locator('#detail .back').click();
 }
});
test('product toevoegen, wijzigen, bewaren en verwijderen',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click(); await page.getByRole('button',{name:/Product toevoegen/}).click();
 await page.locator('#pname').fill('Testmaaltijd'); await page.locator('#pcat').selectOption({label:'Soepen'}); await page.locator('#pqty').fill('4'); await page.locator('#pexpiry').fill('2028-05-01');
 await page.locator('#productForm button[type=submit]').click(); await expect(page.locator('#inventoryList')).toContainText('Testmaaltijd');
 const originalRow=page.locator('#inventoryList .listrow').filter({hasText:'Testmaaltijd'}); await originalRow.getByRole('button',{name:'Wijzig'}).click(); await page.locator('#pname').fill('Testmaaltijd aangepast'); await page.locator('#productForm button[type=submit]').click();
 await expect(page.locator('#inventoryList')).toContainText('Testmaaltijd aangepast');
 await page.reload(); await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click(); await expect(page.locator('#inventoryList')).toContainText('Testmaaltijd aangepast');
 await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click(); const productRow=page.locator('#inventoryList .listrow').filter({hasText:'Testmaaltijd aangepast'}); const deleteButton=productRow.locator('button[onclick^="del("]'); await expect(deleteButton).toBeVisible(); const dialogHandled=page.waitForEvent('dialog').then(dialog=>dialog.accept()); await deleteButton.click(); await dialogHandled; await expect(page.locator('#inventoryList')).not.toContainText('Testmaaltijd aangepast');
});
test('boodschappen afvinken, eigen item verwijderen en lijst downloaden',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click(); await page.getByRole('button',{name:/Boodschappenlijst openen/}).click();
 const first=page.locator('#shoppingList input[type=checkbox]').first(); await first.check(); await expect(first.locator('..').locator('.grow')).toHaveClass(/done/);
 await page.locator('#extraItem').fill('Extra rijst'); await page.locator('#extraItem').locator('..').getByRole('button',{name:'＋'}).click(); await expect(page.locator('#extras')).toContainText('Extra rijst');
 const downloadPromise=page.waitForEvent('download'); await page.getByRole('button',{name:/Boodschappenlijst downloaden/}).click(); const download=await downloadPromise; expect(download.suggestedFilename()).toBe('boodschappenlijst.txt');
 await page.locator('#extras').getByRole('button',{name:'×'}).click(); await expect(page.locator('#extras')).not.toContainText('Extra rijst');
});
test('gezin en voorkeuren worden bewaard',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click(); await page.locator('#adults').fill('3'); await page.locator('#children').fill('2');
 await page.getByRole('button',{name:'Gezin opslaan'}).click(); await page.locator('#prefNotifications').uncheck(); await page.reload();
 await expect(page.locator('#familySummary')).toContainText('3 volwassenen · 2 kinderen'); await expect(page.locator('#prefNotifications')).not.toBeChecked();
});
test('Info en Tips tabs wisselen',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click(); await page.getByRole('button',{name:'Info & Tips'}).click();
 await page.getByRole('button',{name:'Productinfo'}).click(); await expect(page.locator('#productInfoContent')).toContainText('Drinkwater');
 await page.getByRole('button',{name:'Tips',exact:true}).click(); await expect(page.locator('#tipsContent')).toContainText('3 liter water');
});


test('overzichtscategorieen openen de juiste voorraad en kiezen de juiste productcategorie',async({page})=>{
 const cases=[
  {index:0,title:'Water',product:'Drinkwater',category:'Water'},
  {index:1,screen:'eten',product:'Pasta',category:'Groenten'},
  {index:2,title:'EHBO & gezondheid',product:'Pleisterset',category:'EHBO'},
  {index:3,title:'Licht & communicatie',product:'Zaklamp',category:'Licht & communicatie'},
  {index:4,title:'Hygiëne',product:'Zeep',category:'Hygiëne'}
 ];
 for(const c of cases){
  await page.locator('#homeCategories .card').nth(c.index).click();
  if(c.screen){await expect(page.locator('#eten')).toHaveClass(/active/);await expect(page.locator('#foodList')).toContainText(c.product);await page.locator('#eten .btn.block').click();}
  else {await expect(page.locator('#detailTitle')).toHaveText(c.title);await expect(page.locator('#detailContent')).toContainText(c.product);await page.locator('#detail .btn.block').click();}
  await expect(page.locator('#pcat')).toHaveValue(c.category);
  await page.locator('#product .back').click();
  await page.locator('nav.bottom button').filter({hasText:'Mijn noodpakket'}).click();

 }
});

test('decimale inhoud en Nederlandse datumnotatie worden correct getoond',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click();
 await page.getByRole('button',{name:/Product toevoegen/}).click();
 await page.locator('#pname').fill('Waterfles test');
 await page.locator('#pcat').selectOption({label:'Water'});
 await page.locator('#pamount').fill('1.25');
 await page.locator('#punit').selectOption({label:'liter'});
 await page.locator('#pexpiry').fill('2028-05-09');
 await page.locator('#productForm button[type=submit]').click();
 await expect(page.locator('#inventoryList')).toContainText('09-05-2028');
 await expect(page.locator('#inventoryList')).toContainText('1,25 liter');
});

test('houdbaarheidsmaanden klappen uit met producten en Nederlandse datums',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Houdbaarheid'}).click();
 await page.getByRole('button',{name:'Alles'}).click();
 const month=page.getByRole('button',{name:/december 2027/i});
 await expect(month).toBeVisible();
 await month.click();
 await expect(page.locator('#expiryMonths')).toContainText('Drinkwater');
 await expect(page.locator('#expiryMonths')).toContainText('01-12-2027');
});

test('gezinssamenstelling kan worden aangepast en opgeslagen',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await expect(page.getByRole('button',{name:'Gezin opslaan'})).toBeVisible();
 await page.locator('#adults').fill('4');
 await page.locator('#children').fill('3');
 await page.getByRole('button',{name:/Gezin opslaan/}).click();
 await page.reload();
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await expect(page.locator('#adults')).toHaveValue('4');
 await expect(page.locator('#children')).toHaveValue('3');
});

test('waterdoel wordt berekend per huishouden en op basis van liters',async({page})=>{
 await expect(page.locator('#waterCount')).toContainText('3 / 27 liter');
 await expect(page.locator('#waterRemaining')).toContainText('24 liter');
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await page.locator('#adults').fill('3'); await page.locator('#children').fill('2');
 await page.getByRole('button',{name:'Gezin opslaan'}).click();
 await page.locator('nav.bottom button').filter({hasText:'Mijn noodpakket'}).click();
 await expect(page.locator('#waterCount')).toContainText('3 / 45 liter');
 await expect(page.locator('#waterRemaining')).toContainText('42 liter');
 await page.locator('nav.bottom button').filter({hasText:'Benodigdheden'}).click();
 await page.getByRole('button',{name:/Drinkwater toevoegen/}).click();
 await expect(page.locator('#pname')).toHaveValue('Drinkwater');
 await expect(page.locator('#pcat')).toHaveValue('Water');
 await page.locator('#pqty').fill('2'); await page.locator('#pamount').fill('1.5');
 await page.locator('#pexpiry').fill('2028-08-01');
 await page.locator('#productForm button[type=submit]').click();
 await expect(page.locator('#waterCount')).toContainText('6 / 45 liter');
});

test('Benodigdheden herkennen voorraad en vullen ontbrekend product gericht in',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Benodigdheden'}).click();
 await expect(page.locator('.screen.active h2')).toHaveText('Benodigdheden');
 const lightGroup=page.locator('#checklistItems .card').filter({hasText:'Radio op batterijen of opwindbaar'});
 await expect(lightGroup).toContainText('Zaklamp');
 await expect(lightGroup.locator('.listrow').filter({hasText:'Zaklamp'})).toContainText('Aanwezig');
 const radioRow=lightGroup.locator('.listrow').filter({hasText:'Radio op batterijen of opwindbaar'});
 await radioRow.getByRole('button',{name:/Toevoegen/}).click();
 await expect(page.locator('#pname')).toHaveValue('Radio op batterijen of opwindbaar');
 await expect(page.locator('#pcat')).toHaveValue('Licht & communicatie');
 await page.locator('#pexpiry').fill('2028-08-01');
 await page.locator('#productForm button[type=submit]').click();
 await page.locator('nav.bottom button').filter({hasText:'Benodigdheden'}).click();
 await expect(page.locator('#checklistItems')).toContainText('Radio op batterijen of opwindbaar');
 const savedRadio=page.locator('#checklistItems .listrow').filter({hasText:'Radio op batterijen of opwindbaar'});
 await expect(savedRadio).toContainText('Aanwezig');
});

test('boodschappenlijst toont alleen actuele tekorten uit de advieslijst',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await page.getByRole('button',{name:/Boodschappenlijst openen/}).click();
 await expect(page.locator('#shoppingList')).toContainText('Drinkwater: nog 24 liter');
 await expect(page.locator('#shoppingList')).toContainText('Radio op batterijen of opwindbaar');
 await expect(page.locator('#shoppingList')).not.toContainText('Water (min. 18 liter)');
});


test('baby- en huisdierbenodigdheden zijn afhankelijk van huishoudinstellingen',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await expect(page.locator('#hasBaby')).not.toBeChecked();
 await expect(page.locator('#hasPets')).not.toBeChecked();
 await page.locator('nav.bottom button').filter({hasText:'Benodigdheden'}).click();
 await expect(page.locator('#checklistItems')).not.toContainText('Babyvoeding');
 await expect(page.locator('#checklistItems')).not.toContainText('Dierenvoeding');
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await page.locator('#hasBaby').check(); await page.locator('#hasPets').check();
 await page.getByRole('button',{name:'Gezin opslaan'}).click();
 await page.locator('nav.bottom button').filter({hasText:'Benodigdheden'}).click();
 await expect(page.locator('#checklistItems')).toContainText('Babyvoeding');
 await expect(page.locator('#checklistItems')).toContainText('Luiers en babyverzorging');
 await expect(page.locator('#checklistItems')).toContainText('Dierenvoeding');
 // De fixture bevat al EHBO- en lichtproducten; aanwezigheid wordt hierboven gecontroleerd.
});


test('baby- en huisdierkeuzes zijn zichtbaar, klikbaar en blijven bewaard',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await expect(page.locator('#hasBaby')).toBeVisible();
 await expect(page.locator('#hasPets')).toBeVisible();
 await page.locator('#hasBaby').check();
 await page.locator('#hasPets').check();
 await page.getByRole('button',{name:'Gezin opslaan'}).click();
 await page.reload();
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await expect(page.locator('#hasBaby')).toBeChecked();
 await expect(page.locator('#hasPets')).toBeChecked();
 await page.locator('nav.bottom button').filter({hasText:'Benodigdheden'}).click();
 await expect(page.locator('#checklistItems')).toContainText('Babyvoeding');
 await expect(page.locator('#checklistItems')).toContainText('Dierenvoeding');
});

test('waterdetail wijzigen en verwijderen werken en detail blijft actueel',async({page})=>{
 await page.locator('#homeCategories .card').filter({hasText:'Water'}).click();
 const row=page.locator('#detailContent .listrow').filter({hasText:'Drinkwater'});
 await row.getByRole('button',{name:'Wijzig'}).click();
 await page.locator('#pname').fill('Drinkwater aangepast');
 await page.locator('#productForm button[type=submit]').click();
 await expect(page.locator('#detailContent')).toContainText('Drinkwater aangepast');
 const updated=page.locator('#detailContent .listrow').filter({hasText:'Drinkwater aangepast'});
 const dialog=page.waitForEvent('dialog').then(d=>d.accept());
 await updated.getByRole('button',{name:'Verwijder'}).click(); await dialog;
 await expect(page.locator('#detailContent')).not.toContainText('Drinkwater aangepast');
});

test('eten en drinken toont uitsluitend etenproducten met wijzig- en verwijderknoppen',async({page})=>{
 await page.locator('#homeCategories .card').filter({hasText:'Eten'}).click();
 await expect(page.locator('#foodList')).toContainText('Pasta');
 await expect(page.locator('#foodList')).not.toContainText('Drinkwater');
 await expect(page.locator('#foodList')).not.toContainText('2027');
 const row=page.locator('#foodList .listrow').filter({hasText:'Pasta'});
 await expect(row.getByRole('button',{name:'Wijzig'})).toBeVisible();
 await expect(row.getByRole('button',{name:'Verwijder'})).toBeVisible();
});

test('licht en communicatie toont 100 procent als alle vier adviesproducten aanwezig zijn',async({page})=>{
 const add=async(name)=>{await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click();await page.getByRole('button',{name:/Product toevoegen/}).click();await page.locator('#pname').fill(name);await page.locator('#pcat').selectOption({label:'Licht & communicatie'});await page.locator('#pexpiry').fill('2028-12-01');await page.locator('#productForm button[type=submit]').click()};
 for(const name of ['Radio op batterijen','Zaklamp','Extra batterijen','Powerbank']) await add(name);
 await expect(page.locator('#homeCategories .card').filter({hasText:'Licht & communicatie'})).toContainText('100%');
});


test('overzicht gebruikt dezelfde benodigdhedencategorieën en koppelt kaarsen aan warmte',async({page})=>{
 const add=async(name,category)=>{
  await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click();
  await page.getByRole('button',{name:/Product toevoegen/}).click();
  await page.locator('#pname').fill(name);
  await page.locator('#pcat').selectOption({label:category});
  await page.locator('#pexpiry').fill('2028-12-01');
  await page.locator('#productForm button[type=submit]').click();
 };
 const home=page.locator('#homeCategories');
 for(const category of ['Water','Eten','Licht & communicatie','EHBO & gezondheid','Hygiëne','Warmte & veiligheid','Geld, documenten & persoonlijke spullen']){
  await expect(home).toContainText(category);
 }
 await add('Kaarsen en lucifers of aansteker','Warmte & veiligheid');
 await page.locator('nav.bottom button').filter({hasText:'Mijn noodpakket'}).click();
 await expect(home.locator('.card').filter({hasText:'Warmte & veiligheid'})).toContainText('25%');
 await expect(home.locator('.card').filter({hasText:'Licht & communicatie'})).not.toContainText('100%');
 await home.locator('.card').filter({hasText:'Warmte & veiligheid'}).click();
 await expect(page.locator('#detailTitle')).toHaveText('Warmte & veiligheid');
 await expect(page.locator('#detailContent')).toContainText('Kaarsen en lucifers of aansteker');
});


test('benodigdheden heeft gelijke categoriekaarten en luiers staan onder hygiëne',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await page.locator('#hasBaby').check();
 await page.getByRole('button',{name:'Gezin opslaan'}).click();
 await page.locator('nav.bottom button').filter({hasText:'Benodigdheden'}).click();
 const cards=page.locator('#checklistItems > .card');
 await expect(cards.nth(0).locator('h3')).toHaveText('💧 Water');
 await expect(cards.nth(1).locator('h3')).toHaveText('🥫 Eten');
 const hygiene=cards.filter({hasText:'Luiers en babyverzorging'});
 await expect(hygiene.locator('h3')).toHaveText('🧼 Hygiëne');
 await expect(hygiene).toContainText('Luiers en babyverzorging');
 await expect(cards.nth(1)).toContainText('Babyvoeding');
 await expect(cards.nth(1)).not.toContainText('Luiers en babyverzorging');
});

test('houdbaarheidswaarschuwingen tonen maximaal 14 dagen en maand uitklappen wijzigt dit niet',async({page})=>{
 const future20= new Date(); future20.setDate(future20.getDate()+20);
 const future20Str=[future20.getFullYear(),String(future20.getMonth()+1).padStart(2,'0'),String(future20.getDate()).padStart(2,'0')].join('-');
 await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click();
 await page.getByRole('button',{name:/Product toevoegen/}).click();
 await page.locator('#pname').fill('Product over twintig dagen');
 await page.locator('#pcat').selectOption({label:'Overig'});
 await page.locator('#pexpiry').fill(future20Str);
 await page.locator('#productForm button[type=submit]').click();
 await page.locator('nav.bottom button').filter({hasText:'Houdbaarheid'}).click();
 await expect(page.locator('#expiryList')).not.toContainText('Product over twintig dagen');
 const firstMonth=page.locator('#expiryMonths button.listrow').first();
 await firstMonth.click();
 await expect(page.locator('#expiryMonths')).toContainText('Product over twintig dagen');
 await expect(page.locator('#expiryList')).not.toContainText('Product over twintig dagen');
 await page.locator('#houdbaarheid .seg button').filter({hasText:'Alles'}).click();
 await expect(page.locator('#expiryList')).toContainText('Product over twintig dagen');
});


test('producten uit Overig worden aan hun adviescategorie gekoppeld en tellen mee',async({page})=>{
 const add=async(name)=>{await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click();await page.getByRole('button',{name:/Product toevoegen/}).click();await page.locator('#pname').fill(name);await page.locator('#pcat').selectOption({label:'Overig'});await page.locator('#pexpiry').fill('2028-12-01');await page.locator('#productForm button[type=submit]').click()};
 await page.locator('nav.bottom button').filter({hasText:'Meer'}).click();
 await page.locator('#hasBaby').check();
 await page.getByRole('button',{name:'Gezin opslaan'}).click();
 await add('Luiers en babyverzorging');
 await add('Fluitje');
 await add('Kaarsen en lucifers of aansteker');
 await page.locator('nav.bottom button').filter({hasText:'Mijn noodpakket'}).click();
 await expect(page.locator('#homeCategories .card').filter({hasText:'Hygiëne'})).toContainText('1 van 4 benodigdheden');
 await expect(page.locator('#homeCategories .card').filter({hasText:'Warmte & veiligheid'})).toContainText('2 van 4 benodigdheden');
 await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click();
 await expect(page.locator('#inventoryList')).toContainText('Hygiëne');
 await expect(page.locator('#inventoryList')).toContainText('Warmte & veiligheid');
 await expect(page.locator('#inventoryList')).not.toContainText('Overig');
});

test('overzicht toont water slechts één keer als gewone categoriekaart',async({page})=>{
 const home=page.locator('#homeCategories');
 await expect(home.locator('.card').filter({hasText:'Water'})).toHaveCount(1);
 await expect(page.locator('#overzicht')).not.toContainText('Drinkwater voor 72 uur');
 await expect(page.locator('#overzicht')).not.toContainText('id="waterSummary"');
});


test('radio op batterijen vinkt extra batterijen niet af',async({page})=>{
 await page.locator('nav.bottom button').filter({hasText:'Voorraad'}).click();
 await page.getByRole('button',{name:/Product toevoegen/}).click();
 await page.locator('#pname').fill('Radio op batterijen of opwindbaar');
 await page.locator('#pcat').selectOption({label:'Licht & communicatie'});
 await page.locator('#pexpiry').fill('2028-12-01');
 await page.locator('#productForm button[type=submit]').click();
 await page.locator('nav.bottom button').filter({hasText:'Benodigdheden'}).click();
 const list=page.locator('#checklistItems');
 const radio=list.locator('.listrow').filter({hasText:'Radio op batterijen of opwindbaar'});
 const batteries=list.locator('.listrow').filter({hasText:'Extra batterijen'});
 await expect(radio).toContainText('In je voorraad gevonden');
 await expect(batteries).toContainText('Nog niet teruggevonden in je voorraad');
 await expect(batteries.getByRole('button',{name:/Toevoegen/})).toBeVisible();
});
