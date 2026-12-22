/* Rest'eco : script de contrôle du dépôt.
 * Lancement (Node.js 16 ou plus, aucune installation nécessaire) :
 *   node outils/verifier.js
 * Il vérifie les photos, les crédits, l'absence d'emoji, la ponctuation des textes affichés,
 * l'absence de clé API ou de secret, et la cohérence des données. Il se termine avec le code 1
 * si un contrôle échoue.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let failures = 0;
function report(ok, title, details) {
  console.log((ok ? '[OK]     ' : '[ÉCHEC]  ') + title);
  if (!ok) failures++;
  (details || []).slice(0, 15).forEach((d) => console.log('           ' + d));
  if (details && details.length > 15) console.log('           ... et ' + (details.length - 15) + ' autres');
}

// Liste des fichiers du dépôt (hors .git et dossiers techniques)
function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = walk(ROOT, []);

// Chargement des modules de données dans Node
global.window = global;
['js/ingredients.js', 'js/recipes.js', 'js/matching.js', 'js/gamification.js', 'js/photos.js', 'js/demo.js']
  .forEach((f) => { new Function(read(f))(); });
const ING = global.RestecoIngredients, REC = global.RestecoRecipes, PH = global.RestecoPhotos;
const recipes = REC.list;

/* ---------- 1. Photos ---------- */
{
  const missing = [];
  let exact = 0, approx = 0;
  recipes.forEach((r) => {
    const p = PH.recipes[r.id];
    const okFiles = ['600', '1200'].every((s) => fs.existsSync(path.join(ROOT, 'images/recipes', r.id + '-' + s + '.webp')));
    if (!p || !okFiles) missing.push(r.id + ' (' + r.name + ')');
    else if (p.approx) approx++; else exact++;
  });
  report(missing.length === 0, 'Chaque recette a sa photo (' + exact + ' exactes, ' + approx + ' approchantes, ' + missing.length + ' manquantes sur ' + recipes.length + ')', missing);
  const ingMissing = Object.keys(PH.ingredients).filter((id) => !fs.existsSync(path.join(ROOT, 'images/ingredients', id + '.webp')));
  report(ingMissing.length === 0, 'Chaque vignette d\'ingrédient déclarée existe (' + Object.keys(PH.ingredients).length + ' déclarées)', ingMissing);
}

/* ---------- 2. Crédits ---------- */
{
  const ALLOWED = /^(CC0( 1\.0)?|Domaine public|Public domain|PDM|CC BY( \d\.\d)?|CC BY-SA( \d\.\d)?)$/i;
  const problems = [];
  let json;
  try { json = JSON.parse(read('images/credits.json')); } catch (e) { problems.push('images/credits.json illisible : ' + e.message); }
  const list = json ? json.images || [] : [];
  list.forEach((c, i) => {
    const name = c.file || ('entrée ' + i);
    ['file', 'title', 'author', 'license', 'licenseUrl', 'source', 'changes'].forEach((k) => {
      if (!c[k] || !String(c[k]).trim()) problems.push(name + ' : champ « ' + k + ' » manquant');
    });
    if (c.license && (!ALLOWED.test(c.license.trim()) || /NC|ND/i.test(c.license))) problems.push(name + ' : licence refusée (' + c.license + ')');
    if (c.changes && !/redimensionn/i.test(c.changes)) problems.push(name + ' : la mention « image redimensionnée » manque');
    (c.files || [c.file]).forEach((f) => { if (f && !fs.existsSync(path.join(ROOT, f))) problems.push(f + ' : fichier absent'); });
  });
  // toute image du dossier images/ doit avoir un crédit
  const credited = new Set();
  list.forEach((c) => (c.files || [c.file]).forEach((f) => credited.add(f)));
  files.filter((f) => /\.webp$/.test(f) && rel(f).startsWith('images/'))
    .forEach((f) => { if (!credited.has(rel(f))) problems.push(rel(f) + ' : aucun crédit'); });
  if (PH.credits.length !== list.length) problems.push('js/photos.js et images/credits.json ne listent pas le même nombre de crédits');
  report(problems.length === 0, 'Crédits complets, licences autorisées (' + list.length + ' images créditées)', problems);
}

/* ---------- 3. Aucun emoji ---------- */
{
  const EMOJI = /\p{Extended_Pictographic}/u;
  const hits = [];
  files.filter((f) => /\.(html|css|js|json|md|svg|webmanifest)$/.test(f)).forEach((f) => {
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      const m = line.match(EMOJI);
      if (m) hits.push(rel(f) + ':' + (i + 1) + ' « ' + m[0] + ' »');
    });
  });
  report(hits.length === 0, 'Aucun emoji dans les fichiers HTML, CSS, JS, JSON, SVG et MD', hits);
}

/* ---------- 4. Ponctuation des textes affichés ---------- */
// Extrait les chaînes d'un fichier JS en ignorant les commentaires et les expressions régulières.
function jsStrings(src) {
  const out = [];
  let i = 0, prev = '';
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && n === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
    if (c === '/' && (prev === '' || '(,=:[!&|?{};+'.includes(prev))) {
      i++; let cls = false;
      while (i < src.length && (src[i] !== '/' || cls)) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; i++; }
      i++; prev = 'r'; continue;
    }
    if (c === '\'' || c === '"' || c === '`') {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== c) { if (src[j] === '\\') { s += src[j] + src[j + 1]; j += 2; } else s += src[j++]; }
      out.push({ text: s, line: src.slice(0, i).split('\n').length });
      i = j + 1; prev = 's'; continue;
    }
    if (!/\s/.test(c)) prev = c;
    i++;
  }
  return out;
}
{
  const BAD = /[—–…]|!(?![=\[(]|important)/;
  const hits = [];
  const looksLikeCode = (s) => /^[\s#.\[\]a-z0-9_:="\-()>,*]*$/i.test(s) && !/\s\S+\s\S+/.test(s);
  files.filter((f) => /\/js\/[^/]+\.js$/.test(f) && !/icons\.js$/.test(f)).forEach((f) => {
    jsStrings(fs.readFileSync(f, 'utf8')).forEach((s) => {
      // retire les balises HTML pour ne garder que le texte
      const text = s.text.replace(/<[^>]*>/g, ' ');
      if (!looksLikeCode(s.text) && BAD.test(text)) hits.push(rel(f) + ':' + s.line + ' « ' + text.trim().slice(0, 70) + ' »');
    });
  });
  // texte visible de index.html et du manifeste
  const html = read('index.html').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<!DOCTYPE[^>]*>/i, '');
  const visible = html.replace(/<[^>]*?(?:aria-label|placeholder|content|title|alt)="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]*>/g, ' ');
  visible.split('\n').forEach((l, i) => { if (BAD.test(l)) hits.push('index.html « ' + l.trim().slice(0, 70) + ' »'); });
  const man = JSON.parse(read('manifest.json'));
  [man.name, man.short_name, man.description].forEach((t) => { if (BAD.test(t || '')) hits.push('manifest.json « ' + t + ' »'); });
  report(hits.length === 0, 'Aucun —, –, ! ni … dans les textes affichés', hits);
}

/* ---------- 5. Aucune clé API ni donnée sensible ---------- */
{
  const PATTERNS = [
    [/AKIA[0-9A-Z]{16}/, 'clé AWS'],
    [/AIza[0-9A-Za-z_\-]{35}/, 'clé Google'],
    [/\bsk-[A-Za-z0-9_\-]{20,}/, 'clé secrète (sk-)'],
    [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'jeton GitHub'],
    [/xox[abpr]-[A-Za-z0-9\-]{10,}/, 'jeton Slack'],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'clé privée'],
    [/\b(api[_-]?key|apikey|secret|access[_-]?token|password|passwd)\b\s*[:=]\s*['"][^'"\s]{6,}/i, 'identifiant en clair'],
    [/[A-Za-z0-9._%+\-]+@(?!example\.)[A-Za-z0-9.\-]+\.[a-z]{2,}/i, 'adresse e-mail']
  ];
  const hits = [];
  files.filter((f) => !/\.(png|webp|jpe?g|gif|ico|woff2?)$/.test(f) && !rel(f).startsWith('icons/lucide/') && !/verifier\.js$/.test(f)).forEach((f) => {
    const src = fs.readFileSync(f, 'utf8');
    PATTERNS.forEach(([re, label]) => { const m = src.match(re); if (m) hits.push(rel(f) + ' : ' + label + ' (« ' + m[0].slice(0, 12) + '… »)'); });
  });
  if (files.some((f) => /(^|\/)\.env(\.|$)/.test(rel(f)))) hits.push('fichier .env présent');
  report(hits.length === 0, 'Aucune clé API ou donnée sensible dans le dépôt', hits);
}

/* ---------- 6. Cohérence des données ---------- */
{
  const problems = [];
  const ids = new Set();
  recipes.forEach((r) => {
    if (ids.has(r.id)) problems.push('id de recette en double : ' + r.id);
    ids.add(r.id);
    r.ingredients.forEach((l) => { if (!ING.byId[l.id]) problems.push(r.id + ' : ingrédient inconnu « ' + l.id + ' »'); });
    if (!r.ingredients.some((l) => !l.optional)) problems.push(r.id + ' : aucun ingrédient principal');
    if (!r.steps || r.steps.length < 3) problems.push(r.id + ' : moins de 3 étapes');
    ['name', 'tagline', 'why', 'tip', 'origin', 'code'].forEach((k) => { if (!r[k]) problems.push(r.id + ' : champ « ' + k + ' » vide'); });
  });
  const ingIds = new Set();
  ING.list.forEach((i) => { if (ingIds.has(i.id)) problems.push('id d\'ingrédient en double : ' + i.id); ingIds.add(i.id); });
  // les icônes citées existent dans js/icons.js
  const iconSrc = read('js/icons.js');
  const icons = new Set();
  ING.list.forEach((i) => icons.add(i.icon));
  global.RestecoGame.BADGES.forEach((b) => icons.add(b.icon));
  icons.forEach((n) => { if (!iconSrc.includes('"' + n + '"') && !iconSrc.includes('\'' + n + '\'')) problems.push('icône absente de js/icons.js : ' + n); });
  report(problems.length === 0, 'Données cohérentes (' + recipes.length + ' recettes, ' + ING.list.length + ' ingrédients)', problems);
}

/* ---------- 7. Chemins relatifs (GitHub Pages dans un sous-dossier) ---------- */
{
  const hits = [];
  const html = read('index.html');
  (html.match(/(?:src|href)="[^"]*"/g) || []).forEach((a) => { if (/="\//.test(a)) hits.push('index.html : ' + a); });
  const man = JSON.parse(read('manifest.json'));
  [man.start_url, man.scope].concat((man.icons || []).map((i) => i.src)).forEach((u) => { if (u && u.startsWith('/')) hits.push('manifest.json : ' + u); });
  report(hits.length === 0, 'Tous les chemins sont relatifs', hits);
}

console.log('');
console.log(failures ? failures + ' contrôle(s) en échec.' : 'Tous les contrôles sont passés.');
process.exit(failures ? 1 : 0);
