/* ===== CONFIGURAÇÃO: edite aqui ===== */
const CONFIG = {
  name: 'Corporação Musical Arthur Giambelli',
  short: 'Arthur Giambelli',
  whatsapp: '5519981499302',      // DDI + DDD + número, só dígitos
  youtubeKey: 'AIzaSyAgzzS8QuGuQamk7-dVnsHrTqtRi4jYS8g',                 // chave da YouTube Data API v3 (restrinja por referenciador ao domínio do site no Google Cloud)
  youtubeHandle: 'arthurgiambelli', // @ do canal (sem o @); com a chave, o site descobre sozinho a lista de vídeos
  youtubeChannelId: 'UC6_pEHE95km4mXapHR46B5Q', // opcional: ID do canal (UC...). Se preenchido, o player funciona mesmo sem chave
  links: [                        // o primeiro deve ser o YouTube; adicione outras mídias do grupo
    { nome: 'YouTube', url: 'https://www.youtube.com/@arthurgiambelli', desc: 'Concertos, gravações e o documentário Alma Sonora de Limeira' },
    { nome: 'Instagram', url: 'https://www.instagram.com/arthurgiambelli/', desc: 'Novidades e bastidores' }
  ]
};

const $ = s => document.querySelector(s);
const on = (s, f) => { const e = $(s); if (e) f(e) };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safe = u => /^https?:\/\//i.test(u) ? u : '#';
const dec = s => new DOMParser().parseFromString(s, 'text/html').documentElement.textContent;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };
const MSG = 'Olá! Vim pelo site e gostaria de falar com a banda.';
const zap = t => `https://wa.me/${CONFIG.whatsapp}${t ? '?text=' + encodeURIComponent(t) : ''}`;
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const PAGES = [['index.html', 'Início'], ['historia.html', 'História'], ['midias.html', 'Mídias'], ['agenda.html', 'Agenda'], ['noticias.html', 'Notícias'], ['contato.html', 'Contato']];
const pg = document.body.dataset.page;

/* Cabeçalho, rodapé e links (iguais em todas as páginas) */
$('#hd').innerHTML = `<div class="wrap"><a class="brand" href="index.html"><img src="img/logo.png" alt="" width="44" height="44"><span>${esc(CONFIG.short)}</span></a><button class="menu" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="nav">☰</button><nav id="nav" aria-label="Principal">${PAGES.map(([h, t]) => `<a href="${h}"${h.startsWith(pg) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></div>`;
$('#ft').innerHTML = `<div class="wrap"><span>© ${new Date().getFullYear()} ${esc(CONFIG.name)}. Limeira, SP.</span></div>`;
/* Menu recolhível em telas pequenas */
const hd = $('#hd'), mb = $('#hd .menu');
const setMenu = o => { hd.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? 'Fechar menu' : 'Abrir menu'); mb.textContent = o ? '✕' : '☰' };
mb.onclick = () => setMenu(!hd.classList.contains('open'));
$('#nav').onclick = e => { if (e.target.closest('a')) setMenu(false) };
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false) });

/* Mensagens de validação em português (em vez das do idioma do navegador) */
document.querySelectorAll('input,select,textarea').forEach(el => {
  el.addEventListener('invalid', () => el.setCustomValidity(el.validity.valueMissing ? 'Preencha este campo.' : el.validity.typeMismatch ? 'Digite um endereço válido, por exemplo https://exemplo.com.' : ''));
  el.addEventListener('input', () => el.setCustomValidity(''))
});

document.querySelectorAll('.wa').forEach(a => a.href = zap(MSG));
document.querySelectorAll('.yt').forEach(a => a.href = safe(CONFIG.links[0].url));
const insta = CONFIG.links.find(l => /instagram/i.test(l.url));
on('#ig', e => e.href = insta ? safe(insta.url) : '#');
on('#links', e => e.innerHTML = CONFIG.links.map(l => `<li><a href="${esc(safe(l.url))}" target="_blank" rel="noopener"><b>${esc(l.nome)}</b><span>${esc(l.desc)}</span></a></li>`).join(''));


/* ===== AGENDA =====
   Os eventos ficam no servidor (pasta api/ em PHP), então valem para todos os visitantes. */
let EV = [], CSRF = '';
async function api(url, metodo = 'GET', corpo) {
  const h = { Accept: 'application/json' };
  if (corpo) h['Content-Type'] = 'application/json';
  if (CSRF) h['X-CSRF-Token'] = CSRF;
  let r;
  try { r = await fetch(url, { method: metodo, headers: h, credentials: 'same-origin', body: corpo ? JSON.stringify(corpo) : undefined }) }
  catch { throw new Error('Sem conexão com o servidor. Tente de novo.') }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.erro || 'Erro no servidor (' + r.status + ').'); e.status = r.status; throw e }
  return j;
}
const sorted = () => EV.slice().sort((a, b) => (a.d + (a.h || '')).localeCompare(b.d + (b.h || '')));
const hojeISO = () => new Date().toLocaleDateString('sv-SE');

function renderEvents() {
  const el = $('#events'); if (!el) return;
  const l = sorted().filter(e => e.d >= hojeISO()).slice(0, +el.dataset.limit || 99);
  el.innerHTML = l.length ? l.map(e => {
    const [, m, d] = e.d.split('-');
    return `<li><time datetime="${esc(e.d)}"><b>${+d}</b>${MES[m - 1]}</time><div><h3>${esc(e.t)}</h3><p>${[e.h, e.l].filter(Boolean).map(esc).join('<br>')}</p>${e.u ? `<a href="${esc(safe(e.u))}" target="_blank" rel="noopener">Mais informações</a>` : ''}</div></li>`
  }).join('')
    : '<li class="empty">Ainda não há datas marcadas. Acompanhe as novidades no Instagram e no YouTube.</li>';
}
function renderAdmin() {
  const el = $('#alist'); if (!el) return;
  el.innerHTML = sorted().map(e => `<li><span>${esc(e.d.split('-').reverse().join('/'))} · ${esc(e.t)}${e.d < hojeISO() ? ' <em class="past">data passada: não aparece na Agenda</em>' : ''}</span><button data-e="${e.id}">Editar</button><button data-x="${e.id}">Excluir</button></li>`).join('') || '<li>Nenhum evento cadastrado.</li>';
}
const refresh = () => { renderEvents(); renderAdmin() };
async function carregar() {
  try { EV = (await api('api/eventos.php')).eventos }
  catch (e) {
    const el = $('#events');
    if (el) el.innerHTML = '<li class="empty">Não foi possível carregar a agenda agora. Tente de novo em instantes.</li>';
    console.warn('Agenda:', e.message); return
  }
  refresh();
}

/* Painel de administração: página sem link no site; login e gravação são feitos pelo PHP */
on('#ef', f => {
  const flash = (txt, tipo) => { const m = $('#msg'); m.textContent = txt; m.className = 'msg' + (tipo ? ' ' + tipo : ''); m.hidden = false };
  const show = ok => { $('#login').hidden = ok; $('#panel').hidden = !ok };
  const limpar = () => { f.reset(); f.k.value = ''; $('#cancel').hidden = true };
  const sair401 = e => { if (e.status === 401 || e.status === 403) { CSRF = ''; show(false); const er = $('#lerr'); er.textContent = 'Sua sessão terminou. Entre de novo.'; er.hidden = false; return true } };

  f.onsubmit = async ev => {
    ev.preventDefault();
    const edit = !!f.k.value, bt = f.querySelector('button.btn');
    const e = { t: f.t.value.trim(), d: f.d.value, h: f.h.value, l: f.l.value.trim(), u: f.u.value.trim() };
    bt.disabled = true;
    try {
      const r = edit ? await api('api/eventos.php?id=' + f.k.value, 'PUT', e) : await api('api/eventos.php', 'POST', e);
      EV = r.eventos; limpar(); refresh();
      const passado = e.d < hojeISO();
      flash(`Evento “${e.t}” ${edit ? 'atualizado' : 'salvo'}.` + (passado ? ' Atenção: a data já passou, então ele não aparece na Agenda do site.' : ''), passado ? 'warn' : '');
      const b = $(`#alist [data-e="${r.id}"]`); if (b) { const li = b.closest('li'); li.classList.add('novo'); li.scrollIntoView({ block: 'nearest' }) }
    } catch (x) { if (!sair401(x)) flash(x.message, 'warn') }
    bt.disabled = false;
  };
  $('#cancel').onclick = () => { limpar(); $('#msg').hidden = true };
  $('#alist').onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.x && confirm('Excluir este evento?')) {
      try { EV = (await api('api/eventos.php?id=' + b.dataset.x, 'DELETE')).eventos; refresh(); flash('Evento excluído.') }
      catch (x) { if (!sair401(x)) flash(x.message, 'warn') }
    }
    if (b.dataset.e) {
      const e = EV.find(x => x.id == b.dataset.e); if (!e) return;
      f.k.value = e.id; f.t.value = e.t; f.d.value = e.d; f.h.value = e.h || ''; f.l.value = e.l || ''; f.u.value = e.u || '';
      $('#cancel').hidden = false; f.scrollIntoView({ behavior: 'smooth' })
    }
  };
  $('#login').onsubmit = async ev => {
    ev.preventDefault();
    const err = $('#lerr'), pw = $('#pw'), bt = $('#login button'); err.hidden = true; pw.removeAttribute('aria-invalid');
    bt.disabled = true;
    try { CSRF = (await api('api/sessao.php', 'POST', { senha: pw.value })).csrf; pw.value = ''; show(true); f.t.focus() }
    catch (x) { err.textContent = x.message; err.hidden = false; pw.setAttribute('aria-invalid', 'true'); pw.value = ''; pw.focus() }
    bt.disabled = false;
  };
  $('#logout').onclick = async () => {
    try { await api('api/sessao.php', 'DELETE') } catch { }
    CSRF = ''; $('#msg').hidden = true; show(false); $('#pw').focus();
  };
  api('api/sessao.php').then(s => { CSRF = s.csrf; show(s.logado) }).catch(() => show(false));
});

/* ===== YOUTUBE: alimenta o player e as Notícias =====
   Com chave + @ do canal: lista os vídeos (player do mais recente e grade em Notícias).
   Só com o ID do canal: o player toca a lista de envios, sem chave.
   Sem nada disso: mostra um link para o canal. */
const YT_API = 'https://www.googleapis.com/youtube/v3/';
async function uploadsId() {
  if (CONFIG.youtubeChannelId) return 'UU' + CONFIG.youtubeChannelId.slice(2);   // UC... -> UU... = playlist de envios
  const k = CONFIG.youtubeKey, h = CONFIG.youtubeHandle;
  if (!k || !h) return '';
  const c = store.get('ytu', null);
  if (c && c.h === h) return c.id;
  const r = await fetch(`${YT_API}channels?part=contentDetails&forHandle=${encodeURIComponent(h)}&key=${k}`);
  if (!r.ok) throw new Error(r.status);
  const it = ((await r.json()).items || [])[0];
  const id = it && it.contentDetails.relatedPlaylists.uploads || '';
  if (id) store.set('ytu', { h, id });
  return id;
}
async function videos() {
  let list = '', v = [];
  try { list = await uploadsId() } catch (e) { console.warn('YouTube API:', e) }
  if (!list || !CONFIG.youtubeKey) return { list, v };
  const cache = store.get('yt', null);
  if (cache && cache.l === list && Date.now() - cache.t < 864e5) return { list, v: cache.v };   // guarda por 24 horas para poupar cota
  try {
    const r = await fetch(`${YT_API}playlistItems?part=snippet&maxResults=12&playlistId=${list}&key=${CONFIG.youtubeKey}`);
    if (!r.ok) throw new Error(r.status);
    v = (await r.json()).items.map(i => ({
      id: i.snippet.resourceId.videoId, t: dec(i.snippet.title), d: i.snippet.publishedAt,
      img: ((i.snippet.thumbnails || {}).medium || {}).url
    })).filter(x => x.img);
    store.set('yt', { t: Date.now(), l: list, v });
  } catch (e) { console.warn('YouTube API:', e); v = cache && cache.l === list ? cache.v : [] }
  return { list, v };
}
const ytFrame = (src, t) => `<iframe src="https://www.youtube-nocookie.com/embed/${src}" title="${esc(t)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
if ($('#player') || $('#news')) videos().then(({ list, v }) => {
  on('#player', e => e.innerHTML = v.length ? ytFrame(esc(v[0].id), v[0].t)
    : list ? ytFrame('videoseries?list=' + esc(list), 'Vídeos da ' + CONFIG.name)
      : `<a class="ph" href="${esc(safe(CONFIG.links[0].url))}" target="_blank" rel="noopener"><b>▶</b>Assista aos nossos concertos no YouTube</a>`);
  on('#news', e => e.innerHTML = v.length > 1
    ? v.slice(1).map(x => `<a href="https://www.youtube.com/watch?v=${esc(x.id)}" target="_blank" rel="noopener"><img src="${esc(x.img)}" alt="" loading="lazy"><time datetime="${esc(x.d)}">${new Date(x.d).toLocaleDateString('pt-BR')}</time><h3>${esc(x.t)}</h3></a>`).join('')
    : '<p class="empty">Os vídeos mais recentes do canal aparecem aqui. Enquanto isso, acompanhe o grupo no YouTube e no Instagram.</p>');
});
carregar();
