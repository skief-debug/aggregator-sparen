const { chromium } = require('playwright');
const results = [];
const ok = (name, cond, info = '') => results.push([cond ? 'PASS' : 'FAIL', name, String(info)]);
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1100, height: 950 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/app-prototyp.html');
  await p.evaluate(() => localStorage.clear()); await p.reload();
  const n = () => p.$$eval('.t', x => x.length);
  const tab = t => p.click(`[data-tab="${t}"]`);
  const activeCat = () => p.$eval('[aria-pressed=true][data-cat]', e => e.dataset.cat).catch(() => null);

  // 1 Kunde sucht Brokkoli
  await p.fill('#q', 'brokkoli'); ok('Suche „Brokkoli“ findet Treffer', await n() > 0, await n());
  await p.click('#qx'); ok('X leert die Suche', (await p.inputValue('#q')) === '');
  // 2 Suche über Kategorie, X zurück
  await p.click('[data-cat="Getränke"]'); const gN = await n();
  await p.fill('#q', 'käse');
  ok('Suche überschreibt Kategorie (Treffer außerhalb von Getränke)', await p.$$eval('.t .tt', x => x.length > 0 && x.some(e => /käse/i.test(e.textContent))));
  await p.click('#qx'); await p.click('[data-cat="Getränke"]');
  await p.click('#storesBtn'); await p.click('[data-st="aldi"]'); await p.click('[data-st="aldi"]'); await p.click('#doneSt'); await p.click('[data-cat="Alle"]');
  ok('Laden ab- und wieder anwählen = kein neuer Filter', (await p.$$('#saveSearch')).length === 0);
  await p.click('[data-cat="Getränke"]'); await p.fill('#q', 'käse');
  await p.click('#qx'); ok('X führt zurück zu „Getränke“', (await activeCat()) === 'Getränke' && (await n()) === gN);
  // 3 Leeren per Tastatur
  await p.fill('#q', 'eis'); await p.fill('#q', ''); ok('Leeren per Tastatur führt auch zurück', (await activeCat()) === 'Getränke');
  // 4 Kategorie während Suche
  await p.fill('#q', 'pizza'); await p.click('[data-cat="Alle"]'); ok('Kategorie-Tipp beendet die Suche', (await p.inputValue('#q')) === '');
  // 5 Wochen
  await p.click('[data-week="diese"]'); const c = await n();
  await p.click('[data-week="naechste"]'); const nn = await n();
  await p.click('[data-week="beide"]'); const bb = await n();
  ok('Diese + Nächste Woche = Beide', c + nn === bb, `${c}+${nn}=${bb}`);
  // 6 Preisregeln
  const bad = await p.evaluate(() => [...document.querySelectorAll('.t')].filter(t => t.querySelector('s') && !t.querySelector('.b-d')).length);
  ok('Streichpreis nur zusammen mit Rabatt (30-Tage-Referenz)', bad === 0, bad);
  await p.fill('#q', 'mütze'); ok('UVP-Artikel ohne Streichpreis', (await n()) > 0 && (await p.$$('.t s')).length === 0); await p.click('#qx');
  await p.fill('#q', 'wagner'); ok('Card-Preis mit Bedingung sichtbar', await p.$$eval('.t .card', x => x.some(e => /Kaufland Card/.test(e.textContent)))); await p.click('#qx');
  // 7 Läden
  await p.click('#storesBtn'); ok('Lidl ist deaktiviert', await p.$eval('[data-st="lidl"]', e => e.disabled));
  for (const s of ['aldi', 'kaufland', 'penny']) { const cb = await p.$(`[data-st="${s}"]`); if (await cb.isChecked()) await cb.click(); }
  await p.click('#doneSt'); ok('Keine Läden → leerer Zustand statt Fehler', (await p.$$('.empty')).length === 1);
  ok('Ohne Läden kein „Speichern“ anbieten', (await p.$$('#saveSearch')).length === 0);
  await p.click('#storesBtn'); await p.click('#onlyFav'); await p.click('#doneSt'); ok('„Nur Favoriten“ stellt wieder her', (await n()) > 0);
  await p.click('#storesBtn'); await p.click('[data-st="penny"]'); await p.click('[data-st="penny"]'); await p.click('#doneSt');
  ok('Gleiche Auswahl in anderer Reihenfolge = kein Filter', (await p.$$('#saveSearch')).length === 0);
  // 8 Favoriten synchron mit Prospekte
  await p.click('#storesBtn'); await p.click('[data-fav="penny"]'); await p.click('#doneSt'); await tab('prospekte');
  ok('Favorit-Herz wirkt auch im Prospekte-Tab', (await p.$eval('[data-pfav="penny"]', e => e.textContent)) === '♡');
  await p.click('[data-pfav="penny"]'); await tab('entdecken');
  // 9 Meine Suche
  await p.click('[data-cat="Süßes & Snacks"]'); await p.click('#saveSearch'); await p.fill('#sname', ''); await p.click('#sdo');
  await tab('suchen'); const names = await p.$$eval('.card2 b', x => x.map(e => e.textContent));
  ok('Leerer Name → Kategorie als Name', names.includes('Süßes & Snacks'), names.join(' | '));
  await tab('entdecken'); await p.click('[data-cat="Alle"]'); await tab('suchen');
  const opens = await p.$$('[data-open]'); await opens[opens.length - 1].click();
  ok('„Öffnen“ lädt die Kategorie', (await activeCat()) === 'Süßes & Snacks');
  await tab('suchen'); const before = (await p.$$('[data-delsearch]')).length; await (await p.$$('[data-delsearch]'))[0].click();
  ok('„Löschen“ entfernt die Suche', (await p.$$('[data-delsearch]')).length === before - 1);
  // 10 Liste: 20er-Grenze
  await tab('entdecken'); await p.click('[data-cat="Alle"]');
  for (let i = 0; i < 21; i++) { const a = await p.$$('[data-add]:not(.on)'); if (a[0]) await a[0].click(); }
  const cnt = await p.evaluate(() => JSON.parse(localStorage.getItem('sg-proto')).list.length);
  ok('Gratis-Grenze: max. 20 Artikel', cnt === 20, cnt); ok('Hinweis beim 21. Artikel', (await p.$$('.toast')).length === 1);
  // 11 Detail
  await (await p.$$('.t[data-id]'))[0].click(); ok('Detail öffnet sich', (await p.$$('.sheet')).length === 1);
  await p.click('#rep'); ok('„Falschen Preis melden“ bestätigt', /Danke/.test(await p.textContent('#rep')));
  await p.keyboard.press('Escape'); ok('Escape schließt das Detail', (await p.$$('.sheet')).length === 0);
  if ((await p.$$('.sheet')).length) await p.click('.sheet .x');
  // 12 Liste
  await tab('liste'); const rows0 = (await p.$$('[data-row]')).length;
  await (await p.$$('[data-ck]'))[0].click(); ok('Abhaken markiert den Artikel', (await p.$$('.lrow.done')).length === 1);
  const r = await (await p.$$('[data-row]'))[1].boundingBox();
  await p.mouse.move(r.x + r.width - 40, r.y + r.height / 2); await p.mouse.down();
  await p.mouse.move(r.x + 10, r.y + r.height / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(400);
  ok('Nach links wischen löscht', (await p.$$('[data-row]')).length === rows0 - 1, `${rows0} → ${(await p.$$('[data-row]')).length}`);
  ok('Liste nach Markt gruppiert', (await p.$$eval('.grp', x => x.length)) >= 2);
  await p.click('#clearL'); ok('„Liste leeren“ fragt erst nach', (await p.$$('[data-row]')).length > 0);
  await p.click('#clearL'); ok('Zweites Tippen leert die Liste', (await p.$$('[data-row]')).length === 0);
  // 13 Persistenz
  await tab('entdecken'); const was3 = (await p.$$('.grid.g3')).length > 0; await p.click('#colsBtn'); await p.reload();
  ok('Spaltenwahl bleibt nach Neuladen', ((await p.$$('.grid.g3')).length > 0) !== was3);
  // 14 Menü
  await tab('menu'); await (await p.$$('[data-ph]'))[0].click(); ok('Menü-Platzhalter reagiert', (await p.$$('.toast')).length === 1);
  // 15 Zufallsklicks
  const errBefore = errs.length;
  for (let i = 0; i < 400; i++) {
    if (i % 50 === 0) await p.fill('#q', ['käse', '', 'xyz', 'brot', 'pizza'][(i / 50) % 5]).catch(() => {});
    const els = await p.$$('#scr button:not([disabled]), #scr .t, #scr input[type=checkbox]:not([disabled])');
    if (els.length) await els[Math.floor(Math.random() * els.length)].click({ timeout: 500, force: true }).catch(() => {});
  }
  ok('400 Zufallsklicks ohne Skriptfehler', errs.length === errBefore, errs.slice(0, 3).join(' | '));
  ok('Gesamter Test ohne Skriptfehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(results.map(x => x.join('  ')).join('\n'));
  console.log(`\n${results.filter(x => x[0] === 'PASS').length}/${results.length} bestanden`);
  await b.close();
})();
