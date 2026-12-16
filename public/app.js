const $ = (s) => document.querySelector(s);
const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const local = (v, c) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(v);
const flag = (cc) => `<span class="cc">${cc}</span>`;
const dur = (m) => (m ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : '–');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fdate = (iso, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(iso + 'T00:00:00Z').toLocaleDateString('fr-FR', { timeZone: 'UTC', ...o });

// Onglets
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === t));
  document.querySelectorAll('.pane').forEach((p) => (p.hidden = p.id !== t.dataset.tab));
}));

async function submit(form, url, render, banner) {
  const btn = form.querySelector('button'); const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Recherche…';
  try {
    const r = await fetch(url + '?' + new URLSearchParams([...new FormData(form)].filter(([, v]) => v)));
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    render(j);
  } catch (err) { banner.hidden = false; banner.textContent = 'Erreur : ' + err.message; }
  finally { btn.disabled = false; btn.textContent = label; }
}

const covText = (c) => (c ? `Trajets cherchés : ${c.searched.join(", ")}${c.omitted.length ? " (" + c.omitted.join("; ") + ")" : ""}` : "");
/* ---------- Recherche sans date ---------- */
// Rampe séquentielle bleue (une seule teinte) : plus foncé = moins cher.
const RAMP = ['#cce3fd', '#b6d5f8', '#9dc8f7', '#84b9f3', '#6aabf1', '#519ced', '#338ced', '#257de0', '#2370cd', '#1b64be', '#1757ac', '#0f4a96', '#0e3d7e'];

function renderFlex(j) {
  const b = [];
  if (j.source.simulated) b.push('Prix simulés (fictifs) : aucune clé API dans .env. Voir COMPTES.md.');
  if (j.errors.length) b.push(`${j.errors.length} requête(s) en échec : ${[...new Set(j.errors.map((e) => e.error))].slice(0, 2).join(' / ')}`);
  $('#fbanner').hidden = !b.length; $('#fbanner').textContent = b.join(' ');
  $('#refnote').textContent = `(${j.query.fromLabel} → ${j.query.toLabel}, vu depuis la France, séjour de ${j.query.minDays} à ${j.query.maxDays} j)`;

  const prices = j.heatmap.map((h) => h.priceEUR);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const byDate = new Map(j.heatmap.map((h) => [h.departure, h]));
  const best = j.heatmap.find((h) => h.priceEUR === lo);

  // Grille calendrier : lignes = semaines (lundi→dimanche).
  const start = new Date(j.query.start + 'T00:00:00Z');
  const off = (start.getUTCDay() + 6) % 7;
  const first = new Date(start - off * 864e5);
  let html = '<div></div>' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => `<div class="h">${d}</div>`).join('');
  for (let w = new Date(first); w.toISOString().slice(0, 10) <= j.query.end; w = new Date(+w + 7 * 864e5)) {
    let label = '';
    for (let k = 0; k < 7; k++) { const d = new Date(+w + k * 864e5); if (d.getUTCDate() === 1 || +w === +first && k === off) label = fdate(d.toISOString().slice(0, 10), { month: 'short' }); }
    html += `<div class="m">${label}</div>`;
    for (let k = 0; k < 7; k++) {
      const iso = new Date(+w + k * 864e5).toISOString().slice(0, 10);
      if (iso < j.query.start || iso > j.query.end) { html += '<div class="c empty"></div>'; continue; }
      const h = byDate.get(iso); const day = +iso.slice(8);
      if (!h) { html += `<div class="c na" data-d="${iso}">${day}</div>`; continue; }
      const t = hi === lo ? 1 : (hi - h.priceEUR) / (hi - lo);
      const i = Math.round(t * (RAMP.length - 1));
      html += `<div class="c${h === best ? ' best' : ''}" data-d="${iso}" style="background:${RAMP[i]};color:${i >= 6 ? '#fff' : '#191919'}">${day}</div>`;
    }
  }
  $('#heat').innerHTML = html;

  $('#top').innerHTML = j.top.map((t) => {
    const fr = t.prices[j.query.ref]; const save = fr - t.best.priceEUR;
    const n = Object.keys(t.prices).length;
    const sub = [t.route, t.seller].filter(Boolean).map(esc).join(" · ");
    return `<tr><td>${fdate(t.departure)}${sub ? `<br><small>${sub}</small>` : ""}</td><td>${fdate(t.return)}</td><td>${t.days} j</td>
      <td class="p">${eur.format(fr)}</td>
      <td>${n > 1 ? `${flag(t.best.market)} ${esc(t.best.name)} <b>${eur.format(t.best.priceEUR)}</b>` : '<span class="mk">non comparé</span>'}</td>
      <td>${n > 1 && save > 0 ? `<span class="d good">−${eur.format(save)}</span>` : '–'}</td>
      <td><button class="verify" data-d="${t.departure}" data-r="${t.return}" data-from="${esc(t.verify.from)}" data-to="${esc(t.verify.to)}">Vérifier</button></td></tr>`;
  }).join('');
  $('#fcoverage').textContent = covText(j.coverage);
  $('#fmeta').textContent = `Source : ${j.source.label}. ${j.cost.calls} appel(s) (${j.cost.cacheHits} servi(s) par le cache). ` +
    (j.compared ? `Les ${j.compared} meilleures périodes sont comparées sur ${j.marketsChecked.length} pays. ` : 'Comparaison entre pays : cliquez « Vérifier » sur une période. ') +
    `Les prix du calendrier sont des estimations : cliquez « Vérifier » pour le prix exact. Change : ${j.fx.source}.`;

  // Info-bulle au survol
  const tip = $('#tip');
  $('#heat').onmousemove = (e) => {
    const c = e.target.closest('.c[data-d]'); if (!c) return (tip.hidden = true);
    const h = byDate.get(c.dataset.d);
    tip.innerHTML = h ? `Départ ${fdate(h.departure)} → retour ${fdate(h.return)} (${h.days} j)${h.route ? " · " + esc(h.route) : ""}<br><b>${eur.format(h.priceEUR)}</b>` : `${fdate(c.dataset.d)} : pas de prix`;
    tip.hidden = false; tip.style.left = e.clientX + 12 + 'px'; tip.style.top = e.clientY + 12 + 'px';
  };
  $('#heat').onmouseleave = () => (tip.hidden = true);
}
$('#ff').addEventListener('submit', (e) => { e.preventDefault(); submit(e.target, '/api/flex', (j) => { renderFlex(j); loadStatus(); }, $('#fbanner')); });
$('#top').addEventListener('click', (e) => {
  const b = e.target.closest('.verify'); if (!b) return;
  const f = $('#f');
  f.from.value = b.dataset.from; f.to.value = b.dataset.to;
  f.date.value = b.dataset.d; f.return.value = b.dataset.r;
  document.querySelector('.tab[data-tab=exact]').click();
  f.requestSubmit();
});

async function loadStatus() {
  const s = await (await fetch('/api/status')).json();
  const sel = $('#calsrc'); const cur = sel.value;
  sel.innerHTML = '<option value="auto">automatique</option>' + s.calendarSources.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join('');
  sel.value = [...sel.options].some((o) => o.value === cur) ? cur : 'auto';
  $('#blist').innerHTML = s.budget.map((b) => {
    const pct = b.limit ? Math.min(100, (b.used / b.limit) * 100) : 0;
    const fmt = (v) => (b.unit === 'usd' ? v.toFixed(2) + ' $' : Math.round(v));
    return `<li><span>${esc(b.label)}</span><span class="bbar"><span style="width:${pct}%"></span></span>
      <span>${fmt(b.used)} / ${fmt(b.limit)} ${b.period === 'month' ? 'ce mois' : 'au total'}</span></li>`;
  }).join('');
}
loadStatus();
fetch("/api/places").then((r) => r.json()).then((ps) => { $("#places").innerHTML = ps.map((p) => `<option value="${p.code}">${esc(p.name)}</option>`).join(""); });

/* ---------- Date précise ---------- */
$('[name=date]').value = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
function renderExact(j) {
  const banner = [];
  if (j.providers.some((p) => p.simulated)) banner.push('Les offres marquées « simulé » sont fictives : aucune clé API dans .env. Voir COMPTES.md.');
  const bud = j.errors.filter((e) => e.budget); if (bud.length) banner.push('Quota gratuit atteint : ' + [...new Set(bud.map((e) => e.error))].join(' '));
  const fail = j.errors.filter((e) => !e.budget); if (fail.length) banner.push(`${fail.length} requête(s) en échec (${[...new Set(fail.map((e) => e.provider + ' : ' + e.error.slice(0, 80)))].slice(0, 3).join(' ; ')}).`);
  $('#banner').hidden = !banner.length; $('#banner').textContent = banner.join(' ');
  const max = Math.max(...j.ranking.map((r) => r.min));
  $('#ranking').innerHTML = j.ranking.map((r) => `<li>
    <span>${flag(r.market)} ${esc(r.name)} <small>${r.currency}</small></span>
    <span><b>${eur.format(r.min)}</b>${r.vsFR == null || r.market === 'FR' ? '' :
      ` <span class="d ${r.vsFR < 0 ? 'good' : 'bad'}">${r.vsFR > 0 ? '+' : ''}${eur.format(r.vsFR)}</span>`}</span>
    <span class="bar" style="width:${(r.min / max) * 100}%"></span></li>`).join('');
  $('#count').textContent = `${j.offers.length} offres, ${j.ranking.length} pays`;
  $('#offers').innerHTML = j.offers.slice(0, 200).map((o) => `<tr>
    <td class="p">${eur.format(o.priceEUR)}</td><td class="l">${local(o.price, o.currency)}</td>
    <td>${flag(o.market)} ${o.market}</td><td>${esc(o.route || "")}</td>
    <td>${o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.site)}</a>` : esc(o.site)}${o.simulated ? '<span class="tag">simulé</span>' : ''}${o.selfTransfer ? '<span class="tag">billets séparés</span>' : ''}<br><small>${esc(o.providerLabel)}</small></td>
    <td>${esc(o.carrier)}</td><td>${o.stops ? o.stops : 'direct'}</td><td>${dur(o.durationMin)}</td></tr>`).join('');
  $('#meta').textContent = `Taux de change : ${j.fx.source}${j.fx.date ? ' du ' + j.fx.date : ''}. Sources : ${j.providers.map((p) => p.label).join(', ')}.`;
  $('#coverage').innerHTML = j.coverage.map((c) => `<b>${esc(c.label)}</b> (${c.markets.join(" ")}) : ${esc(covText(c).replace("Trajets cherchés : ", ""))}`).join("<br>");
}
$('#f').addEventListener('submit', (e) => { e.preventDefault(); submit(e.target, '/api/search', (j) => { renderExact(j); loadStatus(); }, $('#banner')); });

$('#ff').requestSubmit();
