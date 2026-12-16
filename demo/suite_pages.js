/* PulseMetrics Business Suite — Mail-Style Core 5 Pages (Home, Post/Calendar, Stats, Marketing, Goal/YPP) backed by Live PulseMetrics DB/API */
(function(){
'use strict';
const {
  PL, $, E, fmt, svg, plogo, expIcon,
  prefs, savePrefs, APP, hasPerm, api, rangeQuery,
  toast, copyTextSafe, openModal, closeModal, deltaChip, multiLineChart, donutSvg, gradeTitle,
  pageHead, rangeBarHtml, wireRangeBar, nav, renderNav, renderPage, getCurTab, pullBarHtml, sumViews,
} = window.PM;

const R = window.PM_RENDERERS = window.PM_RENDERERS || {};
const W = window.PM_WIRE = window.PM_WIRE || {};

const PLAT_LIST = [
  {k:'youtube', name:'YouTube', col:'#FF0000'},
  {k:'tiktok', name:'TikTok', col:'#1fb8c0'},
  {k:'facebook', name:'Facebook', col:'#1877F2'},
  {k:'instagram', name:'Instagram', col:'#E1306C'},
];
const PLAT_NAME = {youtube:'YouTube', tiktok:'TikTok', facebook:'Facebook', instagram:'Instagram', website:'Website', line:'LINE OA'};
const PLAT_COL = {youtube:'#FF0000', tiktok:'#1fb8c0', facebook:'#1877F2', instagram:'#E1306C', website:'#2563EB', line:'#06C755'};

function wsKey(k){ return 'pm_ws' + ((APP.me && APP.me.workspace_id) || 1) + '_' + k; }
function lsGet(k, def){ try { const v = localStorage.getItem(wsKey(k)); return v ? JSON.parse(v) : def; } catch(e){ return def; } }
function lsSet(k, v){ try { localStorage.setItem(wsKey(k), JSON.stringify(v)); } catch(e){} }
function medianOf(arr){
  const a = arr.map(Number).filter(x => Number.isFinite(x) && x > 0).sort((x,y) => x - y);
  if (!a.length) return 0;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m-1] + a[m]) / 2);
}
function todayIso(){ return new Date().toISOString().slice(0, 10); }
function thDate(iso){
  if (!iso) return '—';
  const d = new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso);
  if (isNaN(d)) return iso;
  const MO = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  return `${d.getDate()} ${MO[d.getMonth()]} ${String(d.getFullYear()+543).slice(-2)}`;
}
let _sparkN = 0;
function sparkSvg(vals, col){
  if (!vals || vals.length < 2) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), sp = mx - mn || 1, Wd = 160, Ht = 34, pd = 3, id = 'spk' + (++_sparkN);
  const xy = vals.map((v,i) => [+(i/(vals.length-1)*(Wd-pd*2)+pd).toFixed(1), +(Ht-pd-((v-mn)/sp)*(Ht-pd*2)).toFixed(1)]);
  const ln = xy.map((p,i) => (i?'L':'M') + p[0] + ',' + p[1]).join(' ');
  const last = xy[xy.length - 1];
  return `<svg viewBox="0 0 ${Wd} ${Ht}" preserveAspectRatio="none" style="width:100%;height:34px;display:block;margin-top:6px"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${ln} L${last[0]},${Ht} L${xy[0][0]},${Ht} Z" fill="url(#${id})"/><path d="${ln}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="M${last[0]},${last[1]} L${last[0]},${last[1]}" stroke="${col}" stroke-width="6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}

function platUrl(plat){
  const k = String(plat || '').toLowerCase();
  const pu = (APP.dash && APP.dash.platform_urls) || {};
  if (pu[k]) return pu[k];
  const ws = (APP.dash && APP.dash.workspace) || APP.ws || {};
  const posts = APP.posts.length ? APP.posts : ((APP.dash && APP.dash.top_posts) || []);
  if (k === 'youtube') {
    if (ws.yt_channel_id) return `https://www.youtube.com/channel/${ws.yt_channel_id}`;
    const p = posts.find(x => (x.platform||'').toLowerCase() === 'youtube' && /^https?:\/\//i.test(x.source_url||''));
    return p ? p.source_url : 'https://studio.youtube.com/';
  }
  if (k === 'tiktok') {
    const p = posts.find(x => (x.platform||'').toLowerCase() === 'tiktok' && /tiktok\.com\/@[^/]+/i.test(x.source_url||''));
    if (p) { const m = p.source_url.match(/(https?:\/\/[^/]*tiktok\.com\/@[^/?#]+)/i); if (m) return m[1]; }
    return 'https://www.tiktok.com/tiktokstudio';
  }
  if (k === 'instagram') {
    const p = posts.find(x => (x.platform||'').toLowerCase() === 'instagram' && /instagram\.com\/(?!reel\/|p\/)[^/?#]+/i.test(x.source_url||''));
    if (p) { const m = p.source_url.match(/(https?:\/\/[^/]*instagram\.com\/[^/?#]+)/i); if (m) return m[1] + '/'; }
    return 'https://www.instagram.com/';
  }
  if (k === 'facebook') {
    if (ws.fb_page_id) return `https://www.facebook.com/${ws.fb_page_id}`;
    return 'https://www.facebook.com/professional_dashboard/content/content_library/';
  }
  if (k === 'gsc') return ws.gsc_site_url ? `https://search.google.com/search-console?resource_id=${encodeURIComponent(ws.gsc_site_url)}` : 'https://search.google.com/search-console';
  if (k === 'web' || k === 'website') return (ws.website_url && /^https?:\/\//i.test(ws.website_url)) ? ws.website_url : 'https://search.google.com/search-console';
  if (k === 'ga4') return 'https://analytics.google.com/';
  return '';
}

function platOpenLink(plat, label, extraStyle=''){
  const u = platUrl(plat);
  if (!u) return '';
  return `<a href="${E(u)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:8px;border:1px solid var(--bd);background:var(--surf2);color:var(--tx);text-decoration:none;font-size:11.5px;font-weight:600;white-space:nowrap;${extraStyle}" title="เปิด ${E(PLAT_NAME[plat]||plat)} ในแท็บใหม่">${E(label || 'เปิดช่อง')} ↗</a>`;
}

function clipTitleHtml(p){
  const t = E(p && p.title || '');
  const u = (p && p.source_url || '').trim();
  if (/^https?:\/\//i.test(u)) {
    return `<a href="${E(u)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;font-weight:700" title="คลิกเปิดคลิปจริง ↗" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">${t} <span style="opacity:.65;font-size:11px;font-weight:600">↗</span></a>`;
  }
  return `<b>${t}</b>`;
}

function postMediaUrls(p){
  if (!p) return [];
  const out = [];
  const add = u => { const s = String(u || '').trim(); if (s && !out.includes(s)) out.push(s); };
  if (Array.isArray(p.media_urls)) p.media_urls.forEach(add);
  else if (p.media_urls_json) {
    try { const arr = JSON.parse(p.media_urls_json); if (Array.isArray(arr)) arr.forEach(add); } catch(e){}
  }
  add(p.thumbnail_url);
  if (!out.length && String(p.platform || '').toLowerCase() === 'youtube') {
    const u = String(p.source_url || '');
    const m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/);
    const vid = (m && m[1]) || (String(p.external_id || '').length === 11 ? String(p.external_id) : '');
    if (vid && !/^demo/i.test(vid)) add(`https://i.ytimg.com/vi/${vid}/hqdefault.jpg`);
  }
  return out;
}

function postFmtMeta(p){
  const k = String((p && p.content_format) || 'video').toLowerCase();
  const pl = String((p && p.platform) || '').toLowerCase();
  const n = postMediaUrls(p).length;
  if (k === 'reels') return {k, label: pl === 'youtube' ? '🎬 คลิป · Shorts' : '🎬 คลิป · Reels', cls: 'pf-reel'};
  if (k === 'video') return {k, label: '🎥 คลิป · วิดีโอยาว', cls: 'pf-vid'};
  if (k === 'single_image') return {k, label: '🖼️ โพสต์ · ภาพเดี่ยว', cls: 'pf-img'};
  if (k === 'album') return {k, label: n > 1 ? `📚 โพสต์ · อัลบั้ม (${n} รูป)` : '📚 โพสต์ · อัลบั้ม', cls: 'pf-alb'};
  if (k === 'carousel') return {k, label: n > 1 ? `🗂️ โพสต์ · Carousel (${n})` : '🗂️ โพสต์ · Carousel', cls: 'pf-car'};
  if (k === 'link_post') return {k, label: '🔗 โพสต์ · ลิงก์', cls: 'pf-lnk'};
  return {k: 'video', label: '🎥 คลิป · วิดีโอ', cls: 'pf-vid'};
}

function postFmtBadgeHtml(p){
  const fm = postFmtMeta(p);
  return `<span class="pf-badge ${fm.cls}">${E(fm.label)}</span>`;
}

function postThumbHtml(p, sz=52){
  const urls = postMediaUrls(p);
  const src = urls[0] || '';
  const n = urls.length;
  const dur = Number((p && p.duration_s) || 0);
  let tag = '';
  if (n > 1) tag = `+${n} รูป`;
  else if (dur > 0) tag = dur >= 60 ? `${Math.floor(dur/60)}:${String(dur%60).padStart(2,'0')}` : `0:${String(dur).padStart(2,'0')}`;
  if (src) {
    return `<button type="button" class="pm-thumb" data-pmedia="${p.id}" style="width:${sz}px;height:${sz}px" title="คลิกดูรูปใหญ่ / สไลด์ทั้งหมด"><img src="${E(src)}" alt="" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><span class="pm-thumb-fb" style="display:none">${plogo(p.platform, Math.round(sz*0.42))}</span>${tag ? `<span class="pm-thumb-tag">${E(tag)}</span>` : ''}</button>`;
  }
  return `<button type="button" class="pm-thumb empty" data-pmedia="${p.id}" style="width:${sz}px;height:${sz}px" title="ยังไม่มีรูปปก — กดปุ่ม “ดึงรูปปก & โพสต์ทั้งหมด” เพื่อดึงรูป">${plogo(p.platform, Math.round(sz*0.42))}${tag ? `<span class="pm-thumb-tag">${E(tag)}</span>` : ''}</button>`;
}

function openPostMediaModal(pid){
  const all = APP.posts && APP.posts.length ? APP.posts : ((APP.dash && APP.dash.top_posts) || []);
  const p = all.find(x => Number(x.id) === Number(pid));
  if (!p) return;
  const urls = postMediaUrls(p);
  const fm = postFmtMeta(p);
  let idx = 0;
  const paint = () => {
    const curU = urls[idx] || '';
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0">
          ${plogo(p.platform, 18)}
          <span class="pf-badge ${fm.cls}">${E(fm.label)}</span>
          ${urls.length > 1 ? `<span class="chip ac">ภาพที่ ${idx + 1} / ${urls.length}</span>` : ''}
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          ${/^https?:\/\//i.test(p.source_url || '') ? `<a class="ghost" href="${E(p.source_url)}" target="_blank" rel="noopener" style="padding:4px 10px;border-radius:8px;border:1px solid var(--bd);text-decoration:none;color:var(--tx);font-size:12px">เปิดโพสต์จริง ↗</a>` : ''}
          <button type="button" class="ghost" id="pmm-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
        </div>
      </div>
      <div style="font-weight:700;font-size:14.5px;margin-bottom:4px;line-height:1.4">${E(p.title || '')}</div>
      <div class="dim" style="font-size:12px;margin-bottom:10px">${thDate(p.published_at)} · ยอดวิว <b>${fmt(p.views)}</b>${Number(p.likes||0) ? ` · ไลก์ ${fmt(p.likes)}` : ''}${Number(p.comments_count||0) ? ` · เมนต์ ${fmt(p.comments_count)}` : ''}</div>
      ${curU ? `
      <div style="position:relative;text-align:center;background:var(--surf2);border-radius:12px;padding:10px;border:1px solid var(--bd)">
        <img src="${E(curU)}" alt="" style="max-width:100%;max-height:60vh;border-radius:10px;object-fit:contain;display:block;margin:0 auto">
        ${urls.length > 1 ? `
          <div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-top:10px">
            <button type="button" class="ghost" id="pmm-prev" ${idx<=0?'disabled':''} style="padding:4px 12px;font-size:12px">◀ ภาพก่อนหน้า</button>
            <span class="dim" style="font-size:12px">${idx + 1} / ${urls.length}</span>
            <button type="button" class="ghost" id="pmm-next" ${idx>=urls.length-1?'disabled':''} style="padding:4px 12px;font-size:12px">ภาพถัดไป ▶</button>
          </div>` : ''}
      </div>` : `<div class="card dim" style="text-align:center;padding:28px">ยังไม่มีรูปปกของโพสต์นี้ในแคช — กดปุ่ม <b>“🖼️ ดึงรูปปก &amp; โพสต์ทั้งหมด”</b> ในหน้า รายชื่อโพสต์ทั้งหมด เพื่อดึงรูปจริงได้เลยครับ</div>`}`);
    if ($('pmm-cls')) $('pmm-cls').onclick = closeModal;
    if ($('pmm-prev')) $('pmm-prev').onclick = () => { idx = Math.max(0, idx - 1); paint(); };
    if ($('pmm-next')) $('pmm-next').onclick = () => { idx = Math.min(urls.length - 1, idx + 1); paint(); };
  };
  paint();
}

function wirePostMediaClicks(root){
  if (!root) return;
  root.querySelectorAll('[data-pmedia]').forEach(b => b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    openPostMediaModal(+b.dataset.pmedia);
  });
}

// ---------- Shared Live Data Loaders ----------
function homeRangeQuery(){
  const preset = prefs.homeRange || 'day';
  const cmp = (prefs.homeCmp || 'forward') === 'forward' ? 'wow' : (prefs.homeCmp || 'wow');
  const p = new URLSearchParams({preset, compare: cmp});
  if (preset === 'custom' && prefs.homeStart && prefs.homeEnd) {
    p.set('start', prefs.homeStart); p.set('end', prefs.homeEnd);
  }
  if (cmp === 'custom' && prefs.homeCmpStart && prefs.homeCmpEnd) {
    p.set('cmp_start', prefs.homeCmpStart); p.set('cmp_end', prefs.homeCmpEnd);
  }
  return p.toString();
}

async function loadHomeDash(force=false){
  const key = homeRangeQuery();
  if (!force && APP.homeDash && APP.homeDashKey === key) return;
  if (APP.loading.homeDash) return;
  APP.loading.homeDash = true;
  try {
    const [rd, rws, rl] = await Promise.all([
      api('/api/dashboard?' + key),
      (!APP.ws && hasPerm('settings')) ? api('/api/workspace') : Promise.resolve(null),
      (!APP.loaded.leads && hasPerm('leads')) ? api('/api/leads') : Promise.resolve(null),
    ]);
    if (rd && rd.ok) { APP.homeDash = rd; APP.homeDashKey = key; if (!APP.dash) { APP.dash = rd; APP.dashKey = key; } }
    if (rws && rws.ok) { APP.ws = rws.workspace; APP.syncLogs = rws.sync_logs || []; APP.dataDir = rws.data_dir || ''; }
    if (rl && rl.ok) { APP.leads = rl.leads || []; APP.leadPosts = rl.posts || []; APP.leadSummary = rl.summary || APP.leadSummary; if (rl.sla_minutes) APP.inboxSla = Number(rl.sla_minutes); if (typeof rl.courtesy_guard === 'boolean') APP.courtesyGuard = rl.courtesy_guard; APP.loaded.leads = true; }
  } finally {
    APP.loading.homeDash = false;
    if (getCurTab() === 'home') renderPage();
  }
}

async function loadDash(force=false){
  const key = rangeQuery();
  if (!force && APP.dash && APP.dashKey === key) return;
  if (APP.loading.dash) return;
  APP.loading.dash = true;
  try {
    const [rd, rws, rl] = await Promise.all([
      api('/api/dashboard?' + key),
      hasPerm('settings') ? api('/api/workspace') : Promise.resolve(null),
      (!APP.loaded.leads && hasPerm('leads')) ? api('/api/leads') : Promise.resolve(null),
    ]);
    if (rd && rd.ok) { APP.dash = rd; APP.dashKey = key; }
    if (rws && rws.ok) { APP.ws = rws.workspace; APP.syncLogs = rws.sync_logs || []; APP.dataDir = rws.data_dir || ''; }
    if (rl && rl.ok) { APP.leads = rl.leads || []; APP.leadPosts = rl.posts || []; APP.leadSummary = rl.summary || APP.leadSummary; if (rl.sla_minutes) APP.inboxSla = Number(rl.sla_minutes); if (typeof rl.courtesy_guard === 'boolean') APP.courtesyGuard = rl.courtesy_guard; APP.loaded.leads = true; }
  } finally {
    APP.loading.dash = false;
    if (['home','stats','marketing','goal'].includes(getCurTab())) { renderNav(); renderPage(); }
  }
}

async function loadWebsite(force=false){
  const key = rangeQuery();
  if (!force && APP.web && APP.webKey === key) return;
  if (APP.loading.web) return;
  APP.loading.web = true;
  try {
    const [rw, rd, rws] = await Promise.all([
      api('/api/website?' + key),
      api('/api/dashboard?' + key),
      hasPerm('settings') ? api('/api/workspace') : Promise.resolve(null),
    ]);
    if (rw && rw.ok) { APP.web = rw; APP.webKey = key; }
    if (rd && rd.ok) { APP.dash = rd; APP.dashKey = key; }
    if (rws && rws.ok) { APP.ws = rws.workspace; APP.syncLogs = rws.sync_logs || []; }
  } finally {
    APP.loading.web = false;
    if (getCurTab() === 'website') renderPage();
  }
}

// live calendar sync: re-read /api/calendar on page entry, every 30s, on tab focus and on demand;
// re-render only when something changed and the user is not typing / in a dialog
let CAL_SIG = '', CAL_SYNC_AT = 0, CAL_SYNCING = false;
const calSig = items => JSON.stringify((items || []).map(x => [x.id, x.plan_date, x.plan_time, x.status, x.title, x.platform, x.campaign, x.virtual ? 1 : 0]));
const calBusy = () => { const a = document.activeElement, ov = $('quoteOv'); return !!((ov && ov.classList.contains('open')) || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('#page'))); };
// delete a queue item (id>0) or drop a pulled clip from the calendar (id<0); re-read to prove it is really gone
async function calDelete(id){
  const r = await api('/api/calendar', {method:'POST', body:{action:'delete', id}});
  if (!(r && r.ok)) return toast('ลบไม่สำเร็จ: ' + ((r && r.error) || 'เซิร์ฟเวอร์ไม่ตอบ — ลองปิดแล้วเปิดแอปใหม่'), 'bad');
  await loadPostsAndCalendar(true);
  if ((APP.calendar || []).some(x => x.id === id)) toast('สั่งลบแล้วแต่รายการยังอยู่ — ให้ปิดแล้วเปิดแอป PulseMetrics ใหม่ 1 ครั้ง (เซิร์ฟเวอร์ยังเป็นเวอร์ชันเก่า)', 'warn');
  else toast(id < 0 ? 'ลบออกจากปฏิทินแล้ว (คลิปยังอยู่บนแพลตฟอร์ม)' : 'ลบรายการปฏิทินแล้ว', 'ok');
}
async function calSyncNow(manual){
  if (CAL_SYNCING || !hasPerm('calendar')) return;
  CAL_SYNCING = true;
  try {
    const r = await api('/api/calendar');
    if (!(r && r.ok)) { if (manual) toast('โหลดปฏิทินไม่สำเร็จ ลองใหม่อีกครั้ง', 'bad'); return; }
    CAL_SYNC_AT = Date.now();
    const items = r.items || [], sig = calSig(items), changed = sig !== CAL_SIG;
    if (changed) { APP.calendar = items; CAL_SIG = sig; }
    const lbl = $('cg-sync-at'); if (lbl) lbl.textContent = new Date(CAL_SYNC_AT).toTimeString().slice(0, 8);
    if (getCurTab() === 'post' && (manual || (changed && !calBusy()))) renderPage();
    if (manual) toast(changed ? 'อัปเดตปฏิทินเป็นข้อมูลล่าสุดแล้ว ✓' : 'ปฏิทินเป็นข้อมูลล่าสุดอยู่แล้ว ✓', 'ok');
  } finally { CAL_SYNCING = false; }
}
setInterval(() => { if (!document.hidden && getCurTab() === 'post' && APP.loaded.posts) calSyncNow(false); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && getCurTab() === 'post' && APP.loaded.posts) calSyncNow(false); });

async function loadPostsAndCalendar(force=false){
  if (!force && APP.loaded.posts) return;
  if (APP.loading.posts) return;
  APP.loading.posts = true;
  try {
    const [rp, rc, re, ri] = await Promise.all([
      api('/api/posts'),
      hasPerm('calendar') ? api('/api/calendar') : Promise.resolve(null),
      hasPerm('calendar') ? api('/api/evergreen') : Promise.resolve(null),
      api('/api/ideas'),
    ]);
    if (rp && rp.ok) APP.posts = rp.posts || [];
    if (rc && rc.ok) { APP.calendar = rc.items || []; APP.calMeta = rc.meta || null; APP.calCounts = rc.workflow_counts || null; APP.calByBrand = rc.by_brand || {}; CAL_SIG = calSig(APP.calendar); CAL_SYNC_AT = Date.now(); }
    if (re && re.ok) APP.evergreen = re.items || re.posts || [];
    if (ri && ri.ok) APP.ideas = ri.ideas || [];
    APP.loaded.posts = true;
  } finally {
    APP.loading.posts = false;
    if (['home','post','stats','marketing','goal'].includes(getCurTab())) renderPage();
  }
}

async function loadCompetitors(force=false){
  if (!force && APP.loaded.comp) return;
  if (APP.loading.comp) return;
  APP.loading.comp = true;
  try {
    const [rc, re] = await Promise.all([
      api('/api/competitors'),
      hasPerm('calendar') ? api('/api/evergreen') : Promise.resolve(null),
    ]);
    if (rc && rc.ok) APP.competitors = rc.competitors || [];
    if (re && re.ok) APP.evergreen = re.items || re.posts || [];
    APP.loaded.comp = true;
  } finally {
    APP.loading.comp = false;
    if (getCurTab() === 'marketing') renderPage();
  }
}

async function loadGoals(force=false){
  if (!force && APP.loaded.goals) return;
  if (APP.loading.goals) return;
  APP.loading.goals = true;
  try {
    const r = await api('/api/goals');
    if (r && r.ok) APP.goals = r.goals || [];
    APP.loaded.goals = true;
  } finally {
    APP.loading.goals = false;
    if (getCurTab() === 'goal') renderPage();
  }
}

// ripple from the pointer on the sync / login buttons
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('[data-lsync],#sync-all-live,#home-chk-login');
  if (!b || b.disabled) return;
  const r = b.getBoundingClientRect(), z = Math.max(r.width, r.height) * 2, sp = document.createElement('span');
  sp.style.cssText = `position:absolute;border-radius:50%;background:currentColor;pointer-events:none;width:${z}px;height:${z}px;left:${e.clientX - r.left - z/2}px;top:${e.clientY - r.top - z/2}px`;
  b.style.position = 'relative'; b.style.overflow = 'hidden'; b.appendChild(sp);
  sp.animate([{transform:'scale(0)', opacity:.3}, {transform:'scale(1)', opacity:0}], {duration:550, easing:'ease-out'}).onfinish = () => sp.remove();
});
async function syncConnector(plat){
  if (APP.syncing) return;
  APP.syncing = plat;
  renderPage();
  try {
    const r = await api('/api/connectors/sync', {method:'POST', body:{platform: plat}});
    if (r && r.ok && Array.isArray(r.results)) {
      APP.lastSync = r.results;
      const bad = r.results.filter(x => !x.ok && !x.skipped);
      toast(r.message || 'ซิงก์ทุกช่องเสร็จแล้ว', r.synced_ok > 0 ? 'ok' : 'warn');
      if (bad.length) toast('ไม่สำเร็จ: ' + bad.map(x => x.label || x.platform).join(', ') + ' — ดูรายละเอียดที่ ตั้งค่า > เชื่อมต่อ API', 'warn');
      APP.syncing = '';
      await Promise.all([loadDash(true), loadPostsAndCalendar(true)]);
      return;
    }
    if (r && r.ok) {
      toast(r.message || `ซิงก์ ${plat.toUpperCase()} เรียบร้อยแล้ว ✓`, 'ok');
      APP.syncing = '';
      await Promise.all([loadDash(true), loadPostsAndCalendar(true)]);
      return;
    }
    toast((r && r.error) || 'ซิงก์ไม่สำเร็จ — ตรวจสอบการตั้งค่า API Key ในหน้าตั้งค่า', 'warn');
    if (plat === 'ga4' || plat === 'gsc') openGaSettingsModal();
  } finally {
    APP.syncing = '';
    renderPage();
  }
}

async function syncGSheetsNow(){
  toast('กำลังส่งออก 6 ชีตไปยัง Google Sheets…', 'ok');
  const r = await api('/api/export/gsheets', {
    method:'POST',
    body:{preset:prefs.rangePreset, start:prefs.rangeStart, end:prefs.rangeEnd, compare:prefs.rangeCompare},
  });
  if (r && r.ok) toast(r.message || 'ซิงก์ข้อมูล 6 แท็บขึ้น Google Sheets สำเร็จ ✓', 'ok');
  else toast((r && r.error) || 'ยังไม่ได้ใส่ Google Sheet ID / Service Account ในหน้าตั้งค่า', 'warn');
}

async function openGaSettingsModal(){
  if (!APP.ws && hasPerm('settings')) {
    const rws = await api('/api/workspace');
    if (rws && rws.ok) { APP.ws = rws.workspace; APP.syncLogs = rws.sync_logs || []; }
  }
  const w = APP.ws || {};
  const cs = (w.api_config_status && w.api_config_status.google_service_account_json) || {};
  openModal(`
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px">
      <div style="display:flex;align-items:center;gap:9px">${plogo('ga4',24)}<div><b style="font-size:16px">ตั้งค่าเชื่อมต่อเว็บเพจ &amp; Google Analytics (GA4)</b><div class="dim">ใช้ Google Service Account JSON ชุดเดียวกันได้ทั้ง GA4, Search Console และ Sheets</div></div></div>
      <button type="button" class="ghost" id="ga-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
    </div>
    <div id="ga-msg" class="dim" style="margin-bottom:8px;font-size:12.5px"></div>
    <div style="display:grid;gap:9px">
      <div><label class="dim">เว็บไซต์หลัก (Website URL)</label><input id="ga-web" value="${E(w.website_url||'')}" placeholder="https://example.com"></div>
      <div class="grid g2" style="gap:8px">
        <div><label class="dim">GA4 Property ID</label><input id="ga-prop" value="${E(w.ga4_property_id||'')}" placeholder="properties/123456789"></div>
        <div><label class="dim">Search Console Site URL</label><input id="ga-gsc" value="${E(w.gsc_site_url||'')}" placeholder="https://example.com/"></div>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;margin-bottom:4px"><label class="dim">Google Service Account JSON (เว้นว่าง = ใช้ของเดิม)</label><span class="chip ${cs.configured?'ok':'warn'}">${cs.configured?'ตั้งค่าแล้ว':'ยังไม่ใส่คีย์'}</span></div>
        <textarea id="ga-sa" rows="3" placeholder='{"type":"service_account",...}'></textarea>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
        <button type="button" class="ghost" id="ga-save">${svg('save')} บันทึก</button>
        <button type="button" id="ga-save-sync">${svg('refresh')} บันทึก &amp; ซิงก์ GA4</button>
      </div>
    </div>`);
  $('ga-cls').onclick = closeModal;
  const doSave = async () => {
    const body = {website_url:$('ga-web').value.trim(), ga4_property_id:$('ga-prop').value.trim(), gsc_site_url:$('ga-gsc').value.trim()};
    if ($('ga-sa').value.trim()) body.api_credentials = {google_service_account_json:$('ga-sa').value.trim()};
    const r = await api('/api/workspace', {method:'POST', body});
    if (r && r.ok) { toast('บันทึกการตั้งค่า GA4 แล้ว ✓', 'ok'); return true; }
    toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn'); return false;
  };
  $('ga-save').onclick = async () => { if (await doSave()) closeModal(); };
  $('ga-save-sync').onclick = async () => { if (await doSave()) { closeModal(); syncConnector('ga4'); } };
}

// ============================================================================
// 1. HOME — แดชบอร์ดหลัก (ถอดแบบจาก Mail page_home)
// ============================================================================
// a clip really out on a platform: a real link, and not scheduled for later (app placeholders carry /site?utm links)
function isRealPost(r){
  const n = new Date(), p = v => String(v).padStart(2, '0');
  const nowS = `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())} ${p(n.getHours())}:${p(n.getMinutes())}`;
  return /^https?:\/\//i.test(r.source_url || '') && String(r.published_at || '') <= nowS;
}
function getHomeSpikes(){
  const posts = APP.posts || [];
  const byPlat = {};
  posts.forEach(p => { const k = (p.platform||'facebook').toLowerCase(); (byPlat[k] = byPlat[k] || []).push(Number(p.views||0)); });
  const med = {};
  Object.keys(byPlat).forEach(k => med[k] = Math.max(100, medianOf(byPlat[k])));
  const dis = lsGet('spike_dis', {});
  return posts.map(p => {
    const k = (p.platform||'facebook').toLowerCase();
    const m = med[k] || 1000;
    const ratio = +(Number(p.views||0) / m).toFixed(1);
    return {...p, ratio, med: m, seen: !!dis[p.id]};
  }).filter(p => p.ratio >= 1.8).sort((a,b) => b.ratio - a.ratio).slice(0, 6);
}

function downloadDigestPng(wsName, clipsNow, viewsNow, leadsNow, mvp, perPlat){
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 620;
  const g = cv.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 1080, 620);
  grd.addColorStop(0, '#171324'); grd.addColorStop(1, '#2d1633');
  g.fillStyle = grd; g.fillRect(0, 0, 1080, 620);
  g.fillStyle = '#FF6FAE'; g.fillRect(0, 0, 1080, 10);
  g.fillStyle = '#ffffff'; g.font = 'bold 34px Segoe UI, sans-serif';
  g.fillText(wsName + ' · Weekly Digest', 44, 74);
  g.fillStyle = '#cfc6da'; g.font = '20px Segoe UI, sans-serif';
  g.fillText('สรุปผลงานประจำสัปดาห์ · วันที่ ' + thDate(todayIso()), 44, 108);
  const cards = [
    ['โพสต์ / คลิปทั้งหมด', fmt(clipsNow) + ' คลิป', 'บันทึกในฐานข้อมูล'],
    ['ยอดวิวรวมทุกช่อง', fmt(viewsNow) + ' วิว', 'FB + YouTube + TikTok + IG'],
    ['ลูกค้าทัก / แชทงาน', fmt(leadsNow) + ' ราย', 'จากทุกช่องทาง'],
  ];
  cards.forEach((c, i) => {
    const x = 44 + i * 338, y = 140, w = 318, h = 142;
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.roundRect(x, y, w, h, 16); g.fill();
    g.fillStyle = '#cfc6da'; g.font = '18px Segoe UI, sans-serif'; g.fillText(c[0], x + 20, y + 38);
    g.fillStyle = '#ffffff'; g.font = 'bold 32px Segoe UI, sans-serif'; g.fillText(c[1], x + 20, y + 86);
    g.fillStyle = '#FF9DC8'; g.font = '16px Segoe UI, sans-serif'; g.fillText(c[2], x + 20, y + 120);
  });
  g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.roundRect(44, 306, 992, 160, 16); g.fill();
  g.fillStyle = '#FF9DC8'; g.font = 'bold 18px Segoe UI, sans-serif'; g.fillText('แยกตามแพลตฟอร์ม', 66, 340);
  perPlat.forEach((p, i) => {
    const x = 66 + i * 242, y = 366;
    g.fillStyle = p.col; g.fillRect(x, y, 10, 74);
    g.fillStyle = '#ffffff'; g.font = 'bold 20px Segoe UI, sans-serif'; g.fillText(p.name, x + 20, y + 22);
    g.fillStyle = '#f3eee4'; g.font = 'bold 24px Segoe UI, sans-serif'; g.fillText(fmt(p.views) + ' วิว', x + 20, y + 52);
    g.fillStyle = '#cfc6da'; g.font = '16px Segoe UI, sans-serif'; g.fillText(p.n + ' คลิป', x + 20, y + 74);
  });
  g.fillStyle = 'rgba(255,111,174,0.16)'; g.beginPath(); g.roundRect(44, 490, 992, 90, 16); g.fill();
  g.fillStyle = '#FF9DC8'; g.font = 'bold 17px Segoe UI, sans-serif'; g.fillText('คลิป MVP เด่นสุด', 66, 522);
  g.fillStyle = '#ffffff'; g.font = 'bold 22px Segoe UI, sans-serif';
  g.fillText(mvp ? `${PLAT_NAME[mvp.platform]||mvp.platform} · ${String(mvp.title||'').slice(0,48)} (${fmt(mvp.views)} วิว)` : 'ยังไม่มีข้อมูลคลิป', 66, 558);
  const a = document.createElement('a');
  a.href = cv.toDataURL('image/png');
  a.download = `Weekly_Digest_${todayIso()}.png`;
  a.click();
}

R.home = function(){
  const d = APP.homeDash || APP.dash || {};
  const cur = d.current || {};
  const prevD = d.previous || {};
  const dltD = d.delta || {};
  const hrng = d.range || {};
  const ser = (d.series && d.series.current) || [];
  const ls = APP.leadSummary || {};
  const posts = APP.posts.length ? APP.posts : (d.top_posts || []);
  const cal = APP.calendar || [];
  const openCm = APP.comments.filter(c => !c.replied).length;
  const newDm = Number(ls.new || 0);
  const nextCal = cal.filter(x => x.status !== 'published').slice(0, 4);
  const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || APP.ws || {name:'PulseMetrics'};
  const wsName = curWs.name || 'PulseMetrics';
  const hide = prefs.homeHide || {};
  const busy = APP.syncing;

  const hr = new Date().getHours();
  const gr = hr>=5&&hr<12 ? 'สวัสดีตอนเช้า' : hr>=12&&hr<17 ? 'สวัสดีตอนบ่าย' : hr>=17&&hr<21 ? 'สวัสดีตอนเย็น' : 'สวัสดีตอนดึก';
  const WD = ['วันอาทิตย์','วันจันทร์','วันอังคาร','วันพุธ','วันพฤหัสบดี','วันศุกร์','วันเสาร์'];
  const MO = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  const now = new Date();
  const dtxt = `${WD[now.getDay()]}ที่ ${now.getDate()} ${MO[now.getMonth()]} ${now.getFullYear()+543}`;

  const totalViews = sumViews(posts);
  const realPosts = posts.filter(isRealPost);
  const pubDays = new Set(realPosts.map(p => String(p.published_at||'').slice(0,10)).filter(Boolean)).size;
  const todoList = [];
  if (newDm) todoList.push({level:'bad', text:`แชท & ติดต่องานใหม่รอตอบ ${newDm} ราย`, go:'dm', btn:'เปิดแชท'});
  if (openCm) todoList.push({level:'warn', text:`คอมเมนต์ลูกค้าที่ยังไม่ได้ตอบ ${openCm} รายการ`, go:'inbox', btn:'ตอบคอมเมนต์'});
  if (!nextCal.length) todoList.push({level:'warn', text:'ปฏิทินคิวลงคลิปว่างอยู่ — เพิ่มคิวลงคลิปรอบถัดไป', go:'post', btn:'จัดคิวลงคลิป'});
  else todoList.push({level:'ok', text:`มีคิวรอลงในปฏิทิน ${nextCal.length} คลิป (ถัดไป ${thDate(nextCal[0].plan_date)})`, go:'post', btn:'ดูปฏิทิน'});

  const brief = todoList.slice(0, 3);
  const chStats = d.channel_stats || {};
  const chFol = chStats.followers || {};
  const totalFollowers = Number(chStats.total_followers || 0);
  const perPlat = PLAT_LIST.map(pl => {
    const pRows = posts.filter(x => (x.platform||'').toLowerCase() === pl.k);
    let views = pRows.reduce((a,b) => a + Number(b.views||0), 0);
    if (pl.k === 'facebook' && cur.fb_views) views = Math.max(views, Number(cur.fb_views));
    if (pl.k === 'youtube' && cur.yt_views) views = Math.max(views, Number(cur.yt_views));
    const med = medianOf(pRows.map(x => x.views));
    const fObj = chFol[pl.k] || {};
    const fPts = (fObj.points || []).map(x => Number(x[1]||0));
    const serPts = pl.k === 'facebook' ? ser.map(x => Number(x.fb_views||0)) : pl.k === 'youtube' ? ser.map(x => Number(x.yt_views||0)) : [];
    const postPts = pRows.slice(0,10).map(x => Number(x.views||0)).reverse();
    const sp = fPts.length >= 2 ? fPts : (serPts.length >= 2 && Math.max(...serPts) > 0 ? serPts : postPts);
    return {...pl, n:pRows.length, views, med, fol:Number(fObj.now||0), rate:fObj.rate, sp};
  });

  // Daily Game Plan (persisted per day)
  const planKey = 'plan_' + todayIso();
  const planDone = lsGet(planKey, {});
  const planItems = [
    {key:'dm', text:`เช็กและตอบแชท & ติดต่องาน (${newDm} ใหม่)`, go:'dm', btn:'เปิดแชท'},
    {key:'cm', text:`ตอบคอมเมนต์แฟนคลับ (${openCm} รอตอบ)`, go:'inbox', btn:'เปิดคอมเมนต์'},
    {key:'post', text:`ตรวจคิวลงคลิปวันนี้ / เพิ่มคิวในปฏิทิน (${nextCal.length} คิว)`, go:'post', btn:'ปฏิทิน'},
    {key:'stats', text:'เช็กคลิปกำลังพุ่งและสถิติเทียบยอดวิวปกติ', go:'stats', btn:'ดูสถิติ'},
  ];
  const nDone = planItems.filter(x => planDone[x.key]).length;
  const pPct = Math.round(100 * nDone / planItems.length);

  // Content Pipeline 4 cols
  const pipeCols = [
    {label:'ไอเดียที่จดไว้', n:APP.ideas.length, sub:'สมุดจดไอเดีย (Alt+N)', go:'ideas', samples:APP.ideas.slice(0,2).map(x=>x.title)},
    {label:'วางแผนในปฏิทิน', n:cal.filter(x=>x.status==='planned').length, sub:'รอถ่ายทำ / ตัดต่อ', go:'post', samples:cal.filter(x=>x.status==='planned').slice(0,2).map(x=>x.title)},
    {label:'กำลังทำ', n:cal.filter(x=>x.status==='in_progress').length, sub:'กำลังเตรียมลงช่อง', go:'post', samples:cal.filter(x=>x.status==='in_progress').slice(0,2).map(x=>x.title)},
    {label:'ลงแล้วในฐานข้อมูล', n:posts.length, sub:'ติดตามยอดวิว & ลีดจริง', go:'stats', samples:posts.slice(0,2).map(x=>x.title)},
  ];

  const mvp = [...posts].sort((a,b) => Number(b.views||0) - Number(a.views||0))[0] || null;
  const spikes = getHomeSpikes();
  // ---- Mail-style week numbers (all local, 0 tokens) ----
  const isoAgo = n => { const x = new Date(); x.setDate(x.getDate() - n); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
  const pday = r => String(r.published_at || '').slice(0, 10);
  const wkFrom = isoAgo(6), pwkFrom = isoAgo(13);
  const wk = posts.filter(r => pday(r) >= wkFrom), pwk = posts.filter(r => pday(r) >= pwkFrom && pday(r) < wkFrom);
  const wkViews = sumViews(wk), pwkViews = sumViews(pwk);
  const viewsPct = pwkViews ? Math.round(100 * (wkViews - pwkViews) / pwkViews) : null;
  const pubSet = new Set(posts.map(pday).filter(Boolean));
  const wkDays = new Set(wk.map(pday)).size;
  let streak = 0; for (let i = 0; i < 30; i++) { if (pubSet.has(isoAgo(i))) streak++; else if (i > 0) break; }
  const ddmm = iso => iso ? `${iso.slice(8,10)}/${iso.slice(5,7)}` : '—';
  const bufDays = new Set(cal.filter(x => x.status !== 'published' && String(x.plan_date||'') >= isoAgo(0) && String(x.plan_date||'') <= isoAgo(-10)).map(x => x.plan_date)).size;
  const staleN = PLAT_LIST.filter(pl => { const u = (chFol[pl.k] || {}).updated; return !u || u < isoAgo(2); }).length;
  const hAxes = [
    {label:'ความสม่ำเสมอลงคลิป', score:Math.min(20, Math.round(wkDays * 2.5 + Math.min(3, streak) * 1.2)), go:'post', btn:'จัดคิวลงคลิป', tip:`ลงแล้ว ${wkDays}/7 วันในสัปดาห์นี้ (ต่อเนื่อง ${streak} วัน)`},
    {label:'โมเมนตัมยอดวิว 7 วัน', score:viewsPct == null ? 14 : Math.max(4, Math.min(20, Math.round(13 + viewsPct / 10))), go:'stats', btn:'ดูวิเคราะห์ช่อง', tip:viewsPct == null ? 'เก็บข้อมูลสัปดาห์แรก' : `${viewsPct > 0 ? '+' : ''}${viewsPct}% เทียบสัปดาห์ก่อน`},
    {label:'ความไวตอบคอมเมนต์', score:openCm === 0 ? 20 : openCm <= 5 ? 16 : openCm <= 15 ? 11 : 6, go:'inbox', btn:'ไปตอบเมนต์', tip:openCm ? `ค้างตอบ ${openCm} คอมเมนต์` : 'ตอบครบหมดแล้ว!'},
    {label:'สต็อกคิวบนปฏิทิน', score:Math.min(20, bufDays * 3), go:'post', btn:'เติมคิวปฏิทิน', tip:`มีคิวรองรับ ${bufDays} วันใน 10 วันข้างหน้า`},
    {label:'ความสดของข้อมูล & ซิงก์', score:Math.max(2, 20 - staleN * 5), go:'settings', btn:'เช็กการเชื่อมต่อ', tip:staleN ? `ข้อมูลเก่ากว่า 2 วัน ${staleN} ช่อง — กดดึงข้อมูล` : 'ซิงก์ครบทุกช่อง ✓'},
  ];
  const hTotal = hAxes.reduce((a, b) => a + b.score, 0);
  const hGrade = hTotal >= 90 ? 'A+' : hTotal >= 80 ? 'A' : hTotal >= 65 ? 'B' : hTotal >= 50 ? 'C' : 'D';
  const hWeak = hAxes.reduce((a, b) => b.score < a.score ? b : a, hAxes[0]);
  const hCol = sc => sc >= 14 ? 'var(--ok)' : sc >= 9 ? 'var(--ac)' : '#d97706';
  const isoWeek = () => { const t = new Date(); t.setHours(0,0,0,0); t.setDate(t.getDate() + 3 - (t.getDay() + 6) % 7); const w1 = new Date(t.getFullYear(), 0, 4); return `${t.getFullYear()}-W${String(1 + Math.round(((t - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7)).padStart(2,'0')}`; };
  const wkKey = isoWeek(), wkNotes = lsGet('wknotes_' + wkKey, {});
  const quickTiles = [
    {k:'stats', ic:'chart', title:'สถิติ & วิเคราะห์', sub:'เทียบยอดวิวปกติ · แนวโน้ม · ทดลอง A/B', bd:''},
    {k:'marketing', ic:'megaphone', title:'การตลาด & กลยุทธ์', sub:'แคปชันได้ผล · คลังฮุกปัง', bd:''},
    {k:'post', ic:'upload', title:'ปฏิทิน & ลงคลิป', sub:'TikTok + FB + YT + IG & ตารางคิว', bd:nextCal.length ? String(nextCal.length) : ''},
    {k:'dm', ic:'send', title:'แชท & ติดต่องาน', sub:'แชทลูกค้า B2B · ส่งต่อ Sales/Technical · ใบเสนอราคา', bd:newDm ? String(newDm) : ''},
    {k:'inbox', ic:'chats', title:'คอมเมนต์ & แฟนคลับ', sub:'ทุกแพลตฟอร์ม · ขุดไอเดีย · แฟนคลับ VIP', bd:openCm ? String(openCm) : ''},
  ];

  const secHealth = hide.health ? '' : `
  <div class="card" id="hsec-health" data-hcard="1" style="margin-bottom:14px;display:flex;align-items:center;gap:20px;flex-wrap:wrap;cursor:pointer">
    <div class="hs-ring" style="--p:${hTotal};width:84px;height:84px"><div style="width:64px;height:64px;flex-direction:column;line-height:1.1"><span>${hTotal}</span><small style="font-size:10.5px;font-weight:700;color:var(--dim)">เกรด ${hGrade}</small></div></div>
    <div style="flex:1;min-width:280px">
      <b style="font-size:17px">คะแนนสุขภาพช่อง ${E(wsName)} (Channel Health Score)</b>
      <div class="dim" style="font-size:12.5px;margin:4px 0 8px">จุดดันคะแนนสัปดาห์นี้: <b style="color:var(--ac-ink)">${E(hWeak.label)}</b> (${E(hWeak.tip)}) <button type="button" class="ghost" data-nav="${hWeak.go}" style="padding:2px 10px;font-size:12px;margin-left:6px">${E(hWeak.btn)}</button></div>
      ${hAxes.map(ax => `<div style="display:flex;align-items:center;gap:10px;margin:5px 0;font-size:13px"><span style="width:190px;flex:none">${E(ax.label)}</span><div class="bar" style="flex:1;margin:0"><i style="width:${ax.score * 5}%;background:${hCol(ax.score)}"></i></div><b style="width:48px;text-align:right;color:${hCol(ax.score)}">${ax.score}/20</b></div>`).join('')}
    </div>
  </div>`;

  const secNotes = hide.notes ? '' : `
  <div class="card" id="hsec-notes" style="margin-bottom:14px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <div><b style="font-size:17px">สมุดทบทวนรายสัปดาห์ &amp; การ์ดสรุป (${wkKey})</b> <span class="dim" style="font-size:12.5px">ผูกกับผลงานจริง 7 วัน (${fmt(wkViews)} วิว · ${wk.length} คลิป)</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" id="wk-save" style="padding:6px 12px;font-size:12.5px">บันทึกโน้ตสัปดาห์นี้</button><button type="button" class="ghost" id="wk-png" style="padding:6px 12px;font-size:12.5px">สร้างการ์ดสรุปสัปดาห์ (PNG)</button></div>
    </div>
    <div class="grid g3">
      <label class="dim" style="font-size:12px">สิ่งที่เวิร์กที่สุดสัปดาห์นี้<textarea id="wk-win" rows="3" placeholder="เช่น คลิป Roblox ผี 25 วิได้วิวพุ่ง..." style="width:100%;margin-top:4px">${E(wkNotes.win || '')}</textarea></label>
      <label class="dim" style="font-size:12px">สิ่งที่จะปรับปรุงสัปดาห์หน้า<textarea id="wk-fix" rows="3" placeholder="เช่น ย่นช่วงปูเรื่อง 3 วินาทีแรกให้กระชับขึ้น..." style="width:100%;margin-top:4px">${E(wkNotes.fix || '')}</textarea></label>
      <label class="dim" style="font-size:12px">เป้าหมายหลักสัปดาห์หน้า<textarea id="wk-goal" rows="3" placeholder="เช่น ลงครบ 5 วัน + ปิดดีลสปอน 1 งาน..." style="width:100%;margin-top:4px">${E(wkNotes.goal || '')}</textarea></label>
    </div>
  </div>`;

  const chkIso = lsGet('login_check', '');
  const lastChk = chkIso ? (() => { const x = new Date(chkIso); return isNaN(x) ? '' : `${String(x.getDate()).padStart(2,'0')}/${String(x.getMonth()+1).padStart(2,'0')} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; })() : '';

  const parseUtc = iso => {
    const s = String(iso || '').trim();
    if (!s) return null;
    const d = new Date(s.includes('T') ? s : (s.replace(' ', 'T') + 'Z'));
    return isNaN(d.getTime()) ? null : d;
  };
  const fmtThaiDt = iso => {
    const d = parseUtc(iso);
    if (!d) return 'ยังไม่เคยซิงก์';
    const yy = String((d.getFullYear() + 543) % 100).padStart(2, '0');
    return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${yy} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')} น.`;
  };
  const fmtThaiDay = ymd => {
    const s = String(ymd || '').slice(0, 10);
    if (s.length < 10) return '—';
    const [y, m, d] = s.split('-');
    const yy = String((Number(y) + 543) % 100).padStart(2, '0');
    return `${d}/${m}/${yy}`;
  };
  const dcRaw = (APP.ws && APP.ws.data_status) || null;
  const dcSpecs = [
    {k:'youtube', name:'YouTube', logo:'youtube', method:'API'},
    {k:'tiktok', name:'TikTok', logo:'tiktok', method:'เบราว์เซอร์'},
    {k:'facebook', name:'Facebook', logo:'facebook', method:'เบราว์เซอร์'},
    {k:'instagram', name:'Instagram', logo:'instagram', method:'API + เบราว์เซอร์'},
    {k:'ga4', name:'Google GA4', logo:'ga4', method:'Google API'},
    {k:'gsc', name:'Search Console', logo:'web', method:'Google API'},
  ];
  const dcItems = dcSpecs.map(sp => {
    const ch = (dcRaw && dcRaw.channels && dcRaw.channels[sp.k]) || {};
    const lo = (APP.ws && APP.ws.last_ok) || {};
    const lastOk = ch.last_ok || [lo['browser_' + sp.k], lo[sp.k]].filter(Boolean).sort().pop() || '';
    const okDate = parseUtc(lastOk);
    const ageH = okDate ? (Date.now() - okDate.getTime()) / 36e5 : Infinity;
    const bs = (APP.browserStatus && APP.browserStatus.platforms && APP.browserStatus.platforms[sp.k]) || null;
    let dmin = ch.date_min || '', dmax = ch.date_max || '';
    if (!dmin && ['youtube','tiktok','facebook','instagram'].includes(sp.k)) {
      const ds = posts.filter(r => (r.platform||'').toLowerCase() === sp.k).map(pday).filter(Boolean).sort();
      if (ds.length) { dmin = ds[0]; dmax = ds[ds.length - 1]; }
    }
    let state = 'none', pill = 'ยังไม่เชื่อม', errMsg = '';
    if (bs && bs.expired) {
      state = 'err'; pill = 'Session หมดอายุ'; errMsg = 'การล็อกอินเบราว์เซอร์หมดอายุ — กดล็อกอินใหม่เพื่อดึงข้อมูลต่อ';
    } else if (ch.last_status === 'error' && ch.last_error) {
      state = 'err'; pill = 'ดึงไม่ได้'; errMsg = ch.last_error;
    } else if (['ga4','gsc'].includes(sp.k) && APP.connStatus && !APP.connStatus.google_oauth) {
      state = lastOk ? 'warn' : 'none'; pill = lastOk ? 'ต้องเชื่อม Google ใหม่' : 'ยังไม่เชื่อม';
      if (lastOk) errMsg = 'สิทธิ์ Google OAuth ขาดการเชื่อมต่อ — ไปตั้งค่าเชื่อมต่อใหม่';
    } else if (lastOk) {
      if (ageH > 48) { state = 'warn'; pill = 'ข้อมูลเก่า'; }
      else { state = 'ok'; pill = 'เชื่อมต่อปกติ'; }
    } else if (dmin) {
      state = 'warn'; pill = 'ข้อมูลนำเข้า';
    }
    return { ...sp, state, pill, errMsg, lastOk, dmin, dmax, cnt: Number(ch.count || 0) };
  });
  const ovMin = (dcRaw && dcRaw.overall_min) || dcItems.map(x => x.dmin).filter(Boolean).sort()[0] || '';
  const ovMax = (dcRaw && dcRaw.overall_max) || dcItems.map(x => x.dmax).filter(Boolean).sort().pop() || '';
  const ovLast = (dcRaw && dcRaw.overall_last_ok) || dcItems.map(x => x.lastOk).filter(Boolean).sort().pop() || '';
  const dcErrCnt = dcItems.filter(x => x.state === 'err').length;
  const dcWarnCnt = dcItems.filter(x => x.state === 'warn').length;
  const secDataConn = hide.dataconn ? '' : `
  <div class="card pm-dc-bar" id="hsec-dataconn">
    <div class="pm-dc-top">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <b style="font-size:16.5px">สถานะการเชื่อมต่อข้อมูล (Data Connection)</b>
        ${ovMin && ovMax ? `<span class="chip ac">ช่วงข้อมูลที่มีจริง: ${fmtThaiDay(ovMin)} – ${fmtThaiDay(ovMax)}</span>` : '<span class="chip">ยังไม่มีช่วงข้อมูล</span>'}
        ${dcErrCnt ? `<span class="chip bad">พบปัญหา ${dcErrCnt} ช่อง</span>` : dcWarnCnt ? `<span class="chip warn">รออัปเดต ${dcWarnCnt} ช่อง</span>` : '<span class="chip ok">พร้อมใช้งานทุกช่อง</span>'}
      </div>
      <div class="dim" style="font-size:12px">ซิงก์ล่าสุด: <b style="color:var(--tx)">${fmtThaiDt(ovLast)}</b></div>
    </div>
    <div class="pm-dc-grid">
      ${dcItems.map(it => `<div class="pm-dc-it ${it.state}">
        <div class="pm-dc-hd">
          <span class="pm-dc-nm">${plogo(it.logo, 16)} <span>${E(it.name)}</span> <span class="dim" style="font-size:10.5px;font-weight:500">(${E(it.method)})</span></span>
          <span class="pm-dc-pill ${it.state}">● ${E(it.pill)}</span>
        </div>
        <div class="pm-dc-sub">
          ซิงก์ล่าสุด: <b style="color:var(--tx2)">${fmtThaiDt(it.lastOk)}</b><br>
          ช่วงข้อมูลที่มีจริง: ${it.dmin && it.dmax ? `${fmtThaiDay(it.dmin)} – ${fmtThaiDay(it.dmax)}` : 'ยังไม่มีข้อมูล'}
        </div>
        ${it.errMsg ? `<div class="pm-dc-err">⚠ ${E(it.errMsg)}</div>` : ''}
        ${it.state === 'err' || it.state === 'warn' ? `<div class="pm-dc-act">
          <button type="button" class="ghost" data-lsync="${it.k}" ${busy?'disabled':''} style="padding:3px 9px;font-size:11.5px">ซิงก์ใหม่</button>
          <button type="button" class="ghost" data-nav="settings" style="padding:3px 9px;font-size:11.5px">ไปตั้งค่า</button>
        </div>` : ''}
      </div>`).join('')}
    </div>
  </div>`;

  const secKpis = hide.kpis ? '' : `
  <div class="card" id="hsec-kpis" style="margin-bottom:14px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      <div><b style="font-size:17px">สถิติ &amp; ดึงข้อมูลแต่ละแพลตฟอร์ม</b> <span class="dim" style="font-size:12.5px;margin-left:6px">${lastChk ? `เช็กล็อกอินล่าสุด ${lastChk} · ` : ''}ดึงข้อมูลแล้วอัปเดตทั้งภาพรวม วิเคราะห์ช่อง และการตลาด</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="ghost" id="home-chk-login" style="padding:6px 12px;font-size:12.5px">เช็กล็อกอิน</button>
        <button type="button" id="sync-all-live" class="${busy?'pm-spin':''}" ${busy?'disabled':''} style="padding:5px 11px;font-size:12px">${svg('refresh')} ${busy?'กำลังดึงข้อมูล…':'ดึงข้อมูลทั้งหมด'}</button>
      </div>
    </div>
    <div class="grid g4" style="margin-bottom:12px">
      ${perPlat.map(p => {
        const fo = chFol[p.k] || {}, pts = fo.points || [], f0 = pts[0], f1 = pts[pts.length - 1];
        const spanD = f0 && f1 ? Math.max(0, Math.round((new Date(f1[0]) - new Date(f0[0])) / 864e5)) : 0;
        const gain = f0 && f1 ? f1[1] - f0[1] : 0;
        const chip = !p.fol ? '' : gain > 0 ? `<span class="chip ok">▲ +${fmt(gain)} (${spanD} วัน)</span>` : gain < 0 ? `<span class="chip warn">▼ ${fmt(gain)} (${spanD} วัน)</span>` : `<span class="chip">ทรงตัว (${spanD} วัน)</span>`;
        const lo = (APP.ws && APP.ws.last_ok) || {};
        const tLast = [lo['browser_' + p.k], lo[p.k]].filter(Boolean).sort().pop() || '';
        const syncTxt = tLast ? `${ddmm(tLast.slice(0,10))} ${tLast.slice(11,16)}` : ddmm(fo.updated);
        const bs = (APP.browserStatus && APP.browserStatus.platforms && APP.browserStatus.platforms[p.k]) || null;
        const lg = bs ? (bs.expired ? '<b style="color:#d97706">ล็อกอินหมดอายุ</b>' : bs.logged_in ? '<b style="color:var(--ok)">ล็อกอินปกติ</b>' : '<b>ยังไม่ล็อกอิน</b>') : (p.k === 'youtube' && lo.youtube ? '<b style="color:var(--ok)">เชื่อม API แล้ว</b>' : '');
        return `<div class="card" data-pcard="1" style="padding:13px 15px;border-top:3px solid ${p.col};display:flex;flex-direction:column;gap:6px;cursor:pointer">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
          <a href="${E(platUrl(p.k))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:14px;color:var(--tx);text-decoration:none" title="เปิดช่อง ${E(p.name)} ↗">${plogo(p.k,19)} ${p.name}</a>
          <span class="chip ac" style="font-weight:700">${p.fol ? 'ผู้ติดตาม' : 'วิวรวม'}</span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
          <div style="font-size:26px;font-weight:800;font-variant-numeric:tabular-nums">${fmt(p.fol || p.views)} <span class="dim" style="font-size:13px;font-weight:500">${p.fol ? 'คน' : 'วิว'}</span></div>${chip}
        </div>
        ${sparkSvg(p.sp, p.col)}
        <div class="dim" style="font-size:12px;border-top:1px solid var(--bd);padding-top:6px">${f0 ? `เริ่มเก็บ ${ddmm(f0[0])}` : `${p.n} คลิป · วิวปกติ ${fmt(p.med)}`}</div>
        <div class="dim" style="font-size:11.5px">ซิงก์ ${syncTxt} · ${p.n} คลิป${lg ? ' · ' + lg : ''}</div>
        <button type="button" class="ghost${busy===p.k?' pm-spin':''}" data-lsync="${p.k}" ${busy?'disabled':''} style="padding:4px 10px;font-size:12px;align-self:flex-start">${busy===p.k?'กำลังซิงก์…':'ดึงข้อมูล'}</button>
      </div>`;}).join('')}
    </div>
    <div class="grid g2">
      ${[
        {k:'gsc', name:'เว็บไซต์ (Search Console)', logo:'web', col:'#2563EB', pill:'เสิร์ชเจอ', big:fmt(cur.gsc_impressions), unit:'ครั้ง', meta:`คลิก ${fmt(cur.gsc_clicks)} · CTR ${cur.gsc_ctr||0}% · อันดับ #${cur.gsc_position||0}`, sp:ser.map(x => Number(x.gsc_imp||0))},
        {k:'ga4', name:'Google GA4', logo:'ga4', col:'#F9AB00', pill:'ผู้เข้าชม', big:fmt(cur.visitors), unit:'คน', meta:`${fmt(cur.pageviews)} Pageviews · ${fmt(cur.sessions)} Sessions · ทัก ${fmt(cur.web_leads)}`, sp:ser.map(x => Number(x.visitors||0)), cfg:true},
      ].map(w => { const t = ((APP.ws && APP.ws.last_ok) || {})[w.k] || ''; const stale = t && (Date.now() - new Date(t.replace(' ', 'T')).getTime()) > 2 * 864e5; const lg = !APP.connStatus ? '' : !APP.connStatus.google_oauth ? '<b>ยังไม่เชื่อม Google</b>' : stale ? '<b style="color:#d97706">ซิงก์เก่า — อาจต้องเชื่อม Google ใหม่</b>' : t ? '<b style="color:var(--ok)">เชื่อม Google แล้ว</b>' : ''; return `<div class="card" data-pcard="1" style="padding:13px 15px;border-top:3px solid ${w.col};display:flex;flex-direction:column;gap:6px;cursor:pointer">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
          <a href="${E(platUrl(w.k))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:14px;color:var(--tx);text-decoration:none" title="เปิด ${E(w.name)} ↗">${plogo(w.logo,19)} ${w.name} <span class="dim" style="font-size:11px">↗</span></a>
          <span class="chip ac" style="font-weight:700">${w.pill}</span>
        </div>
        <div style="font-size:26px;font-weight:800;font-variant-numeric:tabular-nums">${w.big} <span class="dim" style="font-size:13px;font-weight:500">${w.unit}</span></div>
        ${sparkSvg(w.sp, w.col)}
        <div class="dim" style="font-size:12px;border-top:1px solid var(--bd);padding-top:6px">${w.meta}</div>
        <div class="dim" style="font-size:11.5px">ซิงก์ ${t ? `${ddmm(t.slice(0,10))} ${t.slice(11,16)}` : '—'}${lg ? ' · ' + lg : ''}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="ghost${busy===w.k?' pm-spin':''}" data-lsync="${w.k}" ${busy?'disabled':''} style="padding:4px 10px;font-size:12px">${busy===w.k?'กำลังซิงก์…':'ดึงข้อมูล'}</button>
          ${w.k === 'gsc' && /^https?:\/\//i.test((((APP.dash && APP.dash.workspace) || APP.ws || {}).website_url) || '') ? platOpenLink('website', 'เปิดเว็บ', 'padding:4px 10px;font-size:12px') : ''}
          ${w.cfg ? `<button type="button" class="ghost" id="home-cfg-ga4" style="padding:4px 10px;font-size:12px">ตั้งค่า</button>` : ''}
        </div>
      </div>`; }).join('')}
    </div>
  </div>`;

  const secKanban = hide.kanban ? '' : `
  <div class="card" id="hsec-kanban" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
      <div><b style="font-size:17px">กระดานติดตามงานผลิตคลิป (Content Pipeline)</b> <div class="dim" style="font-size:12.5px">คลิกแต่ละช่องเพื่อไปทำต่อทันที</div></div>
      <span class="chip ok">สายพานทำงานปกติ ✓</span>
    </div>
    <div class="pipe-grid">
      ${pipeCols.map(c => `<div class="pipe-col" data-pipego="${c.go}">
        <div class="dim" style="font-size:12px;font-weight:700">${E(c.label)}</div>
        <div class="pipe-num">${fmt(c.n)}</div>
        <div class="dim" style="font-size:11.5px">${E(c.sub)}</div>
        ${c.samples.map(s => `<div class="pipe-samp">• ${E(s)}</div>`).join('')}
      </div>`).join('')}
    </div>
  </div>`;

  const secPlan = hide.plan ? '' : `
  <div class="card" id="hsec-plan" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div><b style="font-size:17px">แผนงานวันนี้ (Daily Game Plan)</b> <div class="dim" style="font-size:12.5px">ติ๊กเสร็จได้ทุกข้อ (รีเซ็ตอัตโนมัติทุกเช้า)</div></div>
      <b style="color:${pPct===100?'var(--ok)':'var(--ac)'}">เสร็จแล้ว ${nDone}/${planItems.length} (${pPct}%)</b>
    </div>
    <div class="bar" style="margin:8px 0 10px"><i style="width:${pPct}%;background:${pPct===100?'var(--ok)':'var(--ac)'}"></i></div>
    ${planItems.map(it => `<div class="gp-it ${planDone[it.key]?'done':''}">
      <input type="checkbox" data-plk="${it.key}" ${planDone[it.key]?'checked':''}>
      <span class="gp-tx" data-plk="${it.key}">${E(it.text)}</span>
      <button type="button" class="ghost" data-nav="${it.go}" style="padding:3px 9px;font-size:11.5px">${E(it.btn)}</button>
    </div>`).join('')}
  </div>`;

  const secDigest = hide.digest ? '' : `
  <div class="card" id="hsec-digest" style="margin-bottom:14px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
      <div><b style="font-size:17px">สรุปผลงานประจำสัปดาห์ (${ddmm(wkFrom)} – ${ddmm(isoAgo(0))})</b> <div class="dim" style="font-size:12.5px">เทียบ 7 วันล่าสุดกับ 7 วันก่อนหน้า · ฟรี 0 โทเคน</div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="ghost" id="dg-copy" style="padding:5px 10px;font-size:12px">คัดลอกสรุปสัปดาห์</button>
        <button type="button" class="ghost" id="dg-png" style="padding:5px 10px;font-size:12px">บันทึกเป็นภาพ (PNG)</button>
        <a class="exp-btn xl" href="/api/export/excel?${rangeQuery()}" style="padding:5px 10px;font-size:12px;text-decoration:none">${expIcon('xl')} Excel 6 ชีต</a>
        <a href="/report?${rangeQuery()}" target="_blank" rel="noopener" style="padding:5px 12px;border-radius:10px;background:var(--ac);color:var(--on-ac);text-decoration:none;font-size:12px;font-weight:700">รายงานสรุป (PDF/Print)</a>
      </div>
    </div>
    <div class="dg-grid">
      <div class="dg-box"><small>คลิปที่ลงสัปดาห์นี้</small><b>${fmt(wk.length)} คลิป</b><span>${wk.length - pwk.length > 0 ? '+' : ''}${wk.length - pwk.length} จากสัปดาห์ก่อน (${pwk.length})</span></div>
      <div class="dg-box"><small>วิวจากคลิปสัปดาห์นี้</small><b>${fmt(wkViews)} วิว</b><span>${viewsPct == null ? 'ยังไม่มีสัปดาห์ก่อนให้เทียบ' : `${viewsPct >= 0 ? '▲' : '▼'} ${Math.abs(viewsPct)}% จากสัปดาห์ก่อน`}</span></div>
      <div class="dg-box"><small>ผู้ติดตามรวม 4 ช่อง</small><b>${fmt(totalFollowers)} คน</b><span>${totalFollowers ? `ขยับรอบล่าสุด ${(() => { const g = PLAT_LIST.reduce((a, pl) => { const pt = (chFol[pl.k] || {}).points || []; return pt.length > 1 ? a + pt[pt.length-1][1] - pt[pt.length-2][1] : a; }, 0); return (g >= 0 ? '+' : '') + fmt(g); })()} คน` : 'ยังไม่มีข้อมูลผู้ติดตาม'}</span></div>
      <div class="dg-box"><small>คลิป MVP ประจำสัปดาห์</small><b class="ell" style="font-size:14.5px">${wk.length ? E([...wk].sort((a, b) => Number(b.views||0) - Number(a.views||0))[0].title) : '—'}</b><span>${wk.length ? `${fmt(Math.max(...wk.map(r => Number(r.views||0))))} วิว` : 'ยังไม่มีคลิปลงใน 7 วันนี้'}</span></div>
    </div>
    <div class="dg-grid" style="margin-top:10px">
      ${PLAT_LIST.map(pl => { const w = wk.filter(r => (r.platform||'').toLowerCase() === pl.k), pw = pwk.filter(r => (r.platform||'').toLowerCase() === pl.k); return `<div class="dg-box"><small style="display:flex;align-items:center;gap:6px">${plogo(pl.k,15)} <b style="font-size:13px">${pl.name}</b> ${w.length} คลิป</small><b>${fmt(sumViews(w))} วิว</b><span>ก่อนหน้า ${fmt(sumViews(pw))} · ${w.length ? `มากสุด ${fmt(Math.max(...w.map(r => Number(r.views||0))))}` : 'ยังไม่มีคลิปลงใน 7 วันนี้'}</span></div>`; }).join('')}
    </div>
  </div>`;

  const secSpikes = hide.spikes ? '' : `
  <div class="card" id="hsec-spikes" style="margin-bottom:14px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <b style="font-size:17px">คลิปกำลังพุ่ง &amp; ยอดวิวล่าสุด</b>
    </div>
    <div class="dim" style="font-size:12.5px;margin:4px 0 8px">คลิปที่ได้วิวเกิน 1.8 เท่าของยอดวิวปกติในช่อง · ฟรี 0 โทเคน · รีบปักหมุดคอมเมนต์หรือทำภาคต่อ</div>
    ${spikes.length ? spikes.map(s => `<div class="sp-row">
      ${plogo(s.platform,18)}<span class="sp-x">${s.ratio}×</span>
      <span class="ell" style="flex:1;min-width:160px;font-weight:600">${E(s.title)}</span>
      <span class="dim" style="font-size:12px">${fmt(s.views)} วิว (ปกติ ${fmt(s.med)})</span>
      ${s.source_url?`<a class="ghost" href="${E(s.source_url)}" target="_blank" rel="noopener" style="padding:3px 8px;border-radius:8px;border:1px solid var(--bd);text-decoration:none;color:var(--tx);font-size:11.5px">เปิดคลิป ↗</a>`:''}
    </div>`).join('') : '<div class="dim" style="padding:12px 0">ยังไม่มีคลิปที่พุ่งเกิน 1.8× ยอดวิวปกติในช่วงนี้</div>'}
    <div class="grid g4" style="margin-top:10px">
      ${PLAT_LIST.map(pl => { const rows30 = posts.filter(r => (r.platform||'').toLowerCase() === pl.k && pday(r) >= isoAgo(29)); const top = [...rows30].sort((a, b) => Number(b.views||0) - Number(a.views||0))[0]; return `<div class="dg-box"><small style="display:flex;align-items:center;gap:6px">${plogo(pl.k,15)} <b style="font-size:13px">${pl.name}</b></small><b>${fmt(sumViews(rows30))} วิว</b><span>คลิปใน 30 วัน ${rows30.length} คลิป</span><span class="ell">${top ? `มากสุด: ${E(top.title)} (${fmt(top.views)})` : 'ยังไม่มีคลิปใน 30 วัน'}</span></div>`; }).join('')}
    </div>
  </div>`;

  // ---- Dashboard Main Period Selector & Compare Engine (7d/14d/30d/90d/Custom + Back vs Forward / WoW / MoM / YoY / Custom A vs B · 0 tokens) ----
  const hRngPreset = prefs.homeRange || 'day';
  const hCmpMode = prefs.homeCmp || 'forward';
  const spanMap = {day:7, '7d':7, '14d':14, month:30, '90d':90};
  const isoShift = (baseIso, deltaDays) => {
    const dt = new Date((baseIso || isoAgo(0)) + 'T12:00:00');
    dt.setDate(dt.getDate() + deltaDays);
    return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
  };
  const daysBetween = (a, b) => Math.max(1, Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5) + 1);
  const bEnd = hrng.end || (hRngPreset === 'custom' && prefs.homeEnd ? prefs.homeEnd : isoAgo(0));
  const bStart = hrng.start || (hRngPreset === 'custom' && prefs.homeStart ? prefs.homeStart : isoAgo((spanMap[hRngPreset] || 7) - 1));
  const hSpan = Math.max(1, daysBetween(bStart, bEnd));
  const pStart = hrng.prev_start || isoShift(bStart, -hSpan);
  const pEnd = hrng.prev_end || isoShift(bStart, -1);
  const fStart = isoShift(isoAgo(0), 1);
  const fEnd = isoShift(isoAgo(0), hSpan);

  const bPosts = posts.filter(r => { const ds = pday(r); return ds && ds >= bStart && ds <= bEnd; });
  const pPosts = posts.filter(r => { const ds = pday(r); return ds && ds >= pStart && ds <= pEnd; });
  const bViews = sumViews(bPosts) || Number(cur.views || cur.total_views || 0);
  const pViews = sumViews(pPosts) || Number(prevD.views || prevD.total_views || 0);
  const bViewsPct = pViews > 0 ? Math.round(1000 * (bViews - pViews) / pViews) / 10 : (typeof dltD.views === 'number' ? dltD.views : null);
  const bPostsPct = pPosts.length > 0 ? Math.round(1000 * (bPosts.length - pPosts.length) / pPosts.length) / 10 : null;
  const allNormalView = medianOf(realPosts.map(x => Number(x.views || 0)));
  const bAvgView = bPosts.length ? Math.round(bViews / bPosts.length) : 0;
  const vsNormalPct = (allNormalView > 0 && bAvgView > 0) ? Math.round(1000 * (bAvgView - allNormalView) / allNormalView) / 10 : null;

  const fwdCal = cal.filter(x => {
    const ds = String(x.plan_date || '').slice(0, 10);
    return ds >= fStart && ds <= fEnd && x.status !== 'published';
  });
  const fwdDatesSet = new Set(fwdCal.map(x => String(x.plan_date || '').slice(0, 10)));
  const emptyFwdDays = [];
  for (let i = 1; i <= Math.min(hSpan, 30); i++) {
    const ds = isoShift(isoAgo(0), i);
    if (!fwdDatesSet.has(ds)) emptyFwdDays.push(ds);
  }
  const fwdReadyCnt = fwdCal.filter(x => ['approved', 'scheduled'].includes(String(x.workflow_status || x.status || '').toLowerCase())).length;
  const fwdPendingCnt = Math.max(0, fwdCal.length - fwdReadyCnt);
  const projMid = fwdCal.reduce((acc, it) => {
    const pl = String(it.platform || '').toLowerCase();
    const plMed = medianOf(realPosts.filter(p => String(p.platform || '').toLowerCase() === pl).map(p => Number(p.views || 0)));
    return acc + (plMed || allNormalView || 0);
  }, 0);
  const projLow = Math.round(projMid * 0.85), projHigh = Math.round(projMid * 1.15);
  const bVis = Number(cur.visitors || 0), pVis = Number(prevD.visitors || 0);
  const bVisPct = pVis > 0 ? Math.round(1000 * (bVis - pVis) / pVis) / 10 : (typeof dltD.visitors === 'number' ? dltD.visitors : null);
  const bLeads = Number(cur.total_leads ?? cur.leads ?? 0), pLeads = Number(prevD.total_leads ?? prevD.leads ?? 0);
  const bLeadsPct = pLeads > 0 ? Math.round(1000 * (bLeads - pLeads) / pLeads) / 10 : (typeof dltD.total_leads === 'number' ? dltD.total_leads : null);
  const fmtDlt = (pct, fallback='—') => pct == null ? `<span class="dim">${fallback}</span>`
    : `<span class="hm-dlt ${pct >= 0 ? 'up' : 'dn'}">${pct >= 0 ? '▲ +' : '▼ '}${pct}%</span>`;
  const hCmpLbl = hCmpMode === 'forward'
    ? `${hSpan} วันข้างหน้า (${thDate(fStart)} – ${thDate(fEnd)})`
    : (hrng.compare_label || ({wow:'WoW (เทียบสัปดาห์ก่อน)', mom:'MoM (เทียบเดือนก่อน)', yoy:'YoY (เทียบปีก่อน)', custom:'ช่วงเทียบกำหนดเอง'}[hCmpMode] || 'ช่วงก่อนหน้า'));

  const secHomeRangeCmp = `
  <div class="card hm-rcard" id="hsec-rangecmp" style="margin-bottom:14px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <b style="font-size:16.5px">${svg('calendar')} ระยะเวลาดึงข้อมูล &amp; เปรียบเทียบแดชบอร์ดหลัก</b>
        <span class="chip ok" style="font-size:11px">ฟรี 0 โทเคน</span>
      </div>
      <span class="dim" style="font-size:12px">จำค่าที่เลือกอัตโนมัติ · ช่วงหลัก <b>${thDate(bStart)} – ${thDate(bEnd)}</b> (${hSpan} วัน)</span>
    </div>

    <div class="hm-ctrl">
      <div class="hm-crow">
        <span class="hm-clbl">ระยะเวลาดึงข้อมูล:</span>
        ${[['day','7 วัน'],['14d','14 วัน'],['month','30 วัน'],['90d','90 วัน'],['custom','กำหนดเอง']].map(([k,lb]) =>
          `<button type="button" class="tab-btn ${hRngPreset===k?'on':''}" data-hmrng="${k}" style="padding:4px 12px;font-size:12.5px">${lb}</button>`
        ).join('')}
        ${hRngPreset === 'custom' ? `
          <span style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;margin-left:4px">
            <input type="date" id="hm-rs" value="${E(prefs.homeStart || bStart)}" style="width:136px;padding:4px 8px;font-size:12px">
            <span class="dim">ถึง</span>
            <input type="date" id="hm-re" value="${E(prefs.homeEnd || bEnd)}" style="width:136px;padding:4px 8px;font-size:12px">
            <button type="button" id="hm-rgo" style="padding:4px 11px;font-size:12px">ดูช่วงนี้</button>
          </span>` : ''}
      </div>
      <div class="hm-crow">
        <span class="hm-clbl">ออปชันเทียบ:</span>
        ${[
          ['forward', `⇄ ${hSpan} วันย้อนหลัง vs ${hSpan} วันข้างหน้า`],
          ['wow', 'WoW (สัปดาห์ก่อน)'],
          ['mom', 'MoM (เดือนก่อน)'],
          ['yoy', 'YoY (ปีก่อน)'],
          ['custom', 'กำหนดเอง 2 ช่วง (A vs B)'],
        ].map(([k,lb]) =>
          `<button type="button" class="tab-btn ${hCmpMode===k?(k==='forward'?'on-fwd':'on'):''}" data-hmcmp="${k}" style="padding:4px 12px;font-size:12.5px">${lb}</button>`
        ).join('')}
        ${hCmpMode === 'custom' ? `
          <span style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;margin-left:4px">
            <span class="dim">ช่วง B:</span>
            <input type="date" id="hm-cs" value="${E(prefs.homeCmpStart || pStart)}" style="width:136px;padding:4px 8px;font-size:12px">
            <span class="dim">ถึง</span>
            <input type="date" id="hm-ce" value="${E(prefs.homeCmpEnd || pEnd)}" style="width:136px;padding:4px 8px;font-size:12px">
            <button type="button" id="hm-cgo" style="padding:4px 11px;font-size:12px">เทียบช่วงนี้</button>
          </span>` : ''}
      </div>
    </div>

    ${hCmpMode === 'forward' ? `
    <div class="hm-cmp2">
      <div class="hm-side back">
        <div class="hm-shd">
          <b>⬅ ${hSpan} วันย้อนหลัง (ผลงานจริง)</b>
          <span class="chip ac">${thDate(bStart)} – ${thDate(bEnd)}</span>
        </div>
        <div class="hm-kgrid">
          <div class="hm-kbox"><small>โพสต์ / คลิปที่ลงจริง</small><b>${fmt(bPosts.length)} โพสต์</b><div class="hm-ksub">${fmtDlt(bPostsPct, `ก่อนหน้า ${pPosts.length} โพสต์`)}</div></div>
          <div class="hm-kbox"><small>ยอดวิวรวม (${hSpan} วัน)</small><b>${fmt(bViews)} วิว</b><div class="hm-ksub">${vsNormalPct != null ? `<span class="hm-dlt ${vsNormalPct>=0?'up':'dn'}">${vsNormalPct>=0?'▲ +':'▼ '}${vsNormalPct}% เทียบยอดวิวปกติ</span>` : fmtDlt(bViewsPct, 'เก็บข้อมูลช่วงแรก')}</div></div>
          <div class="hm-kbox"><small>ผู้เข้าชมเว็บ (GA4)</small><b>${fmt(bVis)} คน</b><div class="hm-ksub">${fmtDlt(bVisPct, `ก่อนหน้า ${fmt(pVis)}`)}</div></div>
          <div class="hm-kbox"><small>ลีดลูกค้าทักแชท</small><b>${fmt(bLeads)} ราย</b><div class="hm-ksub">${fmtDlt(bLeadsPct, `ก่อนหน้า ${fmt(pLeads)}`)}</div></div>
        </div>
      </div>
      <div class="hm-side fwd">
        <div class="hm-shd">
          <b>${hSpan} วันข้างหน้า (แผนคิว &amp; ประมาณการ) ➡</b>
          <span class="chip ok">${thDate(fStart)} – ${thDate(fEnd)}</span>
        </div>
        <div class="hm-kgrid">
          <div class="hm-kbox"><small>คิวที่วางแผนบนปฏิทิน</small><b>${fmt(fwdCal.length)} โพสต์</b><div class="hm-ksub">${fwdCal.length >= bPosts.length ? `<span class="hm-dlt up">พร้อมเทียบเท่า/มากกว่าช่วงก่อน (+${fwdCal.length - bPosts.length})</span>` : `<span class="hm-dlt warn">ขาดอีก ${bPosts.length - fwdCal.length} โพสต์เทียบช่วงย้อนหลัง</span>`}</div></div>
          <div class="hm-kbox"><small>คาดการณ์ยอดวิว (ฐานยอดวิวปกติ)</small><b>${projMid ? `~${fmt(projLow)}–${fmt(projHigh)}` : '—'}</b><div class="hm-ksub">${projMid ? `จากยอดวิวปกติ × ${fwdCal.length} คิว` : 'เติมคิวปฏิทินเพื่อดูคาดการณ์'}</div></div>
          <div class="hm-kbox"><small>วันว่างใน ${hSpan} วันข้างหน้า</small><b>${fmt(emptyFwdDays.length)} วันว่าง</b><div class="hm-ksub" style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px">${emptyFwdDays.length ? emptyFwdDays.slice(0, 3).map(ds => `<button type="button" class="ghost" data-hmfilld="${ds}" style="padding:1px 7px;font-size:10.5px">+ ${ds.slice(8,10)}/${ds.slice(5,7)}</button>`).join('') : '<span class="hm-dlt up">คิวเต็มครบทุกวันแล้ว ✓</span>'}</div></div>
          <div class="hm-kbox"><small>สถานะอนุมัติพร้อมลง</small><b>${fwdReadyCnt}/${fwdCal.length} พร้อม</b><div class="hm-ksub">${fwdPendingCnt ? `<span class="chip warn" style="font-size:10px;padding:1px 7px">รอตรวจ/ร่าง ${fwdPendingCnt} โพสต์</span>` : (fwdCal.length ? '<span class="hm-dlt up">อนุมัติครบทุกคิว ✓</span>' : '<span class="dim">ยังไม่มีคิวในปฏิทิน</span>')}</div></div>
        </div>
      </div>
    </div>` : `
    <div class="hm-cmp2">
      <div class="hm-side back">
        <div class="hm-shd">
          <b>ช่วงหลักที่เลือก (ผลงานจริง)</b>
          <span class="chip ac">${thDate(bStart)} – ${thDate(bEnd)} (${hSpan} วัน)</span>
        </div>
        <div class="hm-kgrid">
          <div class="hm-kbox"><small>โพสต์ / คลิปที่ลงจริง</small><b>${fmt(bPosts.length)} โพสต์</b><div class="hm-ksub">${fmtDlt(bPostsPct, 'เทียบช่วงเปรียบเทียบ')}</div></div>
          <div class="hm-kbox"><small>ยอดวิวรวมช่วงหลัก</small><b>${fmt(bViews)} วิว</b><div class="hm-ksub">${fmtDlt(bViewsPct, 'เทียบช่วงเปรียบเทียบ')}</div></div>
          <div class="hm-kbox"><small>ผู้เข้าชมเว็บ (GA4)</small><b>${fmt(bVis)} คน</b><div class="hm-ksub">${fmtDlt(bVisPct, 'เทียบช่วงเปรียบเทียบ')}</div></div>
          <div class="hm-kbox"><small>ลีดลูกค้าทักแชท</small><b>${fmt(bLeads)} ราย</b><div class="hm-ksub">${fmtDlt(bLeadsPct, 'เทียบช่วงเปรียบเทียบ')}</div></div>
        </div>
      </div>
      <div class="hm-side prev">
        <div class="hm-shd">
          <b>ช่วงเปรียบเทียบ · ${E(hCmpLbl)}</b>
          <span class="chip">${thDate(pStart)} – ${thDate(pEnd)}</span>
        </div>
        <div class="hm-kgrid">
          <div class="hm-kbox"><small>โพสต์ / คลิปช่วงเทียบ</small><b>${fmt(pPosts.length)} โพสต์</b><div class="hm-ksub"><span class="dim">ต่าง ${bPosts.length - pPosts.length >= 0 ? '+' : ''}${bPosts.length - pPosts.length} โพสต์</span></div></div>
          <div class="hm-kbox"><small>ยอดวิวรวมช่วงเทียบ</small><b>${fmt(pViews)} วิว</b><div class="hm-ksub"><span class="dim">ต่าง ${bViews - pViews >= 0 ? '+' : ''}${fmt(bViews - pViews)} วิว</span></div></div>
          <div class="hm-kbox"><small>ผู้เข้าชมเว็บช่วงเทียบ</small><b>${fmt(pVis)} คน</b><div class="hm-ksub"><span class="dim">ต่าง ${bVis - pVis >= 0 ? '+' : ''}${fmt(bVis - pVis)} คน</span></div></div>
          <div class="hm-kbox"><small>ลีดทักแชทช่วงเทียบ</small><b>${fmt(pLeads)} ราย</b><div class="hm-ksub"><span class="dim">ต่าง ${bLeads - pLeads >= 0 ? '+' : ''}${fmt(bLeads - pLeads)} ราย</span></div></div>
        </div>
      </div>
    </div>`}

    <div class="hm-plat4">
      ${PLAT_LIST.map(pl => {
        const bp = bPosts.filter(r => String(r.platform || '').toLowerCase() === pl.k);
        const pp = pPosts.filter(r => String(r.platform || '').toLowerCase() === pl.k);
        const fc = fwdCal.filter(r => String(r.platform || '').toLowerCase() === pl.k);
        const bv = sumViews(bp), pv = sumViews(pp);
        const pct = pv > 0 ? Math.round(100 * (bv - pv) / pv) : null;
        return `<div class="hm-pbox">
          <div class="hm-phd"><span style="display:inline-flex;align-items:center;gap:5px">${plogo(pl.k, 14)} <b>${pl.name}</b></span>${pct != null ? `<span class="chip ${pct>=0?'ok':'warn'}" style="font-size:10.5px;padding:1px 7px">${pct>=0?'+':''}${pct}%</span>` : '<span class="chip" style="font-size:10.5px;padding:1px 7px">—</span>'}</div>
          <div class="hm-pv">${fmt(bv)} วิว</div>
          <div class="dim" style="font-size:11px">${hCmpMode === 'forward' ? `ย้อนหลัง ${bp.length} โพสต์ · ข้างหน้า ${fc.length} คิว` : `ช่วงหลัก ${bp.length} โพสต์ · ช่วงเทียบ ${pp.length} โพสต์`}</div>
        </div>`;
      }).join('')}
    </div>
  </div>`;

  return `
  <div class="m-hero">
    <div>
      <div class="m-hg">
        <span>${gr}</span>
        <span class="m-hch">${E(wsName)}</span>
        <button type="button" class="ghost" id="h-layout-btn" style="padding:3px 10px;font-size:12px">จัดหน้านี้</button>
      </div>
      <div class="m-hd">${dtxt} · กด <b>Ctrl+K</b> ค้นหา · <b>Alt+T</b> สลับธีม · <b>Alt+N</b> สมุดจดไอเดีย</div>
    </div>
    <div class="m-hmgrid">
      <div class="m-hm ac"><small>${totalFollowers ? 'ผู้ติดตามรวม 4 ช่อง' : `ยอดวิว (${hSpan} วัน)`}</small><b>${totalFollowers ? fmt(totalFollowers) + ' คน' : fmt(bViews) + ' วิว'}</b></div>
      <div class="m-hm"><small>ยอดวิว (${hSpan} วัน) · เว็บ GA4</small><b>${fmt(bViews)} · ${fmt(bVis)} คน</b></div>
      <div class="m-hm"><small>ลงจริง ${hSpan} วัน · คิวข้างหน้า</small><b>${bPosts.length} โพสต์ · ${fwdCal.length} คิว</b></div>
      <div class="m-hm"><small>ลีดทัก (${hSpan} วัน) · งานค้าง</small><b>${fmt(bLeads)} ราย · ${newDm + openCm} งาน</b></div>
    </div>
  </div>

  ${secHomeRangeCmp}

  ${!hide.brief ? `
  <div class="mb-card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <b>เช้านี้ทำ 3 อย่างนี้ก่อน (Morning Brief)</b>
      <span class="dim" style="font-size:12px">คัดเฉพาะเรื่องด่วนที่สุดตอนนี้ · ฟรี 0 โทเคน</span>
    </div>
    <div class="mb-grid">
      ${brief.map((it, i) => `<div class="mb-it"><span class="mb-n ${it.level}">${i+1}</span><div style="flex:1;min-width:0;font-size:13px">${E(it.text)}</div><button type="button" class="ghost" data-nav="${it.go}" style="padding:4px 9px;font-size:12px">${E(it.btn)}</button></div>`).join('')}
    </div>
  </div>` : ''}

  ${secHealth}

  ${secDataConn}${secKpis}${secKanban}${secPlan}

  ${!hide.todo_next ? `
  <div class="grid g2" style="margin-bottom:14px">
    <div class="card">
      <h3>${svg('check-circle')} สิ่งที่ต้องทำ</h3>
      ${todoList.map(t => `<div class="row"><span class="chip ${t.level}">${t.level==='bad'?'ด่วน':t.level==='warn'?'ทำต่อ':'พร้อม'}</span><span class="t" style="font-size:13.5px">${E(t.text)}</span><button type="button" class="ghost" data-nav="${t.go}" style="padding:3px 9px;font-size:12px">${E(t.btn)}</button></div>`).join('')}
    </div>
    <div class="card">
      <h3>${svg('calendar')} โพสต์ถัดไป</h3>
      ${nextCal.map(it => `<div class="row">${plogo(it.platform,17)}<span class="t ell"><b>${E(it.title)}</b><div class="dim">${thDate(it.plan_date)} ${E(it.plan_time||'')}</div></span><span class="chip">${it.status==='in_progress'?'กำลังทำ':'วางแผน'}</span></div>`).join('') || '<div class="dim" style="padding:8px 0">ยังไม่มีคิวลงคลิปในปฏิทิน</div>'}
      <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px">
        <button type="button" data-nav="post" style="padding:6px 11px;font-size:12.5px">เปิดปฏิทิน</button>
        <a class="ghost" href="/report?${rangeQuery()}" target="_blank" rel="noopener" style="padding:6px 11px;border-radius:10px;border:1px solid var(--bd);text-decoration:none;color:var(--tx);font-size:12.5px;font-weight:600">สร้างรายงาน PDF ↗</a>
        <button type="button" class="ghost" id="home-copy-pitch" style="padding:6px 11px;font-size:12.5px">คัดลอกสถิติส่งสปอน</button>
      </div>
    </div>
  </div>` : ''}

  ${secDigest}${secSpikes}${secNotes}`;
};

W.home = function(){
  if (!APP.homeDash || APP.homeDashKey !== homeRangeQuery()) loadHomeDash(false);
  if (!APP.loaded.posts) loadPostsAndCalendar(false);
  $('page').querySelectorAll('[data-hmrng]').forEach(b => b.onclick = () => {
    prefs.homeRange = b.dataset.hmrng;
    savePrefs();
    if (prefs.homeRange !== 'custom') loadHomeDash(true);
    else renderPage();
  });
  $('page').querySelectorAll('[data-hmcmp]').forEach(b => b.onclick = () => {
    prefs.homeCmp = b.dataset.hmcmp;
    savePrefs();
    if (prefs.homeCmp === 'custom') renderPage();
    else loadHomeDash(true);
  });
  if ($('hm-rgo')) $('hm-rgo').onclick = () => {
    prefs.homeStart = ($('hm-rs') && $('hm-rs').value) || '';
    prefs.homeEnd = ($('hm-re') && $('hm-re').value) || '';
    if (!prefs.homeStart || !prefs.homeEnd) return toast('กรุณาเลือกวันเริ่มและวันสิ้นสุดครับ', 'warn');
    savePrefs();
    loadHomeDash(true);
  };
  if ($('hm-cgo')) $('hm-cgo').onclick = () => {
    prefs.homeCmpStart = ($('hm-cs') && $('hm-cs').value) || '';
    prefs.homeCmpEnd = ($('hm-ce') && $('hm-ce').value) || '';
    if (!prefs.homeCmpStart || !prefs.homeCmpEnd) return toast('กรุณาเลือกช่วงเทียบวันเริ่มและวันสิ้นสุดครับ', 'warn');
    savePrefs();
    loadHomeDash(true);
  };
  $('page').querySelectorAll('[data-hmfilld]').forEach(b => b.onclick = () => {
    const ds = b.dataset.hmfilld;
    prefs.postSub = 'form'; prefs.postFold = false; savePrefs();
    PF.date = ds;
    nav('post');
    toast(`เปิดฟอร์มเตรียมเติมคิววันที่ ${ds.slice(8,10)}/${ds.slice(5,7)} แล้ว ✓`, 'ok');
  });
  if ($('sync-all-live')) $('sync-all-live').onclick = () => syncConnector('all');
  if ($('home-mail-sync')) $('home-mail-sync').onclick = async () => {
    const btn = $('home-mail-sync');
    if (btn) { btn.disabled = true; btn.textContent = 'กำลังดึงข้อมูลจริง…'; }
    toast('กำลังดึงข้อมูลจริงจากแอป Mail (4 ช่อง + YPP + คอมเมนต์ + แชท)…', 'ok');
    const isDemo = !!(APP.ws && Number(APP.ws.demo_mode) === 1);
    const r = await api('/api/connectors/import-mail', {method:'POST', body:{clear_demo: isDemo}});
    if (btn) { btn.disabled = false; btn.innerHTML = `${svg('download')} ซิงก์ข้อมูลจริงจาก Mail`; }
    if (r && r.ok) {
      toast(r.message || 'ซิงก์ข้อมูลจริงจากแอป Mail สำเร็จ ✓', 'ok');
      APP.loaded = {};
      await Promise.all([
        loadHomeDash(true),
        loadDash(true),
        loadPostsAndCalendar(true),
        api('/api/comments').then(x => { if (x && x.ok) APP.comments = x.comments || []; }).catch(()=>{}),
      ]);
      renderNav();
      renderPage();
    } else {
      toast((r && r.error) || 'ซิงก์ไม่สำเร็จ — ลองปิดแล้วเปิดแอป PulseMetrics ใหม่ 1 ครั้ง', 'warn');
    }
  };
  if ($('home-cfg-ga4')) $('home-cfg-ga4').onclick = openGaSettingsModal;
  if (!APP.connStatus && !APP._csLoading) {
    APP._csLoading = true;
    api('/api/connectors/status').then(r => { APP._csLoading = false; if (r && r.ok) { APP.connStatus = r.status || {}; if (getCurTab() === 'home') renderPage(); } });  // {} not undefined: otherwise a reply without `status` re-renders the page in an endless loop
  }
  if (!APP.browserStatus && !APP._bsLoading) {
    APP._bsLoading = true;
    api('/api/connectors/browser/status').then(r => { APP._bsLoading = false; if (r && r.ok) { APP.browserStatus = r; if (getCurTab() === 'home') renderPage(); } });
  }
  if ($('home-chk-login')) $('home-chk-login').onclick = async () => {
    $('home-chk-login').classList.add('pm-spin');
    const r = await api('/api/connectors/browser/status');
    if (!(r && r.ok)) { $('home-chk-login') && $('home-chk-login').classList.remove('pm-spin'); toast('เช็กล็อกอินไม่สำเร็จ ลองใหม่อีกครั้ง', 'warn'); return; }
    APP.browserStatus = r; lsSet('login_check', new Date().toISOString());
    const pl = r.platforms || {}, nm = {tiktok:'TikTok', facebook:'Facebook', instagram:'Instagram'};
    const exp = Object.keys(nm).filter(k => pl[k] && pl[k].expired).map(k => nm[k]);
    const none = Object.keys(nm).filter(k => !(pl[k] && pl[k].logged_in)).map(k => nm[k]);
    if (exp.length) toast('ต้องล็อกอินใหม่: ' + exp.join(', '), 'warn');
    else if (none.length) toast('ยังไม่ได้ล็อกอิน: ' + none.join(', '), 'warn');
    else toast('ล็อกอินปกติทั้ง 3 ช่อง ✓', 'ok');
    renderPage();
  };
  $('page').querySelectorAll('[data-lsync]').forEach(b => b.onclick = () => syncConnector(b.dataset.lsync));
  // health card: bars refill from 0, ring + number sweep up. Plays on click and once when the page is opened
  const playHealth = (c, el = 0) => {  // el: ms already played (a re-render during the entry animation resumes instead of restarting)
    c.querySelectorAll('.bar i').forEach(i => {
      const w = i.dataset.w || (i.dataset.w = i.style.width);
      i.style.transition = 'none'; i.style.width = '0'; void i.offsetWidth;
      i.style.transition = `width .8s cubic-bezier(.22,1,.36,1) ${-el}ms`; i.style.width = w;
    });
    const ring = c.querySelector('.hs-ring'), num = ring && ring.querySelector('span');
    if (!ring) return;
    const to = +(ring.dataset.p || (ring.dataset.p = parseFloat(ring.style.getPropertyValue('--p')) || 0)), t0 = performance.now() - el;
    const step = t => { const k = Math.min(1, (t - t0) / 800), v = to * (1 - Math.pow(1 - k, 3)); ring.style.setProperty('--p', v); if (num) num.textContent = Math.round(v); if (k < 1) requestAnimationFrame(step); };
    ring.style.setProperty('--p', 0); if (num) num.textContent = 0;
    requestAnimationFrame(step);
  };
  // platform card: trend line draws left to right (Web Animations API: no dependency on the stylesheet); click adds a pop
  const playSpark = (c, delay, el = 0) => { const sv = c.querySelector('svg'); if (sv) sv.animate([{clipPath:'inset(0 100% 0 0)'}, {clipPath:'inset(0 0 0 0)'}], {duration:1100, delay:delay || 0, fill:'backwards', easing:'cubic-bezier(.45,0,.2,1)'}).currentTime = el; };
  $('page').querySelectorAll('[data-hcard]').forEach(c => c.onclick = e => { if (!e.target.closest('a,button')) playHealth(c); });
  $('page').querySelectorAll('[data-pcard]').forEach(c => c.onclick = e => {
    if (e.target.closest('a,button')) return;
    c.animate([{transform:'scale(.95)'}, {transform:'scale(1.03)', offset:.55}, {transform:'none'}], {duration:450, easing:'cubic-bezier(.34,1.56,.64,1)'});
    playSpark(c);
  });
  // opening the page (waits until the cards exist): play once, staggered. A data refresh re-renders the cards mid-animation, so it resumes where it was
  if ($('page').querySelector('[data-pcard]')) {
    if (!APP._homeIn) { APP._homeIn = true; APP._homeAt = Date.now(); }
    const el = Date.now() - APP._homeAt;
    if (el < 1800) {
      $('page').querySelectorAll('[data-hcard]').forEach(c => playHealth(c, el));
      $('page').querySelectorAll('[data-pcard]').forEach((c, n) => playSpark(c, 120 + n * 90, el));
    }
  }
  $('page').querySelectorAll('[data-pipego]').forEach(el => el.onclick = e => {
    if (el.dataset.pipego === 'ideas') { e.stopPropagation(); if (window.PM && window.PM.openIdeas) window.PM.openIdeas(); }  // stopPropagation: else the click-away handler closes the panel it just opened
    else nav(el.dataset.pipego);
  });
  const planKey = 'plan_' + todayIso();
  $('page').querySelectorAll('[data-plk]').forEach(el => {
    const toggle = () => {
      const st = lsGet(planKey, {});
      st[el.dataset.plk] = !st[el.dataset.plk];
      lsSet(planKey, st);
      renderPage();
    };
    if (el.tagName === 'INPUT') el.onchange = toggle; else el.onclick = toggle;
  });
  if ($('h-layout-btn')) $('h-layout-btn').onclick = () => {
    const secs = [
      ['brief','เช้านี้ทำ 3 อย่างนี้ก่อน (Morning Brief)','สรุป 3 งานด่วนประจำวัน'],
      ['health','คะแนนสุขภาพช่อง (Channel Health)','คะแนนภาพรวม 5 มิติ'],
      ['dataconn','สถานะการเชื่อมต่อข้อมูล (Data Connection)','เวลาซิงก์ ช่วงข้อมูลจริง และสถานะแต่ละช่อง'],
      ['kpis','สถิติ & ดึงข้อมูล 4 แพลตฟอร์ม','ยอดวิว ผู้ติดตาม และปุ่มดึงข้อมูล'],
      ['kanban','กระดานสายพานงาน (Content Pipeline)','คิวไอเดีย วางแผน และคลิปที่ลงแล้ว'],
      ['plan','แผนงานวันนี้ (Daily Game Plan)','เช็กลิสต์งานรายวัน'],
      ['todo_next','สิ่งที่ต้องทำ & โพสต์ถัดไป','รายการงานค้างและคิวลงคลิปถัดไป'],
      ['digest','สรุปผลงานประจำสัปดาห์ (Weekly Digest)','รายงานสรุปและปุ่มส่งออก'],
      ['spikes','คลิปกำลังพุ่ง & ยอดวิวล่าสุด','คลิปที่ยอดวิวสูงกว่ายอดวิวปกติ'],
      ['notes','สมุดทบทวนรายสัปดาห์','บันทึกทบทวนประจำสัปดาห์'],
    ];
    const h = prefs.homeHide || {};
    const btnInner = shown => shown ? `${svg('eye')} <span>แสดงอยู่</span>` : `${svg('eye-off')} <span>ซ่อนอยู่</span>`;
    const btnTip = shown => shown ? 'สถานะ: กำลังแสดงการ์ดนี้ — คลิกเพื่อซ่อน' : 'สถานะ: ซ่อนการ์ดนี้อยู่ — คลิกเพื่อแสดง';
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>จัดหน้าแดชบอร์ดหลัก (ซ่อน / แสดงการ์ด)</b><button type="button" class="ghost" id="hl-cls" style="padding:4px 10px;font-size:12px">ปิด</button></div>
      <div class="dim" style="font-size:12px;margin-bottom:10px">คลิกปุ่ม Eye / Eye Off ด้านขวาเพื่อสลับสถานะการแสดงผลแต่ละส่วน</div>
      <div class="pm-eye-list">${secs.map(([k,l,desc]) => {
        const shown = !h[k];
        return `<div class="pm-eye-row">
          <div style="min-width:0"><b style="font-size:13.5px;display:block">${E(l)}</b><span class="dim" style="font-size:11.5px">${E(desc)}</span></div>
          <button type="button" class="pm-eye-btn ${shown?'is-show':'is-hide'}" data-hlk="${k}" data-show="${shown?'1':'0'}" aria-pressed="${shown?'true':'false'}" title="${btnTip(shown)}">${btnInner(shown)}</button>
        </div>`;
      }).join('')}</div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button type="button" id="hl-save">บันทึกการจัดหน้า</button></div>`);
    $('hl-cls').onclick = closeModal;
    $('quoteBody').querySelectorAll('[data-hlk]').forEach(b => {
      b.onclick = () => {
        const next = b.dataset.show !== '1';
        b.dataset.show = next ? '1' : '0';
        b.classList.toggle('is-show', next);
        b.classList.toggle('is-hide', !next);
        b.setAttribute('aria-pressed', next ? 'true' : 'false');
        b.title = btnTip(next);
        b.innerHTML = btnInner(next);
      };
    });
    $('hl-save').onclick = () => {
      const nh = {};
      $('quoteBody').querySelectorAll('[data-hlk]').forEach(b => { if (b.dataset.show !== '1') nh[b.dataset.hlk] = 1; });
      prefs.homeHide = nh; savePrefs(); closeModal(); renderPage(); toast('บันทึกการจัดหน้าแดชบอร์ดแล้ว ✓', 'ok');
    };
  };
  const copyPitch = async () => {
    const d = APP.dash || {}, cur = d.current || {}, posts = APP.posts || [];
    const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {name:'PulseMetrics'};
    const totV = sumViews(posts);
    const txt = `สรุปสถิติ MarCom ${curWs.name} (อัปเดต ${thDate(todayIso())})\n• ยอดการมองเห็นรวมทุกโพสต์: ${fmt(totV)} วิว\n• ผู้เข้าชมเว็บไซต์ (GA4): ${fmt(cur.visitors)} คน\n• จำนวนโพสต์/คอนเทนต์ที่เผยแพร่: ${posts.length} โพสต์\n• ลูกค้าสอบถาม (Leads): ${fmt(cur.total_leads)} ราย`;
    await copyTextSafe(txt); toast('คัดลอกสรุปสถิติสำหรับรายงานแล้ว ✓', 'ok');
  };
  if ($('home-copy-pitch')) $('home-copy-pitch').onclick = copyPitch;
  if ($('dg-copy')) $('dg-copy').onclick = copyPitch;
  if ($('wk-save')) $('wk-save').onclick = () => {
    const wkx = new Date(); wkx.setHours(0,0,0,0); wkx.setDate(wkx.getDate() + 3 - (wkx.getDay() + 6) % 7);
    const w1 = new Date(wkx.getFullYear(), 0, 4);
    const key = 'wknotes_' + `${wkx.getFullYear()}-W${String(1 + Math.round(((wkx - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7)).padStart(2,'0')}`;
    lsSet(key, {win:$('wk-win').value, fix:$('wk-fix').value, goal:$('wk-goal').value});
    toast('บันทึกโน้ตสัปดาห์นี้แล้ว ✓', 'ok');
  };
  if ($('wk-png')) $('wk-png').onclick = () => { if ($('dg-png')) $('dg-png').click(); };
  if ($('dg-png')) $('dg-png').onclick = () => {
    const d = APP.dash || {}, cur = d.current || {}, posts = APP.posts || [], ls = APP.leadSummary || {};
    const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {name:'PulseMetrics'};
    const perPlat = PLAT_LIST.map(pl => {
      const pRows = posts.filter(x => (x.platform||'').toLowerCase() === pl.k);
      let views = pRows.reduce((a,b) => a + Number(b.views||0), 0);
      if (pl.k==='facebook' && cur.fb_views) views = Math.max(views, Number(cur.fb_views));
      if (pl.k==='youtube' && cur.yt_views) views = Math.max(views, Number(cur.yt_views));
      return {...pl, n:pRows.length, views};
    });
    const totV = perPlat.reduce((a,b)=>a+b.views,0);
    const mvp = [...posts].sort((a,b)=>Number(b.views||0)-Number(a.views||0))[0] || null;
    downloadDigestPng(curWs.name, posts.length, totV, cur.total_leads || ls.total, mvp, perPlat);
    toast('บันทึกภาพ Weekly Digest PNG แล้ว ✓', 'ok');
  };
};

// ============================================================================
// 2. POST — ปฏิทิน & ลงคลิป (ถอดแบบจาก Mail mail_post.py + megel_calendar)
// ============================================================================
const POST_PRESETS_DEF = [
  {name:'คลิปสั้นไวรัล', tags:'#คลิปสั้น #ไวรัล #shorts #fyp', fb:'แท็กเพื่อนที่ชอบแบบนี้มาดูด้วยกัน!'},
  {name:'รีวิว / สอนใช้งาน', tags:'#รีวิว #สอนใช้ #เทคนิคดีๆ', fb:'เซฟเก็บไว้ดูตอนใช้งานจริงได้เลยครับ'},
  {name:'โปรโมชัน / แคมเปญ', tags:'#โปรโมชัน #สินค้าดี #รีวิวของดี', fb:'สนใจรายละเอียดทักแชทได้เลยครับ'},
];
let PF = {mode:'post', postType:'single_image', postFp:'fb_feed', linkUrl:'', igSlide:0, genre:'', title:'', desc:'', tags:'', fb:'', plats:[], date:todayIso(), time:'19:00', url:'/site', fp:'tiktok', batchOpen:false, adaptOpen:false, prEdit:false};
let PF_FILE = null, PF_FILE_URL = '', PF_COVER = null, PF_COVER_URL = '', PF_IMGS = [], PF_UP_MSG = '', _pfLoadedWs = 0;

const POST_PLAT_LIST = [
  {k:'facebook', name:'Facebook', col:'#1877F2'},
  {k:'instagram', name:'Instagram', col:'#E1306C'},
  {k:'website', name:'Website', col:'#2563EB'},
  {k:'tiktok', name:'TikTok', col:'#1fb8c0'},
];
const POST_STUDIO_URLS = {
  facebook: 'https://business.facebook.com/latest/composer/',
  instagram: 'https://business.facebook.com/latest/composer/',
  website: 'https://search.google.com/search-console',
  tiktok: 'https://www.tiktok.com/tiktokstudio/upload',
};

function hydratePostPrefs() {
  const curWsId = (APP.me && APP.me.workspace_id) || 1;
  if (_pfLoadedWs === curWsId) return;
  _pfLoadedWs = curWsId;
  const savedMode = lsGet('post_mode', 'post');
  PF.mode = savedMode === 'video' ? 'video' : 'post';
  const savedType = lsGet('post_type', 'single_image');
  PF.postType = ['single_image','carousel','link_post'].includes(savedType) ? savedType : 'single_image';
  const savedPostFp = lsGet('post_fp_post', 'fb_feed');
  PF.postFp = ['fb_feed','ig_feed','fb_link'].includes(savedPostFp) ? savedPostFp : 'fb_feed';
  const savedPlats = lsGet('post_plats', null);
  PF.plats = Array.isArray(savedPlats) ? savedPlats : (PF.mode === 'post' ? ['facebook', 'instagram'] : []);
  PF.time = lsGet('post_time', '19:00');
  PF.fp = lsGet('post_fp', 'tiktok');
}

const UP_STUDIO_URLS = {
  youtube: 'https://studio.youtube.com/channel/UC/videos/upload?d=ud',
  tiktok: 'https://www.tiktok.com/tiktokstudio/upload',
  facebook: 'https://www.facebook.com/reels/create',
  instagram: 'https://www.instagram.com/',
};

function setClipFile(file) {
  if (!file) return;
  if (PF_FILE_URL) { try { URL.revokeObjectURL(PF_FILE_URL); } catch(e){} }
  PF_FILE = file;
  PF_FILE_URL = URL.createObjectURL(file);
  if (!PF.title.trim() && file.name) {
    PF.title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  }
}

function clearClipFile() {
  if (PF_FILE_URL) { try { URL.revokeObjectURL(PF_FILE_URL); } catch(e){} }
  PF_FILE = null;
  PF_FILE_URL = '';
}

function setCoverFile(file) {
  if (!file) return;
  if (PF_COVER_URL) { try { URL.revokeObjectURL(PF_COVER_URL); } catch(e){} }
  PF_COVER = file;
  PF_COVER_URL = URL.createObjectURL(file);
}

function clearCoverFile() {
  if (PF_COVER_URL) { try { URL.revokeObjectURL(PF_COVER_URL); } catch(e){} }
  PF_COVER = null;
  PF_COVER_URL = '';
}

function addPostImages(fileList) {
  const arr = Array.from(fileList || []).filter(f => f && (!f.type || f.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(f.name || '')));
  if (!arr.length) return 0;
  for (const f of arr) {
    if (PF_IMGS.length >= 10) break;
    PF_IMGS.push({file: f, url: URL.createObjectURL(f), name: f.name, size: f.size});
  }
  if (PF_IMGS.length >= 2 && PF.postType === 'single_image') {
    PF.postType = 'carousel';
    lsSet('post_type', 'carousel');
  }
  if (!PF.title.trim() && arr[0] && arr[0].name) {
    PF.title = arr[0].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  }
  if (PF.igSlide >= PF_IMGS.length) PF.igSlide = 0;
  return arr.length;
}

function removePostImage(idx) {
  const it = PF_IMGS[idx];
  if (it && it.url) { try { URL.revokeObjectURL(it.url); } catch(e){} }
  PF_IMGS.splice(idx, 1);
  if (PF.igSlide >= PF_IMGS.length) PF.igSlide = Math.max(0, PF_IMGS.length - 1);
}

function clearPostImages() {
  PF_IMGS.forEach(it => { if (it && it.url) { try { URL.revokeObjectURL(it.url); } catch(e){} } });
  PF_IMGS = [];
  PF.igSlide = 0;
}

function openPostImagesModal() {
  openModal(`
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="width:34px;height:34px;border-radius:10px;background:var(--ac-soft);color:var(--ac-ink);display:grid;place-items:center">${svg('upload')}</span>
        <div>
          <b style="font-size:16px">เลือกรูปภาพโพสต์ (1 รูป หรือหลายรูปสำหรับอัลบั้ม / Carousel)</b>
          <div class="dim" style="font-size:12px">รองรับ .JPG, .PNG, .WEBP สูงสุด 10 รูป · ลากวางได้ทันที</div>
        </div>
      </div>
      <button type="button" class="ghost" id="pimg-close" style="padding:5px 10px">ปิด</button>
    </div>

    <input type="file" id="pimg-file-in" accept="image/*,.jpg,.jpeg,.png,.webp" multiple style="display:none">

    <div id="pimg-drop" style="border:2px dashed ${PF_IMGS.length ? 'var(--ok)' : 'var(--ac-bd)'};border-radius:14px;padding:${PF_IMGS.length ? '14px' : '26px 18px'};text-align:center;cursor:pointer;background:${PF_IMGS.length ? 'var(--surf3)' : 'var(--surf2)'};transition:border-color .15s,background .15s">
      ${PF_IMGS.length ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <b style="font-size:13.5px">เลือกแล้ว ${PF_IMGS.length} รูป ${PF_IMGS.length >= 2 ? '(อัลบั้ม / Carousel)' : '(รูปเดี่ยว)'}</b>
          <div style="display:flex;gap:6px">
            <button type="button" class="ghost" id="pimg-pick-btn" style="padding:4px 10px;font-size:12px">+ เพิ่มรูปภาพ</button>
            <button type="button" class="ghost" id="pimg-clear-btn" style="padding:4px 10px;font-size:12px;color:var(--bad)">ล้างทั้งหมด</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;text-align:left">
          ${PF_IMGS.map((im, i) => `<div style="position:relative;border:1px solid var(--bd);border-radius:10px;overflow:hidden;background:var(--surf)">
            <img src="${im.url}" alt="" style="width:100%;aspect-ratio:1/1;object-fit:cover;display:block">
            <span style="position:absolute;top:4px;left:4px;background:rgba(10,12,20,.72);color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px">#${i+1}</span>
            <button type="button" class="pf-imgdel" data-mimgdel="${i}" title="ลบรูปนี้">×</button>
            <div class="ell dim" style="padding:4px 6px;font-size:10.5px">${E(im.name)}</div>
          </div>`).join('')}
        </div>
      ` : `
        <div style="width:48px;height:48px;margin:0 auto 10px;border-radius:14px;background:var(--ac-soft);color:var(--ac-ink);display:grid;place-items:center">${svg('upload')}</div>
        <div style="font-weight:800;font-size:15px;margin-bottom:4px">ลากรูปภาพโพสต์มาวางที่นี่</div>
        <div class="dim" style="font-size:12.5px;margin-bottom:12px">เลือกได้ 1 รูป หรือหลายรูปพร้อมกัน (สูงสุด 10 รูป สำหรับอัลบั้ม / Carousel)</div>
        <button type="button" id="pimg-pick-btn" style="padding:8px 16px">${svg('upload')} เลือกรูปภาพจากโฟลเดอร์</button>
      `}
    </div>
  `);
  const fileIn = $('pimg-file-in');
  const drop = $('pimg-drop');
  if ($('pimg-close')) $('pimg-close').onclick = () => { closeModal(); renderPage(); };
  const triggerPick = (e) => { if (e) e.stopPropagation(); if (fileIn) fileIn.click(); };
  if ($('pimg-pick-btn')) $('pimg-pick-btn').onclick = triggerPick;
  if ($('pimg-clear-btn')) $('pimg-clear-btn').onclick = (e) => { e.stopPropagation(); clearPostImages(); openPostImagesModal(); };
  $('quoteBody').querySelectorAll('[data-mimgdel]').forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    removePostImage(+b.dataset.mimgdel);
    openPostImagesModal();
  });
  if (drop) {
    drop.onclick = (e) => { if (e.target.closest('button')) return; triggerPick(e); };
    drop.ondragover = (e) => { e.preventDefault(); drop.style.borderColor = 'var(--ok)'; drop.style.background = 'var(--ok-soft)'; };
    drop.ondragleave = () => { drop.style.borderColor = PF_IMGS.length ? 'var(--ok)' : 'var(--ac-bd)'; drop.style.background = PF_IMGS.length ? 'var(--surf3)' : 'var(--surf2)'; };
    drop.ondrop = (e) => {
      e.preventDefault();
      const n = addPostImages(e.dataTransfer && e.dataTransfer.files);
      if (!n) return;
      openPostImagesModal();
      toast(`เพิ่มรูปภาพโพสต์แล้ว ${n} รูป ✓`, 'ok');
    };
  }
  if (fileIn) {
    fileIn.onchange = () => {
      const n = addPostImages(fileIn.files);
      if (!n) return;
      openPostImagesModal();
      toast(`เพิ่มรูปภาพโพสต์แล้ว ${n} รูป ✓`, 'ok');
    };
  }
}

function gradePostCaption(title, desc, tags, postType, linkUrl) {
  const s = (title || '').trim();
  const full = [s, (desc || '').trim()].filter(Boolean).join('\n');
  const hashN = ((tags || '').match(/#[^\s#]+/g) || []).length;
  let score = 40;
  const tips = [];
  if (s.length >= 20 && s.length <= 120) { score += 20; tips.push(['ok', 'พาดหัวความยาวกำลังดี อ่านจบก่อนโดนตัด “…ดูเพิ่มเติม”']); }
  else if (!s) tips.push(['warn', 'ใส่พาดหัวเปิดโพสต์ 20–120 ตัวอักษร เพื่อดึงสายตาก่อนโดนตัด “…ดูเพิ่มเติม”']);
  else tips.push(['warn', 'ควรให้ประโยคแรกอยู่ช่วง 20–120 ตัวอักษร เพื่อไม่ให้ข้อความหลักหลุดหลัง “…ดูเพิ่มเติม”']);
  if (/[0-9]/.test(full)) { score += 12; tips.push(['ok', 'มีตัวเลข/สเปกชัดเจน เพิ่มความน่าเชื่อถือสำหรับลูกค้า B2B']); }
  else tips.push(['warn', 'ลองใส่ตัวเลข สเปก หรือผลลัพธ์ (เช่น 60 แผ่น/นาที, 3 เหตุผล, ลดเวลา 50%)']);
  if (/[?!]/.test(full) || /สนใจ|ทัก|ขอใบเสนอราคา|นัดเดโม|ดูเพิ่มเติม|ฟรี|เทียบ|วิธี|เหตุผล|โปร/.test(full)) {
    score += 14; tips.push(['ok', 'มีคำกระตุ้นหรือ CTA ชัดเจน ชวนลูกค้าทัก/คลิกต่อ']);
  } else tips.push(['warn', 'เพิ่ม CTA ท้ายโพสต์ (เช่น ทักแชทขอใบเสนอราคา / นัดเดโมฟรี)']);
  if (hashN >= 2 && hashN <= 6) { score += 10; tips.push(['ok', `จำนวนแฮชแท็ก (${hashN} คำ) พอดีสำหรับ Facebook & Instagram`]); }
  else if (hashN === 0) tips.push(['warn', 'ใส่แฮชแท็ก 2–5 คำที่ตรงกลุ่มสินค้า/แบรนด์ (เช่น #Avision #OCR)']);
  else if (hashN > 8) tips.push(['warn', `แฮชแท็ก ${hashN} คำเยอะไปสำหรับ Facebook แนะนำลดเหลือ 3–5 คำ`]);
  if (postType === 'link_post') {
    if (/^https?:\/\/|^\/[a-z0-9]/i.test((linkUrl || '').trim())) score += 4;
    else tips.push(['warn', 'ใส่ลิงก์ปลายทาง (URL) เพื่อให้การ์ดลิงก์แสดงโดเมนจริง']);
  } else if (PF_IMGS.length > 0) {
    score += 4;
  }
  return {score: Math.min(100, score), tips};
}

function renderPostFeedPreviewHtml(curWs, handle) {
  const pageName = (curWs && curWs.name) || 'PulseMetrics Official';
  const initials = Array.from(String(pageName).trim()).slice(0, 2).join('').toUpperCase() || 'PM';
  const headline = (PF.title || '').trim();
  const body = (PF.desc || '').trim();
  const tags = (PF.tags || '').trim();
  const fbExtra = (PF.fb || '').trim();
  const rawFb = [headline, body, fbExtra, tags].filter(Boolean).join('\n');
  const fbLimit = 125;
  const fbShown = rawFb
    ? (rawFb.length > fbLimit ? `${E(rawFb.slice(0, fbLimit))} <span class="fp-more">… ดูเพิ่มเติม</span>` : E(rawFb))
    : '<span class="dim">พิมพ์พาดหัวและแคปชันด้านซ้าย เพื่อดูตำแหน่งตัด “… ดูเพิ่มเติม” บนหน้าฟีดจริง</span>';

  const linkRaw = (PF.linkUrl || '').trim();
  const wsUrl = String(((APP.dash && APP.dash.workspace) || APP.ws || {}).website_url || '').trim();
  const effUrl = linkRaw || wsUrl || 'https://n2nsp.co.th';
  let domain = 'n2nsp.co.th';
  try { domain = new URL(/^https?:\/\//i.test(effUrl) ? effUrl : 'https://' + effUrl.replace(/^\/+/, '')).hostname.replace(/^www\./, ''); } catch(e){}

  if (PF.postFp === 'ig_feed') {
    const totalSlides = PF_IMGS.length ? PF_IMGS.length : (PF.postType === 'carousel' ? 3 : 1);
    const idx = Math.max(0, Math.min(PF.igSlide || 0, totalSlides - 1));
    const curImg = PF_IMGS[idx] || null;
    const rawIg = [headline, body, tags].filter(Boolean).join(' ');
    const igLimit = 85;
    const igShown = rawIg
      ? (rawIg.length > igLimit ? `${E(rawIg.slice(0, igLimit))}… <span class="dim">เพิ่มเติม</span>` : E(rawIg))
      : '<span class="dim">พิมพ์พาดหัว/แคปชันเพื่อดูตำแหน่งตัดข้อความใต้ภาพ IG</span>';
    return `<div class="fp-post">
      <div class="fp-ig-hd">
        <div class="fp-ig-av"><span>${E(initials)}</span></div>
        <b style="font-size:12.5px">${E(handle)}</b>
        <span class="dim" style="margin-left:auto;font-size:13px">•••</span>
      </div>
      <div class="fp-ig-stage">
        ${curImg ? `<img src="${curImg.url}" alt="">` : `<div class="fp-ph"><b>${PF.postType === 'carousel' ? `สไลด์ที่ ${idx + 1} / ${totalSlides} (Carousel 4:5)` : 'ภาพโพสต์ Instagram (1:1 / 4:5)'}</b>กด “เลือกรูป…” ด้านซ้ายเพื่อดูภาพจริง${PF.postType === 'carousel' ? ' · กด ◀ ▶ ทดลองเลื่อนสไลด์ได้' : ''}</div>`}
        ${totalSlides > 1 ? `<span class="fp-ig-cnt">${idx + 1} / ${totalSlides}</span>
          <button type="button" class="fp-ig-nav prev" data-igmv="-1" aria-label="รูปก่อนหน้า">◀</button>
          <button type="button" class="fp-ig-nav next" data-igmv="1" aria-label="รูปถัดไป">▶</button>` : ''}
      </div>
      ${totalSlides > 1 ? `<div class="fp-ig-dots">${Array.from({length: Math.min(totalSlides, 8)}, (_, i) => `<i class="${i===idx?'on':''}"></i>`).join('')}</div>` : ''}
      <div style="display:flex;align-items:center;gap:12px;padding:7px 12px 2px;font-size:13px;color:var(--tx2)">
        <span>♡</span><span>💬</span><span>✈</span><span style="margin-left:auto">🔖</span>
      </div>
      <div class="fp-ig-cap"><b>${E(handle.replace(/^@/, ''))}</b> ${igShown}</div>
    </div>`;
  }

  if (PF.postFp === 'fb_link') {
    const coverImg = PF_IMGS[0] || null;
    return `<div class="fp-post">
      <div class="fp-fb-hd">
        <div class="fp-fb-av">${E(initials)}</div>
        <div><b style="font-size:13px;display:block;line-height:1.2">${E(pageName)}</b><span class="dim" style="font-size:11px">เมื่อสักครู่ · 🌐 สาธารณะ</span></div>
      </div>
      <div class="fp-fb-txt">${fbShown}</div>
      <div class="fp-media one link">
        ${coverImg ? `<img src="${coverImg.url}" alt="" style="width:100%;height:100%;object-fit:cover">` : `<div class="fp-ph"><b>ภาพปก Link Preview (1200×630 · 1.91:1)</b>แนบรูปปกด้านซ้ายเพื่อดูตัวอย่างการ์ดลิงก์จริง</div>`}
      </div>
      <div class="fp-linkcard">
        <div style="min-width:0">
          <small>${E(domain)}</small>
          <b class="ell">${E(headline || 'หัวข้อหน้าสินค้า / บทความที่จะปรากฏบนการ์ดลิงก์')}</b>
        </div>
        <span class="fp-linkcta">ดูเพิ่มเติม</span>
      </div>
      <div class="fp-fb-act"><span>👍 ถูกใจ</span><span>💬 แสดงความคิดเห็น</span><span>↗ แชร์</span></div>
    </div>`;
  }

  // Default: fb_feed (supports Single Image, 2-image grid, 3+ album grid, and optional link card)
  let mediaHtml = '';
  if (PF_IMGS.length >= 3) {
    const extra = PF_IMGS.length - 3;
    mediaHtml = `<div class="fp-media multi">
      <div class="fp-mcell"><img src="${PF_IMGS[0].url}" alt=""></div>
      <div class="fp-r2">
        <div class="fp-mcell"><img src="${PF_IMGS[1].url}" alt=""></div>
        <div class="fp-mcell"><img src="${PF_IMGS[2].url}" alt="">${extra > 0 ? `<div class="fp-mplus">+${extra}</div>` : ''}</div>
      </div>
    </div>`;
  } else if (PF_IMGS.length === 2) {
    mediaHtml = `<div class="fp-media two">
      <div class="fp-mcell"><img src="${PF_IMGS[0].url}" alt=""></div>
      <div class="fp-mcell"><img src="${PF_IMGS[1].url}" alt=""></div>
    </div>`;
  } else if (PF_IMGS.length === 1) {
    mediaHtml = `<div class="fp-media one"><img src="${PF_IMGS[0].url}" alt="" style="width:100%;height:100%;object-fit:cover"></div>`;
  } else if (PF.postType === 'carousel') {
    mediaHtml = `<div class="fp-media multi">
      <div class="fp-mcell"><div class="fp-ph"><b>รูปปกอัลบั้ม #1</b>แนะนำ 1080×1080 หรือ 1080×1350</div></div>
      <div class="fp-r2">
        <div class="fp-mcell"><div class="fp-ph"><b>รูปที่ #2</b>สเปก / จุดเด่น</div></div>
        <div class="fp-mcell"><div class="fp-ph"><b>รูปที่ #3+</b>เคสลูกค้า / CTA</div></div>
      </div>
    </div>`;
  } else {
    mediaHtml = `<div class="fp-media one"><div class="fp-ph"><b>พื้นที่ภาพโพสต์ Facebook (${PF.postType === 'link_post' ? '1.91:1 Link Cover' : '1:1 หรือ 4:5'})</b>กด “เลือกรูป…” ด้านซ้ายเพื่อดูภาพจริงบนหน้าฟีด</div></div>`;
  }

  const showLinkCard = PF.postType === 'link_post' || !!linkRaw;
  return `<div class="fp-post">
    <div class="fp-fb-hd">
      <div class="fp-fb-av">${E(initials)}</div>
      <div><b style="font-size:13px;display:block;line-height:1.2">${E(pageName)}</b><span class="dim" style="font-size:11px">เมื่อสักครู่ · 🌐 สาธารณะ</span></div>
    </div>
    <div class="fp-fb-txt">${fbShown}</div>
    ${mediaHtml}
    ${showLinkCard ? `<div class="fp-linkcard">
      <div style="min-width:0"><small>${E(domain)}</small><b class="ell">${E(headline || 'ลิงก์ปลายทางหน้าสินค้า / ขอใบเสนอราคา')}</b></div>
      <span class="fp-linkcta">ดูเพิ่มเติม</span>
    </div>` : ''}
    <div class="fp-fb-act"><span>👍 ถูกใจ</span><span>💬 แสดงความคิดเห็น</span><span>↗ แชร์</span></div>
  </div>`;
}

function openCoverModal() {
  const sizeKb = PF_COVER ? (PF_COVER.size >= 1048576 ? (PF_COVER.size / 1048576).toFixed(1) + ' MB' : Math.round(PF_COVER.size / 1024) + ' KB') : '';
  openModal(`
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="width:34px;height:34px;border-radius:10px;background:var(--ac-soft);color:var(--ac-ink);display:grid;place-items:center">${svg('file')}</span>
        <div>
          <b style="font-size:16px">ใส่ปกคลิป (ลากวางหรือเลือกภาพปกจากโฟลเดอร์)</b>
          <div class="dim" style="font-size:12px">รองรับ .JPG, .PNG, .WEBP · ใช้ได้ทั้ง TikTok, Facebook, Instagram และ YouTube</div>
        </div>
      </div>
      <button type="button" class="ghost" id="cov-close" style="padding:5px 10px">ปิด</button>
    </div>

    <input type="file" id="cov-file-in" accept="image/*,.jpg,.jpeg,.png,.webp" style="display:none">

    <div id="cov-drop" style="border:2px dashed ${PF_COVER ? 'var(--ok)' : 'var(--ac-bd)'};border-radius:14px;padding:${PF_COVER ? '12px' : '26px 18px'};text-align:center;cursor:pointer;background:${PF_COVER ? 'var(--surf3)' : 'var(--surf2)'};transition:border-color .15s,background .15s">
      ${PF_COVER ? `
        <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;text-align:left">
          <img id="cov-img" src="${PF_COVER_URL}" alt="" style="width:120px;max-height:190px;object-fit:cover;border-radius:10px;border:1px solid var(--bd);flex:none">
          <div style="flex:1;min-width:200px">
            <div style="font-weight:800;font-size:14px;word-break:break-word">${E(PF_COVER.name)}</div>
            <div id="cov-meta" class="dim" style="font-size:12px;margin:4px 0 10px">ขนาด ${sizeKb}</div>
            <div style="display:flex;gap:7px;flex-wrap:wrap">
              <button type="button" class="ghost" id="cov-pick-btn" style="padding:5px 11px;font-size:12px">เปลี่ยนภาพปก</button>
              <button type="button" class="ghost" id="cov-clear-btn" style="padding:5px 11px;font-size:12px;color:var(--bad)">เอาภาพปกออก</button>
            </div>
            <div class="dim" style="font-size:11.5px;margin-top:8px">หรือลากไฟล์ภาพใหม่มาวางทับกรอบนี้ได้เลย</div>
          </div>
        </div>
      ` : `
        <div style="width:48px;height:48px;margin:0 auto 10px;border-radius:14px;background:var(--ac-soft);color:var(--ac-ink);display:grid;place-items:center">${svg('upload')}</div>
        <div style="font-weight:800;font-size:15px;margin-bottom:4px">ลากภาพปกคลิปมาวางที่นี่</div>
        <div class="dim" style="font-size:12.5px;margin-bottom:12px">หรือคลิกปุ่มด้านล่างเพื่อเลือกภาพจากโฟลเดอร์ (.JPG, .PNG, .WEBP)</div>
        <button type="button" id="cov-pick-btn" style="padding:8px 16px">${svg('upload')} เลือกภาพปกจากโฟลเดอร์</button>
      `}
    </div>
  `);

  const fileIn = $('cov-file-in');
  const drop = $('cov-drop');
  if ($('cov-close')) $('cov-close').onclick = () => { closeModal(); renderPage(); };
  const triggerPick = (e) => { if (e) e.stopPropagation(); if (fileIn) fileIn.click(); };
  if ($('cov-pick-btn')) $('cov-pick-btn').onclick = triggerPick;
  if ($('cov-clear-btn')) $('cov-clear-btn').onclick = (e) => { e.stopPropagation(); clearCoverFile(); openCoverModal(); };
  if (drop) {
    drop.onclick = (e) => { if (e.target.closest('button')) return; triggerPick(e); };
    drop.ondragover = (e) => { e.preventDefault(); drop.style.borderColor = 'var(--ok)'; drop.style.background = 'var(--ok-soft)'; };
    drop.ondragleave = () => { drop.style.borderColor = PF_COVER ? 'var(--ok)' : 'var(--ac-bd)'; drop.style.background = PF_COVER ? 'var(--surf3)' : 'var(--surf2)'; };
    drop.ondrop = (e) => {
      e.preventDefault();
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f) return;
      setCoverFile(f);
      openCoverModal();
      toast('เลือกภาพปก "' + f.name + '" แล้ว ✓', 'ok');
    };
  }
  if (fileIn) {
    fileIn.onchange = () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      setCoverFile(f);
      openCoverModal();
      toast('เลือกภาพปก "' + f.name + '" แล้ว ✓', 'ok');
    };
  }
  const img = $('cov-img');
  if (img && PF_COVER) {
    img.onload = () => {
      const m = $('cov-meta');
      if (m && img.naturalWidth && img.naturalHeight) m.textContent = `ขนาด ${sizeKb} · ${img.naturalWidth}×${img.naturalHeight}`;
    };
  }
}

function buildClipCaption(plat) {
  const t = (PF.title || '').trim();
  const d = (PF.desc || '').trim();
  const g = (PF.tags || '').trim();
  const fb = (PF.fb || '').trim();
  if (plat === 'facebook' && fb) return [t, d, fb, g].filter(Boolean).join('\n\n');
  return [t, d, g].filter(Boolean).join('\n\n');
}

function openUploadClipModal() {
  const sizeMb = PF_FILE ? (PF_FILE.size / 1048576).toFixed(1) : '';
  openModal(`
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="width:34px;height:34px;border-radius:10px;background:rgba(16,185,129,.16);color:#10b981;display:grid;place-items:center">${svg('upload')}</span>
        <div>
          <b style="font-size:16px">เลือกไฟล์คลิปวิดีโอ (ลากวางหรือเลือกจากโฟลเดอร์)</b>
          <div class="dim" style="font-size:12px">รองรับ .MP4, .MOV, .MKV, .WEBM</div>
        </div>
      </div>
      <button type="button" class="ghost" id="up-close" style="padding:5px 10px">ปิด</button>
    </div>

    <input type="file" id="up-file-in" accept="video/*,.mp4,.mov,.mkv,.webm,.m4v" style="display:none">

    <div id="up-drop" style="border:2px dashed ${PF_FILE ? 'var(--ok)' : 'var(--ac-bd)'};border-radius:14px;padding:${PF_FILE ? '12px' : '26px 18px'};text-align:center;cursor:pointer;background:${PF_FILE ? 'var(--surf3)' : 'var(--surf2)'};transition:border-color .15s,background .15s">
      ${PF_FILE ? `
        <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;text-align:left">
          <video id="up-vid" src="${PF_FILE_URL}" controls muted playsinline style="width:160px;max-height:190px;border-radius:10px;background:#000;flex:none"></video>
          <div style="flex:1;min-width:200px">
            <div style="font-weight:800;font-size:14px;word-break:break-word">${E(PF_FILE.name)}</div>
            <div id="up-meta" class="dim" style="font-size:12px;margin:4px 0 10px">ขนาด ${sizeMb} MB</div>
            <div style="display:flex;gap:7px;flex-wrap:wrap">
              <button type="button" class="ghost" id="up-pick-btn" style="padding:5px 11px;font-size:12px">เปลี่ยนไฟล์ในโฟลเดอร์</button>
              <button type="button" class="ghost" id="up-clear-btn" style="padding:5px 11px;font-size:12px;color:var(--bad)">เอาไฟล์ออก</button>
            </div>
            <div class="dim" style="font-size:11.5px;margin-top:8px">หรือลากไฟล์วิดีโอใหม่มาวางทับกรอบนี้ได้เลย</div>
          </div>
        </div>
      ` : `
        <div style="width:48px;height:48px;margin:0 auto 10px;border-radius:14px;background:var(--ac-soft);color:var(--ac-ink);display:grid;place-items:center">${svg('upload')}</div>
        <div style="font-weight:800;font-size:15px;margin-bottom:4px">ลากไฟล์วิดีโอมาวางที่นี่</div>
        <div class="dim" style="font-size:12.5px;margin-bottom:12px">หรือคลิกปุ่มด้านล่างเพื่อเลือกไฟล์จากโฟลเดอร์ในเครื่อง (.MP4, .MOV, .MKV, .WEBM)</div>
        <button type="button" id="up-pick-btn" style="padding:8px 16px">${svg('upload')} เลือกไฟล์จากโฟลเดอร์</button>
      `}
    </div>
  `);

  const fileIn = $('up-file-in');
  const drop = $('up-drop');
  if ($('up-close')) $('up-close').onclick = () => { closeModal(); renderPage(); };

  const triggerPick = (e) => { if (e) e.stopPropagation(); if (fileIn) fileIn.click(); };
  if ($('up-pick-btn')) $('up-pick-btn').onclick = triggerPick;
  if ($('up-clear-btn')) $('up-clear-btn').onclick = (e) => { e.stopPropagation(); clearClipFile(); openUploadClipModal(); };
  if (drop) {
    drop.onclick = (e) => {
      if (e.target.closest('button') || e.target.closest('video')) return;
      triggerPick(e);
    };
    drop.ondragover = (e) => {
      e.preventDefault();
      drop.style.borderColor = 'var(--ok)';
      drop.style.background = 'var(--ok-soft)';
    };
    drop.ondragleave = () => {
      drop.style.borderColor = PF_FILE ? 'var(--ok)' : 'var(--ac-bd)';
      drop.style.background = PF_FILE ? 'var(--surf3)' : 'var(--surf2)';
    };
    drop.ondrop = (e) => {
      e.preventDefault();
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f) return;
      setClipFile(f);
      openUploadClipModal();
      toast('เลือกไฟล์ "' + f.name + '" แล้ว ✓', 'ok');
    };
  }
  if (fileIn) {
    fileIn.onchange = () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      setClipFile(f);
      openUploadClipModal();
      toast('เลือกไฟล์ "' + f.name + '" แล้ว ✓', 'ok');
    };
  }
  const vid = $('up-vid');
  if (vid && PF_FILE) {
    vid.onloadedmetadata = () => {
      const m = $('up-meta');
      if (!m) return;
      const dur = Math.round(vid.duration || 0);
      const mm = Math.floor(dur / 60), ss = String(dur % 60).padStart(2, '0');
      const res = (vid.videoWidth && vid.videoHeight) ? ` · ${vid.videoWidth}×${vid.videoHeight}` : '';
      m.textContent = `ขนาด ${sizeMb} MB · ความยาว ${mm}:${ss}${res}`;
    };
  }
}

// ---------- Mail-style calendar helpers (week grid: day x platform, free slots, year overview) ----------
const CAL_DEF_SLOTS = {youtube:['12:00','14:00','19:00'], tiktok:['12:30','19:00'], facebook:['12:30','19:00'], instagram:['20:00']};
const WDS_TH = ['อา','จ','อ','พ','พฤ','ศ','ส'];
const MON_TH = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
let CAL_WK = 0, CAL_MO = 0, CAL_YR = 0;
const CAL_NO_TITLE = 'คลิปใหม่ (ยังไม่ตั้งชื่อ)';
const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const tmin = t => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : -1000; };
const CAL_DEF_GOAL = {youtube:3, tiktok:5, facebook:5, instagram:3};
function calGoals(){ const x = lsGet('cal_goal', null); return x && typeof x === 'object' ? Object.assign({}, CAL_DEF_GOAL, x) : CAL_DEF_GOAL; }
function calSlots(){ const x = lsGet('cal_slots', null); return x && typeof x === 'object' ? Object.assign({}, CAL_DEF_SLOTS, x) : CAL_DEF_SLOTS; }
function calWeekStart(off){ const n = new Date(); n.setHours(0,0,0,0); n.setDate(n.getDate() - ((n.getDay() + 6) % 7) + off * 7); return n; }
function slotLabel(ds, t){
  const d = new Date(ds + 'T12:00:00'), td = isoLocal(new Date()), tm = new Date(); tm.setDate(tm.getDate() + 1);
  const dl = ds === td ? 'วันนี้' : ds === isoLocal(tm) ? 'พรุ่งนี้' : `${WDS_TH[d.getDay()]} ${ds.slice(8,10)}/${ds.slice(5,7)}`;
  return `${dl} ${t}`;
}
// next free posting slots (same slot times as the grid); afterKey = "YYYY-MM-DD HH:MM" to skip everything up to it
function freeSlotList(plats, n, afterKey){
  const slots = calSlots(), pls = plats.length ? plats : PLAT_LIST.map(x => x.k);
  const times = [...new Set(pls.flatMap(k => slots[k] || []))].sort();
  const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), out = [];
  for (let i = 0; i < 21 && out.length < n; i++) {
    const ds = isoLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    const evs = (APP.calendar || []).filter(e => String(e.plan_date).slice(0,10) === ds && (!plats.length || plats.includes((e.platform || '').toLowerCase())));
    for (const t of times) {
      if (i === 0 && tmin(t) <= nowMin + 30) continue;
      if (evs.some(e => Math.abs(tmin(e.plan_time) - tmin(t)) < 60)) continue;
      if (afterKey && `${ds} ${t}` <= afterKey) continue;
      out.push({ds, t});
      if (out.length >= n) break;
    }
  }
  return out;
}
function calChip(ev, col){
  const st = ev.status;
  const sty = st === 'published' ? `border:1px solid ${col};background:rgba(127,127,127,.10);color:var(--tx2)` : st === 'in_progress' ? `border:1px dashed ${col};background:transparent;color:var(--tx)` : `border:1px solid ${col};background:${col};color:#fff`;
  return `<div class="cg-chip" role="button" tabindex="0" data-cev="${ev.id}" style="${sty}" title="${E(ev.title)}${ev.virtual ? ' (ดึงจากแพลตฟอร์ม)' : ''} — กดดูรายละเอียด"><span class="cg-lg">${plogo(ev.platform,14)}</span><span class="cg-t">${st === 'published' ? '<i style="color:var(--ok);font-style:normal">✓</i> ' : ''}<b>${E(ev.plan_time || '')}</b></span><span class="cg-x" role="button" data-cdel="${ev.id}" title="ลบออกจากปฏิทิน">×</span></div>`;
}
function calWeekHtml(cal){
  const ws = calWeekStart(CAL_WK), days = Array.from({length:7}, (_, i) => { const d = new Date(ws); d.setDate(d.getDate() + i); return d; });
  const today = isoLocal(new Date()), slots = calSlots(), nw = new Date(), nowMin = nw.getHours() * 60 + nw.getMinutes();
  const by = {}; cal.forEach(it => { const k = String(it.plan_date || '').slice(0,10); (by[k] = by[k] || []).push(it); });
  const stat = {}; PLAT_LIST.forEach(pl => stat[pl.k] = {slots:0, filled:0});
  const rows = days.map(d => {
    const ds = isoLocal(d), isToday = ds === today, past = ds < today, evs = by[ds] || [];
    const cells = PLAT_LIST.map(pl => {
      const mine = evs.filter(e => (e.platform || '').toLowerCase() === pl.k).sort((a, b) => tmin(a.plan_time) - tmin(b.plan_time));
      const free = [];
      if (!past) (slots[pl.k] || []).forEach(sl => {
        if (isToday && tmin(sl) <= nowMin) return;
        stat[pl.k].slots++;
        if (mine.some(e => Math.abs(tmin(e.plan_time) - tmin(sl)) < 60)) stat[pl.k].filled++; else free.push(sl);
      });
      return `<div class="cg-cell">${mine.map(e => calChip(e, pl.col)).join('')}${free.map(sl => `<div class="cg-free" role="button" tabindex="0" data-fillslot="${ds}|${pl.k}|${sl}">${sl} ว่าง</div>`).join('')}</div>`;
    }).join('');
    return `<div class="cg-row ${isToday ? 'today' : ''}"><div class="cg-day" role="button" tabindex="0" data-dayview="${ds}" title="กดดูคลิปทั้งหมดของวันนี้">${WDS_TH[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}<div class="cg-dn">${evs.length ? evs.length + ' คลิป' : 'ว่าง'}</div></div>${cells}</div>`;
  }).join('');
  // clips of this week per platform (published + scheduled), straight from the calendar
  const wkDs = new Set(days.map(isoLocal));
  const cards = PLAT_LIST.map(pl => {
    const st = stat[pl.k], mine = cal.filter(x => (x.platform || '').toLowerCase() === pl.k && wkDs.has(String(x.plan_date).slice(0,10)));
    const pub = mine.filter(x => x.status === 'published').length, wait = mine.length - pub, free = Math.max(0, st.slots - st.filled), goal = +calGoals()[pl.k] || 0, pct = goal ? Math.min(100, Math.round(100 * mine.length / goal)) : 0;
    return `<div class="card" style="padding:12px 14px"><div class="dim" style="font-size:12.5px;display:flex;align-items:center;gap:7px" title="${E(pl.name)}">${plogo(pl.k,22)}<span>${CAL_WK === 0 ? 'สัปดาห์นี้' : 'สัปดาห์ที่เลือก'}</span></div><div style="margin:3px 0 2px"><b style="font-size:20px">${mine.length}</b> <span class="dim" style="font-size:12.5px">คลิป · ลงแล้ว ${pub} · รอลง ${wait}</span></div><div class="dim" style="font-size:11.5px;margin-bottom:5px">${goal ? `เป้าสัปดาห์ละ ${goal} คลิป · ${mine.length >= goal ? 'ครบเป้าแล้ว ✓' : 'อีก ' + (goal - mine.length) + ' คลิป'}` : 'ยังไม่ตั้งเป้า (กด “ตั้งค่าตาราง”)'} · ช่องว่าง ${free}/${st.slots}</div><div class="bar" style="margin:0"><i style="width:${pct}%;background:${pl.col}"></i></div></div>`;
  }).join('');
  const head = `<div class="cg-head"><div>วัน</div>${PLAT_LIST.map(pl => `<div title="${E(pl.name)}" style="display:flex;align-items:center">${plogo(pl.k,20)}</div>`).join('')}</div>`;
  const legend = `<div class="cg-legend">${PLAT_LIST.map(pl => `<span><i style="background:${pl.col}"></i>${pl.name}</span>`).join('')}<span class="dim">ทึบ = ตั้งเวลาไว้แล้ว</span><span class="dim">เส้นประ = แผน ยังไม่ได้ลง</span><span class="dim">✓ = ลงแล้ว</span><span class="dim">กรอบเส้นประจาง = ช่องว่าง กดเพื่อเติมลงฟอร์ม</span></div>`;
  return `<div class="grid g4" style="margin:12px 0">${cards}</div>${legend}<div class="cg">${head}${rows}</div>`;
}
function calMonthHtml(cal){
  const now = new Date(), base = new Date(now.getFullYear(), now.getMonth() + CAL_MO, 1);
  const last = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const byDay = {}; cal.forEach(it => { const k = String(it.plan_date || '').slice(0,10); (byDay[k] = byDay[k] || []).push(it); });
  const cells = Array.from({length:last}, (_, i) => {
    const ds = isoLocal(new Date(base.getFullYear(), base.getMonth(), i + 1)), evs = byDay[ds] || [];
    return `<div class="cal-cell ${ds === isoLocal(now) ? 'today' : ''}">
      <div class="cal-dh" role="button" tabindex="0" data-dayview="${ds}" style="cursor:pointer" title="กดดูคลิปทั้งหมดของวันนี้"><span>${thDate(ds)}</span><span class="dim">${evs.length ? evs.length + ' คิว' : 'ว่าง'}</span></div>
      ${evs.map(ev => `<div class="cal-ev" data-cev="${ev.id}" role="button" tabindex="0" title="${E(ev.title)}" style="cursor:pointer;display:flex;align-items:center;gap:6px">${plogo(ev.platform,14)}<span style="font-size:12px;font-weight:600">${E(ev.plan_time || '')}</span><span class="dim" style="margin-left:auto;font-size:11px">${ev.status === 'published' ? '<span style="color:var(--ok)">✓</span>' : ''}</span></div>`).join('')}
      <button type="button" class="cal-add" data-filld="${ds}">+ เพิ่มคิว</button>
    </div>`;
  }).join('');
  return `<div class="cal-grid" style="margin-top:12px">${cells}</div>`;
}
function calYearHtml(cal){
  const yr = new Date().getFullYear() + CAL_YR, cur = new Date();
  return `<div class="grid g4" style="margin-top:12px">${MON_TH.map((nm, m) => {
    const pre = `${yr}-${String(m + 1).padStart(2,'0')}`, its = cal.filter(x => String(x.plan_date || '').startsWith(pre)), pub = its.filter(x => x.status === 'published').length;
    const off = (yr - cur.getFullYear()) * 12 + m - cur.getMonth();
    return `<div class="card" role="button" tabindex="0" data-calmonth="${off}" style="padding:12px 14px;cursor:pointer"><b>${nm}</b><div style="margin:4px 0 6px"><b style="font-size:20px">${its.length}</b> <span class="dim" style="font-size:12.5px">คิว · ลงแล้ว ${pub}</span></div><div class="bar" style="margin:0"><i style="width:${its.length ? Math.round(100 * pub / its.length) : 0}%;background:var(--ac)"></i></div></div>`;
  }).join('')}</div>`;
}
function calSectionHtml(cal, empty7){
  // genre ratio of the next 7 days (genre = calendar item's campaign field)
  const t0 = isoLocal(new Date()), t7 = isoLocal(new Date(Date.now() + 6 * 86400000)), gc = {};
  cal.filter(x => { const d = String(x.plan_date).slice(0,10); return d >= t0 && d <= t7 && (x.campaign || '').trim(); }).forEach(x => { const g = x.campaign.trim(); gc[g] = (gc[g] || 0) + 1; });
  const gKeys = Object.keys(gc).sort((a, b) => gc[b] - gc[a]), gCols = ['#e11d74', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'];
  const genreBox = `<div style="padding:9px 12px;border-radius:11px;background:var(--surf3);border:1px solid var(--bd);margin-bottom:8px;font-size:12.5px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b>สัดส่วนแนวคลิป 7 วันข้างหน้า:</b>${gKeys.length ? gKeys.map((g, i) => `<span class="chip" style="display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;border:1px solid var(--bd);background:var(--surf)"><i style="width:8px;height:8px;border-radius:50%;background:${gCols[i % gCols.length]}"></i><b>${E(g)}</b> (${gc[g]})</span>`).join('') : '<span class="dim">ยังไม่มีคิวที่ระบุแนวคลิป — ใส่ช่อง “แนวคลิป / แคมเปญ” ในฟอร์ม</span>'}</div>`;
  const view = prefs.calView === 'month' || prefs.calView === 'year' ? prefs.calView : 'week';
  const ws = calWeekStart(CAL_WK), we = new Date(ws); we.setDate(we.getDate() + 6);
  const now = new Date();
  let label;
  if (view === 'week') label = (ws.getMonth() === we.getMonth() ? `${ws.getDate()}–${we.getDate()} ${MON_TH[we.getMonth()]}` : `${ws.getDate()} ${MON_TH[ws.getMonth()]} – ${we.getDate()} ${MON_TH[we.getMonth()]}`) + ` ${we.getFullYear() + 543}` + (CAL_WK === 0 ? ' · สัปดาห์นี้' : '');
  else if (view === 'month') { const b = new Date(now.getFullYear(), now.getMonth() + CAL_MO, 1); label = `${MON_TH[b.getMonth()]} ${b.getFullYear() + 543}`; }
  else label = `ภาพรวมปี ${now.getFullYear() + CAL_YR + 543}`;
  const mid = new Date(ws); mid.setDate(mid.getDate() + 3);
  const curOff = view === 'month' ? CAL_MO : (mid.getFullYear() - now.getFullYear()) * 12 + mid.getMonth() - now.getMonth();
  const monOpts = Array.from({length:13}, (_, i) => { const o = i - 6, b = new Date(now.getFullYear(), now.getMonth() + o, 1); return `<option value="${o}" ${o === curOff ? 'selected' : ''}>${MON_TH[b.getMonth()]} ${b.getFullYear() + 543}${o === 0 ? ' (เดือนนี้)' : ''}</option>`; }).join('');
  const body = view === 'week' ? calWeekHtml(cal) : view === 'month' ? calMonthHtml(cal) : calYearHtml(cal);
  return `<div class="card" id="cal-sec">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <b style="font-size:16px">${svg('calendar')} ปฏิทินคิวลงคลิป <span class="dim" style="font-size:12.5px;font-weight:500">(${cal.length} รายการ)</span></b>
      <span class="dim" style="font-size:12.5px">อัปเดตล่าสุด <b id="cg-sync-at">${new Date(CAL_SYNC_AT || Date.now()).toTimeString().slice(0, 8)}</b> (ซิงก์อัตโนมัติทุก 30 วินาที) <button type="button" class="ghost" id="cg-sync" style="padding:3px 10px;font-size:12px;margin-left:4px">รีเฟรชตอนนี้</button></span>
    </div>
    ${genreBox}
    <div style="padding:9px 12px;border-radius:11px;background:var(--surf3);border:1px solid var(--bd);margin-bottom:12px;font-size:12.5px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      <b>วันว่างใน 7 วันข้างหน้า:</b>
      ${empty7.length ? empty7.slice(0,5).map(ds => `<button type="button" class="ghost" data-filld="${ds}" style="padding:2px 8px;font-size:11.5px">+ เติม ${ds.slice(8,10)}/${ds.slice(5,7)}</button>`).join('') : '<span class="chip ok">คิวครบทั้ง 7 วันข้างหน้าแล้ว ✓</span>'}
    </div>
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <button type="button" class="ghost" data-calnav="-1" style="padding:6px 12px">◀</button>
      <b style="font-size:19px">${label}</b>
      <button type="button" class="ghost" data-calnav="1" style="padding:6px 12px">▷</button>
      <select id="cg-mon" style="width:auto;padding:6px 10px">${monOpts}</select>
      <button type="button" id="cg-view-m" style="padding:6px 14px">${view === 'month' ? 'ดู 7 วัน' : 'ขยายดูทั้งเดือน'}</button>
      <button type="button" class="ghost" id="cg-view-y" style="padding:6px 14px">${view === 'year' ? 'ดู 7 วัน' : 'ภาพรวมทั้งปี'}</button>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
      <button type="button" class="ghost" id="cg-add" style="padding:6px 12px">${svg('calendar')} เพิ่มคลิปลงปฏิทิน</button>
      <button type="button" class="ghost" id="cg-shift" style="padding:6px 12px">เลื่อนคิว +1 วัน</button>
      <button type="button" class="ghost" id="cg-slots" style="padding:6px 12px">ตั้งค่าตาราง</button>
    </div>
    ${body}
  </div>`;
}

let CM_WF_F = '', CM_BRAND_F = '', CM_OBJ_F = '';
const CM_BRANDS_DEF = ['Avision', 'CZUR', 'ABBYY', 'Microtek', 'Contex', 'SOL 3D', 'N2NSP Corporate'];
const CM_PILLARS_DEF = ['Product Demo & Spec', 'OCR / Document AI Education', 'Case Study & ROI', 'Comparison / Review', 'AEO / FAQ Guide', 'Promotion / Event'];
const CM_OBJ_DEF = ['Lead Generation', 'Awareness', 'Consideration', 'Conversion', 'Retention'];
const CM_AUD_DEF = ['ฝ่ายจัดซื้อ / องค์กรรัฐ', 'IT / System Integrator', 'บัญชี / การเงิน / กฎหมาย', 'สถาปนิก / วิศวกร / โรงพิมพ์', 'ผู้บริหาร / CEO', 'ทั่วไป / SME'];
const CM_WF_DEF = [
  {id:'idea',      en:'Idea',      th:'ไอเดีย',          cls:''},
  {id:'draft',     en:'Draft',     th:'ร่างคอนเทนต์',     cls:''},
  {id:'in_review', en:'In Review', th:'รออนุมัติ',        cls:'warn'},
  {id:'approved',  en:'Approved',  th:'อนุมัติแล้ว',       cls:'ok'},
  {id:'scheduled', en:'Scheduled', th:'ตั้งเวลาแล้ว',     cls:'ac'},
  {id:'published', en:'Published', th:'เผยแพร่แล้ว',      cls:'ok'},
  {id:'failed',    en:'Failed',    th:'เผยแพร่ล้มเหลว',    cls:'bad'},
];
const CM_WF_MAP = Object.fromEntries(CM_WF_DEF.map(s => [s.id, s]));
const CM_API_DEF = [
  {platform:'facebook',  label:'Facebook Page', limit:'ตั้งเวลาล่วงหน้าได้ 10 น. – 75 วัน (Graph API)'},
  {platform:'instagram', label:'Instagram',     limit:'รองรับ Single/Carousel/Reels ผ่าน IG Business API'},
  {platform:'youtube',   label:'YouTube',       limit:'ตั้งเวลา publishAt ล่วงหน้าได้อิสระ (Data API v3)'},
  {platform:'tiktok',    label:'TikTok',        limit:'Content Posting API ส่งเข้า Draft/Inbox ก่อนยืนยัน'},
  {platform:'website',   label:'Website CMS',   limit:'เผยแพร่พร้อม UTM + Schema FAQ/Product (SEO/AEO)'},
];
function cmNormWf(it){
  const s = String((it && (it.workflow_status || it.status)) || 'draft').toLowerCase();
  if (CM_WF_MAP[s]) return s;
  if (s === 'planned') return 'draft';
  if (s === 'in_progress') return 'in_review';
  return 'idea';
}

function renderContentWorkflowHub(cal){
  const meta = APP.calMeta || {};
  const brands = meta.brands || CM_BRANDS_DEF;
  const objs = meta.objectives || CM_OBJ_DEF;
  const apis = meta.api_limits || CM_API_DEF;
  const realItems = (cal || []).filter(x => !x.virtual && Number(x.id || 0) > 0);
  const cnts = Object.fromEntries(CM_WF_DEF.map(s => [s.id, 0]));
  const brCnt = {};
  realItems.forEach(it => {
    const wf = cmNormWf(it);
    cnts[wf] = (cnts[wf] || 0) + 1;
    if (it.brand) brCnt[it.brand] = (brCnt[it.brand] || 0) + 1;
  });
  const wfPri = {failed:0, in_review:1, approved:2, scheduled:3, draft:4, idea:5, published:6};
  const rows = realItems.filter(it => {
    if (CM_WF_F && cmNormWf(it) !== CM_WF_F) return false;
    if (CM_BRAND_F && String(it.brand || '') !== CM_BRAND_F) return false;
    if (CM_OBJ_F && String(it.objective || '') !== CM_OBJ_F) return false;
    return true;
  }).sort((a, b) => {
    const pa = wfPri[cmNormWf(a)] ?? 9, pb = wfPri[cmNormWf(b)] ?? 9;
    if (pa !== pb) return pa - pb;
    return Number(b.id || 0) - Number(a.id || 0);
  });

  return `<div id="cm-hub" style="margin-bottom:14px">
    <div class="card" id="cm-api-card" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <b style="font-size:14.5px">📡 Planning &amp; Publishing — ข้อจำกัดการตั้งเวลาเผยแพร่ตาม API จริง</b>
          <div class="dim" style="font-size:12px">แจ้งเงื่อนไข API ของทั้ง 5 แพลตฟอร์มก่อนวางแผนและตั้งเวลาเผยแพร่</div>
        </div>
        <span class="chip ac">รองรับ 5 ช่องทาง + UTM อัตโนมัติ</span>
      </div>
      <div class="cm-apigrid">
        ${apis.map(a => `<div class="cm-apibox"><div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">${plogo(a.platform, 15)}<b>${E(a.label)}</b></div><div class="dim" style="font-size:11px">${E(a.limit)}</div></div>`).join('')}
      </div>
    </div>

    <div class="card" id="cm-wf-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0">🏷️ Content Tagging (6 มิติ) &amp; Approval Workflow (7 สถานะ)</h3>
          <div class="dim" style="font-size:12px;margin-top:2px">จัดหมวดตาม Brand · Product · Pillar · Objective · Audience · Campaign และบังคับอนุมัติ (Approved) ก่อนตั้งเวลาเผยแพร่จริง</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <span class="chip warn">🔒 ล็อกเผยแพร่จนกว่าจะ Approved</span>
          <button type="button" id="cm-new-btn" style="padding:6px 12px;font-size:12.5px">+ วางแผนคอนเทนต์ (6D Tag)</button>
        </div>
      </div>

      <div class="cm-wfbar">
        ${CM_WF_DEF.map(s => {
          const on = CM_WF_F === s.id;
          const xcls = s.id === 'in_review' ? 'rev' : (s.id === 'approved' || s.id === 'published' ? 'ok' : (s.id === 'failed' ? 'fail' : ''));
          return `<button type="button" class="cm-wfbtn ${xcls} ${on ? 'on' : ''}" data-cmwff="${s.id}">
            <b style="font-size:12px">${E(s.en)}</b>
            <span class="dim" style="font-size:11px">${E(s.th)} · <b>${cnts[s.id] || 0}</b></span>
          </button>`;
        }).join('')}
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px">
        <button type="button" class="an-cmp-btn ${!CM_BRAND_F?'on':''}" data-cmbrf="">ทุกแบรนด์ (${realItems.length})</button>
        ${brands.map(br => `<button type="button" class="an-cmp-btn ${CM_BRAND_F===br?'on':''}" data-cmbrf="${E(br)}">${E(br)}${brCnt[br]?` (${brCnt[br]})`:''}</button>`).join('')}
        <span style="flex:1"></span>
        <select id="cm-objf" style="width:auto;height:30px;padding:2px 9px;font-size:12px">
          <option value="">ทุก Objective</option>
          ${objs.map(o => `<option value="${E(o)}" ${CM_OBJ_F===o?'selected':''}>${E(o)}</option>`).join('')}
        </select>
      </div>

      <div class="cm-pipe">
        ${rows.slice(0, 12).map(it => {
          const wf = cmNormWf(it);
          const sm = CM_WF_MAP[wf] || CM_WF_DEF[0];
          const isAppr = !!(String(it.approved_by || '').trim()) || ['approved', 'scheduled', 'published'].includes(wf);
          const hist = Array.isArray(it.history) ? it.history : [];
          return `<div class="cm-row ${wf==='failed'?'fail':''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                ${plogo(it.platform, 16)}
                <b style="font-size:13.5px">${E(it.title)}</b>
                <span class="chip ${sm.cls}">${E(sm.en)} (${E(sm.th)})</span>
                ${it.brand ? `<span class="chip orng">${E(it.brand)}</span>` : ''}
                ${it.product ? `<span class="chip">${E(it.product)}</span>` : ''}
                ${it.objective ? `<span class="chip ac">${E(it.objective)}</span>` : ''}
                ${it.content_pillar ? `<span class="chip purp">${E(it.content_pillar)}</span>` : ''}
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                ${(wf === 'idea' || wf === 'draft') ? `<button type="button" class="ghost" data-cmst="${it.id}:in_review" style="padding:3px 9px;font-size:11.5px">ส่งตรวจ (In Review)</button>` : ''}
                ${wf === 'in_review' ? `<button type="button" data-cmappr="${it.id}" style="padding:3px 10px;font-size:11.5px;background:var(--ok);color:#052e16;border:0;font-weight:800">✓ อนุมัติ (Approve)</button>` : ''}
                ${wf !== 'scheduled' && wf !== 'published' && wf !== 'failed' ? (isAppr
                  ? `<button type="button" class="ghost" data-cmst="${it.id}:scheduled" style="padding:3px 9px;font-size:11.5px;border-color:var(--ac-bd);color:var(--ac-ink)">📅 ตั้งเวลา (Scheduled)</button>`
                  : `<button type="button" class="cm-lock" data-cmst="${it.id}:scheduled" title="ต้องกดอนุมัติ (Approve) ก่อนจึงจะตั้งเวลาหรือเผยแพร่จริงได้">🔒 รออนุมัติก่อนตั้งเวลา</button>`) : ''}
                ${wf === 'scheduled' ? `<button type="button" class="ghost" data-cmst="${it.id}:published" style="padding:3px 9px;font-size:11.5px;border-color:rgba(34,197,94,.45);color:var(--ok)">✓ เผยแพร่แล้ว</button><button type="button" class="ghost" data-cmfail="${it.id}" style="padding:3px 8px;font-size:11.5px;color:var(--bad)">⚠ ล้มเหลว</button>` : ''}
                ${wf === 'failed' ? `<button type="button" class="ghost" data-cmretry="${it.id}" style="padding:3px 9px;font-size:11.5px;border-color:rgba(239,68,68,.5);color:var(--bad)">↻ กู้คืนตั้งเวลาใหม่</button>` : ''}
                <button type="button" class="ghost" data-cmhist="${it.id}" style="padding:3px 8px;font-size:11px">🕒 ประวัติ (${hist.length})</button>
                <button type="button" class="ghost" data-cmedit="${it.id}" style="padding:3px 8px;font-size:11px">แก้ไข Tag</button>
              </div>
            </div>
            <div class="dim" style="font-size:11.5px;display:flex;gap:10px;flex-wrap:wrap">
              <span>ผู้รับผิดชอบ: <b>${E(it.assignee || 'ยังไม่ระบุ')}</b></span>
              <span>กำหนดส่ง: <b>${it.due_date ? thDate(it.due_date) : '—'}</b></span>
              <span>วันเผยแพร่: <b>${thDate(it.plan_date)} ${E(it.plan_time || '')}</b></span>
              ${it.target_audience ? `<span>กลุ่มเป้าหมาย: <b>${E(it.target_audience)}</b></span>` : ''}
              ${it.campaign ? `<span>แคมเปญ: <b>${E(it.campaign)}</b></span>` : ''}
              ${it.approved_by ? `<span style="color:var(--ok)">✓ ผู้อนุมัติ: <b>${E(it.approved_by)}</b> (${E(it.approved_at || '')})</span>` : ''}
            </div>
            ${wf === 'failed' && it.fail_reason ? `<div style="font-size:11.5px;color:var(--bad);background:rgba(239,68,68,.12);padding:5px 9px;border-radius:8px"><b>สาเหตุที่เผยแพร่ล้มเหลว:</b> ${E(it.fail_reason)}</div>` : ''}
          </div>`;
        }).join('') || `<div class="dim" style="padding:14px;text-align:center;border:1px dashed var(--bd);border-radius:10px">ยังไม่มีคิวคอนเทนต์ในตัวกรองนี้ — กดปุ่ม <b>“+ วางแผนคอนเทนต์ (6D Tag)”</b> ด้านบนเพื่อเริ่มสร้างพร้อมแท็กแบรนด์ Avision / CZUR / ABBYY / Microtek / Contex / SOL 3D</div>`}
      </div>
    </div>
  </div>`;
}

function openCmEditorModal(item=null){
  const meta = APP.calMeta || {};
  const brands = meta.brands || CM_BRANDS_DEF;
  const pillars = meta.pillars || CM_PILLARS_DEF;
  const objs = meta.objectives || CM_OBJ_DEF;
  const auds = meta.audiences || CM_AUD_DEF;
  const ed = item || {};
  const isEdit = !!ed.id;
  const teamNames = [...new Set([(APP.me && APP.me.name) || 'Executive Admin', 'Marketing Lead', 'MarCom Team', 'Sales & Chat Admin', ed.assignee || ''].filter(Boolean))];
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <div>
        <b style="font-size:16px">${isEdit ? '🏷️ แก้ไขคิวคอนเทนต์ &amp; แท็ก 6 มิติ' : '+ วางแผนคอนเทนต์ใหม่ (6D Tagging &amp; Approval)'}</b>
        <div class="dim" style="font-size:12px">ติดแท็ก Brand, Product, Content Pillar, Objective, Target Audience และ Campaign เพื่อวิเคราะห์ผลตามสินค้าและเป้าหมาย</div>
      </div>
      <button type="button" class="ghost" id="cme-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
    </div>
    <div style="display:grid;gap:8px">
      <div><label class="dim">ชื่อคอนเทนต์ / หัวข้อ</label><input id="cme-ti" value="${E(ed.title || '')}" placeholder="เช่น คลิปเทียบความเร็วสแกน Avision AD345G vs รุ่นเดิม + OCR ไทย"></div>
      <div class="grid g3" style="gap:8px">
        <div><label class="dim">แพลตฟอร์ม</label><select id="cme-pl">${[['facebook','Facebook Page'],['instagram','Instagram'],['youtube','YouTube'],['tiktok','TikTok'],['website','Website CMS']].map(([k,l]) => `<option value="${k}" ${(ed.platform||'facebook')===k?'selected':''}>${l}</option>`).join('')}</select></div>
        <div><label class="dim">วันเผยแพร่</label><input type="date" id="cme-dt" value="${E(String(ed.plan_date || todayIso()).slice(0,10))}"></div>
        <div><label class="dim">เวลาเผยแพร่</label><input type="time" id="cme-tm" value="${E(String(ed.plan_time || '10:30').slice(0,5))}"></div>
      </div>
      <div class="grid g3" style="gap:8px">
        <div><label class="dim">1. Brand (แบรนด์)</label><select id="cme-br"><option value="">— เลือกแบรนด์ —</option>${brands.map(b => `<option value="${E(b)}" ${ed.brand===b?'selected':''}>${E(b)}</option>`).join('')}</select></div>
        <div><label class="dim">2. Product (สินค้า/รุ่น)</label><input id="cme-pr" value="${E(ed.product || '')}" placeholder="เช่น AD345G, ET24 Pro, FineReader"></div>
        <div><label class="dim">3. Content Pillar</label><select id="cme-pil"><option value="">— เลือก Pillar —</option>${pillars.map(p => `<option value="${E(p)}" ${ed.content_pillar===p?'selected':''}>${E(p)}</option>`).join('')}</select></div>
      </div>
      <div class="grid g3" style="gap:8px">
        <div><label class="dim">4. Objective (เป้าหมาย)</label><select id="cme-ob"><option value="">— เลือกเป้าหมาย —</option>${objs.map(o => `<option value="${E(o)}" ${ed.objective===o?'selected':''}>${E(o)}</option>`).join('')}</select></div>
        <div><label class="dim">5. Target Audience</label><select id="cme-au"><option value="">— เลือกกลุ่มเป้าหมาย —</option>${auds.map(a => `<option value="${E(a)}" ${ed.target_audience===a?'selected':''}>${E(a)}</option>`).join('')}</select></div>
        <div><label class="dim">6. Campaign</label><input id="cme-ca" value="${E(ed.campaign || '')}" placeholder="เช่น Q4 Paperless Office"></div>
      </div>
      <div class="grid g3" style="gap:8px">
        <div><label class="dim">ผู้รับผิดชอบ (Assignee)</label><select id="cme-as">${teamNames.map(n => `<option value="${E(n)}" ${(ed.assignee||teamNames[0])===n?'selected':''}>${E(n)}</option>`).join('')}</select></div>
        <div><label class="dim">กำหนดส่งตรวจ (Due Date)</label><input type="date" id="cme-due" value="${E(String(ed.due_date || ed.plan_date || todayIso()).slice(0,10))}"></div>
        ${!isEdit ? `<div><label class="dim">สถานะเริ่มต้น</label><select id="cme-st"><option value="idea">Idea (ไอเดีย)</option><option value="draft" selected>Draft (ร่างคอนเทนต์)</option><option value="in_review">In Review (ส่งตรวจ/อนุมัติ)</option></select></div>` : `<div><label class="dim">สถานะปัจจุบัน</label><input value="${E(cmNormWf(ed))}" disabled></div>`}
      </div>
      <div><label class="dim">โน้ต / บรีฟเพิ่มเติม</label><textarea id="cme-nt" rows="2" placeholder="ลิงก์ไฟล์งาน สเปกที่ต้องเน้น หรือคำสั่งพิเศษ…">${E(ed.notes || '')}</textarea></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
        <button type="button" class="ghost" id="cme-can">ยกเลิก</button>
        <button type="button" id="cme-save">${svg('save')} ${isEdit ? 'บันทึกการแก้ไข &amp; แท็ก' : 'เพิ่มเข้าคิวคอนเทนต์'}</button>
      </div>
    </div>`);
  $('cme-cls').onclick = $('cme-can').onclick = closeModal;
  $('cme-save').onclick = async () => {
    const title = ($('cme-ti').value || '').trim();
    if (!title) return toast('กรุณากรอกชื่อคอนเทนต์ครับ', 'warn');
    const body = {
      action: isEdit ? 'update' : 'create',
      id: isEdit ? ed.id : undefined,
      title,
      platform: $('cme-pl').value,
      plan_date: $('cme-dt').value,
      plan_time: $('cme-tm').value,
      brand: $('cme-br').value,
      product: ($('cme-pr').value || '').trim(),
      content_pillar: $('cme-pil').value,
      objective: $('cme-ob').value,
      target_audience: $('cme-au').value,
      campaign: ($('cme-ca').value || '').trim(),
      assignee: $('cme-as').value,
      due_date: $('cme-due').value,
      notes: ($('cme-nt').value || '').trim(),
      status: !isEdit && $('cme-st') ? $('cme-st').value : undefined,
    };
    const r = await api('/api/calendar', {method:'POST', body});
    if (r && r.ok) {
      closeModal();
      toast(isEdit ? 'บันทึกการแก้ไขและแท็ก 6 มิติแล้ว ✓' : 'เพิ่มคิวคอนเทนต์เรียบร้อย ✓', 'ok');
      await loadPostsAndCalendar(true);
    } else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
}

function openCmHistoryModal(item){
  const hist = (Array.isArray(item.history) ? item.history : []).slice().reverse();
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <div><b style="font-size:15.5px">🕒 ประวัติการแก้ไข &amp; การอนุมัติ</b><div class="dim" style="font-size:12px">${E(item.title || '')}</div></div>
      <button type="button" class="ghost" id="cmh-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
    </div>
    <div style="display:grid;gap:7px;max-height:320px;overflow-y:auto">
      ${hist.map(h => `<div class="card" style="background:var(--surf2);padding:8px 11px;font-size:12.5px">
        <div style="display:flex;justify-content:space-between;gap:8px"><b>${E(h.action || '')}</b><span class="dim">${E(h.at || '')}</span></div>
        <div class="dim" style="font-size:11.5px;margin-top:2px">โดย: <b>${E(h.by || 'ทีมงาน')}</b>${h.detail ? ' · ' + E(h.detail) : ''}</div>
      </div>`).join('') || '<div class="dim" style="padding:12px;text-align:center">ยังไม่มีบันทึกประวัติในรายการนี้</div>'}
    </div>`);
  $('cmh-cls').onclick = closeModal;
}

R.post = function(){
  hydratePostPrefs();
  const sub = prefs.postSub === 'form' ? 'form' : 'cal';
  const isPost = PF.mode !== 'video';
  const presets = lsGet('post_presets', POST_PRESETS_DEF);
  const gr = isPost ? gradePostCaption(PF.title, PF.desc, PF.tags, PF.postType, PF.linkUrl) : gradeTitle(PF.title);
  const origin = baseUrl();
  const cal = APP.calendar || [];
  const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {name:'PulseMetrics'};
  const handle = '@' + String(curWs.name || 'channel').toLowerCase().replace(/[^a-z0-9ก-๙]+/g, '').slice(0, 16);

  const now = new Date();
  const byDay = {};
  cal.forEach(it => { const k = String(it.plan_date||'').slice(0,10); (byDay[k] = byDay[k] || []).push(it); });
  const empty7 = [];
  for (let i = 0; i < 7; i++) {
    const ds = isoLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    if (!byDay[ds] || !byDay[ds].length) empty7.push(ds);
  }

  if (sub === 'cal') {
    return `${renderContentWorkflowHub(cal)}${calSectionHtml(cal, empty7)}`;
  }

  const cleanTags = [...new Set((PF.tags.match(/#[^\s#]+/g) || (isPost ? ['#สินค้าองค์กร','#รีวิว'] : ['#คลิปสั้น','#รีวิว'])))];
  const adapted = isPost ? [
    ['Facebook Feed (อ่านจบก่อน “…ดูเพิ่มเติม”)', `${PF.title||'พาดหัวโพสต์ใหม่'}\n\n${PF.desc||'รายละเอียดจุดเด่นและประโยชน์ที่ลูกค้าจะได้รับ'}\n\n${PF.fb||'สนใจขอใบเสนอราคาหรือนัดเดโม ทักแชทได้เลยครับ'}${PF.linkUrl?'\n🔗 '+PF.linkUrl:''}\n${cleanTags.slice(0,4).join(' ')}`],
    ['Instagram Feed / Carousel (คลีน + ย่อหน้า)', `${PF.title||'พาดหัวโพสต์ใหม่'}\n.\n${PF.desc||'เลื่อนดูรายละเอียดแต่ละสไลด์ได้เลยครับ'}\n.\n${cleanTags.slice(0,6).join(' ')}`],
    ['Website / บทความ (SEO + AEO)', `${PF.title||'หัวข้อบทความสินค้า'}\n\nสรุปสั้น (Answer-first): ${PF.desc||'สรุปจุดเด่น สเปก และราคาสำหรับองค์กร'}\nลิงก์: ${PF.linkUrl || '/site'}`],
    ['TikTok Photo / Carousel (กระชับ + 4 แท็ก)', `${(PF.title||'พาดหัวโพสต์ใหม่').slice(0,60)}${PF.desc?' — '+PF.desc.slice(0,45):''}\n${cleanTags.slice(0,4).join(' ')}`],
  ] : [
    ['TikTok (กระชับ + 4 แท็ก)', `${(PF.title||'ชื่อคลิปใหม่').slice(0,55)}${PF.desc?' — '+PF.desc.slice(0,45):''}\n${cleanTags.slice(0,4).join(' ')}`],
    ['YouTube Shorts (SEO + #shorts)', `${(PF.title||'ชื่อคลิปใหม่').slice(0,85)} #shorts\n\n${PF.desc||'กดติดตามไว้ดูตอนต่อไปได้เลยครับ!'}\n${cleanTags.slice(0,5).join(' ')}`],
    ['Facebook Reels (ชวนแท็กเพื่อน)', `${PF.title||'ชื่อคลิปใหม่'}\n${PF.desc?PF.desc+'\n':''}${PF.fb||'แท็กเพื่อนมาดูด้วยกัน!'}\n${cleanTags.slice(0,4).join(' ')}`],
    ['Instagram Reels (คลีน + ย่อหน้า)', `${PF.title||'ชื่อคลิปใหม่'}\n.\n${PF.desc||'ดูจบแล้วคิดยังไงคอมเมนต์คุยกันได้เลย!'}\n.\n${cleanTags.slice(0,6).join(' ')}`],
  ];
  const platPool = isPost ? POST_PLAT_LIST : PLAT_LIST;
  const activePlats = PF.plats.filter(p => platPool.some(x => x.k === p));
  const needCover = !isPost && activePlats.some(p => p === 'tiktok' || p === 'facebook');
  const soon = !!PF.date && new Date(`${PF.date}T${PF.time || '19:00'}`).getTime() < Date.now() + 30 * 60000;
  const postTypeLbl = PF.postType === 'carousel' ? 'อัลบั้ม / Carousel' : PF.postType === 'link_post' ? 'โพสต์ลิงก์ / บทความ' : 'รูปเดี่ยว';
  const issues = isPost ? [
    !PF_IMGS.length && PF.postType !== 'link_post' && ['info', 'ยังไม่ได้แนบรูป — วางแผนลงปฏิทินได้เลย หรือกด “เลือกรูป…” เพื่อดูพรีวิวภาพจริง'],
    PF.postType === 'link_post' && !PF.linkUrl.trim() && ['warn', 'โพสต์ลิงก์: ใส่ URL ปลายทางเพื่อให้พรีวิวแสดงโดเมนและสร้างลิงก์ติดตาม /go/'],
    !PF.title.trim() && ['info', `ยังไม่ได้ใส่พาดหัวโพสต์ — วางแผนได้เลย จะบันทึกเป็น “${CAL_NO_TITLE}” แล้วค่อยแก้ทีหลังได้`],
    !activePlats.length && ['bad', 'เลือกอย่างน้อย 1 แพลตฟอร์มที่จะโพสต์'],
  ].filter(Boolean) : [
    !PF_FILE && ['info', 'ยังไม่ได้แนบไฟล์ — วางแผนลงปฏิทินได้เลย (ต้องแนบไฟล์เฉพาะตอนกด “ลงคลิป…”)'],
    !PF.title.trim() && (PF_FILE ? ['bad', 'ใส่ชื่อคลิป'] : ['info', `ยังไม่ได้ตั้งชื่อ — วางแผนได้เลย จะบันทึกเป็น “${CAL_NO_TITLE}” แล้วค่อยตั้งชื่อทีหลังได้ (ตอนกด “ลงคลิป…” ต้องมีชื่อ)`]),
    !activePlats.length && ['bad', 'เลือกอย่างน้อย 1 แพลตฟอร์ม'],
    needCover && PF_FILE && !PF_COVER && ['warn', 'TikTok / Facebook: ยังไม่ได้ใส่ปก — ระบบจะใช้เฟรมจากวิดีโอ'],
    soon && ['warn', 'ถ้าจะตั้งเวลา: เวลาต้องห่างจากตอนนี้อย่างน้อย 30 นาที (ข้อกำหนดของ TikTok/Facebook/Instagram) — ถ้าจะลงทันทีไม่ต้องสนใจข้อนี้'],
  ].filter(Boolean);
  const readyToPost = isPost ? !!(PF.title.trim() && activePlats.length > 0) : !!(PF_FILE && PF.title.trim() && activePlats.length > 0);
  const blocking = issues.filter(i => i[0] === 'bad');
  const hashN = (PF.tags.match(/#[^\s#]+/g) || []).length;
  const capLen = buildClipCaption('facebook').length;
  const sugg = freeSlotList(activePlats.filter(p => p !== 'website'), 4, '');
  const genres = [...new Set(cal.map(x => (x.campaign || '').trim()).filter(Boolean))];
  const recent = [...cal].sort((a, b) => `${b.plan_date} ${b.plan_time}`.localeCompare(`${a.plan_date} ${a.plan_time}`)).slice(0, 5);
  const postThumbUrl = PF_IMGS[0] ? PF_IMGS[0].url : '';
  const postFpName = PF.postFp === 'ig_feed' ? 'Instagram Feed / Carousel' : PF.postFp === 'fb_link' ? 'Facebook Link Card' : 'Facebook Feed';

  return `
  <div class="pf-top">
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <b style="font-size:19px">${isPost ? 'ฟอร์มตั้งเวลาลงโพสต์' : 'ฟอร์มตั้งเวลาลงคลิป'}</b>
      <span class="dim" style="font-size:13px">${isPost ? 'Facebook · Instagram · Website · TikTok (รูปเดี่ยว / อัลบั้ม / ลิงก์)' : 'TikTok · Facebook · YouTube · Instagram (Reels / Shorts)'}</span>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button type="button" class="ghost" id="bt-tog" style="padding:5px 11px;font-size:12.5px">จัดคิวเหมาชุด (Batch)</button>
      <button type="button" class="ghost" data-gocal="1" style="padding:5px 11px;font-size:12.5px">${svg('calendar')} เปิดปฏิทิน &amp; แผนงาน</button>
    </div>
  </div>

  <div class="pf-modebar" role="tablist" aria-label="ประเภทคอนเทนต์">
    <button type="button" class="pf-modebtn ${isPost?'on':''}" data-pmode="post" role="tab" aria-selected="${isPost?'true':'false'}">${svg('file')} โพสต์ (ภาพ / อัลบั้ม / ลิงก์)</button>
    <button type="button" class="pf-modebtn ${!isPost?'on':''}" data-pmode="video" role="tab" aria-selected="${!isPost?'true':'false'}">${svg('upload')} คลิปวิดีโอ (Reels / Shorts)</button>
  </div>

  ${isPost ? `
  <div class="pf-subbar">
    <span class="dim" style="font-size:12px;font-weight:700">รูปแบบโพสต์:</span>
    ${[['single_image','รูปเดี่ยว (Single Image)'],['carousel','อัลบั้ม / Carousel (หลายรูป)'],['link_post','โพสต์ลิงก์ / บทความ']].map(([k,l]) => `<button type="button" class="pf-subbtn ${PF.postType===k?'on':''}" data-ptype="${k}">${l}</button>`).join('')}
  </div>` : ''}

  ${PF.batchOpen ? `
  <div class="card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div><b>จัดคิวแบบเหมาชุดตามเวลาปัง (Batch Auto-Scheduler)</b><div class="dim" style="font-size:12px">พิมพ์หัวข้อทีละบรรทัด → ระบบจัดลงปฏิทินอัตโนมัติพร้อมสร้างลิงก์ /go/ (ฟรี 0 โทเคน)</div></div>
      <button type="button" class="ghost" id="bt-cls" style="padding:4px 9px;font-size:12px">ปิด</button>
    </div>
    <textarea id="bt-lines" rows="4" placeholder="โพสต์ที่ 1: รีวิวฟีเจอร์ใหม่...\nโพสต์ที่ 2: 3 เทคนิคใช้งานคุ้มค่า...\nโพสต์ที่ 3: เคสลูกค้าจริง..."></textarea>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:9px">
      <select id="bt-plat" style="width:auto">${platPool.map(p=>`<option value="${p.k}">${p.name}</option>`).join('')}</select>
      <input type="date" id="bt-start" value="${todayIso()}" style="width:auto">
      <select id="bt-per" style="width:auto"><option value="1">วันละ 1 รายการ (19:00)</option><option value="2">วันละ 2 รายการ (12:30 / 19:00)</option></select>
      <button type="button" id="bt-run">${svg('save')} บันทึกทั้งหมดเข้าปฏิทิน</button>
    </div>
  </div>` : ''}

  <div class="pf-grid" style="margin-bottom:16px">
    <div class="card pf">
      ${isPost ? `
      <label>รูปภาพโพสต์ ${PF.postType==='carousel'?'(เลือกได้หลายรูป สูงสุด 10 รูป)':PF.postType==='link_post'?'(ภาพปก Link Preview — ไม่บังคับ)':'(ไม่บังคับ — เลือกหลายรูปจะสลับเป็นอัลบั้มอัตโนมัติ)'}</label>
      <div class="pf-pick">
        <div class="pf-pickv ${PF_IMGS.length ? 'has' : ''}">${PF_IMGS.length ? `เลือกแล้ว ${PF_IMGS.length} รูป (${E(PF_IMGS[0].name)}${PF_IMGS.length>1?' +อีก '+(PF_IMGS.length-1):''})` : 'ยังไม่ได้เลือกรูป'}</div>
        <button type="button" class="ghost" id="p-open-imgs">เลือกรูป…</button>
      </div>
      ${PF_IMGS.length ? `<div class="pf-imgstrip">${PF_IMGS.map((im,i)=>`<div class="pf-imgit" title="${E(im.name)}"><img src="${im.url}" alt=""><button type="button" class="pf-imgdel" data-imgdel="${i}" title="ลบรูปนี้">×</button></div>`).join('')}</div>` : ''}
      <label>${PF.postType==='link_post'?'ลิงก์ปลายทาง * (URL หน้าสินค้า / บทความ)':'ลิงก์แนบในโพสต์ (ไม่บังคับ — ใส่เพื่อแสดง Link Card)'}</label>
      <input id="p-linkurl" value="${E(PF.linkUrl)}" placeholder="https://n2nsp.co.th/products/avision-ad345g">
      ` : `
      <label>ไฟล์วิดีโอ</label>
      <div class="pf-pick"><div class="pf-pickv ${PF_FILE ? 'has' : ''}">${PF_FILE ? E(PF_FILE.name) : 'ยังไม่ได้เลือก'}</div><button type="button" class="ghost" id="p-open-up">เลือกไฟล์…</button></div>
      <label>ปก (ไม่บังคับ — ถ้าไม่ใส่จะใช้เฟรมจากวิดีโอ)</label>
      <div class="pf-pick"><div class="pf-pickv ${PF_COVER ? 'has' : ''}">${PF_COVER ? E(PF_COVER.name) : 'ยังไม่ได้เลือก'}</div><button type="button" class="ghost" id="p-open-cov">เลือกรูป…</button></div>
      `}
      <label style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>${isPost ? 'หัวข้อ / พาดหัวโพสต์ *' : 'ชื่อคลิป *'}</span><span class="dim" id="pf-counts" style="font-size:12px">${isPost ? 'พาดหัว' : 'ชื่อ'} ${PF.title.length}/150 · แคปชันรวม ${capLen} ตัวอักษร · ${hashN} แฮชแท็ก</span></label>
      <input id="p-title" maxlength="150" value="${E(PF.title)}" placeholder="${isPost ? 'เช่น 3 เหตุผลที่องค์กรเลือกสแกนเนอร์ Avision AD345G...' : 'พิมพ์ชื่อคลิปที่น่าคลิก...'}">
      <label>${isPost ? 'แนวคอนเทนต์ / แคมเปญ (ไม่บังคับ — ใช้คิดสัดส่วนในปฏิทิน)' : 'แนวคลิป / แคมเปญ (ไม่บังคับ — ใช้คิดสัดส่วนในปฏิทิน)'}</label>
      <input id="p-genre" list="p-genre-dl" maxlength="40" value="${E(PF.genre)}" placeholder="${isPost ? 'เช่น Product Demo, Q4 Paperless, Case Study' : 'เช่น Roblox, วาไรตี้, Q4 Awareness'}">
      <datalist id="p-genre-dl">${genres.map(g => `<option value="${E(g)}">`).join('')}</datalist>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:7px;align-items:center">
        <span class="dim" style="font-size:11.5px">ชุดแฮชแท็กซีรีส์:</span>
        ${presets.map((pr,i)=>`<button type="button" class="m-qb" data-pr="${i}">${E(pr.name)}</button>`).join('')}
        <button type="button" class="ghost" id="pr-edit-btn" style="padding:2px 8px;font-size:11px;margin-left:auto">${PF.prEdit?'ปิดตัวจัดการ':'แก้ไขชุด'}</button>
      </div>
      ${PF.prEdit ? `<div style="margin-top:8px;padding:9px;border-radius:10px;background:var(--surf3);border:1px solid var(--bd)">
        <div style="display:flex;gap:6px;margin-bottom:6px"><input id="pr-new-n" placeholder="ชื่อชุด"><input id="pr-new-t" placeholder="#แฮชแท็ก..."><button type="button" id="pr-add" style="padding:5px 10px;font-size:12px">เพิ่ม</button></div>
        ${presets.map((pr,i)=>`<div style="display:flex;gap:6px;align-items:center;font-size:12px;margin-top:4px"><b>${E(pr.name)}</b><span class="dim ell" style="flex:1">${E(pr.tags)}</span><button type="button" class="ghost" data-prdel="${i}" style="padding:2px 7px;font-size:11px">ลบ</button></div>`).join('')}
      </div>` : ''}
      <label>${isPost ? 'ข้อความแคปชันโพสต์' : 'คำอธิบาย'}</label>
      <textarea id="p-desc" rows="5" placeholder="${isPost ? 'เขียนรายละเอียด จุดเด่น สเปก หรือผลลัพธ์สำหรับลูกค้า...' : 'รายละเอียดเพิ่มเติม...'}">${E(PF.desc)}</textarea>
      <label>แฮชแท็ก</label>
      <input id="p-tags" value="${E(PF.tags)}" placeholder="${isPost ? '#Avision #OCR #PaperlessOffice' : '#คลิปสั้น #รีวิว #เทคนิค'}">
      <label>${isPost ? 'บรรทัด CTA / ปิดท้ายเฉพาะ Facebook (ไม่ใส่ก็ได้)' : 'บรรทัดเพิ่มเฉพาะ Facebook (ไม่ใส่ก็ได้)'}</label>
      <input id="p-fb" value="${E(PF.fb)}" placeholder="${isPost ? 'สนใจขอใบเสนอราคาหรือนัดเดโม ทักแชทได้เลยครับ...' : 'แท็กเพื่อนที่ชอบแบบนี้มาดูด้วยกัน...'}">
      <div style="margin-top:8px"><button type="button" class="ghost" id="p-adapt-btn" style="padding:5px 10px;font-size:12px">${isPost ? 'แตกแคปชัน 4 ช่องทางอัตโนมัติ (FB / IG / Web / TikTok)' : 'แตกแคปชัน 4 แพลตฟอร์มอัตโนมัติ (TikTok / YT / FB / IG)'}</button></div>
      ${PF.adaptOpen ? `<div class="grid g2" style="gap:8px;margin-top:8px">${adapted.map(([lbl,txt],i)=>`<div style="padding:9px 10px;border-radius:10px;border:1px solid var(--bd);background:var(--surf3);font-size:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b>${E(lbl)}</b><button type="button" class="ghost" data-adcp="${i}" style="padding:2px 7px;font-size:11px">คัดลอก</button></div>
        <div style="white-space:pre-wrap;color:var(--tx2)">${E(txt)}</div>
      </div>`).join('')}</div>` : ''}
      <label>ลงที่</label>
      <div class="plats">
        ${platPool.map(pl=>`<label class="plat" style="margin:0"><input type="checkbox" class="p-pl" value="${pl.k}" ${PF.plats.includes(pl.k)?'checked':''}> ${plogo(pl.k,17)} ${pl.name}</label>`).join('')}
      </div>
      <label>วันและเวลาที่จะลง</label>
      <div class="grid g2" style="gap:8px">
        <input type="date" id="p-date" value="${E(PF.date)}">
        <input type="time" id="p-time" value="${E(PF.time)}">
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">
        <span class="dim" style="font-size:11.5px">ช่องว่างแนะนำ:</span>
        ${sugg.length ? sugg.map(x => `<button type="button" class="m-qb" data-sugg="${x.ds}|${x.t}">${E(slotLabel(x.ds, x.t))}</button>`).join('') : '<span class="dim" style="font-size:12px">ยังไม่พบช่องว่าง</span>'}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button type="button" class="ghost" id="p-fastest">เร็วที่สุด</button>
        <button type="button" class="ghost" id="p-nextslot">ช่องว่างถัดไป</button>
        <button type="button" class="ghost" data-gocal="1">${svg('calendar')} ดูปฏิทิน &amp; แผนงาน</button>
      </div>
    </div>

    <div style="display:grid;gap:14px">
      <div class="card">
        <h3>ตรวจก่อนลง</h3>
        <div style="display:flex;gap:14px;align-items:flex-start;margin-top:8px">
          ${isPost
            ? `<div class="pf-thumb sq">${postThumbUrl ? `<img src="${postThumbUrl}" alt="">` : `<div style="width:100%;height:100%;display:grid;place-items:center;color:var(--dim);font-size:11px;text-align:center;padding:6px">${E(postTypeLbl)}</div>`}</div>`
            : `<div class="pf-thumb">${PF_COVER_URL ? `<img src="${PF_COVER_URL}" alt="">` : PF_FILE_URL ? `<video src="${PF_FILE_URL}#t=0.5" muted preload="metadata" playsinline></video>` : ''}</div>`}
          <div id="pf-issues" style="flex:1;min-width:0;font-size:13.5px;line-height:1.5">
            ${blocking.length ? '' : `<div style="color:var(--ok);margin-bottom:8px">✓ ${isPost ? `พร้อมวางแผนโพสต์ (${E(postTypeLbl)})` : (PF_FILE ? 'พร้อมลง' : 'พร้อมวางแผนลงปฏิทิน')} — ${activePlats.length} แพลตฟอร์ม (${E(activePlats.map(p=>PLAT_NAME[p]||p).join(', '))}) · กำหนด ${thDate(PF.date)} ${E(PF.time)}</div>`}
            ${issues.map(([k,t]) => `<div style="margin-bottom:8px;color:${k==='bad'?'var(--bad)':k==='warn'?'var(--warn)':'var(--tx2)'}">• ${E(t)}</div>`).join('')}
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
          ${isPost ? `
            <button type="button" id="p-save-cal" style="opacity:${readyToPost ? '1' : '.72'}">${svg('calendar')} วางแผนลงปฏิทิน</button>
            <button type="button" class="ghost" id="p-post-open" title="คัดลอกแคปชันและเปิดหน้าโพสต์จริงของแพลตฟอร์มที่เลือก">${svg('copy')} คัดลอกแคปชัน &amp; เปิดหน้าโพสต์</button>
            <button type="button" class="ghost" id="p-save-pub" style="font-size:12px">บันทึกเป็นโพสต์ที่ลงแล้ว</button>
          ` : `
            <button type="button" id="p-publish-now" style="opacity:${readyToPost ? '1' : '.68'}">ลงคลิป…</button>
            <button type="button" class="ghost" id="p-save-cal" title="วางแผนลงคลิปโดยไม่ต้องแนบไฟล์ — ใส่ชื่อ เลือกแพลตฟอร์ม วัน-เวลา แล้วกดบันทึก">${svg('calendar')} วางแผนลงปฏิทิน (ไม่ต้องแนบไฟล์)</button>
            <button type="button" class="ghost" id="p-save-pub" style="font-size:12px">บันทึกเป็นคลิปที่ลงแล้ว</button>
          `}
        </div>
        <div id="p-up-st" style="font-size:12.5px;margin-top:8px;${PF_UP_MSG ? 'padding:9px 11px;border-radius:10px;background:var(--surf3);border:1px solid var(--bd)' : 'display:none'}">${PF_UP_MSG}</div>
      </div>

      ${isPost ? `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <b>พรีวิวโพสต์จริง &amp; คะแนนพาดหัว (Feed Preview)</b>
          <span class="dim" style="font-size:11px">เช็กตำแหน่งตัด “…ดูเพิ่มเติม” + กริดภาพ + การ์ดลิงก์ก่อนลงจริง</span>
        </div>
        <div class="tabs" style="margin:8px 0 4px">
          ${[['fb_feed','FB Feed'],['ig_feed','IG Feed / Carousel'],['fb_link','FB Link Card']].map(([k,l])=>`<button type="button" class="tab-btn ${PF.postFp===k?'on':''}" data-pfp="${k}" style="padding:3px 10px;font-size:12px">${l}</button>`).join('')}
        </div>
        <div id="pf-post-preview">${renderPostFeedPreviewHtml(curWs, handle)}</div>
        <div id="pf-score" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
            <div style="font-size:28px;font-weight:800;color:${gr.score>=65?'var(--ok)':'var(--bad)'}">${gr.score}/100</div>
            <div><b>${gr.score>=80?'เด่นมาก · พร้อมโพสต์':gr.score>=65?'ดีมาก':'ยังเรียบไป · ควรเติมฮุกหรือ CTA'}</b><div class="dim" style="font-size:12px">แสดงบน ${E(postFpName)} · ${PF.postFp==='ig_feed'?'ตัดข้อความหลัง ~85 ตัวอักษร':'ตัด “…ดูเพิ่มเติม” หลัง ~125 ตัวอักษร'}</div></div>
          </div>
          <div class="bar" style="margin:0 0 8px"><i style="width:${gr.score}%;background:${gr.score>=65?'var(--ok)':'var(--bad)'}"></i></div>
          ${gr.tips.map(([k,t])=>`<div style="font-size:12px;margin-top:4px"><span class="chip ${k}">${k==='ok'?'ผ่าน':'แนะนำ'}</span> ${E(t)}</div>`).join('')}
        </div>
      </div>
      ` : `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <b>พรีวิวมือถือ 4 แพลตฟอร์ม &amp; คะแนนชื่อคลิป (Safe-Zone &amp; Title Score)</b>
          <span class="dim" style="font-size:11px">กรอบเขียว = พื้นที่ปลอดภัย · แดง = โซนปุ่มบัง</span>
        </div>
        <div class="tabs" style="margin:8px 0 6px">
          ${[['tiktok','TikTok'],['youtube','YT Shorts'],['facebook','FB Reels'],['instagram','IG Reels']].map(([k,l])=>`<button type="button" class="tab-btn ${PF.fp===k?'on':''}" data-fp="${k}" style="padding:3px 10px;font-size:12px">${l}</button>`).join('')}
        </div>
        <div class="fp-wrap">
          <div class="fp-phone">
            ${PF_FILE_URL ? `<video src="${PF_FILE_URL}" muted loop playsinline autoplay style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.88"></video>` : ''}
            <div class="fp-safe"></div>
            <div class="fp-top">${PLAT_NAME[PF.fp]} · For You</div>
            <div class="fp-right"><span></span><span></span><span></span></div>
            <div class="fp-bot"><b>${E(handle)}</b><div id="pf-fptitle">${E((PF.title||'พิมพ์ชื่อคลิปเพื่อดูตำแหน่งตัดข้อความบนมือถือ…').slice(0,85))}</div></div>
          </div>
          <div id="pf-score" style="flex:1;min-width:170px">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
              <div style="font-size:30px;font-weight:800;color:${gr.score>=65?'var(--ok)':'var(--bad)'}">${gr.score}/100</div>
              <div><b>${gr.score>=80?'เด่นมาก · ควรลง':gr.score>=65?'ดีมาก':'ยังเรียบไป · ควรเติมฮุก'}</b><div class="dim" style="font-size:12px">แสดงบน ${PLAT_NAME[PF.fp]} · ชื่อได้ ~55 ตัวอักษรก่อนตัด</div></div>
            </div>
            <div class="bar" style="margin:0 0 8px"><i style="width:${gr.score}%;background:${gr.score>=65?'var(--ok)':'var(--bad)'}"></i></div>
            ${gr.tips.map(([k,t])=>`<div style="font-size:12px;margin-top:4px"><span class="chip ${k}">${k==='ok'?'ผ่าน':'แนะนำ'}</span> ${E(t)}</div>`).join('')}
          </div>
        </div>
      </div>
      `}

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>${isPost ? 'งานลงโพสต์ / คลิปล่าสุด' : 'งานลงคลิปล่าสุด'}</b><button type="button" class="ghost" data-gocal="1" style="padding:5px 10px;font-size:12px">${svg('calendar')} ดูปฏิทิน &amp; แผนงาน</button></div>
        ${recent.length ? recent.map(ev => `<div class="row" style="flex-wrap:nowrap">${plogo(ev.platform,16)}<span class="t ell"><b>${E(ev.title)}</b><div class="dim">${thDate(ev.plan_date)} ${E(ev.plan_time||'')}</div></span><span class="chip">${ev.status==='published'?'ลงแล้ว':ev.status==='in_progress'?'กำลังทำ':'วางแผน'}</span></div>`).join('') : '<div class="dim" style="margin-top:8px">ยังไม่มีงาน</div>'}
      </div>
    </div>
  </div>`;
};

W.post = function(){
  if (!APP.loaded.posts) loadPostsAndCalendar(false);
  else if (Date.now() - CAL_SYNC_AT > 15000) calSyncNow(false);
  if ($('cg-sync')) $('cg-sync').onclick = () => calSyncNow(true);
  if ($('pf-tog')) $('pf-tog').onclick = () => { prefs.postFold = !prefs.postFold; savePrefs(); renderPage(); };
  if ($('bt-tog')) $('bt-tog').onclick = () => { PF.batchOpen = !PF.batchOpen; renderPage(); };
  if ($('bt-cls')) $('bt-cls').onclick = () => { PF.batchOpen = false; renderPage(); };
  if ($('pr-edit-btn')) $('pr-edit-btn').onclick = () => { PF.prEdit = !PF.prEdit; renderPage(); };
  if ($('p-adapt-btn')) $('p-adapt-btn').onclick = () => { PF.adaptOpen = !PF.adaptOpen; renderPage(); };
  $('page').querySelectorAll('[data-gocal]').forEach(b => b.onclick = () => {
    prefs.postSub = 'cal'; savePrefs(); renderPage();
    if (typeof window.scrollTo === 'function') window.scrollTo({top:0, behavior:'smooth'});
  });
  // typing must not rebuild the page (it flashed on every key): re-render the page string once and swap only the parts that depend on the text
  const wireIgNav = () => {
    $('page').querySelectorAll('[data-igmv]').forEach(b => b.onclick = () => {
      const total = PF_IMGS.length ? PF_IMGS.length : (PF.postType === 'carousel' ? 3 : 1);
      PF.igSlide = ((PF.igSlide || 0) + (+b.dataset.igmv) + total) % total;
      renderPage();
    });
  };
  wireIgNav();
  const patchLive = () => {
    const tmp = new DOMParser().parseFromString(R.post(), 'text/html').body; // inert document: its <video> never loads
    ['pf-counts', 'pf-issues', 'pf-fptitle', 'pf-post-preview', 'pf-score'].forEach(id => { const o = $(id), n = tmp.querySelector('#' + id); if (o && n && o.innerHTML !== n.innerHTML) o.innerHTML = n.innerHTML; });
    wireIgNav();
    const pb = $('p-publish-now') || $('p-save-cal'), nb = tmp.querySelector('#p-publish-now') || tmp.querySelector('#p-save-cal');
    if (pb && nb && pb.id === nb.id) pb.style.opacity = nb.style.opacity;
  };
  $('page').querySelectorAll('[data-pmode]').forEach(b => b.onclick = () => {
    const m = b.dataset.pmode === 'video' ? 'video' : 'post';
    if (PF.mode === m) return;
    PF.mode = m; lsSet('post_mode', m);
    const pool = m === 'post' ? POST_PLAT_LIST : PLAT_LIST;
    if (!PF.plats.some(p => pool.some(x => x.k === p))) {
      PF.plats = m === 'post' ? ['facebook', 'instagram'] : ['tiktok', 'facebook'];
      lsSet('post_plats', PF.plats);
    }
    renderPage();
  });
  $('page').querySelectorAll('[data-ptype]').forEach(b => b.onclick = () => {
    PF.postType = b.dataset.ptype; lsSet('post_type', PF.postType);
    if (PF.postType === 'link_post') { PF.postFp = 'fb_link'; lsSet('post_fp_post', 'fb_link'); }
    else if (PF.postType === 'carousel' && PF.postFp === 'fb_link') { PF.postFp = 'fb_feed'; lsSet('post_fp_post', 'fb_feed'); }
    PF.igSlide = 0;
    renderPage();
  });
  $('page').querySelectorAll('[data-pfp]').forEach(b => b.onclick = () => {
    PF.postFp = b.dataset.pfp; lsSet('post_fp_post', PF.postFp); PF.igSlide = 0; renderPage();
  });
  if ($('p-open-imgs')) $('p-open-imgs').onclick = openPostImagesModal;
  $('page').querySelectorAll('[data-imgdel]').forEach(b => b.onclick = () => { removePostImage(+b.dataset.imgdel); renderPage(); });
  if ($('p-linkurl')) $('p-linkurl').oninput = e => { PF.linkUrl = e.target.value; patchLive(); };
  if ($('p-title')) $('p-title').oninput = e => { PF.title = e.target.value; patchLive(); };
  if ($('p-genre')) $('p-genre').oninput = e => { PF.genre = e.target.value; };
  if ($('p-desc')) $('p-desc').oninput = e => { PF.desc = e.target.value; patchLive(); };
  if ($('p-tags')) $('p-tags').oninput = e => { PF.tags = e.target.value; patchLive(); };
  if ($('p-fb')) $('p-fb').oninput = e => { PF.fb = e.target.value; patchLive(); };
  if ($('p-date')) $('p-date').onchange = e => { PF.date = e.target.value; renderPage(); };
  if ($('p-time')) $('p-time').onchange = e => { PF.time = e.target.value; lsSet('post_time', PF.time); renderPage(); };
  $('page').querySelectorAll('.p-pl').forEach(c => c.onchange = () => {
    PF.plats = [...$('page').querySelectorAll('.p-pl:checked')].map(x => x.value);
    lsSet('post_plats', PF.plats);
    renderPage();
  });
  $('page').querySelectorAll('[data-fp]').forEach(b => b.onclick = () => { PF.fp = b.dataset.fp; lsSet('post_fp', PF.fp); renderPage(); });
  $('page').querySelectorAll('[data-ptm]').forEach(b => b.onclick = () => { PF.time = b.dataset.ptm; lsSet('post_time', PF.time); renderPage(); });
  // ---- calendar controls (week / month / year) ----
  const calView = () => (prefs.calView === 'month' || prefs.calView === 'year') ? prefs.calView : 'week';
  const setView = v => { prefs.calView = v; savePrefs(); renderPage(); };
  $('page').querySelectorAll('[data-calnav]').forEach(b => b.onclick = () => {
    const d = +b.dataset.calnav, v = calView();
    if (v === 'week') CAL_WK += d; else if (v === 'month') CAL_MO += d; else CAL_YR += d;
    renderPage();
  });
  if ($('cg-view-m')) $('cg-view-m').onclick = () => { CAL_MO = 0; setView(calView() === 'month' ? 'week' : 'month'); };
  if ($('cg-view-y')) $('cg-view-y').onclick = () => { CAL_YR = 0; setView(calView() === 'year' ? 'week' : 'year'); };
  const gotoMonth = off => {  // off = months from this month; week view jumps to the first week of that month
    const n = new Date(), first = new Date(n.getFullYear(), n.getMonth() + off, 1);
    CAL_MO = off;
    if (calView() === 'week') CAL_WK = Math.round((calWeekStart(0) - (() => { const w = new Date(first); w.setDate(w.getDate() - ((w.getDay() + 6) % 7)); return w; })()) / -604800000);
    renderPage();
  };
  if ($('cg-mon')) $('cg-mon').onchange = e => gotoMonth(+e.target.value);
  $('page').querySelectorAll('[data-calmonth]').forEach(b => b.onclick = () => { prefs.calView = 'month'; savePrefs(); CAL_MO = +b.dataset.calmonth; renderPage(); });
  // fill the form from a free slot / suggestion
  const fillForm = (ds, t, pl) => {
    prefs.postSub = 'form'; prefs.postFold = false; savePrefs();
    PF.date = ds; PF.time = t; lsSet('post_time', t);
    if (pl && !PF.plats.includes(pl)) { PF.plats = [...PF.plats, pl]; lsSet('post_plats', PF.plats); }
    renderPage(); window.scrollTo({top:0, behavior:'smooth'});
  };
  $('page').querySelectorAll('[data-fillslot]').forEach(b => b.onclick = () => { const [ds, pl, t] = b.dataset.fillslot.split('|'); fillForm(ds, t, pl); });
  $('page').querySelectorAll('[data-sugg]').forEach(b => b.onclick = () => { const [ds, t] = b.dataset.sugg.split('|'); fillForm(ds, t); });
  if ($('p-fastest')) $('p-fastest').onclick = () => { const f = freeSlotList(PF.plats, 1, '')[0]; f ? fillForm(f.ds, f.t) : toast('ไม่พบช่องว่างใน 3 สัปดาห์ข้างหน้า', 'warn'); };
  if ($('p-nextslot')) $('p-nextslot').onclick = () => { const f = freeSlotList(PF.plats, 1, `${PF.date} ${PF.time}`)[0]; f ? fillForm(f.ds, f.t) : toast('ไม่พบช่องว่างถัดไป', 'warn'); };
  // add a bare queue item (no file) straight to the calendar
  if ($('cg-add')) $('cg-add').onclick = () => { prefs.postSub = 'form'; prefs.postFold = false; savePrefs(); renderPage(); window.scrollTo({top:0, behavior:'smooth'}); if ($('p-title')) $('p-title').focus(); };
  // shift every not-yet-published future item by +1 day (confirm first)
  if ($('cg-shift')) $('cg-shift').onclick = () => {
    const td = isoLocal(new Date()), items = (APP.calendar || []).filter(x => !x.virtual && x.status !== 'published' && String(x.plan_date).slice(0,10) >= td);
    if (!items.length) return toast('ไม่มีคิวที่ยังไม่ลงให้เลื่อน', 'warn');
    openModal(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px"><b style="font-size:15.5px">เลื่อนคิวทั้งหมด +1 วัน</b><button type="button" class="ghost" id="sh-no" style="padding:4px 10px">ยกเลิก</button></div>
      <div style="font-size:13.5px;margin-bottom:14px">คิวที่ยังไม่ลง ตั้งแต่วันนี้เป็นต้นไป จำนวน <b>${items.length}</b> รายการ จะถูกเลื่อนไป 1 วัน (คิวที่ลงแล้วไม่ถูกแตะ)</div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="ghost" id="sh-cancel">ยกเลิก</button><button type="button" id="sh-yes">เลื่อน ${items.length} คิว</button></div>`);
    $('sh-no').onclick = $('sh-cancel').onclick = closeModal;
    $('sh-yes').onclick = async () => {
      closeModal();
      for (const it of items) { const d = new Date(String(it.plan_date).slice(0,10) + 'T12:00:00'); d.setDate(d.getDate() + 1); await api('/api/calendar', {method:'POST', body:{action:'move', id:it.id, plan_date:isoLocal(d)}}); }
      toast(`เลื่อน ${items.length} คิวไป +1 วันแล้ว ✓`, 'ok'); loadPostsAndCalendar(true);
    };
  };
  // default posting slots per platform (stored per workspace)
  if ($('cg-slots')) $('cg-slots').onclick = () => {
    const sl = calSlots();
    openModal(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px"><b style="font-size:15.5px">ตั้งค่าตารางลงคลิป</b><button type="button" class="ghost" id="sl-no" style="padding:4px 10px">ปิด</button></div>
      <div class="dim" style="font-size:12.5px;margin-bottom:10px">ช่องแรก = เป้าคลิปต่อสัปดาห์ (ใช้ทำแถบในการ์ดสรุป) · ช่องหลัง = เวลาลงประจำ คั่นด้วยจุลภาค เช่น 12:00, 19:00 (ใช้เป็นช่อง “ว่าง” ในตารางสัปดาห์)</div>
      ${PLAT_LIST.map(pl => `<label style="display:flex;align-items:center;gap:8px;margin:6px 0">${plogo(pl.k,16)}<span style="width:90px;flex:none">${pl.name}</span><input type="number" min="0" max="50" class="gl-in" data-k="${pl.k}" value="${+calGoals()[pl.k] || 0}" title="เป้าคลิปต่อสัปดาห์" style="width:70px;flex:none"><span class="dim" style="font-size:12px;flex:none">คลิป/สัปดาห์</span><input class="sl-in" data-k="${pl.k}" value="${E((sl[pl.k] || []).join(', '))}"></label>`).join('')}
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button type="button" class="ghost" id="sl-reset">คืนค่าเริ่มต้น</button><button type="button" id="sl-save">บันทึก</button></div>`);
    $('sl-no').onclick = closeModal;
    $('sl-reset').onclick = () => { lsSet('cal_slots', null); lsSet('cal_goal', null); closeModal(); renderPage(); };
    $('sl-save').onclick = () => {
      const out = {};
      document.querySelectorAll('.sl-in').forEach(i => { out[i.dataset.k] = [...new Set(i.value.split(/[,\s]+/).map(x => x.trim()).filter(x => /^\d{1,2}:\d{2}$/.test(x)).map(x => x.padStart(5, '0')))].sort(); });
      const gl = {}; document.querySelectorAll('.gl-in').forEach(i => { gl[i.dataset.k] = Math.max(0, Math.min(50, parseInt(i.value, 10) || 0)); });
      lsSet('cal_slots', out); lsSet('cal_goal', gl); closeModal(); renderPage();
    };
  };
  // chip / card detail (Mail-style): move day+time, load into the post form, open clip, delete / hide
  const showEv = ev => {
    const st = ev.status || 'planned', isV = !!ev.virtual, pl = (ev.platform || '').toLowerCase();
    const href = isV && /^https?:\/\//.test(ev.source_url || '') ? ev.source_url : '';
    const stTxt = st === 'published' ? 'ลงแล้ว' : st === 'in_progress' ? 'กำลังทำ' : isV ? 'ตั้งเวลาไว้บนแพลตฟอร์ม' : 'วางแผน';
    const note = !isV && ev.notes && !/\/go\//.test(ev.notes) ? `<div class="dim" style="font-size:12.5px;margin:2px 0 10px;word-break:break-all">${E(ev.notes)}</div>` : '';
    openModal(`
      <div style="font-size:16.5px;font-weight:800;line-height:1.35;margin-bottom:6px">${E(ev.title)}</div>
      <div class="dim" style="font-size:13px;margin-bottom:8px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">${plogo(ev.platform,15)} ${E(PLAT_NAME[pl] || ev.platform)} · ${stTxt}${isV ? ` · ${fmt(ev.views || 0)} วิว · ดึงจากแพลตฟอร์ม` : ''}${ev.campaign ? ` · ${E(ev.campaign)}` : ''}</div>
      ${note}
      ${isV ? `<div style="font-size:13px;margin-bottom:6px"><b>${thDate(ev.plan_date)} ${E(ev.plan_time || '')}</b></div>
        <div class="dim" style="font-size:12.5px;margin-bottom:12px">รายการนี้ดึงมาจากข้อมูลล่าสุดของแพลตฟอร์ม แก้วัน-เวลาที่นี่ไม่ได้ (ลบออกจากปฏิทินได้ คลิปบนแพลตฟอร์มไม่ถูกลบ)</div>` : `
      <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:5px">ชื่อคลิป</label>
      <input id="ev-title" maxlength="150" value="${E(ev.title === CAL_NO_TITLE ? '' : ev.title)}" placeholder="${E(CAL_NO_TITLE)} — พิมพ์ชื่อได้ที่นี่" style="margin-bottom:10px">
      <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:5px">ย้ายวัน / เวลา</label>
      <div style="display:flex;gap:8px;align-items:center"><input type="date" id="ev-dt" value="${E(String(ev.plan_date).slice(0,10))}" style="flex:1"><input type="time" id="ev-tm" value="${E(ev.plan_time || '')}" style="flex:1"><button type="button" class="ghost" id="ev-save">บันทึก</button></div>
      <div class="dim" style="font-size:12px;margin:6px 0 10px">ย้ายตรงนี้ = แก้แค่ในปฏิทิน ไม่ได้เลื่อนเวลาบนแพลตฟอร์มจริง (ถ้าตั้งเวลาไว้ในแพลตฟอร์มแล้ว ต้องไปเลื่อนที่นั่นด้วย)</div>
      <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:5px">สถานะ</label>
      <select id="ev-st" style="margin-bottom:12px"><option value="planned" ${st==='planned'?'selected':''}>วางแผน</option><option value="in_progress" ${st==='in_progress'?'selected':''}>กำลังทำ</option><option value="published" ${st==='published'?'selected':''}>ลงแล้ว</option></select>`}
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="ghost" id="ev-form">นำขึ้นฟอร์มลงคลิป</button>
        ${href ? `<a href="${E(href)}" target="_blank" rel="noopener"><button type="button" class="ghost">▷ เปิดคลิป</button></a>` : ''}
        ${!isV && ev.tracking_code ? `<button type="button" class="ghost" id="ev-link">คัดลอกลิงก์ /go/${E(ev.tracking_code)}</button>` : ''}
        <button type="button" class="ghost" id="ev-del" title="ลบออกจากปฏิทินเท่านั้น ไม่กระทบคลิปบนแพลตฟอร์ม">ลบออกจากปฏิทิน</button>
        <button type="button" class="ghost" id="ev-no">ปิด</button>
      </div>`);
    $('ev-no').onclick = closeModal;
    $('ev-form').onclick = () => {
      closeModal(); prefs.postSub = 'form'; prefs.postFold = false; savePrefs();
      PF.title = ev.title || ''; PF.date = String(ev.plan_date).slice(0,10); PF.time = ev.plan_time || PF.time; PF.genre = ev.campaign || '';
      if (PLAT_LIST.some(x => x.k === pl)) { PF.plats = [pl]; lsSet('post_plats', PF.plats); }
      renderPage(); window.scrollTo({top:0, behavior:'smooth'}); toast('นำขึ้นฟอร์มแล้ว — เลือกไฟล์วิดีโอต่อได้เลย', 'ok');
    };
    if ($('ev-link')) $('ev-link').onclick = async () => { const u = `${baseUrl()}/go/${ev.tracking_code}`; await copyTextSafe(u); toast('คัดลอกลิงก์ ' + u + ' แล้ว ✓', 'ok'); };
    $('ev-del').onclick = async () => {
      closeModal();
      calDelete(ev.id);
    };
    if ($('ev-save')) $('ev-save').onclick = async () => {
      const ns = $('ev-st').value, nd = $('ev-dt').value, nt = $('ev-tm').value, ntitle = ($('ev-title').value || '').trim() || CAL_NO_TITLE;
      closeModal();
      if (ns !== st) await api('/api/calendar', {method:'POST', body:{action:'status', id:ev.id, status:ns}});
      if (nd && (nd !== String(ev.plan_date).slice(0,10) || (nt && nt !== ev.plan_time) || ntitle !== ev.title)) await api('/api/calendar', {method:'POST', body:{action:'move', id:ev.id, plan_date:nd, plan_time:nt, title:ntitle}});
      toast('อัปเดตคิวแล้ว ✓', 'ok'); loadPostsAndCalendar(true);
    };
  };
  $('page').querySelectorAll('[data-cev]').forEach(b => b.onclick = e => {
    if (e.target.closest('[data-cdel]')) return;
    const ev = (APP.calendar || []).find(x => String(x.id) === b.dataset.cev); if (ev) showEv(ev);
  });
  // day view: every clip of that day (all platforms); tap one for its details
  $('page').querySelectorAll('[data-dayview]').forEach(b => b.onclick = () => {
    const ds = b.dataset.dayview, evs = (APP.calendar || []).filter(x => String(x.plan_date).slice(0,10) === ds).sort((a, c) => tmin(a.plan_time) - tmin(c.plan_time));
    openModal(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px"><b style="font-size:16px">คลิปวันที่ ${thDate(ds)} <span class="dim" style="font-size:12.5px;font-weight:500">(${evs.length} รายการ)</span></b><button type="button" class="ghost" id="dv-no" style="padding:4px 10px">ปิด</button></div>
      <div style="max-height:56vh;overflow:auto">${evs.length ? evs.map(ev => `<div class="row" role="button" tabindex="0" data-dv="${ev.id}" style="flex-wrap:nowrap;cursor:pointer;align-items:center">${plogo(ev.platform,18)}<span class="t ell" style="flex:1"><b>${E(ev.title)}</b><div class="dim">${E(PLAT_NAME[(ev.platform||'').toLowerCase()] || ev.platform)} · ${E(ev.plan_time || '')}${ev.virtual ? ' · ดึงจากแพลตฟอร์ม' : ''}</div></span><span class="chip ${ev.status==='published'?'ok':''}">${ev.status==='published'?'ลงแล้ว ✓':ev.status==='in_progress'?'กำลังทำ':'วางแผน'}</span></div>`).join('') : '<div class="dim" style="padding:10px 0">วันนี้ยังไม่มีคลิป</div>'}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button type="button" class="ghost" id="dv-add">+ เพิ่มคิววันนี้</button></div>`);
    $('dv-no').onclick = closeModal;
    $('dv-add').onclick = () => { closeModal(); prefs.postSub = 'form'; prefs.postFold = false; savePrefs(); PF.date = ds; renderPage(); window.scrollTo({top:0, behavior:'smooth'}); };
    document.querySelectorAll('[data-dv]').forEach(r => r.onclick = () => { const ev = (APP.calendar || []).find(x => String(x.id) === r.dataset.dv); if (ev) { closeModal(); showEv(ev); } });
  });
  $('page').querySelectorAll('[data-filld]').forEach(b => b.onclick = () => {
    prefs.postSub = 'form'; prefs.postFold = false; savePrefs(); PF.date = b.dataset.filld; renderPage();
    window.scrollTo({top:0, behavior:'smooth'});
  });
  const presets = lsGet('post_presets', POST_PRESETS_DEF);
  $('page').querySelectorAll('[data-pr]').forEach(b => b.onclick = () => {
    const pr = presets[+b.dataset.pr]; if (!pr) return;
    PF.tags = pr.tags; if (pr.fb) PF.fb = pr.fb; renderPage(); toast('ใส่ชุดแฮชแท็ก "' + pr.name + '" แล้ว', 'ok');
  });
  if ($('pr-add')) $('pr-add').onclick = () => {
    const n = ($('pr-new-n').value||'').trim(), t = ($('pr-new-t').value||'').trim();
    if (!n || !t) return toast('กรอกชื่อชุดและแฮชแท็กก่อนครับ', 'warn');
    presets.push({name:n, tags:t, fb:''}); lsSet('post_presets', presets); renderPage();
  };
  $('page').querySelectorAll('[data-prdel]').forEach(b => b.onclick = () => {
    presets.splice(+b.dataset.prdel, 1); lsSet('post_presets', presets); renderPage();
  });
  $('page').querySelectorAll('[data-adcp]').forEach(b => b.onclick = async () => {
    const box = b.closest('div').parentElement;
    const txt = box && box.children[1] ? box.children[1].textContent : '';
    await copyTextSafe(txt); toast('คัดลอกแคปชันแล้ว ✓', 'ok');
  });
  if ($('bt-run')) $('bt-run').onclick = async () => {
    const lines = ($('bt-lines').value||'').split('\n').map(s=>s.trim()).filter(Boolean);
    if (!lines.length) return toast('กรุณาพิมพ์ชื่อคลิปอย่างน้อย 1 บรรทัด', 'warn');
    const plat = $('bt-plat').value, per = +$('bt-per').value || 1;
    const base = new Date(($('bt-start').value || todayIso()) + 'T12:00:00');
    const times = per === 2 ? ['12:30','19:00'] : ['19:00'];
    let okN = 0;
    for (let i = 0; i < lines.length; i++) {
      const dd = new Date(base.getTime() + Math.floor(i / per) * 86400000).toISOString().slice(0, 10);
      const r = await api('/api/calendar', {method:'POST', body:{title:lines[i], platform:plat, plan_date:dd, plan_time:times[i%per], target_url:'/site'}});
      if (r && r.ok) okN++;
    }
    PF.batchOpen = false; toast(`จัดคิวลงปฏิทินเรียบร้อย ${okN}/${lines.length} คลิป ✓`, 'ok'); loadPostsAndCalendar(true);
  };
  if ($('p-open-up')) $('p-open-up').onclick = openUploadClipModal;
  if ($('p-open-cov')) $('p-open-cov').onclick = openCoverModal;
  if ($('p-publish-now')) $('p-publish-now').onclick = () => {
    if (!PF_FILE) {
      toast('กรุณาเลือกไฟล์คลิปก่อนยืนยันลงคลิปครับ', 'warn');
      openUploadClipModal();
      return;
    }
    const title = (PF.title || '').trim();
    if (!title) {
      toast('กรุณาใส่ชื่อคลิปก่อนยืนยันลงคลิปครับ', 'warn');
      if ($('p-title')) $('p-title').focus();
      return;
    }
    if (!PF.plats.length) return toast('กรุณาติ๊กเลือกอย่างน้อย 1 แพลตฟอร์มก่อนครับ', 'warn');
    const platNames = PF.plats.map(p => PLAT_NAME[p] || p).join(', ');
    const sizeMb = (PF_FILE.size / 1048576).toFixed(1);
    // a date picked in the future means "schedule": defaulting to "now" posted a clip meant for tomorrow straight away
    const cfFuture = new Date(`${PF.date}T${PF.time || '19:00'}`) > new Date();
    openModal(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">
        <b style="font-size:16px">${svg('check-circle')} ยืนยันการลงคลิปจริง</b>
        <button type="button" class="ghost" id="cf-no" style="padding:4px 10px">ยกเลิก</button>
      </div>
      <div style="padding:12px 14px;border-radius:12px;background:var(--surf3);border:1px solid var(--bd);font-size:13px;display:grid;gap:6px;margin-bottom:12px">
        <div><span class="dim">ไฟล์คลิป:</span> <b>${E(PF_FILE.name)}</b> (${sizeMb} MB)</div>
        <div><span class="dim">ปกคลิป:</span> <b>${PF_COVER ? E(PF_COVER.name) : 'ใช้เฟรมจากวิดีโอ (ไม่ได้ใส่ปกแยก)'}</b></div>
        <div><span class="dim">ชื่อคลิป:</span> <b>${E(title)}</b></div>
        <div><span class="dim">แพลตฟอร์ม (${PF.plats.length} ช่อง):</span> <b>${E(platNames)}</b></div>
        <div style="margin-top:4px;padding-top:8px;border-top:1px dashed var(--bd);display:flex;gap:14px;flex-wrap:wrap;align-items:center">
          <span class="dim">วิธีลงคลิป:</span>
          <label style="display:inline-flex;align-items:center;gap:5px;margin:0;cursor:pointer;font-weight:700"><input type="radio" name="cf-mode" value="now" ${cfFuture ? '' : 'checked'} style="width:auto;margin:0"> ลงทันทีตอนนี้</label>
          <label style="display:inline-flex;align-items:center;gap:5px;margin:0;cursor:pointer;font-weight:700"><input type="radio" name="cf-mode" value="schedule" ${cfFuture ? 'checked' : ''} style="width:auto;margin:0"> ตั้งเวลา (${thDate(PF.date)} ${E(PF.time)})</label>
        </div>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
        <button type="button" class="ghost" id="cf-cancel">ยกเลิก</button>
        <button type="button" id="cf-yes" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:0">${svg('upload')} ยืนยัน</button>
      </div>
    `);
    const doClose = () => closeModal();
    if ($('cf-no')) $('cf-no').onclick = doClose;
    if ($('cf-cancel')) $('cf-cancel').onclick = doClose;
    if ($('cf-yes')) $('cf-yes').onclick = async () => {
      const modeEl = $('quoteBody').querySelector('input[name="cf-mode"]:checked');
      const mode = modeEl ? modeEl.value : 'now';
      closeModal();
      const setSt = (html) => {
        PF_UP_MSG = html;
        const box = $('p-up-st');
        if (box) {
          box.style.display = 'block';
          box.style.padding = '9px 11px';
          box.style.borderRadius = '10px';
          box.style.background = 'var(--surf3)';
          box.style.border = '1px solid var(--bd)';
          box.innerHTML = html;
        }
      };
      const renderJobHtml = (job) => {
        const order = Object.keys(job.platforms || {});
        const rows = order.map(pl => {
          const ps = job.platforms[pl] || {};
          const col = ps.state === 'ok' ? 'var(--ok)' : ps.state === 'failed' ? 'var(--bad)' : 'var(--ac-ink)';
          const ic = ps.state === 'ok' ? '✓' : ps.state === 'failed' ? '✗' : ps.state === 'running' ? '⏳' : '•';
          const lnk = ps.url ? ` <a href="${E(ps.url)}" target="_blank" rel="noopener" style="color:var(--ok);text-decoration:underline">${E(ps.url)}</a>` : '';
          return `<div style="display:flex;align-items:center;gap:6px;margin-top:4px;color:${col}">${plogo(pl,14)} <b>${E(PLAT_NAME[pl] || pl)}:</b> <span>${ic} ${E(ps.msg || '')}${lnk}</span></div>`;
        }).join('');
        const hdr = job.done
          ? (job.state === 'ok' ? '<b style="color:var(--ok)">✓ ลงคลิปครบทุกแพลตฟอร์มที่เลือกแล้ว</b>' : job.state === 'partial' ? '<b style="color:var(--warn)">ลงคลิปสำเร็จบางแพลตฟอร์ม (ดูรายละเอียดด้านล่าง)</b>' : '<b style="color:var(--bad)">ลงคลิปไม่สำเร็จ (ดูสาเหตุด้านล่าง)</b>')
          : '<b style="color:var(--ac-ink)">⏳ กำลังอัปโหลดคลิปอัตโนมัติทีละแพลตฟอร์ม… (ห้ามปิดแอปจนกว่าจะเสร็จ)</b>';
        return hdr + rows;
      };

      const btn = $('p-publish-now');
      if (btn) btn.disabled = true;

      try {
        if (window.PM_DEMO) {
          // Static web demo: copy caption & open real upload studio pages
          const cap = buildClipCaption(PF.plats[0]);
          if (cap) copyTextSafe(cap);
          const links = PF.plats.map(pl => {
            const u = UP_STUDIO_URLS[pl] || 'https://studio.youtube.com/';
            try { window.open(u, '_blank', 'noopener'); } catch(e) {}
            return `<a href="${E(u)}" target="_blank" rel="noopener" style="color:var(--ac-ink);text-decoration:underline;margin-right:8px">${E(PLAT_NAME[pl] || pl)}</a>`;
          });
          for (const pl of PF.plats) {
            await api('/api/calendar', {method:'POST', body:{title, platform:pl, plan_date:PF.date, plan_time:PF.time, campaign:PF.genre||'', status:'published', target_url:PF.url||'/site'}});
          }
          setSt(`<span style="color:var(--ok)">✓ คัดลอกแคปชันแล้ว · เปิดหน้าลงคลิป: ${links.join(' ')}</span><div class="dim" style="font-size:11.5px;margin-top:4px">(การลงคลิปอัตโนมัติทุกแพลตฟอร์มทำงานบนแอป Desktop ครับ)</div>`);
          toast('เปิดหน้าลงคลิปและคัดลอกแคปชันแล้ว ✓', 'ok');
          loadPostsAndCalendar(true);
          return;
        }

        // Desktop App: REAL 4-platform auto-upload via /api/upload/social (YT API + TT/FB/IG Playwright)
        setSt('<b style="color:var(--ac-ink)">⏳ กำลังส่งไฟล์เข้าคิวอัปโหลดอัตโนมัติ…</b>');
        const fd = new FormData();
        fd.append('file', PF_FILE, PF_FILE.name);
        if (PF_COVER) fd.append('cover', PF_COVER, PF_COVER.name);
        fd.append('title', title);
        fd.append('description', PF.desc || '');
        fd.append('tags', PF.tags || '');
        fd.append('fb_extra', PF.fb || '');
        fd.append('platforms', JSON.stringify(PF.plats));
        fd.append('mode', mode);
        fd.append('plan_date', PF.date || '');
        fd.append('plan_time', PF.time || '19:00');

        const resp = await fetch('/api/upload/social', { method: 'POST', body: fd });
        const rawTxt = await resp.text();
        let r = null;
        try { r = JSON.parse(rawTxt); } catch(e) {}
        if (resp.status === 404) {
          setSt('<span style="color:var(--warn)">⚠ กรุณาปิดแล้วเปิดแอป PulseMetrics ใหม่ 1 ครั้ง เพื่อเปิดใช้ระบบลงคลิปอัตโนมัติ 4 แพลตฟอร์ม</span>');
          toast('กรุณาปิดแล้วเปิดแอปใหม่ 1 ครั้งครับ', 'warn');
          return;
        }
        if (!r || !r.ok || !r.job_id) {
          setSt(`<span style="color:var(--bad)">✗ ${E((r && r.error) || rawTxt.slice(0, 160) || 'เริ่มอัปโหลดไม่สำเร็จ')}</span>`);
          toast((r && r.error) || 'เริ่มอัปโหลดไม่สำเร็จ', 'bad');
          return;
        }

        setSt(renderJobHtml(r.job));
        toast('เริ่มลงคลิปอัตโนมัติแล้ว — ระบบจะอัปเดตสถานะให้ทีละแพลตฟอร์ม', 'ok');

        // Poll job status every 2.5s until done
        const jobId = r.job_id;
        const poll = async () => {
          try {
            const sr = await api('/api/upload/status/' + encodeURIComponent(jobId));
            if (sr && sr.ok && sr.job) {
              setSt(renderJobHtml(sr.job));
              if (sr.job.done) {
                if ($('p-publish-now')) $('p-publish-now').disabled = false;
                toast(sr.job.state === 'ok' ? 'ลงคลิปครบทุกแพลตฟอร์มแล้ว ✓' : 'งานลงคลิปเสร็จสิ้น — ตรวจสอบผลลัพธ์ด้านล่าง', sr.job.state === 'ok' ? 'ok' : 'warn');
                loadPostsAndCalendar(true);
                return;
              }
            }
          } catch(e) {}
          setTimeout(poll, 2500);
        };
        setTimeout(poll, 2000);
      } catch (e) {
        setSt(`<span style="color:var(--bad)">✗ เกิดข้อผิดพลาด: ${E(String(e))}</span>`);
        toast('ลงคลิปไม่สำเร็จ', 'bad');
        if (btn) btn.disabled = false;
      }
    };
  };
  if ($('p-post-open')) $('p-post-open').onclick = async () => {
    const pool = POST_PLAT_LIST;
    const plats = PF.plats.filter(p => pool.some(x => x.k === p));
    if (!plats.length) return toast('เลือกอย่างน้อย 1 แพลตฟอร์มก่อนครับ', 'warn');
    const cap = buildClipCaption('facebook') + (PF.linkUrl.trim() ? '\n' + PF.linkUrl.trim() : '');
    if (cap.trim()) await copyTextSafe(cap.trim());
    const opened = new Set();
    plats.forEach(pl => {
      const u = POST_STUDIO_URLS[pl] || 'https://business.facebook.com/latest/composer/';
      if (!opened.has(u)) { opened.add(u); try { window.open(u, '_blank', 'noopener'); } catch(e){} }
    });
    toast('คัดลอกแคปชันและเปิดหน้าโพสต์แล้ว ✓', 'ok');
  };
  if ($('p-save-cal')) $('p-save-cal').onclick = async () => {
    const isPost = PF.mode !== 'video';
    const pool = isPost ? POST_PLAT_LIST : PLAT_LIST;
    const plats = PF.plats.filter(p => pool.some(x => x.k === p));
    if (!plats.length) return toast('เลือกอย่างน้อย 1 แพลตฟอร์มก่อนครับ', 'warn');
    const fmtTag = isPost ? PF.postType : 'reels';
    const targetUrl = (isPost && PF.linkUrl.trim()) ? PF.linkUrl.trim() : (PF.url || '/site');
    let okN = 0;
    for (const pl of plats) {
      const r = await api('/api/calendar', {method:'POST', body:{title:PF.title.trim() || CAL_NO_TITLE, platform:pl, plan_date:PF.date, plan_time:PF.time, campaign:PF.genre||'', notes:`format:${fmtTag}`, target_url:targetUrl}});
      if (r && r.ok) okN++;
    }
    toast(`บันทึกลงปฏิทินแล้ว ${okN} ช่อง ✓`, 'ok'); PF.title = ''; loadPostsAndCalendar(true);
  };
  if ($('p-save-pub')) $('p-save-pub').onclick = async () => {
    const isPost = PF.mode !== 'video';
    if (!PF.title.trim()) return toast(isPost ? 'กรุณาใส่พาดหัวโพสต์ก่อนครับ' : 'กรุณาใส่ชื่อคลิปก่อนครับ', 'warn');
    const pool = isPost ? POST_PLAT_LIST : PLAT_LIST;
    const plats = PF.plats.filter(p => pool.some(x => x.k === p));
    const pl = plats[0] || 'facebook';
    const cat = isPost ? (PF.postType === 'carousel' ? 'Carousel' : PF.postType === 'link_post' ? 'Link Post' : 'Single Image') : 'คลิปสั้น';
    const r = await api('/api/posts', {method:'POST', body:{title:PF.title.trim(), platform:pl, category:cat, content_format:isPost ? PF.postType : 'reels', views:0, leads_count:0}});
    if (r && r.ok) { toast((isPost ? 'บันทึกโพสต์ลงฐานข้อมูลแล้ว · ลิงก์ ' : 'บันทึกคลิปลงฐานข้อมูลแล้ว · ลิงก์ ') + (r.tracking_url||''), 'ok'); PF.title = ''; loadPostsAndCalendar(true); }
  };
  $('page').querySelectorAll('[data-cpgo]').forEach(b => b.onclick = async () => {
    const url = `${baseUrl()}/go/${b.dataset.cpgo}`;
    await copyTextSafe(url); toast('คัดลอกลิงก์ ' + url + ' แล้ว ✓', 'ok');
  });
  $('page').querySelectorAll('[data-cst]').forEach(sel => sel.onchange = async () => {
    const r = await api('/api/calendar', {method:'POST', body:{action:'status', id:+sel.dataset.cst, status:sel.value}});
    if (r && r.ok) { toast('อัปเดตสถานะแล้ว ✓', 'ok'); loadPostsAndCalendar(true); }
  });
  $('page').querySelectorAll('[data-cdel]').forEach(b => b.onclick = async e => {
    e.stopPropagation();
    calDelete(+b.dataset.cdel);
  });
  $('page').querySelectorAll('[data-cdelday]').forEach(b => b.onclick = () => {
    const ds = b.dataset.cdelday, cnt = +b.dataset.cdelcnt || 0;
    openModal(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
        <b style="font-size:15.5px">ยืนยันลบคิวลงคลิป</b>
        <button type="button" class="ghost" id="cd-no" style="padding:4px 10px">ยกเลิก</button>
      </div>
      <div style="font-size:13.5px;margin-bottom:14px">ต้องการลบคิวลงคลิปทั้งหมดในวันที่ <b>${thDate(ds)}</b> (${cnt} รายการ) ใช่ไหม?</div>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button type="button" class="ghost" id="cd-cancel">ยกเลิก</button>
        <button type="button" id="cd-yes" style="background:#dc2626;color:#fff;border:0">ลบทั้งหมด (${cnt} คิว)</button>
      </div>
    `);
    if ($('cd-no')) $('cd-no').onclick = closeModal;
    if ($('cd-cancel')) $('cd-cancel').onclick = closeModal;
    if ($('cd-yes')) $('cd-yes').onclick = async () => {
      closeModal();
      const r = await api('/api/calendar', {method:'POST', body:{action:'delete_day', plan_date:ds}});
      if (r && r.ok) { toast(`ลบคิววันที่ ${thDate(ds)} แล้ว ${cnt} รายการ ✓`, 'ok'); loadPostsAndCalendar(true); }
    };
  });

  // ---- Wire Section 3: Content Management, 6D Tagging & Approval Workflow ----
  if ($('cm-new-btn')) $('cm-new-btn').onclick = () => openCmEditorModal(null);
  $('page').querySelectorAll('[data-cmwff]').forEach(b => b.onclick = () => {
    CM_WF_F = (CM_WF_F === b.dataset.cmwff) ? '' : b.dataset.cmwff;
    renderPage();
  });
  $('page').querySelectorAll('[data-cmbrf]').forEach(b => b.onclick = () => {
    CM_BRAND_F = b.dataset.cmbrf;
    renderPage();
  });
  if ($('cm-objf')) $('cm-objf').onchange = e => { CM_OBJ_F = e.target.value; renderPage(); };
  $('page').querySelectorAll('[data-cmedit]').forEach(b => b.onclick = () => {
    const it = (APP.calendar || []).find(x => Number(x.id) === +b.dataset.cmedit);
    if (it) openCmEditorModal(it);
  });
  $('page').querySelectorAll('[data-cmhist]').forEach(b => b.onclick = () => {
    const it = (APP.calendar || []).find(x => Number(x.id) === +b.dataset.cmhist);
    if (it) openCmHistoryModal(it);
  });
  $('page').querySelectorAll('[data-cmappr]').forEach(b => b.onclick = async () => {
    const r = await api('/api/calendar', {method:'POST', body:{action:'approve', id:+b.dataset.cmappr}});
    if (r && r.ok) { toast('อนุมัติคอนเทนต์ (Approved) เรียบร้อย ✓ พร้อมตั้งเวลาเผยแพร่', 'ok'); await loadPostsAndCalendar(true); }
    else toast((r && r.error) || 'อนุมัติไม่สำเร็จ', 'warn');
  });
  $('page').querySelectorAll('[data-cmst]').forEach(b => b.onclick = async () => {
    const [sid, st] = b.dataset.cmst.split(':');
    const r = await api('/api/calendar', {method:'POST', body:{action:'status', id:+sid, status:st}});
    if (r && r.ok) { toast(`อัปเดตสถานะเป็น ${st} แล้ว ✓`, 'ok'); await loadPostsAndCalendar(true); }
    else toast((r && r.error) || 'เปลี่ยนสถานะไม่สำเร็จ', 'warn');
  });
  $('page').querySelectorAll('[data-cmfail]').forEach(b => b.onclick = () => {
    const cid = +b.dataset.cmfail;
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:15px">⚠ บันทึกสถานะเผยแพร่ล้มเหลว (Failed)</b><button type="button" class="ghost" id="cmf-cls" style="padding:3px 9px">ปิด</button></div>
      <div class="dim" style="font-size:12px;margin-bottom:8px">ระบุสาเหตุที่เผยแพร่ล้มเหลวเพื่อเก็บประวัติและให้ทีมแก้ไขก่อนตั้งเวลาใหม่</div>
      <input id="cmf-rsn" value="Token แพลตฟอร์มหมดอายุ หรือเกินข้อจำกัด API" placeholder="สาเหตุที่ล้มเหลว…">
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button type="button" class="ghost" id="cmf-can">ยกเลิก</button><button type="button" id="cmf-ok" style="background:var(--bad);color:#fff;border:0">บันทึก Failed</button></div>`);
    $('cmf-cls').onclick = $('cmf-can').onclick = closeModal;
    $('cmf-ok').onclick = async () => {
      const reason = ($('cmf-rsn').value || '').trim();
      closeModal();
      const r = await api('/api/calendar', {method:'POST', body:{action:'fail', id:cid, fail_reason:reason}});
      if (r && r.ok) { toast('บันทึกสถานะ Failed พร้อมสาเหตุแล้ว', 'warn'); await loadPostsAndCalendar(true); }
    };
  });
  $('page').querySelectorAll('[data-cmretry]').forEach(b => b.onclick = async () => {
    const r = await api('/api/calendar', {method:'POST', body:{action:'retry', id:+b.dataset.cmretry}});
    if (r && r.ok) { toast('กู้คืนคิวเรียบร้อย ✓ พร้อมตั้งเวลาใหม่', 'ok'); await loadPostsAndCalendar(true); }
  });
};

// ============================================================================
// 3. STATS — สถิติ & วิเคราะห์ (ถอดแบบจาก Mail megel_stats_page.py + แผนจาก Claude)
// ============================================================================
let ST_Q = '', ST_SORT = 'views', ST_N = 25, ST_PG = 0, ST_LOADED = false, MK_N = 25, MK_PG = 0, MK_LOADED = false, PV_SHIFT = 50, RP_SEL = {}, RP_PF = '', HEAT_SEL = '', ST_DD = '', MK_DD = '', GL_DD = '';
const ST_IC_CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
document.addEventListener('click', e => {
  if ((ST_DD || MK_DD || GL_DD) && (!e.target || !e.target.closest || !e.target.closest('.pm-dd'))) {
    const wasSt = ST_DD, wasMk = MK_DD; ST_DD = ''; MK_DD = ''; GL_DD = '';
    if (getCurTab() === 'stats' && wasSt) ST_CLOSE_DD();
    else if (getCurTab() === 'marketing' && wasMk) mkBarRefresh();
    else if (['stats', 'marketing', 'goal'].includes(getCurTab())) renderPage();
  }
});

// opening/closing the toolbar menus swaps only the toolbar (a whole-page render flashed); ST_CLOSE_DD also closes the plan-pane menu
function stBarRefresh(){
  const nw = new DOMParser().parseFromString(R.stats(), 'text/html').getElementById('st-bar'), cur = $('st-bar');
  if (!nw || !cur) return renderPage();
  cur.innerHTML = nw.innerHTML; wireStBar();
}
let ST_CLOSE_DD = () => renderPage();
function wireStBar(){
  const bar = $('st-bar'); if (!bar) return;
  if ($('st-sync')) $('st-sync').onclick = () => syncConnector('all');
  bar.querySelectorAll('[data-stdd]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ST_DD === b.dataset.stdd ? '' : b.dataset.stdd; ST_CLOSE_DD(); });
  bar.querySelectorAll('[data-stpf]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ''; prefs.stPf = b.dataset.stpf; rpSetPf(b.dataset.stpf); ST_PG = 0; savePrefs(); renderPage(); });
  bar.querySelectorAll('[data-stbr]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ''; prefs.stBrand = b.dataset.stbr; ST_PG = 0; savePrefs(); renderPage(); });
  bar.querySelectorAll('[data-strng]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ''; prefs.rangePreset = b.dataset.strng; savePrefs(); loadDash(true); renderPage(); });
  bar.querySelectorAll('[data-stgo]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ''; prefs.stTab = b.dataset.stgo; savePrefs(); renderNav(); renderPage(); });
}

// which plan items are ticked survives refresh: the unticked ones are remembered by their text (ids are just act_1, act_2…)
// only the opening words: the numbers later in a sentence change after every data pull, the opening does not
// the list's page size, page number and sort are kept across a refresh (read once from prefs)
function stLoad(){ if (ST_LOADED) return; ST_LOADED = true; ST_N = [10, 25, 50].includes(prefs.stN) ? prefs.stN : 25; ST_PG = Math.max(0, +prefs.stPg || 0); ST_SORT = prefs.stSort || 'views'; }
function stKeep(){ prefs.stN = ST_N; prefs.stPg = ST_PG; prefs.stSort = ST_SORT; savePrefs(); }
// the swipe-file list pages like the clip list; size and page are kept across a refresh
function mkLoad(){ if (MK_LOADED) return; MK_LOADED = true; MK_N = [10, 25, 50].includes(prefs.mkN) ? prefs.mkN : 25; MK_PG = Math.max(0, +prefs.mkPg || 0); }
function mkKeep(){ prefs.mkN = MK_N; prefs.mkPg = MK_PG; savePrefs(); }
const rpSig = a => String(a.text || '').slice(0, 24);
// the local fallback plan and the server plan share ids (act_1…) but not texts, so re-read the saved choice whenever an id's text changes
const RP_SIG = {};
// the chosen platform filter survives refresh too (read once, saved on every change)
let RP_PF_LOADED = false;
function rpSetPf(v){ RP_PF = v || ''; lsSet('rp_pf', RP_PF); }
function rpInit(acts){ if (!RP_PF_LOADED) { RP_PF_LOADED = true; RP_PF = lsGet('rp_pf', '') || ''; } const off = lsGet('rp_off', []); acts.forEach(a => { const sg = rpSig(a); if (RP_SEL[a.id] === undefined || RP_SIG[a.id] !== sg) { RP_SEL[a.id] = !off.some(o => String(o).slice(0, 24) === sg); RP_SIG[a.id] = sg; } }); }
function rpSave(){ const acts = (APP.statsReport && APP.statsReport.actions) || []; lsSet('rp_off', acts.filter(a => !RP_SEL[a.id]).map(rpSig)); }

function fmtK(n){
  const v = Number(n || 0);
  if (v >= 1e6) return (v/1e6).toFixed(1) + 'M';
  if (v >= 1e3) return (v/1e3).toFixed(1) + 'K';
  return String(Math.round(v));
}

function buildLocalFallbackReport(){
  const posts = APP.posts.length ? APP.posts : ((APP.dash && APP.dash.top_posts) || []);
  const cur = (APP.dash && APP.dash.current) || {};
  const wb = {};
  PLAT_LIST.forEach(pl => {
    const pr = posts.filter(p => (p.platform||'').toLowerCase() === pl.k);
    let tot = pr.reduce((a,b) => a + Number(b.views||0), 0);
    if (pl.k==='facebook' && cur.fb_views) tot = Math.max(tot, Number(cur.fb_views));
    if (pl.k==='youtube' && cur.yt_views) tot = Math.max(tot, Number(cur.yt_views));
    wb[pl.k] = {views: Math.round(tot / 4.28), clips: +(pr.length / 4.28).toFixed(1), median: medianOf(pr.map(x=>x.views)), total_posts: pr.length};
  });
  const ranked = PLAT_LIST.map(p=>p.k).sort((a,b)=>(wb[b].views||0)-(wb[a].views||0));
  const topPl = ranked[0] || 'facebook';
  const topPost = [...posts].sort((a,b)=>Number(b.views||0)-Number(a.views||0))[0];
  const totWk = Object.values(wb).reduce((a,b)=>a+(b.views||0), 0);
  const topTitle = topPost ? String(topPost.title||'').slice(0,50) : 'แนวคอนเทนต์หลักของช่อง';
  return {
    ok:true, source:'local', updated: new Date().toISOString().slice(0,16).replace('T',' '),
    summary: `ช่วง 30 วันล่าสุดมียอดวิวเฉลี่ยรวม ${fmtK(totWk)} วิว/สัปดาห์ โดยช่องที่แรงสุดคือ ${PLAT_NAME[topPl]} (${fmtK(wb[topPl].views)} วิว/สัปดาห์ · ยอดวิวปกติ ${fmtK(wb[topPl].median)})` + (topPost ? ` และคลิปเด่นสุดคือ "${topTitle}"` : ''),
    findings: PLAT_LIST.map(pl => `${pl.name}: ฐาน ${fmtK(wb[pl.k].views)} วิว/สัปดาห์ (${wb[pl.k].clips} คลิป/สัปดาห์ · ยอดวิวปกติ ${fmtK(wb[pl.k].median)})`),
    weekly_base: wb,
    actions: [
      {id:'act_1', platforms:[topPl], impact_label:'ผลกระทบสูง · คาด +32% (วิว)', lift_pct:32, metric:'views', text:`${PLAT_NAME[topPl]}: ทำภาคต่อ / ตอนใหม่แนวเดียวกับ "${topTitle}" ต่อเนื่องสัปดาห์ละ 3–4 คลิป ช่วง 18:00–19:30`, why:'ต่อยอดแนวที่อัลกอริทึมกำลังดันอยู่ ช่วยดึงฐานวิวเดิมมาดูซ้ำและดันเข้าฟีดแนะนำไวขึ้น'},
      {id:'act_2', platforms:['instagram','tiktok'], impact_label:'ผลกระทบกลาง · คาด +15% (ผู้ติดตาม)', lift_pct:15, metric:'followers', text:'IG & TikTok: ใส่แคปชันชวนติดตามจริงทุกคลิป และปักหมุดคอมเมนต์ถามความเห็น เพื่อเปลี่ยนยอดวิวเป็นผู้ติดตาม', why:'เปลี่ยนคนดูคลิปไวรัลที่ผ่านตาให้กดติดตามจริง เพิ่มฐานคนดูประจำในคลิปรอบถัดไป'},
      {id:'act_3', platforms:['youtube','tiktok','facebook'], impact_label:'ผลกระทบสูง · คาด +32% (วิว)', lift_pct:32, metric:'views', text:`ลองเอาแนวคลิปที่ฮิตบน ${PLAT_NAME[topPl]} ไปลง YouTube Shorts, TikTok และ Facebook Reels ด้วย (ตัดให้ ≤45 วิ)`, why:'ขยายแนวที่พิสูจน์แล้วว่าได้ผลไปจับผู้ชมใหม่ข้ามแพลตฟอร์ม'},
      {id:'act_4', platforms:['facebook'], impact_label:'ผลกระทบกลาง-สูง · คาด +22% (วิว)', lift_pct:22, metric:'views', text:'Facebook: เติมคิวปฏิทินลง Reels ให้ต่อเนื่องวันละ 1–2 คลิป พร้อมตั้งปกและข้อความชวนแท็กเพื่อน', why:'เติมความถี่การลงคลิปให้ต่อเนื่อง ฟื้นสัญญาณอัลกอริทึมและเพิ่มยอดวิวสะสมต่อสัปดาห์'},
      {id:'act_5', platforms:['youtube'], impact_label:'ผลกระทบกลาง-สูง · คาด +20% (วิว)', lift_pct:20, metric:'views', text:'YouTube: ปรับฮุก 3 วินาทีแรกและคัดคลิปที่ต่ำกว่ายอดวิวปกติมาทดลอง A/B ปก + ชื่อคลิป พร้อมคำชวนดูตอนต่อไป', why:'ลดคนปัดหนีใน 3 วินาทีแรก ทำให้ % ดูจบสูงขึ้นจนระบบส่งต่อเข้าฟีดกว้างขึ้น'},
      {id:'act_6', platforms:['tiktok'], impact_label:'ผลกระทบสูง · คาด +28% (วิว)', lift_pct:28, metric:'views', text:'TikTok: เปิดคลิปด้วยฉากพีคใน 1 วิแรก + ใช้แฮชแท็กตรงกลุ่ม 3–4 แท็ก และรีโพสต์คลิป Evergreen ที่เคยพุ่ง', why:'เพิ่มอัตราการหยุดดูในวินาทีแรกและดันคลิปเข้าหน้า For You ไวขึ้น'},
    ],
  };
}

let AI_GOAL = 'lead_gen', AI_HORIZON = 30, AI_INS_F = 'all';

async function loadAiIntel(force=false){
  const key = `${AI_GOAL}|${AI_HORIZON}|${rangeQuery()}`;
  if (!force && APP.aiIntel && APP.aiIntelKey === key) return;
  if (APP.loading.aiIntel) return;
  APP.loading.aiIntel = true;
  try {
    const q = new URLSearchParams({
      goal: AI_GOAL,
      horizon: String(AI_HORIZON),
      preset: prefs.rangePreset || 'month',
      start: prefs.rangeStart || '',
      end: prefs.rangeEnd || '',
    });
    const r = await api('/api/analytics/intelligence?' + q.toString());
    if (r && r.ok) { APP.aiIntel = r; APP.aiIntelKey = key; }
  } finally {
    APP.loading.aiIntel = false;
    if (getCurTab() === 'stats' && prefs.stTab === 'report') renderPage();
  }
}

function renderAiIntelligenceSection(){
  const d = APP.aiIntel;
  if (!d) return '<div class="card" id="ai-intel-wrap" style="margin-bottom:14px"><div class="dim" style="padding:14px">กำลังโหลดข้อมูลวิเคราะห์ AI &amp; Marketing Intelligence…</div></div>';
  const am = d.ai_model || {};
  const cs = d.channel_strategy || {};
  const insAll = d.insights || [];
  const ins = insAll.filter(x => {
    if (AI_INS_F === 'aeo') return !!x.is_aeo;
    if (AI_INS_F !== 'all') return x.group === AI_INS_F;
    return true;
  });
  const fcs = d.forecasts || [];
  const selModel = am.selected || 'claude-sonnet-5-5';
  const selObj = (am.models || []).find(m => m.id === selModel) || {};

  return `<div id="ai-intel-wrap">
  <div class="card" id="ai-model-card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div>
        <h3 style="margin:0">🤖 ประเมิน Claude Model &amp; ต้นทุน API สำหรับงาน MarCom</h3>
        <div class="dim" style="font-size:12px;margin-top:2px">${E(am.note || '')}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <span class="chip ok">API รองรับ: claude-sonnet-5-5 ✓</span>
        <span class="chip ac">${E(selObj.est_monthly_thb || '0 บาท')}</span>
        <button type="button" class="ghost" id="ai-verify-model" style="padding:4px 10px;font-size:12px">ตรวจชื่อโมเดลกับ API</button>
      </div>
    </div>
    <div class="ai-mgrid">
      ${(am.models || []).map(m => `<button type="button" class="ai-mcard ${m.id === selModel ? 'on' : ''}" data-aimodel="${E(m.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
          <b style="font-size:13px">${E(m.name)}${m.recommended ? ' ★' : ''}</b>
          ${m.id === selModel ? '<span class="chip purp">ใช้อยู่</span>' : ''}
        </div>
        <span class="chip ${m.id === 'local_0token' ? 'ok' : (m.recommended ? 'purp' : '')}" style="width:fit-content">${E(m.id === 'local_0token' ? 'ฟรี 0 โทเคน' : m.id)}</span>
        <div class="dim" style="font-size:11.5px">${m.input_usd_mtok > 0 ? `Input $${m.input_usd_mtok} / Out $${m.output_usd_mtok} (MTok)` : 'ทำงานในเครื่องจาก SQLite'}</div>
        <div class="dim" style="font-size:11px;line-height:1.45">${E(m.best_for)}</div>
      </button>`).join('')}
    </div>
  </div>

  <div class="card" id="ai-channel-card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div>
        <h3 style="margin:0">🧭 Channel Strategy — จัดลำดับช่องทาง B2B (ไม่ดูแค่ยอดวิว)</h3>
        <div class="dim" style="font-size:12px;margin-top:2px">${E(cs.industry_context || '')} · วิเคราะห์ร่วมกับผลงานจริง + พฤติกรรมผู้ซื้อ B2B + คู่แข่ง</div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <button type="button" class="an-cmp-btn ${AI_GOAL==='lead_gen'?'on':''}" data-aigoal="lead_gen">🎯 เป้าหมาย: Lead Generation</button>
        <button type="button" class="an-cmp-btn ${AI_GOAL==='awareness'?'on':''}" data-aigoal="awareness">📣 เป้าหมาย: Awareness</button>
      </div>
    </div>
    <div class="ai-cgrid">
      ${(cs.channels || []).map(ch => `<div class="ai-cbox ${ch.tier==='focus'?'focus':''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
          <b>${E(ch.label)}</b>
          <b style="color:var(--ac-ink)">${ch.score}</b>
        </div>
        <span class="chip ${ch.tier_cls}" style="width:fit-content">${E(ch.tier_label)}</span>
        <div style="font-size:11.3px;color:var(--tx2);line-height:1.45"><b>ข้อมูลจริง:</b> ${E(ch.fact_summary)}</div>
        <div class="dim" style="font-size:11px;line-height:1.45"><b>แนวทาง:</b> ${E(ch.recommended_action)}</div>
      </div>`).join('')}
    </div>
  </div>

  <div class="card" id="ai-insights-card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div>
        <h3 style="margin:0">📐 Insight Framework (5 ช่องมาตรฐาน) + ข้อเสนอแนะด้าน AEO</h3>
        <div class="dim" style="font-size:12px;margin-top:2px">แยกชัดเจนระหว่าง [ข้อเท็จจริงจากข้อมูล] และ [สมมติฐาน/แนวโน้มตลาด] พร้อมแหล่งที่มา ช่วงเวลา และข้อจำกัด</div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        ${[['all','ทั้งหมด'],['opportunity','โอกาส'],['action','ควรดำเนินการ'],['watchlist','เฝ้าระวัง'],['aeo','AEO']].map(([k,l]) => `<button type="button" class="an-cmp-btn ${AI_INS_F===k?'on':''}" data-aiinsf="${k}">${E(l)}</button>`).join('')}
      </div>
    </div>
    <div class="ai-igrid">
      ${ins.map(it => `<div class="ai-icard ${it.is_aeo?'aeo':''}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
          <b style="font-size:13px">${E(it.title)}</b>
          <span class="chip ${it.is_aeo?'orng':it.group_cls}">${it.is_aeo?'AEO · ':''}${E(it.group_label.split(' ')[0])}</span>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${(it.facts || []).map(f => `<span class="chip ac" title="${E(f)}">[ข้อเท็จจริงจากข้อมูล]</span>`).join('')}
          ${(it.assumptions || []).map(a => `<span class="chip warn" title="${E(a)}">[สมมติฐาน/แนวโน้มตลาด]</span>`).join('')}
        </div>
        <div class="ai-kv"><span>สิ่งที่พบ</span><span>${E(it.finding)}</span></div>
        <div class="ai-kv"><span>ปัจจัยส่งผล</span><span>${E(it.drivers)}</span></div>
        <div class="ai-kv"><span>หลักฐาน</span><span>${E(it.evidence)}</span></div>
        <div class="ai-kv"><span>ข้อเสนอแนะ</span><span>${E(it.recommendation)}</span></div>
        <div class="ai-kv"><span>KPI วัดผล</span><span><b>${E(it.kpi)}</b></span></div>
        <div class="dim" style="font-size:11px;border-top:1px solid var(--bd);padding-top:5px;margin-top:2px">
          <b>แหล่งที่มา:</b> ${E(it.source)} (${E(it.period)}) · <b>ข้อจำกัด:</b> ${E(it.limitations)}
        </div>
      </div>`).join('') || '<div class="dim">ไม่มี Insight ในหมวดที่เลือก</div>'}
    </div>
  </div>

  <div class="card" id="ai-forecast-card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div>
        <h3 style="margin:0">📈 Forecast &amp; Scenario (${AI_HORIZON} วันข้างหน้า) + ตัวกั้นข้อมูลไม่เพียงพอ</h3>
        <div class="dim" style="font-size:12px;margin-top:2px">ระบุสมมติฐานทุกตัวเลข — หากข้อมูลย้อนหลังน้อยกว่า 14 วันจะแจ้ง N/A และงดสร้างข้อสรุปที่ไม่มีหลักฐาน</div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        ${[30,60,90].map(h => `<button type="button" class="an-cmp-btn ${AI_HORIZON===h?'on':''}" data-aihor="${h}">${h} วัน</button>`).join('')}
      </div>
    </div>
    <div class="ai-fgrid">
      ${fcs.map(fc => fc.sufficient ? `
        <div class="ai-fcbox">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <b style="font-size:13px">${E(fc.label)}</b>
            <span class="chip ok">ข้อมูลจริง ${fc.history_days} วัน ✓</span>
          </div>
          <div class="ai-scrow">
            <div class="ai-sc"><div class="dim" style="font-size:11px">Conservative</div><b style="font-size:16px;color:var(--warn)">${fmt(fc.scenarios.conservative.value)}</b><div class="dim" style="font-size:10.5px">${fc.scenarios.conservative.delta_pct>=0?'+':''}${fc.scenarios.conservative.delta_pct}%</div></div>
            <div class="ai-sc" style="border-color:var(--ac-bd)"><div class="dim" style="font-size:11px">Base Case</div><b style="font-size:16px;color:var(--ac-ink)">${fmt(fc.scenarios.base.value)}</b><div class="dim" style="font-size:10.5px">${fc.scenarios.base.delta_pct>=0?'+':''}${fc.scenarios.base.delta_pct}%</div></div>
            <div class="ai-sc" style="border-color:rgba(34,197,94,.45)"><div class="dim" style="font-size:11px">Optimistic</div><b style="font-size:16px;color:var(--ok)">${fmt(fc.scenarios.optimistic.value)}</b><div class="dim" style="font-size:10.5px">${fc.scenarios.optimistic.delta_pct>=0?'+':''}${fc.scenarios.optimistic.delta_pct}%</div></div>
          </div>
          <div class="dim" style="font-size:11.3px;line-height:1.45"><b>สมมติฐาน:</b> ${E(fc.assumption)}</div>
          <div class="dim" style="font-size:10.8px"><b>ข้อจำกัด:</b> ${E(fc.limitation)}</div>
        </div>` : `
        <div class="ai-fguard">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <b style="color:var(--warn);font-size:13px">⚠ ${E(fc.label)}</b>
            <span class="chip bad">N/A (ข้อมูลไม่เพียงพอ)</span>
          </div>
          <div>${E(fc.limitation)}</div>
          <div class="dim" style="font-size:11px">เกณฑ์ขั้นต่ำ: มีข้อมูลจริง ≥ ${fc.min_required_days} วัน (ปัจจุบันมี ${fc.history_days} วัน) — ระบบจะปลดล็อก Scenario ให้อัตโนมัติเมื่อเก็บข้อมูลครบ</div>
        </div>`).join('')}
    </div>
  </div>
  </div>`;
}

let RP_SKILL = 'marcom_strategist', RP_BUSY = '';

async function loadSkillsMeta(force=false){
  if (!force && APP.skillsMeta) return;
  if (APP.loading.skills) return;
  APP.loading.skills = true;
  try {
    const r = await api('/api/skills');
    if (r && r.ok) {
      APP.skillsMeta = r;
      if (r.selected_skill) RP_SKILL = r.selected_skill;
    }
  } catch(e){}
  finally {
    APP.loading.skills = false;
    if (getCurTab() === 'stats' && prefs.stTab === 'report') renderPage();
  }
}

function openAnthropicKeyModal(){
  const sm = APP.skillsMeta || {};
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <div>
        <b style="font-size:16px">🔑 ตั้งค่า Anthropic API Key (สำหรับ Claude Skill)</b>
        <div class="dim" style="font-size:12px">เก็บแยกในฐานข้อมูลเวิร์กสเปซแบบปลอดภัย (ไม่แสดงคีย์ดิบกลับบนหน้าเว็บ) · ใช้เมื่อกดปุ่ม “วิเคราะห์ด้วย Claude Skill” เท่านั้น</div>
      </div>
      <button type="button" class="ghost" id="ak-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
    </div>
    <div style="margin-bottom:10px;padding:9px 11px;border-radius:10px;background:var(--surf3);border:1px solid var(--bd);font-size:12.5px">
      สถานะปัจจุบัน: ${sm.has_api_key ? `<span class="chip ok">ตั้งค่าแล้ว ✓ (${E(sm.api_key_masked || 'masked')})</span>` : '<span class="chip warn">ยังไม่ได้ใส่คีย์ (ใช้โหมดฟรี 0 โทเคนได้ทันที)</span>'}
    </div>
    <label class="dim" style="display:block;margin-bottom:4px">Anthropic API Key (ขึ้นต้นด้วย sk-ant-…)</label>
    <input type="password" id="ak-in" placeholder="sk-ant-api03-..." autocomplete="off">
    <div class="dim" style="font-size:11.5px;margin-top:6px">รับคีย์ได้ที่ console.anthropic.com · ประมาณการค่าใช้จ่าย Claude Sonnet 5.5 ราว 0.30–0.80 บาท/ครั้ง</div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap">
      ${sm.has_api_key ? '<button type="button" class="ghost" id="ak-del" style="color:var(--bad)">ลบคีย์ออก</button>' : '<span></span>'}
      <div style="display:flex;gap:8px">
        <button type="button" class="ghost" id="ak-can">ยกเลิก</button>
        <button type="button" id="ak-save">${svg('save')} บันทึก API Key</button>
      </div>
    </div>
  `);
  $('ak-cls').onclick = $('ak-can').onclick = closeModal;
  if ($('ak-del')) $('ak-del').onclick = async () => {
    const r = await api('/api/analytics/anthropic-key', {method:'POST', body:{api_key:''}});
    if (r && r.ok) { closeModal(); toast(r.message || 'ลบคีย์แล้ว', 'ok'); await loadSkillsMeta(true); }
    else toast((r && r.error) || 'ลบคีย์ไม่สำเร็จ', 'warn');
  };
  $('ak-save').onclick = async () => {
    const k = ($('ak-in').value || '').trim();
    if (!k) return toast('กรุณากรอก Anthropic API Key ก่อนครับ', 'warn');
    const r = await api('/api/analytics/anthropic-key', {method:'POST', body:{api_key:k}});
    if (r && r.ok) { closeModal(); toast(r.message || 'บันทึก API Key แล้ว ✓', 'ok'); await loadSkillsMeta(true); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ (ต้องมีสิทธิ์ผู้ดูแล/ตั้งค่า)', 'warn');
  };
}

function openSkillEditorModal(){
  const sm = APP.skillsMeta || {skills:[]};
  const sk = (sm.skills || []).find(s => s.id === RP_SKILL) || (sm.skills || [])[0];
  if (!sk) return toast('กำลังโหลดรายการ Skill กรุณารอสักครู่', 'warn');
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <div>
        <b style="font-size:16px">📄 แก้ไขไฟล์ Claude Skill: ${E(sk.name)}</b>
        <div class="dim" style="font-size:12px">ไฟล์จริง: <code>skills/${E(sk.file)}</code> · ใช้เป็น System Prompt ส่งให้ Claude พร้อมตัวเลขจริงจาก SQLite</div>
      </div>
      <button type="button" class="ghost" id="sk-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
    </div>
    <textarea id="sk-txt" rows="15" style="font-family:Consolas,monospace;font-size:12.5px;line-height:1.5">${E(sk.content || '')}</textarea>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px;flex-wrap:wrap">
      <span class="dim" style="font-size:11.5px">ปรับบริบทแบรนด์ เป้าหมาย หรือรูปแบบคำตอบได้เองโดยไม่ต้องแก้โค้ด</span>
      <div style="display:flex;gap:8px">
        <button type="button" class="ghost" id="sk-can">ยกเลิก</button>
        <button type="button" id="sk-save">${svg('save')} บันทึกไฟล์ Skill</button>
      </div>
    </div>
  `);
  $('sk-cls').onclick = $('sk-can').onclick = closeModal;
  $('sk-save').onclick = async () => {
    const content = ($('sk-txt').value || '').trim();
    const r = await api('/api/skills/' + encodeURIComponent(sk.id), {method:'POST', body:{content}});
    if (r && r.ok) { closeModal(); toast(r.message || 'บันทึกไฟล์ Skill แล้ว ✓', 'ok'); await loadSkillsMeta(true); }
    else toast((r && r.error) || 'บันทึก Skill ไม่สำเร็จ', 'warn');
  };
}

async function loadStatsReport(force=false, engine='local_0token'){
  if (!force && APP.statsReport) return;
  if (APP.loading.report) return;
  APP.loading.report = true;
  if (force) { RP_BUSY = engine === 'claude_skill' ? 'claude' : 'local'; if (getCurTab() === 'stats') renderPage(); }
  try {
    const selModel = (APP.aiIntel && APP.aiIntel.ai_model && APP.aiIntel.ai_model.selected) || (APP.skillsMeta && APP.skillsMeta.selected_model) || 'claude-sonnet-5-5';
    const r = await api('/api/stats/report', force ? {method:'POST', body:{engine, skill_id:RP_SKILL, model_id:selModel}} : undefined);
    if (r && r.ok && Array.isArray(r.actions)) {
      APP.statsReport = r;
      if (r.skill_id) RP_SKILL = r.skill_id;
      if (force) {
        RP_SEL = {};
        if (r.engine === 'claude_skill') {
          const u = r.usage || {};
          toast(`วิเคราะห์ด้วย ${r.model_used || 'Claude'} (${r.skill_name || RP_SKILL}) สำเร็จ · ${fmt(u.total_tokens || 0)} tok (~${u.cost_thb || 0} บ.) ✓`, 'ok');
        } else {
          toast(`วิเคราะห์ด้วยโหมดฟรี 0 โทเคน (${r.skill_name || RP_SKILL}) เสร็จแล้ว ✓`, 'ok');
        }
      }
    } else if (force && r && r.needs_api_key) {
      toast(r.error || 'กรุณาใส่ Anthropic API Key ก่อนครับ', 'warn');
      openAnthropicKeyModal();
    } else if (force && r && r.error) {
      toast(r.error, 'warn');
    } else {
      APP.statsReport = buildLocalFallbackReport();
    }
    if (APP.statsReport) rpInit(APP.statsReport.actions || []);
  } catch (e) {
    if (force) toast('วิเคราะห์ไม่สำเร็จ ลองใหม่อีกครั้ง', 'warn');
    else APP.statsReport = buildLocalFallbackReport();
    if (APP.statsReport) rpInit(APP.statsReport.actions || []);
  } finally {
    APP.loading.report = false;
    RP_BUSY = '';
    if (getCurTab() === 'stats') { renderNav(); renderPage(); }
  }
}

function renderStatsReportPane(){
  // Render Section 2 AI & Marketing Intelligence immediately even while legacy weekly action plan loads
  if (!APP.statsReport) return `<div id="rp-pane">${renderAiIntelligenceSection()}<div class="card"><div class="dim" style="padding:14px">กำลังโหลดแผนรายสัปดาห์เพิ่มเติม…</div></div></div>`;
  const rep = APP.statsReport;
  const acts = rep.actions || [];
  rpInit(acts);
  const wb = rep.weekly_base || {};
  const chosen = acts.filter(a => RP_SEL[a.id]);

  // Compute interactive per-platform weekly lift
  const perPlatSim = PLAT_LIST.map(pl => {
    const b = wb[pl.k] || {views:0, clips:0};
    const baseV = Number(b.views || 0);
    // with one platform picked, only that platform's bar moves when ticking
    const matching = RP_PF && pl.k !== RP_PF ? [] : chosen.filter(a => (a.platforms || []).includes(pl.k));
    // Diminishing-return stacking so multiple actions look realistic like Mail
    let mult = 1;
    matching.forEach(a => {
      const w = a.metric === 'followers' ? 0.35 : 0.72;
      mult *= (1 + (Number(a.lift_pct || 15) / 100) * w);
    });
    const afterV = Math.round(baseV * Math.min(2.2, mult));
    const gainV = Math.max(0, afterV - baseV);
    const pct = baseV > 0 ? Math.round(100 * gainV / baseV) : 0;
    return {...pl, baseV, afterV, gainV, pct, clips: Number(b.clips || 0), nActs: matching.length};
  });
  const totBase = perPlatSim.reduce((a,b) => a + b.baseV, 0);
  const totAfter = perPlatSim.reduce((a,b) => a + b.afterV, 0);
  const totGain = Math.max(0, totAfter - totBase);
  const totPct = totBase > 0 ? Math.round(100 * totGain / totBase) : 0;
  const maxBar = Math.max(1, totAfter);

  const visibleActs = RP_PF ? acts.filter(a => (a.platforms || []).includes(RP_PF)) : acts;
  const platCounts = {};
  PLAT_LIST.forEach(pl => { platCounts[pl.k] = acts.filter(a => (a.platforms || []).includes(pl.k)).length; });

  const rpCurPl = PLAT_LIST.find(x => x.k === RP_PF);
  const sm = APP.skillsMeta || {skills: [
    {id:'marcom_strategist', name:'MarCom B2B Strategist', badge:'แนะนำ ★', desc:'วิเคราะห์ 6 แบรนด์ + Funnel + AEO + แผนเพิ่ม Qualified Leads'},
    {id:'content_growth_coach', name:'Content Growth Coach', badge:'คอนเทนต์', desc:'เจาะโพสต์ปัง/ดรอป + เสนอหัวข้อ 6D + ปรับ CTA เปลี่ยนวิวเป็นทัก'},
    {id:'executive_brief', name:'Executive Board Brief', badge:'ผู้บริหาร', desc:'สรุปผู้บริหาร 1 หน้า + ประเด็นตัดสินใจ + จัดสรรงบ/กำลังคน'},
  ], has_api_key: false};
  const isClaudeSrc = rep.source === 'claude_skill' || rep.engine === 'claude_skill';
  const u = rep.usage || {};
  const skLabel = rep.skill_name || ((sm.skills || []).find(s => s.id === (rep.skill_id || RP_SKILL)) || {}).name || 'MarCom B2B Strategist';

  return `<div id="rp-pane">
  ${renderAiIntelligenceSection()}
  <div class="card" style="margin-bottom:14px;overflow:visible">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px">
      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
        <b style="font-size:16.5px">✨ รายงานกลยุทธ์ MarCom (Claude Skill)</b>
        <span class="chip purp">Skill: ${E(skLabel)}</span>
        ${isClaudeSrc
          ? `<span class="chip ac">${E(rep.model_used || 'claude-sonnet-5-5')} · ${fmt(u.total_tokens || 0)} tok (~${u.cost_thb || 0} บ.)</span>`
          : `<span class="chip ok">ฟรี 0 โทเคน (Local SQLite)</span>`}
        <span class="dim" style="font-size:11.5px">${E(rep.updated || '')}</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="ghost" id="rp-key-btn" style="padding:5px 10px;font-size:12px" title="ตั้งค่า Anthropic API Key">🔑 API Key ${sm.has_api_key ? '<span style="color:var(--ok)">●</span>' : ''}</button>
        <button type="button" class="ghost" id="rp-skill-edit" style="padding:5px 10px;font-size:12px" title="เปิดดูหรือแก้ไขไฟล์ Skill (.md)">📄 ดู/แก้ Skill</button>
        <button type="button" class="ghost" id="rp-copy" style="padding:5px 10px;font-size:12px">${svg('copy')} คัดลอก</button>
        <button type="button" class="btn-free0" id="rp-regen" ${RP_BUSY?'disabled':''} style="padding:5px 11px;font-size:12px">${RP_BUSY==='local'?'กำลังคำนวณ…':'⚡ ฟรี 0 โทเคน'}</button>
        <button type="button" class="btn-claude" id="rp-regen-claude" ${RP_BUSY?'disabled':''} style="padding:5px 12px;font-size:12px">${svg('sparkles')} ${RP_BUSY==='claude'?'กำลังให้ Claude วิเคราะห์…':'วิเคราะห์ด้วย Claude Skill'}</button>
      </div>
    </div>

    <div class="sk-grid" role="radiogroup" aria-label="เลือก Claude MarCom Skill">
      ${(sm.skills || []).map(sk => `<button type="button" class="sk-card ${RP_SKILL===sk.id?'on':''}" data-rpskill="${E(sk.id)}">
        <div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:6px">
          <b style="font-size:12.5px">${E(sk.name)}</b>
          <span class="chip ${RP_SKILL===sk.id?'purp':''}" style="font-size:10px;padding:1px 7px">${E(sk.badge || '')}</span>
        </div>
        <div class="dim" style="font-size:11px;line-height:1.42">${E(sk.desc || '')}</div>
      </button>`).join('')}
    </div>

    <div style="font-size:14px;line-height:1.6;color:var(--tx);margin-bottom:8px;padding:10px 12px;border-radius:11px;background:var(--surf3);border:1px solid var(--bd)">${E(rep.summary || '')}</div>
    ${(rep.findings || []).length ? `<details style="margin-top:6px"><summary style="cursor:pointer;font-size:13px;font-weight:700;color:var(--tx2)">ดูประเด็นสำคัญที่พบ (${rep.findings.length} ข้อ)</summary>
      <ul style="margin:8px 0 2px 18px;font-size:13px;color:var(--tx2);line-height:1.6">${rep.findings.map(f => `<li>${E(f)}</li>`).join('')}</ul>
    </details>` : ''}

    <div class="rp-sim">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <b style="font-size:15.5px">จำลองผลลัพธ์: ถ้าทำตามคำแนะนำ ยอดจะขยับขึ้นแค่ไหน?</b>
          <div class="dim" style="font-size:12px">คำนวณจากยอดจริง 30 วันล่าสุด · ลองติ๊กเลือกข้อที่อยากทำดูได้เลย</div>
        </div>
        <div style="text-align:right">
          <div class="dim" style="font-size:11.5px">รวมทุกแพลตฟอร์ม (${chosen.length}/${acts.length} ข้อ)</div>
          <div style="font-size:19px;font-weight:800;color:#34d399">+${totPct}% (+${fmtK(totGain)} วิว/สัปดาห์)</div>
        </div>
      </div>
      <div class="rp-bar-row">
        <span class="dim">ฐานรวมตอนนี้</span>
        <div class="rp-track"><div class="rp-base" style="width:${Math.round(100*totBase/maxBar)}%"></div></div>
        <b style="text-align:right">${fmtK(totBase)} /สัปดาห์</b>
      </div>
      <div class="rp-bar-row">
        <b>หลังทำตามแผน</b>
        <div class="rp-track"><div class="rp-base" style="width:${Math.round(100*totBase/maxBar)}%"></div><div class="rp-gain" style="width:${Math.round(100*totGain/maxBar)}%"></div></div>
        <b style="text-align:right;color:#34d399">${fmtK(totAfter)} /สัปดาห์</b>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:12.5px">
        <b>คาดการณ์ยอดวิวรายสัปดาห์แยกแต่ละช่องทาง</b>
        <span class="dim" style="font-size:11.5px">คลิกการ์ดเพื่อดูเฉพาะข้อแนะนำของช่องนั้น</span>
      </div>
      <div class="rp-pgrid">
        ${perPlatSim.map(p => {
          const pMax = Math.max(1, p.afterV);
          return `<div class="rp-pcard ${RP_PF===p.k?'on':''}" data-rppf="${p.k}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:6px">
              <b style="display:inline-flex;align-items:center;gap:5px">${plogo(p.k,15)} ${p.name}</b>
              <div style="display:inline-flex;align-items:center;gap:5px">
                <a href="${E(platUrl(p.k))}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="dim" style="font-size:11px;text-decoration:none;padding:1px 5px;border-radius:6px;border:1px solid var(--bd)" title="เปิดช่อง ${E(p.name)} ↗">↗</a>
                <span class="chip ${p.nActs?'ac':''}" style="font-size:11px">มีผล ${p.nActs} ข้อ</span>
              </div>
            </div>
            <div style="font-size:14px;font-weight:800;margin-bottom:6px">${fmtK(p.baseV)} → <span style="color:#34d399">${fmtK(p.afterV)}</span> <span class="dim" style="font-size:11.5px;font-weight:500">/สัปดาห์</span></div>
            <div class="rp-track" style="height:7px"><div class="rp-base" style="width:${Math.round(100*p.baseV/pMax)}%"></div><div class="rp-gain" style="width:${Math.round(100*p.gainV/pMax)}%"></div></div>
            <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-top:5px">
              <span class="dim">${p.clips} คลิป/สัปดาห์</span>
              <b style="color:#34d399">+${p.pct}% (+${fmtK(p.gainV)})</b>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>

    <div style="position:relative;z-index:45;display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:14px 0 8px">
      <b style="font-size:15px">แผนลงมือทำ (${chosen.length} ข้อที่เลือก)</b>
      <div class="pm-dd">
        <button type="button" class="pm-dd-btn ${ST_DD==='rppf'?'open':''} ${RP_PF?'has-f':''}" data-stdd="rppf"><span class="pm-dd-lbl">${RP_PF ? plogo(RP_PF,15) : ''}${E(rpCurPl ? rpCurPl.name : 'ทุกช่อง')}${RP_PF ? ` (${platCounts[RP_PF]||0})` : ''}</span>${ST_IC_CHEV}</button>
        ${ST_DD==='rppf' ? `<div class="pm-dd-menu">
          <button type="button" class="pm-dd-it ${!RP_PF?'on':''}" data-rppf-set="">${svg('globe')} ทุกช่อง <span class="bd">${acts.length}</span></button>
          <div class="pm-dd-sep"></div>
          ${PLAT_LIST.map(pl=>`<button type="button" class="pm-dd-it ${RP_PF===pl.k?'on':''}" data-rppf-set="${pl.k}">${plogo(pl.k,15)} ${pl.name} <span class="bd">${platCounts[pl.k]||0}</span></button>`).join('')}
        </div>` : ''}
      </div>
    </div>
    <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px">
      <button type="button" class="ghost" id="rp-selall" style="padding:4px 10px;font-size:12px">${chosen.length===acts.length?'ยกเลิกทั้งหมด':'เลือกทั้งหมด'}</button>
      <button type="button" id="rp-send-sel" style="padding:4px 12px;font-size:12px">${svg('send')} ส่งข้อที่เลือกเข้าผู้ช่วย &amp; สมุดไอเดีย (${chosen.length})</button>
    </div>

    ${visibleActs.map(a => {
      const on = !!RP_SEL[a.id];
      const pIcons = (RP_PF ? [RP_PF] : (a.platforms || [])).map(p => `<span title="${E(PLAT_NAME[p] || p)}" style="display:inline-flex;align-items:center">${plogo(p, 16)}</span>`).join('');
      return `<div class="rp-act ${on?'on':''}">
        <input type="checkbox" data-rpck="${E(a.id)}" ${on?'checked':''}>
        <div style="flex:1;min-width:0">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:5px">
            <span class="rp-ptag" style="display:inline-flex;align-items:center;gap:5px;padding:3px 7px">${pIcons}</span>
            ${a.brand ? `<span class="chip orng" style="font-size:10.5px">${E(a.brand)}</span>` : ''}
            <span class="rp-imp">${E(a.impact_label || '')}</span>
            ${a.evidence_fact ? '<span class="chip ac" style="font-size:10px">[ข้อเท็จจริงจากข้อมูล]</span>' : ''}
            ${a.assumption ? '<span class="chip warn" style="font-size:10px">[สมมติฐาน]</span>' : ''}
          </div>
          <div style="font-size:13.5px;font-weight:700;color:var(--tx);line-height:1.45">${E(a.text)}</div>
          <div class="dim" style="font-size:12px;margin-top:4px">เหตุผล: ${E(a.why || '')}</div>
          ${a.evidence_fact ? `<div class="dim" style="font-size:11.5px;margin-top:3px"><b>หลักฐานจริง:</b> ${E(a.evidence_fact)}</div>` : ''}
          ${a.assumption ? `<div class="dim" style="font-size:11.5px;margin-top:2px"><b>ข้อสมมติฐาน:</b> ${E(a.assumption)}${a.kpi ? ` · <b>KPI:</b> ${E(a.kpi)}` : ''}</div>` : ''}
        </div>
      </div>`;
    }).join('')}
  </div></div>`;
}

// ---- marketing: "deep charts" card (weekly totals / most shared clips / best clip length) from the posts we already store.
// Every bar leads to its source clips; bars grow in when the page opens and when the chart is switched.
let ST_DEEP = 'week', ST_DEEP_PICK = '';
const ST_DEEP_TABS = [['week','ยอดรายสัปดาห์'],['top','คลิปที่คนแชร์/ไลก์มากสุด'],['len','ความยาวคลิปที่วิวดีสุด']];
function stDeepRows(){
  const all = (APP.posts && APP.posts.length) ? APP.posts : ((APP.dash && APP.dash.top_posts) || []), pf = prefs.mkPlat || '';
  return pf ? all.filter(p => (p.platform || '').toLowerCase() === pf) : all;
}
const dpDate = r => new Date(String(r.published_at || '').slice(0, 10) + 'T12:00:00');
function dpList(title, items){
  return `<div style="margin-top:14px;padding:10px 12px;border:1px solid var(--ac-bd);border-radius:12px;background:var(--surf2)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px"><b style="font-size:13px">${title}</b><button type="button" class="ghost" data-dpx="1" style="padding:2px 9px;font-size:12px">ปิด</button></div>${items.map(r => `<div class="row" style="flex-wrap:nowrap">${plogo(r.platform, 15)}<span class="t ell" style="min-width:0">${clipTitleHtml(r)}</span><span class="dim" style="white-space:nowrap;font-size:12px">${fmt(r.views)} วิว · ${thDate(r.published_at)}</span></div>`).join('') || '<div class="dim">ไม่มีคลิป</div>'}</div>`;
}
function stDeepBody(rows){
  const barSvg = (vals, labels, col, tip, key) => {
    const W = 300, H = 90, bw = W / vals.length, mx = Math.max(1, ...vals);
    return `<svg viewBox="0 0 ${W} ${H + 14}" width="100%" style="display:block"><line x1="0" x2="${W}" y1="${H}" y2="${H}" stroke="var(--bd)"/>${vals.map((v, i) => { const h = v ? Math.max(3, (H - 6) * v / mx) : 0; const on = ST_DEEP_PICK === key + ':' + i; return `<rect ${v ? `data-dpw="${key}:${i}" style="cursor:pointer"` : ''} x="${(i * bw + 2).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${col}" ${on ? 'stroke="var(--tx)" stroke-width="1.5"' : ''}><title>${E(tip(i, v))}</title></rect>`; }).join('')}<text x="2" y="${H + 12}" font-size="9.5" fill="var(--dim)">${E(labels[0])}</text><text x="${W - 2}" y="${H + 12}" font-size="9.5" fill="var(--dim)" text-anchor="end">${E(labels[labels.length - 1])}</text></svg>`;
  };
  if (ST_DEEP === 'week') {
    const mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    const wk = Array.from({length: 12}, (_, i) => { const d = new Date(mon); d.setDate(d.getDate() - 7 * (11 - i)); return {d, views:0, likes:0, comments:0, shares:0, n:0, items:[]}; });
    rows.forEach(r => { const t = dpDate(r); if (isNaN(t)) return; const k = Math.floor((t - wk[0].d) / 6048e5); if (k < 0 || k > 11) return; const w = wk[k]; w.views += +r.views || 0; w.likes += +r.likes || 0; w.comments += +(r.comments_count || r.comments) || 0; w.shares += +r.shares || 0; w.n++; w.items.push(r); });
    const lbl = wk.map(w => `${w.d.getDate()}/${w.d.getMonth() + 1}`);
    const M = [['views', 'ยอดวิว', '#60a5fa'], ['likes', 'ไลก์', '#f472b6'], ['comments', 'คอมเมนต์', '#fbbf24'], ['shares', 'แชร์', '#34d399']].filter(m => wk.some(w => w[m[0]] > 0));
    if (!M.length) return '<div class="dim">ยังไม่มียอดรายสัปดาห์ให้แสดง</div>';
    let pop = '';
    const pk = ST_DEEP_PICK.split(':'), pm = M.find(m => m[0] === pk[0]), pw = wk[+pk[1]];
    if (pm && pw && pw.n) pop = dpList(`สัปดาห์ ${lbl[+pk[1]]} · ${pw.n} คลิป · เรียงตาม${pm[1]}`, pw.items.slice().sort((a, b) => (+(pm[0] === 'comments' ? (b.comments_count || b.comments) : b[pm[0]]) || 0) - (+(pm[0] === 'comments' ? (a.comments_count || a.comments) : a[pm[0]]) || 0)).slice(0, 8));
    return `<div class="dim" style="margin-bottom:8px">ยอดรวมของคลิปที่ลงในแต่ละสัปดาห์ (12 สัปดาห์ล่าสุด · นับจากวันลงคลิป) — กดแท่งเพื่อดูคลิปต้นทาง</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px">${M.map(([k, l, col]) => `<div><div style="font-weight:700;margin-bottom:4px">${l} <span class="dim" style="font-weight:400;font-size:12px">สูงสุด ${fmt(Math.max(...wk.map(w => w[k])))}</span></div>${barSvg(wk.map(w => w[k]), lbl, col, (i, v) => `สัปดาห์ ${lbl[i]}: ${fmt(v)} ${l} · ${wk[i].n} คลิป · กดเพื่อดูคลิป`, k)}</div>`).join('')}</div>${pop}`;
  }
  if (ST_DEEP === 'top') {
    const since = Date.now() - 90 * 864e5, K = [['shares', 'แชร์', '#34d399'], ['likes', 'ไลก์', '#f472b6'], ['comments', 'คอมเมนต์', '#fbbf24']];
    const g = (r, k) => +(k === 'comments' ? (r.comments_count || r.comments) : r[k]) || 0;
    const T = rows.filter(r => dpDate(r).getTime() >= since).map(r => ({r, tot: K.reduce((a, [k]) => a + g(r, k), 0)})).filter(x => x.tot > 0).sort((a, b) => b.tot - a.tot).slice(0, 8);
    if (!T.length) return '<div class="dim">ยังไม่มีคลิปที่มียอดแชร์/ไลก์ใน 90 วันล่าสุด</div>';
    const mx = T[0].tot;
    return `<div class="dim" style="margin-bottom:8px">8 คลิปที่มีส่วนร่วมมากสุดใน 90 วัน (แชร์ + ไลก์ + คอมเมนต์) · กดชื่อหรือแท่งเพื่อเปิดคลิปต้นทาง · PulseMetrics ยังไม่เก็บยอด "บันทึก"</div>
      <div style="display:flex;gap:14px;margin-bottom:8px;font-size:12px">${K.map(([, l, c]) => `<span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${c};margin-right:5px"></i>${l}</span>`).join('')}</div>
      ${T.map(({r}) => { const u = /^https?:\/\//i.test(r.source_url || '') ? E(r.source_url) : ''; const bar = `<div data-dpbar="1" style="display:flex;height:14px;border-radius:6px;overflow:hidden;background:var(--surf2)">${K.map(([k, l, c]) => { const v = g(r, k); return v ? `<span style="width:${(100 * v / mx).toFixed(2)}%;background:${c}" title="${l} ${fmt(v)}${u ? ' · กดเพื่อเปิดคลิป' : ''}"></span>` : ''; }).join('')}</div>`; const tot = K.reduce((a, [k]) => a + g(r, k), 0);
        return `<div style="display:grid;grid-template-columns:minmax(0,230px) 1fr auto;gap:10px;align-items:center;margin:7px 0"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px">${clipTitleHtml(r)}</span>${u ? `<a href="${u}" target="_blank" rel="noopener" style="display:block">${bar}</a>` : bar}<b style="font-size:12.5px">${fmt(tot)}</b></div>`; }).join('')}`;
  }
  const B = [['ต่ำกว่า 15 วิ', 0, 15], ['15–30 วิ', 15, 30], ['30–60 วิ', 30, 60], ['1–3 นาที', 60, 180], ['เกิน 3 นาที', 180, 1e9]].map(([b, lo, hi]) => {
    const it = rows.filter(r => +r.duration_s > 0 && +r.duration_s >= lo && +r.duration_s < hi); return {b, n: it.length, items: it, avg: it.length ? Math.round(it.reduce((a, r) => a + (+r.views || 0), 0) / it.length) : 0};
  });
  const mx = Math.max(1, ...B.map(x => x.avg));
  if (!B.some(x => x.n)) return '<div class="dim">ยังไม่มีข้อมูลความยาวคลิป (ได้จาก YouTube / TikTok)</div>';
  const pi = ST_DEEP_PICK.startsWith('len:') ? +ST_DEEP_PICK.slice(4) : -1;
  const pop = pi >= 0 && B[pi] && B[pi].n ? dpList(`${B[pi].b} · ${B[pi].n} คลิป · เรียงตามยอดวิว`, B[pi].items.slice().sort((a, b) => (+b.views || 0) - (+a.views || 0)).slice(0, 8)) : '';
  return `<div class="dim" style="margin-bottom:10px">ยอดวิวเฉลี่ยต่อคลิป แยกตามความยาวคลิป · กดแท่งเพื่อดูคลิป · PulseMetrics ยังไม่เก็บ "เวลาที่คนดูจริง" จึงใช้ยอดวิวแทน</div>
    <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;align-items:end">${B.map((x, i) => `<div style="text-align:center"><div style="font-weight:700;font-size:13px">${x.n ? fmt(x.avg) : '—'}</div><div style="height:120px;display:flex;align-items:flex-end;justify-content:center"><div ${x.n ? `data-dpl="${i}" data-dpcol="1"` : ''} style="width:70%;max-width:56px;height:${x.n ? Math.max(4, Math.round(120 * x.avg / mx)) : 0}px;border-radius:8px 8px 3px 3px;background:${x.avg === mx && x.n ? 'var(--ac)' : 'var(--ac-bd)'};${x.n ? 'cursor:pointer;' : ''}${pi === i ? 'outline:2px solid var(--tx);' : ''}" title="${E(x.b)}: เฉลี่ย ${fmt(x.avg)} วิว · ${x.n} คลิป · กดเพื่อดูคลิป"></div></div><b style="display:block;margin-top:6px;font-size:12.5px">${x.b}</b><div class="dim" style="font-size:11px">${x.n} คลิป</div></div>`).join('')}</div>${pop}`;
}
function stDeepCard(rows){
  return `<div class="card" id="st-deep" style="margin-top:14px">
    <h3>📊 กราฟสถิติเชิงลึก</h3>
    <div class="tabs" style="margin-top:8px">${ST_DEEP_TABS.map(([k, l]) => `<button type="button" class="tab-btn ${k === ST_DEEP ? 'on' : ''}" data-stdeep="${k}">${l}</button>`).join('')}</div>
    <div id="st-deep-body">${stDeepBody(rows)}</div>
  </div>`;
}
// bars grow in (Web Animations API); el = ms already played, so a re-render mid-animation resumes instead of restarting
function stDeepPlay(el = 0){
  const root = $('st-deep-body'); if (!root) return;
  const A = (e, kf, delay) => { const a = e.animate(kf, {duration:700, delay, fill:'backwards', easing:'cubic-bezier(.22,1,.36,1)'}); a.currentTime = el; };
  root.querySelectorAll('svg rect').forEach((r, i) => { r.style.transformBox = 'fill-box'; r.style.transformOrigin = '50% 100%'; A(r, [{transform:'scaleY(0)'}, {transform:'scaleY(1)'}], (i % 12) * 35); });
  root.querySelectorAll('[data-dpcol]').forEach((b, i) => { b.style.transformOrigin = '50% 100%'; A(b, [{transform:'scaleY(0)'}, {transform:'scaleY(1)'}], i * 80); });
  root.querySelectorAll('[data-dpbar]').forEach((b, i) => A(b, [{clipPath:'inset(0 100% 0 0)'}, {clipPath:'inset(0 0 0 0)'}], i * 70));
}
function wireStDeep(){
  const card = $('st-deep'); if (!card) return;
  const swap = (replay) => { $('st-deep-body').innerHTML = stDeepBody(stDeepRows()); wireStDeepBody(); if (replay) stDeepPlay(); };
  card.querySelectorAll('[data-stdeep]').forEach(b => b.onclick = () => {
    const same = ST_DEEP === b.dataset.stdeep; ST_DEEP = b.dataset.stdeep; ST_DEEP_PICK = '';
    card.querySelectorAll('[data-stdeep]').forEach(x => x.classList.toggle('on', x === b));
    swap(true);  // switching (or pressing the active chart again) replays the animation
  });
  const wireStDeepBody = () => {
    const body = $('st-deep-body');
    body.querySelectorAll('[data-dpw]').forEach(r => r.onclick = () => { ST_DEEP_PICK = ST_DEEP_PICK === r.dataset.dpw ? '' : r.dataset.dpw; swap(false); });
    body.querySelectorAll('[data-dpl]').forEach(r => r.onclick = () => { const k = 'len:' + r.dataset.dpl; ST_DEEP_PICK = ST_DEEP_PICK === k ? '' : k; swap(false); });
    body.querySelectorAll('[data-dpx]').forEach(r => r.onclick = () => { ST_DEEP_PICK = ''; swap(false); });
  };
  wireStDeepBody();
  if (!APP._deepIn) { APP._deepIn = true; APP._deepAt = Date.now(); }
  const el = Date.now() - APP._deepAt;
  if (el < 1500) stDeepPlay(el);
}
async function loadWebsiteSeo(force=false){
  const key = rangeQuery();
  if (!force && APP.web && APP.webKey === key) return;
  if (APP.loading.web) return;
  APP.loading.web = true;
  try {
    const r = await api('/api/website?' + key);
    if (r && r.ok) { APP.web = r; APP.webKey = key; }
  } finally {
    APP.loading.web = false;
    if (getCurTab() === 'stats' && prefs.stTab === 'website') renderPage();
  }
}

function openAeoCitationModal(){
  const brands = CM_BRANDS_DEF;
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <div>
        <b style="font-size:16px">🤖 บันทึกผลตรวจการปรากฏของแบรนด์ใน AI Search (AEO)</b>
        <div class="dim" style="font-size:12px">ติดตามว่า ChatGPT, Perplexity, Google AI Overviews หรือ Copilot อ้างอิงแบรนด์/หน้าสินค้าของคุณหรือไม่</div>
      </div>
      <button type="button" class="ghost" id="aeo-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
    </div>
    <div style="display:grid;gap:8px">
      <div class="grid g2" style="gap:8px">
        <div><label class="dim">AI Search Engine</label><select id="aeo-eng">${['ChatGPT','Perplexity','Google AI Overviews','Copilot','Claude'].map(x => `<option value="${x}">${x}</option>`).join('')}</select></div>
        <div><label class="dim">แบรนด์ที่ทดสอบ</label><select id="aeo-br"><option value="">ทั้งหมด / N2NSP</option>${brands.map(b => `<option value="${E(b)}">${E(b)}</option>`).join('')}</select></div>
      </div>
      <div><label class="dim">คำถาม / Prompt ที่ทดสอบ</label><input id="aeo-q" placeholder="เช่น เครื่องสแกนเอกสารความเร็วสูง ยี่ห้อไหนดีสำหรับองค์กรในไทย"></div>
      <div class="grid g2" style="gap:8px">
        <div><label class="dim">URL ที่ถูก AI อ้างอิง (ถ้ามี)</label><input id="aeo-url" placeholder="https://n2nsp.co.th/products/avision-ad345g"></div>
        <div><label class="dim">ผลการปรากฏของแบรนด์</label><select id="aeo-men"><option value="1">✓ แบรนด์ถูกกล่าวถึง / อ้างอิงแล้ว</option><option value="0">✗ ยังไม่ถูกกล่าวถึง (ต้องปรับ AEO)</option></select></div>
      </div>
      <div><label class="dim">หมายเหตุ / แนวทางปรับปรุง</label><input id="aeo-nt" placeholder="เช่น ควรเพิ่มตารางเทียบสเปกและ FAQ Schema บนหน้าสินค้า"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
        <button type="button" class="ghost" id="aeo-can">ยกเลิก</button>
        <button type="button" id="aeo-save">${svg('save')} บันทึกผลตรวจ AEO</button>
      </div>
    </div>`);
  $('aeo-cls').onclick = $('aeo-can').onclick = closeModal;
  $('aeo-save').onclick = async () => {
    const query_text = ($('aeo-q').value || '').trim();
    if (!query_text) return toast('กรุณากรอกคำถามที่ทดสอบครับ', 'warn');
    const r = await api('/api/website/aeo-citation', {method:'POST', body:{
      ai_engine: $('aeo-eng').value,
      brand: $('aeo-br').value,
      query_text,
      cited_url: ($('aeo-url').value || '').trim(),
      mentioned: $('aeo-men').value === '1',
      notes: ($('aeo-nt').value || '').trim(),
    }});
    if (r && r.ok) { closeModal(); toast('บันทึกผลตรวจ AEO เรียบร้อย ✓', 'ok'); loadWebsiteSeo(true); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
}

function openTrackingSnippetModal(){
  const origin = baseUrl();
  const snippet = `<!-- PulseMetrics + GA4 Verified Conversion Events (CTA · LINE · Email · Phone · Form) -->
<script src="${origin}/static/tracker.js" defer></script>
<script>
document.addEventListener('click', function(e){
  var a = e.target.closest('a,button'); if (!a) return;
  var href = (a.getAttribute('href') || '').toLowerCase();
  var ev = href.includes('line.me') || href.includes('lin.ee') ? 'line_click'
         : href.startsWith('mailto:') ? 'email_click'
         : href.startsWith('tel:') ? 'phone_click'
         : a.hasAttribute('data-pm-cta') ? 'cta_click' : '';
  if (ev && window.fetch) fetch('${origin}/api/track', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({event_type:ev, landing_page:location.pathname, referrer:document.referrer})});
});
</script>`;
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <div><b style="font-size:15.5px">📋 โค้ดติดตั้ง Event Tracking (CTA · LINE · Email · โทรศัพท์ · แบบฟอร์ม)</b><div class="dim" style="font-size:12px">วางก่อนปิด &lt;/body&gt; บนหน้าเว็บไซต์เพื่อวัด Conversion จริงส่งเข้า PulseMetrics</div></div>
      <button type="button" class="ghost" id="tsn-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
    </div>
    <textarea id="tsn-code" rows="10" readonly style="font-family:Consolas,monospace;font-size:11.5px">${E(snippet)}</textarea>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
      <button type="button" id="tsn-cp">${svg('copy')} คัดลอกโค้ด</button>
    </div>`);
  $('tsn-cls').onclick = closeModal;
  $('tsn-cp').onclick = async () => { await copyTextSafe(snippet); toast('คัดลอกโค้ด Tracking Snippet แล้ว ✓', 'ok'); };
}

function renderWebsiteSeoPane(){
  const w = APP.web;
  if (!w) return '<div class="card" id="web-seo-wrap"><div class="dim" style="padding:14px">กำลังโหลดข้อมูล Website, SEO &amp; AEO…</div></div>';
  const cur = w.current || {};
  const conn = w.connection || {};
  const pages = w.pages || [];
  const kws = w.keywords || [];
  const chs = w.channels || [];
  const aeo = w.aeo || {};
  const cits = aeo.citations || [];
  const evs = w.conversion_events || [];

  return `<div id="web-seo-wrap">
    <div class="card" id="web-overview-card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0">🌐 Data Sources, Traffic &amp; AEO / AI Referrals (GA4 · GSC · AI Search)</h3>
          <div class="dim" style="font-size:12px;margin-top:2px">วิเคราะห์แหล่ง Traffic, Landing Page vs Product Page และโอกาสพัฒนาด้าน SEO &amp; AEO (Answer Engine Optimization)</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <span class="chip ${conn.ga4_connected?'ok':'warn'}">${conn.ga4_connected?'● GA4 เชื่อมแล้ว':'○ รอเชื่อม GA4'}</span>
          <span class="chip ${conn.gsc_connected?'ok':'warn'}">${conn.gsc_connected?'● GSC เชื่อมแล้ว':'○ รอเชื่อม GSC'}</span>
          <button type="button" class="ghost" id="web-cfg-ga" style="padding:4px 10px;font-size:12px">⚙️ ตั้งค่า GA4/GSC</button>
          <button type="button" id="web-add-aeo" style="padding:5px 11px;font-size:12px">+ บันทึกผลตรวจ AEO</button>
        </div>
      </div>

      <div class="grid g4" style="gap:9px;margin-top:10px">
        <div class="an-fbox"><div class="dim" style="font-size:11.5px">ผู้เข้าชมเว็บ (GA4)</div><b style="font-size:20px">${fmt(cur.visitors)} คน</b><div class="dim" style="font-size:11px">Sessions ${fmt(cur.sessions)} · Bounce ${cur.bounce_rate||0}%</div></div>
        <div class="an-fbox"><div class="dim" style="font-size:11.5px">Search Impressions (GSC)</div><b style="font-size:20px">${fmt(cur.gsc_impressions)}</b><div class="dim" style="font-size:11px">Clicks ${fmt(cur.gsc_clicks)} · CTR ${cur.gsc_ctr||0}%</div></div>
        <div class="an-fbox" style="border-color:rgba(241,144,38,.45)"><div class="dim" style="font-size:11.5px">AI Referrals (AEO)</div><b style="font-size:20px;color:#fdba74">${fmt(aeo.ai_referrals_total||0)} ครั้ง</b><div class="dim" style="font-size:11px">ChatGPT · Perplexity · AI Overviews</div></div>
        <div class="an-fbox" style="border-color:rgba(34,197,94,.42)"><div class="dim" style="font-size:11.5px">AEO Readiness Score</div><b style="font-size:20px;color:var(--ok)">${aeo.readiness_score||0} / 100</b><div class="dim" style="font-size:11px">FAQ กลาง ${aeo.kb_faq_count||0} · ตรวจ Citation ${cits.length} ครั้ง</div></div>
      </div>

      <div class="grid g21" style="gap:12px;margin-top:12px">
        <div style="min-width:0">
          <b style="font-size:13px">ประสิทธิภาพ Landing Page &amp; Product Page</b>
          <div style="overflow-x:auto;margin-top:6px"><table>
            <thead><tr><th>หน้าเว็บ</th><th>ประเภท</th><th>Views</th><th>Bounce</th><th>CTA</th><th>คำแนะนำปรับปรุง</th></tr></thead>
            <tbody>${pages.slice(0,8).map(p => `<tr>
              <td style="max-width:170px"><b class="ell" style="display:block;max-width:165px" title="${E(p.title||p.path)}">${E(p.path)}</b></td>
              <td><span class="chip ${p.page_type==='Product Page'?'orng':p.page_type==='Landing Page'?'ac':''}">${E(p.page_type)}</span></td>
              <td>${fmt(p.pageviews)}</td>
              <td>${p.bounce_rate||0}%</td>
              <td><b>${fmt(p.cta_clicks)}</b></td>
              <td class="dim" style="font-size:11px">${E(p.seo_tip||'')}</td>
            </tr>`).join('') || '<tr><td colspan="6" class="dim">ยังไม่มีข้อมูลหน้าเว็บ — เชื่อม GA4/GSC เพื่อดึงข้อมูล Landing &amp; Product Page จริง</td></tr>'}</tbody>
          </table></div>
        </div>
        <div style="min-width:0">
          <b style="font-size:13px">แหล่งที่มา Traffic &amp; AI Search Referrals</b>
          <div style="overflow-x:auto;margin-top:6px"><table>
            <thead><tr><th>แหล่งที่มา</th><th>หมวด</th><th>Users</th><th>สัดส่วน</th><th>Leads</th></tr></thead>
            <tbody>${chs.slice(0,8).map(ch => `<tr>
              <td><b>${E(ch.channel)}</b></td>
              <td><span class="chip ${ch.is_ai_referral?'orng':'ac'}">${ch.is_ai_referral?'AI Referral':'Traffic'}</span></td>
              <td>${fmt(ch.users)}</td>
              <td>${ch.share_pct||0}%</td>
              <td><b>${fmt(ch.leads)}</b></td>
            </tr>`).join('') || '<tr><td colspan="5" class="dim">ยังไม่มีข้อมูลแหล่ง Traffic — เชื่อม GA4 เพื่อแยก Organic / Social / AI Referrals</td></tr>'}</tbody>
          </table></div>
        </div>
      </div>
    </div>

    <div class="card" id="web-seo-card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0">🔎 SEO &amp; AEO Opportunity — Keyword Ranking, Impressions, Clicks, CTR &amp; หน้าที่ควรปรับปรุง</h3>
          <div class="dim" style="font-size:12px;margin-top:2px">ชี้เป้าคีย์เวิร์ด Quick-Win (อันดับ #4–#20 · CTR ต่ำ) และติดตามการอ้างอิงแบรนด์ใน AI Search</div>
        </div>
        <span class="chip warn">Quick-Win &amp; AEO Tracker</span>
      </div>
      <div style="overflow-x:auto;margin-top:8px"><table>
        <thead><tr><th>คีย์เวิร์ด (GSC)</th><th>หน้าเป้าหมาย</th><th>อันดับ</th><th>Impressions</th><th>Clicks</th><th>CTR</th><th>โอกาสปรับปรุง (SEO / AEO)</th></tr></thead>
        <tbody>${kws.slice(0,12).map(k => `<tr>
          <td><b>${E(k.keyword)}</b> ${k.is_aeo_query?'<span class="chip orng">AEO</span>':''}</td>
          <td class="dim">${E(k.landing_page||'/')}</td>
          <td><b>#${k.avg_position||'-'}</b></td>
          <td>${fmt(k.impressions)}</td>
          <td>${fmt(k.clicks)}</td>
          <td>${k.ctr||0}%</td>
          <td><span class="chip ${k.is_quick_win?'warn':'ok'}">${E(k.opportunity_tip||'')}</span></td>
        </tr>`).join('') || '<tr><td colspan="7" class="dim">ยังไม่มีข้อมูลคีย์เวิร์ด GSC — กด “⚙️ ตั้งค่า GA4/GSC” ด้านบนเพื่อเชื่อมต่อ Search Console จริง</td></tr>'}</tbody>
      </table></div>

      <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
          <b style="font-size:13px">🤖 บันทึกการปรากฏของแบรนด์ในคำตอบ AI Search (AEO Citations · ${cits.length} รายการ${aeo.citation_rate_pct!==null&&aeo.citation_rate_pct!==undefined?` · อัตราถูกอ้างอิง ${aeo.citation_rate_pct}%`:''})</b>
        </div>
        <div style="display:grid;gap:6px">
          ${cits.map(ct => `<div class="row" style="background:var(--surf2);padding:7px 10px;border-radius:9px;border:1px solid var(--bd)">
            <span class="chip orng">${E(ct.ai_engine)}</span>
            ${ct.brand?`<span class="chip">${E(ct.brand)}</span>`:''}
            <span class="t"><b>${E(ct.query_text)}</b><div class="dim" style="font-size:11px">${ct.cited_url?`URL: ${E(ct.cited_url)} · `:''}${E(ct.notes||'')} (${E(ct.checked_at||'')})</div></span>
            <span class="chip ${ct.mentioned?'ok':'bad'}">${ct.mentioned?'✓ ถูกอ้างอิง':'✗ ยังไม่พบแบรนด์'}</span>
            <button type="button" class="ghost" data-aeodel="${ct.id}" style="padding:2px 7px;font-size:11px;color:var(--bad)">ลบ</button>
          </div>`).join('') || '<div class="dim" style="font-size:12px">ยังไม่มีบันทึกผลตรวจ AI Search — กดปุ่ม “+ บันทึกผลตรวจ AEO” ด้านบนเพื่อเริ่มติดตาม ChatGPT / Perplexity / Google AI Overviews</div>'}
        </div>
      </div>
    </div>

    <div class="card" id="web-conv-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0">✅ Conversion &amp; Event Tracking — ตรวจสอบครบ 7 จุด Conversion จริง</h3>
          <div class="dim" style="font-size:12px;margin-top:2px">ติดตามคลิก CTA · LINE · Email · โทรศัพท์ · แบบฟอร์ม · Inquiry · Qualified Lead ด้วย Event ที่ตรวจสอบแล้ว</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="ghost" id="web-test-ev" style="padding:4px 10px;font-size:12px">⚡ ทดสอบยิง Event จริง</button>
          <button type="button" class="ghost" id="web-snip-btn" style="padding:4px 10px;font-size:12px">📋 โค้ดติดเว็บ (GA4 + Tracker)</button>
        </div>
      </div>
      <div class="web-evgrid">
        ${evs.map(ev => `<div class="web-evbox ${ev.verified?'ok':''}">
          <span class="dim" style="font-size:11px">${E(ev.label)}</span>
          <b style="font-size:18px;color:${ev.verified?'var(--ok)':'var(--tx)'}">${fmt(ev.count)}</b>
          <span class="chip ${ev.verified?'ok':'warn'}">${ev.verified?'✓ Verified':'○ รอ Event'}</span>
          <span class="dim" style="font-size:10px">${E(ev.source)}</span>
        </div>`).join('')}
      </div>
    </div>
  </div>`;
}

function wireWebsiteSeo(){
  if (!APP.web || APP.webKey !== rangeQuery()) loadWebsiteSeo(false);
  if ($('web-cfg-ga')) $('web-cfg-ga').onclick = openGaSettingsModal;
  if ($('web-add-aeo')) $('web-add-aeo').onclick = openAeoCitationModal;
  if ($('web-snip-btn')) $('web-snip-btn').onclick = openTrackingSnippetModal;
  if ($('web-test-ev')) $('web-test-ev').onclick = async () => {
    for (const et of ['cta_click', 'line_click', 'email_click', 'phone_click', 'form_submit']) {
      await api('/api/website/test-event', {method:'POST', body:{event_type:et}});
    }
    toast('ทดสอบยิงและยืนยัน Event Tracking ครบทั้ง 5 จุดบนเว็บเรียบร้อย ✓', 'ok');
    loadWebsiteSeo(true);
  };
  $('page').querySelectorAll('[data-aeodel]').forEach(b => b.onclick = async () => {
    const r = await api('/api/website/aeo-citation', {method:'POST', body:{action:'delete', id:+b.dataset.aeodel}});
    if (r && r.ok) { toast('ลบบันทึก AEO แล้ว', 'ok'); loadWebsiteSeo(true); }
  });
}

R.stats = function(){
  const d = APP.dash || {}, cur = d.current || {}, rng = d.range || {};
  const serCur = (d.series && d.series.current) || [], serPrv = (d.series && d.series.previous) || [];
  const allPosts = APP.posts.length ? APP.posts : (d.top_posts || []);
  const pf = prefs.stPf || '';
  const stBr = prefs.stBrand || '';
  const ST_BRANDS = ['Avision','CZUR','ABBYY','Microtek','Contex','SOL 3D'];
  const postMatchesBrand = (p, br) => {
    if (!br) return true;
    const bl = br.toLowerCase();
    return String(p.brand||'').toLowerCase() === bl || `${p.brand||''} ${p.campaign||''} ${p.title||''}`.toLowerCase().includes(bl);
  };
  const rowsByPlat = pf ? allPosts.filter(p => (p.platform||'').toLowerCase() === pf) : allPosts;
  const rows = stBr ? rowsByPlat.filter(p => postMatchesBrand(p, stBr)) : rowsByPlat;
  const stByBrand = {};
  ST_BRANDS.forEach(b => { stByBrand[b] = rowsByPlat.filter(p => postMatchesBrand(p, b)).length; });

  const tab = ['overview','formats','website','report','clips','export'].includes(prefs.stTab) ? prefs.stTab : 'overview';
  const cp = (d && d.content_performance) || {};
  const cpDefs = cp.metric_definitions || [];
  const FMT_OPTS = [
    ['reels','Reels / คลิปสั้น'], ['video','Video / วิดีโอยาว'], ['single_image','Single Image'],
    ['album','Album'], ['carousel','Carousel'], ['link_post','Link Post'],
  ];
  const FMT_ICON = {reels:'🎬', video:'🎥', single_image:'🖼️', album:'📚', carousel:'🗂️', link_post:'🔗'};
  const cmpMode = (prefs.rangeCompare === 'custom') ? 'custom' : (rng.compare || prefs.rangeCompare || 'mom');
  const dlt = d.deltas || {};
  const prvObj = d.previous || {};

  // Scope Content Performance (6 formats + FB Engagement) live to active platform (pf) and brand (stBr)
  const computeLocalCp = (srcRows) => {
    let scoped = srcRows;
    let rangeFiltered = false;
    if (rng.start && rng.end) {
      const s1 = String(rng.start).slice(0, 10), s2 = String(rng.end).slice(0, 10);
      const sub = srcRows.filter(r => {
        const pd = String(r.published_at || '').slice(0, 10);
        return pd >= s1 && pd <= s2;
      });
      if (sub.length) { scoped = sub; rangeFiltered = true; }
    }
    const bks = {};
    FMT_OPTS.forEach(([k, label]) => {
      bks[k] = {key:k, label, posts:0, views:0, reach:0, likes:0, comments:0, shares:0, engagements:0, fb_posts:0, fb_engagements:0, web_clicks:0, leads:0, _vs:[]};
    });
    const fbTot = {posts:0, views:0, reach:0, likes:0, comments:0, shares:0, engagements:0, er_pct:0};
    scoped.forEach(r => {
      const fk = bks[r.content_format] ? r.content_format : 'video';
      const b = bks[fk];
      const v = Number(r.views||0), rc = Number(r.reach||0), lk = Number(r.likes||0), cm = Number(r.comments_count||0), sh = Number(r.shares||0);
      const eng = lk + cm + sh;
      b.posts += 1; b.views += v; b.reach += rc; b.likes += lk; b.comments += cm; b.shares += sh; b.engagements += eng;
      b.web_clicks += Number(r.web_clicks||0); b.leads += Number(r.effective_leads||r.leads_count||0);
      if (v || rc) b._vs.push(v || rc);
      if (String(r.platform||'').toLowerCase() === 'facebook') {
        b.fb_posts += 1; b.fb_engagements += eng;
        fbTot.posts += 1; fbTot.views += v; fbTot.reach += rc; fbTot.likes += lk; fbTot.comments += cm; fbTot.shares += sh; fbTot.engagements += eng;
      }
    });
    const formats = FMT_OPTS.map(([k]) => {
      const b = bks[k];
      const denom = b.reach > 0 ? b.reach : b.views;
      return {
        ...b,
        normal_views: b._vs.length ? medianOf(b._vs) : 0,
        er_reach_pct: denom > 0 ? Math.round((10000 * b.engagements) / denom) / 100 : 0,
        ctr_pct: denom > 0 ? Math.round((10000 * b.web_clicks) / denom) / 100 : 0,
      };
    });
    const fbDenom = fbTot.reach > 0 ? fbTot.reach : fbTot.views;
    fbTot.er_pct = fbDenom > 0 ? Math.round((10000 * fbTot.engagements) / fbDenom) / 100 : 0;
    return {total_posts: scoped.length, range_filtered: rangeFiltered, formats, facebook_engagement: fbTot};
  };
  const effCp = (pf || stBr) ? computeLocalCp(rows) : cp;
  const cpFmts = effCp.formats || [];
  const cpFb = effCp.facebook_engagement || {};

  // Scope Date-Compare period views & delta to the selected platform / brand
  const sumPostsInRange = (srcRows, a, b) => {
    if (!a || !b) return 0;
    const s1 = String(a).slice(0, 10), s2 = String(b).slice(0, 10);
    return srcRows.reduce((acc, r) => {
      const pd = String(r.published_at || '').slice(0, 10);
      return (pd >= s1 && pd <= s2) ? acc + Number(r.views || 0) : acc;
    }, 0);
  };
  const dmViewsFor = (obj, p) => {
    if (!obj) return 0;
    if (p === 'facebook') return Number(obj.fb_views || 0);
    if (p === 'youtube') return Number(obj.yt_views || 0);
    if (p === 'instagram') return Number(obj.ig_views || 0);
    if (p === 'tiktok') return Number(obj.tt_views || 0);
    return Number(obj.fb_views || 0) + Number(obj.yt_views || 0) + Number(obj.ig_views || 0) + Number(obj.tt_views || 0);
  };
  let totViewsCur = stBr ? sumPostsInRange(rows, rng.start, rng.end) : dmViewsFor(cur, pf);
  let totViewsPrv = stBr ? sumPostsInRange(rows, rng.prev_start, rng.prev_end) : dmViewsFor(prvObj, pf);
  if (!stBr && pf && totViewsCur === 0 && rows.length) {
    totViewsCur = sumPostsInRange(rows, rng.start, rng.end);
    totViewsPrv = sumPostsInRange(rows, rng.prev_start, rng.prev_end);
  }
  const totViewsDelta = totViewsPrv > 0 ? Math.round(((totViewsCur - totViewsPrv) / totViewsPrv) * 1000) / 10 : (totViewsCur > 0 ? 100 : 0);
  const activeScopeLbl = [pf ? (PLAT_NAME[pf] || pf) : '', stBr].filter(Boolean).join(' · ');

  const renderDateCompareCard = () => `
  <div class="card" id="an-date-cmp" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <h3 style="margin:0">${svg('calendar')} เปรียบเทียบช่วงเวลา (Date Comparison)${activeScopeLbl ? ` · ${E(activeScopeLbl)}` : ''}</h3>
      <div class="an-cmp-bar">
        <button type="button" class="an-cmp-btn ${cmpMode==='wow'?'on':''}" data-ancmp="wow">WoW (สัปดาห์)</button>
        <button type="button" class="an-cmp-btn ${cmpMode==='mom'?'on':''}" data-ancmp="mom">MoM (เดือน)</button>
        <button type="button" class="an-cmp-btn ${cmpMode==='yoy'?'on':''}" data-ancmp="yoy">YoY (ปี)</button>
        <button type="button" class="an-cmp-btn ${cmpMode==='custom'?'on':''}" data-ancmp="custom">Custom 2 ช่วงอิสระ</button>
      </div>
    </div>
    ${cmpMode === 'custom' ? `
    <div class="an-dtgrid">
      <div class="an-dtgrp">
        <label>ช่วงเวลาหลัก (Period A)</label>
        <div class="an-dtpair"><input type="date" id="an-s1" value="${E(prefs.rangeStart || rng.start || '')}"><span class="dim">ถึง</span><input type="date" id="an-e1" value="${E(prefs.rangeEnd || rng.end || '')}"></div>
      </div>
      <b style="color:var(--ac-ink);padding-bottom:6px;text-align:center">VS</b>
      <div class="an-dtgrp">
        <label>ช่วงเปรียบเทียบอิสระ (Period B)</label>
        <div class="an-dtpair"><input type="date" id="an-c1" value="${E(prefs.rangeCmpStart || rng.prev_start || '')}"><span class="dim">ถึง</span><input type="date" id="an-c2" value="${E(prefs.rangeCmpEnd || rng.prev_end || '')}"></div>
      </div>
      <button type="button" id="an-apply-cmp" style="height:34px;padding:0 14px;font-size:12.5px">เปรียบเทียบเลย</button>
    </div>` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:9px;font-size:12px">
      <span class="dim">ช่วงหลัก: <b>${E(rng.start||'—')} – ${E(rng.end||'—')}</b></span>
      <span class="dim">VS ช่วงเทียบ: <b>${E(rng.prev_start||'—')} – ${E(rng.prev_end||'—')}</b> (${E(rng.compare_label||'')})</span>
      <span style="flex:1"></span>
      <span class="chip ${totViewsDelta>=0?'ok':'bad'}" id="an-cmp-views">วิว${activeScopeLbl ? ` ${E(activeScopeLbl)} ` : 'รวม'}ช่วงนี้ ${fmt(totViewsCur)} (${totViewsDelta>=0?'+':''}${totViewsDelta}%)</span>
      ${(!pf || pf === 'facebook') ? `<span class="chip ac">FB Engagement ${fmt(stBr ? (cpFb.engagements||0) : (cur.fb_engagements || cpFb.engagements || 0))} (${Number(dlt.fb_engagements||0)>=0?'+':''}${dlt.fb_engagements||0}%)</span>` : ''}
      <span class="chip ${Number(dlt.visitors||0)>=0?'ok':'bad'}">เว็บ GA4 ${fmt(cur.visitors)} (${Number(dlt.visitors||0)>=0?'+':''}${dlt.visitors||0}%)</span>
    </div>
  </div>`;

  const renderContentPerfSection = (showFull=true) => `
  <div class="card" id="an-formats-card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <div>
        <h3 style="margin:0">🎬 Content Performance — แยก 6 รูปแบบคอนเทนต์${activeScopeLbl ? ` (${E(activeScopeLbl)})` : ' &amp; Facebook Engagement'}</h3>
        <div class="dim" style="font-size:12px;margin-top:2px">วิเคราะห์ครบ Single Image, Album, Carousel, Reels, Video และ Link Post (${fmt(effCp.total_posts !== undefined ? effCp.total_posts : rows.length)} โพสต์${effCp.range_filtered ? ' ในช่วงที่เลือก' : ' ทั้งหมด'})</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <span class="chip purp">Facebook Engagement: ${fmt(cpFb.engagements||0)} (ER ${cpFb.er_pct||0}%)</span>
        ${!showFull ? `<button type="button" class="ghost" data-stgo="formats" style="padding:4px 10px;font-size:12px">ดูละเอียด &amp; สูตรคำนวณ →</button>` : ''}
      </div>
    </div>
    <div class="an-fgrid">
      ${cpFmts.map(f => `<div class="an-fbox">
        <div class="an-fbox-hd">
          <span>${FMT_ICON[f.key]||'📄'} ${E(f.label)}</span>
          <span class="chip ${f.key==='link_post'?'warn':f.er_reach_pct>=4?'ok':'ac'}">${f.key==='link_post' ? `CTR ${f.ctr_pct}%` : `ER ${f.er_reach_pct}%`}</span>
        </div>
        <div class="an-fbox-val">${fmt(f.views || f.reach)} <span class="dim" style="font-size:12px;font-weight:600">${f.views ? 'วิว' : 'Reach'}</span></div>
        <div class="an-fbox-sub">
          <b>${fmt(f.posts)} โพสต์</b> · วิวปกติ ${fmt(f.normal_views)}<br>
          FB Eng: <b>${fmt(f.fb_engagements)}</b> · รวม Eng: ${fmt(f.engagements)}${f.web_clicks ? ` · คลิกเว็บ ${fmt(f.web_clicks)}` : ''}
        </div>
      </div>`).join('') || '<div class="dim">กำลังโหลดข้อมูลรูปแบบคอนเทนต์…</div>'}
    </div>
    ${showFull ? `
    <div class="card" style="margin-top:12px;background:var(--surf2)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <b>📘 สรุป Facebook Engagement (แยกองค์ประกอบ)</b>
        <span class="chip ac">${fmt(cpFb.posts||0)} โพสต์บน Facebook · ER ${cpFb.er_pct||0}%</span>
      </div>
      <div class="grid g4" style="gap:8px">
        <div class="an-fbox"><div class="dim" style="font-size:11px">ถูกใจ / Reactions</div><b style="font-size:17px">${fmt(cpFb.likes||0)}</b></div>
        <div class="an-fbox"><div class="dim" style="font-size:11px">คอมเมนต์ (Comments)</div><b style="font-size:17px">${fmt(cpFb.comments||0)}</b></div>
        <div class="an-fbox"><div class="dim" style="font-size:11px">แชร์ (Shares)</div><b style="font-size:17px">${fmt(cpFb.shares||0)}</b></div>
        <div class="an-fbox"><div class="dim" style="font-size:11px">Facebook Engagement รวม</div><b style="font-size:17px;color:var(--ac-ink)">${fmt(cpFb.engagements||0)}</b></div>
      </div>
    </div>
    <div class="an-formula" id="an-formulas" style="margin-top:12px">
      <b>📐 นิยาม Metric และสูตรคำนวณ (Metric Definitions &amp; Formulas)</b>
      <div style="margin-top:6px;display:grid;gap:4px">
        ${cpDefs.map(df => `<div>• <b>${E(df.metric)}:</b> <code>${E(df.formula)}</code> <span class="dim">— ${E(df.note)}</span></div>`).join('')}
      </div>
    </div>` : ''}
  </div>`;
  const medViews = Math.max(1, medianOf(rows.map(r => r.views)));
  const totalV = rows.reduce((a,b) => a + Number(b.views||0), 0);
  const totalL = rows.reduce((a,b) => a + Number(b.effective_leads||b.leads_count||0), 0);
  const top5 = [...rows].sort((a,b) => Number(b.views||0) - Number(a.views||0)).slice(0, 5);
  const weakRows = rows.filter(r => Number(r.views||0) < medViews * 0.75).slice(0, 10);
  const abList = lsGet('ab_tests', []);

  // Category / Series aggregation for What-If Pivot
  const byCat = {};
  rows.forEach(r => {
    const c = (r.category || 'ทั่วไป').trim() || 'ทั่วไป';
    (byCat[c] = byCat[c] || []).push(Number(r.views||0));
  });
  const catStats = Object.entries(byCat).map(([name, vs]) => ({name, n:vs.length, med:medianOf(vs), sum:vs.reduce((a,b)=>a+b,0)})).sort((a,b)=>b.med-a.med);
  const bestCat = catStats[0] || {name:'แนวหลัก', med:medViews};
  const simLift = Math.round((bestCat.med - medViews) * (PV_SHIFT / 100));

  // Weekday breakdown for Timing tab
  const WD = ['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];
  const byWd = Array.from({length:7}, (_,i) => ({wd:WD[i], vs:[]}));
  rows.forEach(r => {
    const dt = r.published_at ? new Date(String(r.published_at).slice(0,10)+'T12:00:00') : null;
    if (dt && !isNaN(dt)) byWd[dt.getDay()].vs.push(Number(r.views||0));
  });
  const wdStats = byWd.map(x => ({wd:x.wd, n:x.vs.length, med:medianOf(x.vs)}));
  const maxWd = Math.max(1, ...wdStats.map(x => x.med));

  stLoad();
  const qLow = ST_Q.trim().toLowerCase();
  const stFmtF = (window.PM_ST_FMT || '');
  const filtered = rows.filter(r => (!qLow || String(r.title||'').toLowerCase().includes(qLow) || String(r.category||'').toLowerCase().includes(qLow) || String(r.brand||'').toLowerCase().includes(qLow) || String(r.campaign||'').toLowerCase().includes(qLow))
      && (!stFmtF || String(r.content_format || 'video').toLowerCase() === stFmtF))
    .sort((a,b) => ST_SORT==='leads' ? (b.effective_leads||b.leads_count||0)-(a.effective_leads||a.leads_count||0)
      : ST_SORT==='rev' ? (b.revenue_thb||0)-(a.revenue_thb||0)
      : ST_SORT==='date' ? String(b.published_at||'').localeCompare(String(a.published_at||''))
      : Number(b.views||0)-Number(a.views||0));

  const stByPlat = {};
  allPosts.forEach(p => { const k = (p.platform||'').toLowerCase(); stByPlat[k] = (stByPlat[k]||0) + 1; });
  const stCurPl = PLAT_LIST.find(x => x.k === pf);
  const stPlatLbl = stCurPl ? stCurPl.name : 'ทุกช่อง';
  const stPlatCnt = stCurPl ? (stByPlat[stCurPl.k] || 0) : allPosts.length;
  const stRanges = [['day','7 วัน'],['month','30 วัน'],['year','1 ปี']];
  const stCurRng = stRanges.find(x => x[0] === prefs.rangePreset) || stRanges[1];

  return `
  <div class="card" id="st-bar" style="position:relative;z-index:55;overflow:visible;margin-bottom:14px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <div class="pm-dd">
        <button type="button" class="pm-dd-btn ${ST_DD==='plat'?'open':''} ${pf?'has-f':''}" data-stdd="plat"><span class="pm-dd-lbl">${pf ? plogo(pf,15) : ''}${E(stPlatLbl)}${pf ? ` (${stPlatCnt})` : ''}</span>${ST_IC_CHEV}</button>
        ${ST_DD==='plat' ? `<div class="pm-dd-menu">
          <button type="button" class="pm-dd-it ${!pf?'on':''}" data-stpf="">${svg('globe')} ทุกช่อง <span class="bd">${allPosts.length}</span></button>
          <div class="pm-dd-sep"></div>
          ${PLAT_LIST.map(pl=>`<button type="button" class="pm-dd-it ${pf===pl.k?'on':''}" data-stpf="${pl.k}">${plogo(pl.k,15)} ${pl.name} <span class="bd">${stByPlat[pl.k]||0}</span></button>`).join('')}
        </div>` : ''}
      </div>
      <div class="pm-dd">
        <button type="button" class="pm-dd-btn ${ST_DD==='brand'?'open':''} ${stBr?'has-f':''}" data-stdd="brand" id="st-brand-btn"><span class="pm-dd-lbl">🏷 ${stBr ? E(stBr) : 'ทุกแบรนด์ (6 แบรนด์ N2NSP)'}${stBr ? ` (${stByBrand[stBr]||0})` : ''}</span>${ST_IC_CHEV}</button>
        ${ST_DD==='brand' ? `<div class="pm-dd-menu" style="min-width:210px">
          <button type="button" class="pm-dd-it ${!stBr?'on':''}" data-stbr="">🏷 ทุกแบรนด์ <span class="bd">${rowsByPlat.length}</span></button>
          <div class="pm-dd-sep"></div>
          ${ST_BRANDS.map(br=>`<button type="button" class="pm-dd-it ${stBr===br?'on':''}" data-stbr="${E(br)}">${E(br)} <span class="bd">${stByBrand[br]||0}</span></button>`).join('')}
        </div>` : ''}
      </div>
      ${tab === 'overview' ? `<div class="pm-dd">
        <button type="button" class="pm-dd-btn sm ${ST_DD==='range'?'open':''}" data-stdd="range"><span class="pm-dd-lbl">${E(stCurRng[1])}</span>${ST_IC_CHEV}</button>
        ${ST_DD==='range' ? `<div class="pm-dd-menu" style="min-width:160px">
          ${stRanges.map(([k,lb])=>`<button type="button" class="pm-dd-it ${prefs.rangePreset===k?'on':''}" data-strng="${k}">${svg('calendar')} ${E(lb)}</button>`).join('')}
        </div>` : ''}
      </div>` : ''}
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      ${hasPerm('exports') ? `<button type="button" class="ghost" data-stgo="${tab === 'export' ? 'overview' : 'export'}" style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;padding:6px 12px;font-size:12px;border-color:${tab === 'export' ? '#22c55e' : 'rgba(34,197,94,.42)'};background:${tab === 'export' ? 'rgba(34,197,94,.18)' : ''};color:var(--ok);font-weight:${tab === 'export' ? '700' : '600'}" title="${tab === 'export' ? 'กำลังอยู่ในหน้ารายงาน & ส่งออก — คลิกเพื่อกลับหน้าภาพรวม' : 'เปิดหน้ารายงานรายเดือน & ส่งออกไฟล์'}">${svg('download')} รายงาน &amp; ส่งออก (Export)${tab === 'export' ? ' ✓' : ''}</button>` : ''}
      ${pf ? platOpenLink(pf, `เปิดช่อง ${stPlatLbl}`, 'padding:6px 11px;font-size:12px') : ''}
      <button type="button" class="ghost" id="st-sync" style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;padding:6px 12px;font-size:12px">${svg('refresh')} ซิงก์ทุกช่อง</button>
    </div>
  </div>

  ${tab === 'export' ? (window.PM_RENDERERS && window.PM_RENDERERS.reports ? window.PM_RENDERERS.reports() : '<div class="card">กำลังโหลดหน้าส่งออกข้อมูล…</div>') :
  tab === 'formats' ? `${renderDateCompareCard()}${renderContentPerfSection(true)}` :
  tab === 'website' ? renderWebsiteSeoPane() :
  tab === 'overview' ? `
  ${renderDateCompareCard()}
  <div class="grid g4" style="margin-bottom:14px">
    <div class="card kpi"><div class="dim">ยอดการมองเห็นรวม${activeScopeLbl?` (${E(activeScopeLbl)})`:''}</div><div class="v" id="st-kpi-views">${fmt(totalV)}</div><span class="chip ac">${rows.length} โพสต์/คอนเทนต์</span></div>
    <div class="card kpi"><div class="dim">ยอดวิวปกติ / โพสต์</div><div class="v" id="st-kpi-med">${fmt(medViews)}</div><span class="chip">เกณฑ์มาตรฐาน${pf ? ` ${E(stPlatLbl)}` : 'ช่อง'}</span></div>
    <div class="card kpi"><div class="dim">ผู้เข้าชมเว็บ (GA4)</div><div class="v">${fmt(cur.visitors)}</div>${deltaChip((d.deltas||{}).visitors)}</div>
    <div class="card kpi"><div class="dim">ลูกค้าสอบถาม${activeScopeLbl?` (${E(activeScopeLbl)})`:' / ปิดยอด'}</div><div class="v" id="st-kpi-leads">${fmt((pf || stBr) ? totalL : (totalL || cur.total_leads))}</div><span class="chip ok">฿${fmt(cur.won_revenue)}</span></div>
  </div>
  <div class="card" style="margin-bottom:14px">
    <h3>🚀 คอนเทนต์ที่ยอดวิวกำลังพุ่ง (5 อันดับแรก)</h3>
    <div class="dim" style="margin-bottom:8px">เทียบกับยอดวิวปกติของช่อง (${fmt(medViews)} วิว/โพสต์) · คลิกชื่อโพสต์เพื่อเปิดดูได้ทันที</div>
    ${top5.map((p,i)=>`<div class="row">
      <b style="min-width:24px;color:var(--ac)">#${i+1}</b>
      ${plogo(p.platform,17)}
      <span class="t ell">${clipTitleHtml(p)}<div class="dim">${thDate(p.published_at)}${p.brand?` · 🏷 ${E(p.brand)}`:''}${p.campaign?` · ${E(p.campaign)}`:''} · ${E(p.category||'ทั่วไป')}</div></span>
      <b>${fmt(p.views)} วิว</b>
    </div>`).join('') || '<div class="dim">ยังไม่มีข้อมูลโพสต์ในเงื่อนไขที่เลือก</div>'}
  </div>
  <div class="card">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <h3 style="margin:0">${svg('trend')} แนวโน้มยอดวิว &amp; ผู้เข้าชม${pf ? ` (${E(PLAT_NAME[pf] || pf)})` : 'ครบ 5 ช่องทาง (FB · IG · TikTok · YT · Website)'}</h3>
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
        ${(pf ? PLAT_LIST.filter(x => x.k === pf) : PLAT_LIST).map(pl => `<a href="${E(platUrl(pl.k))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;border:1px solid var(--bd);background:var(--surf3);color:var(--tx2);text-decoration:none;font-size:11.5px;font-weight:600" title="เปิดช่อง ${E(pl.name)} ↗">${plogo(pl.k,13)} ${pl.name} ↗</a>`).join('')}
      </div>
    </div>
    ${multiLineChart(serCur.map(x=>x.label), [
      ...(!pf || pf==='facebook' ? [{name:'Facebook Views', color:'#1877F2', url:platUrl('facebook'), vals:serCur.map(x=>Number(x.fb_views||0))}] : []),
      ...(!pf || pf==='instagram' ? [{name:'Instagram Views', color:'#E1306C', url:platUrl('instagram'), vals:serCur.map(x=>Number(x.ig_views||0))}] : []),
      ...(!pf || pf==='tiktok' ? [{name:'TikTok Views', color:'#06B6D4', url:platUrl('tiktok'), vals:serCur.map(x=>Number(x.tt_views||0))}] : []),
      ...(!pf || pf==='youtube' ? [{name:'YouTube Views', color:'#FF0000', url:platUrl('youtube'), vals:serCur.map(x=>Number(x.yt_views||0))}] : []),
      ...(!pf ? [{name:'ผู้เข้าชมเว็บ GA4', color:'#F19026', url:platUrl('ga4'), vals:serCur.map(x=>Number(x.visitors||0))}] : []),
      ...(serPrv.length ? [{name:'ช่วงก่อนหน้า', color:'#94a3b8', dash:true, vals:serCur.map((_,i)=>Number((serPrv[i]&&(pf==='facebook'?serPrv[i].fb_views:pf==='youtube'?serPrv[i].yt_views:pf==='instagram'?serPrv[i].ig_views:pf==='tiktok'?serPrv[i].tt_views:serPrv[i].visitors))||0))}] : []),
    ])}
  </div>
  <div style="margin-top:14px">
    ${renderContentPerfSection(false)}
  </div>
  <div style="margin-top:14px">
  <div class="card">
    <h3>⏰ วันลงคลิปที่ทำยอดวิวปกติสูงสุด (ฟรี 0 โทเคน)</h3>
    <div class="dim" style="margin-bottom:12px">เปรียบเทียบยอดวิวปกติแยกตามวันในสัปดาห์จากข้อมูลคลิปจริงในฐานข้อมูล</div>
    <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:10px;align-items:end;min-height:170px">
      ${wdStats.map(w => {
        const h = Math.max(10, Math.round(130 * w.med / maxWd));
        return `<div style="text-align:center">
          <div class="dim" style="font-size:11px;margin-bottom:4px">${w.med?fmt(w.med):'—'}</div>
          <div style="height:${h}px;border-radius:8px 8px 4px 4px;background:${w.med===maxWd&&w.med>0?'var(--ac)':'var(--ac-bd)'};margin:0 auto;max-width:44px"></div>
          <b style="display:block;margin-top:6px;font-size:13px">${w.wd}</b>
          <div class="dim" style="font-size:11px">${w.n} คลิป</div>
        </div>`;
      }).join('')}
    </div>
  </div>
  </div>` :

  tab === 'pivot' ? `
  <div class="grid g2">
    <div class="card">
      <h3>📊 ยอดวิวปกติแยกตามแนว / หมวดหมู่</h3>
      <table><thead><tr><th>หมวดหมู่</th><th>จำนวนคลิป</th><th>ยอดวิวปกติ</th><th>เทียบช่อง</th></tr></thead>
      <tbody>${catStats.map(c=>`<tr><td><b>${E(c.name)}</b></td><td>${c.n}</td><td><b>${fmt(c.med)}</b></td><td><span class="chip ${c.med>=medViews?'ok':'warn'}">${(c.med/medViews).toFixed(1)}×</span></td></tr>`).join('') || '<tr><td colspan="4" class="dim">ยังไม่มีข้อมูลหมวดหมู่</td></tr>'}</tbody></table>
    </div>
    <div class="card">
      <h3>🧪 จำลองเปลี่ยนแนว (What-If Simulator · 0 โทเคน)</h3>
      <div class="dim" style="margin-bottom:8px">หากเพิ่มสัดส่วนแนวที่ทำยอดวิวปกติสูงสุด (<b>${E(bestCat.name)}</b> · ${fmt(bestCat.med)} วิว/คลิป)</div>
      <div class="sim-sl"><label><span>สัดส่วนคลิปแนว "${E(bestCat.name)}"</span><b>${PV_SHIFT}%</b><input type="range" id="pv-rng" min="10" max="100" step="10" value="${PV_SHIFT}"></label></div>
      <div class="sim-res">คาดว่ายอดวิวเฉลี่ยต่อคลิปจะขยับเป็น <b>${fmt(medViews + Math.max(0, simLift))} วิว/คลิป</b> (${simLift>=0?'+':''}${fmt(simLift)} วิว/คลิป จากปกติ ${fmt(medViews)})</div>
    </div>
  </div>` :


  tab === 'optimize' ? `
  <div class="grid g2">
    <div class="card">
      <h3>🎯 คลิปที่ต่ำกว่ายอดวิวปกติ (แนะนำปรับปก / ชื่อคลิป)</h3>
      ${weakRows.map(p => `<div class="row">
        ${plogo(p.platform,16)}
        <div class="t ell">${clipTitleHtml(p)}<div class="dim">${fmt(p.views)} วิว</div></div>
        <button type="button" class="ghost" data-abadd="${p.id}" style="padding:3px 9px;font-size:11.5px">+ เริ่มติดตาม A/B</button>
      </div>`).join('') || '<div class="dim">ยอดเยี่ยม! ไม่มีคลิปที่ต่ำกว่าเกณฑ์</div>'}
    </div>
    <div class="card">
      <h3>🧪 รายการทดลอง A/B ที่กำลังติดตาม (${abList.length})</h3>
      ${abList.map((t,i)=>`<div class="row">
        <div class="t"><b>${E(t.title)}</b><div class="dim">เริ่ม ${E(t.started)} · ยอดวิวตั้งต้น ${fmt(t.base_views)} วิว · โน้ต: ${E(t.note)}</div></div>
        <button type="button" class="ghost" data-abdel="${i}" style="padding:3px 8px;font-size:11px">จบงาน</button>
      </div>`).join('') || '<div class="dim">กด "+ เริ่มติดตาม A/B" จากรายการด้านซ้ายเมื่อคุณเปลี่ยนปกหรือชื่อคลิป</div>'}
    </div>
  </div>` :

  tab === 'report' ? renderStatsReportPane() : `
  <div class="card">
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
      <input id="st-q" value="${E(ST_Q)}" placeholder="ค้นหาชื่อโพสต์ แบรนด์ หรือแคมเปญ…" style="max-width:250px">
      <select id="st-sort" style="width:auto">
        <option value="views" ${ST_SORT==='views'?'selected':''}>เรียงตามยอดวิวสูงสุด</option>
        <option value="leads" ${ST_SORT==='leads'?'selected':''}>เรียงตามลูกค้าทักมากสุด</option>
        <option value="rev" ${ST_SORT==='rev'?'selected':''}>เรียงตามยอดขายสูงสุด</option>
        <option value="date" ${ST_SORT==='date'?'selected':''}>เรียงตามวันที่ล่าสุด</option>
      </select>
      <select id="st-fmt" style="width:auto">
        <option value="" ${!stFmtF?'selected':''}>ทุกรูปแบบ (คลิป · ภาพ · อัลบั้ม · ลิงก์)</option>
        <option value="reels" ${stFmtF==='reels'?'selected':''}>🎬 คลิป · Reels / Shorts</option>
        <option value="video" ${stFmtF==='video'?'selected':''}>🎥 คลิป · วิดีโอยาว</option>
        <option value="single_image" ${stFmtF==='single_image'?'selected':''}>🖼️ โพสต์ · ภาพเดี่ยว</option>
        <option value="album" ${stFmtF==='album'?'selected':''}>📚 โพสต์ · อัลบั้ม</option>
        <option value="carousel" ${stFmtF==='carousel'?'selected':''}>🗂️ โพสต์ · Carousel</option>
        <option value="link_post" ${stFmtF==='link_post'?'selected':''}>🔗 โพสต์ · ลิงก์</option>
      </select>
      <button type="button" class="ghost" id="st-fetch-media" style="margin-left:auto;padding:6px 12px;font-size:12px;border-color:rgba(16,185,129,.45);color:var(--ok);white-space:nowrap">${(APP.thumbJob && APP.thumbJob.running) ? '⏳ กำลังดึงรูปปก…' : '🖼️ ดึงรูปปก &amp; โพสต์ทั้งหมด'}</button>
    </div>
    ${(APP.thumbJob && (APP.thumbJob.running || APP.thumbJob.message)) ? (() => {
      const tj = APP.thumbJob, cov = tj.coverage || {};
      const covChips = ['youtube','tiktok','instagram','facebook'].filter(k => cov[k] && cov[k].total > 0)
        .map(k => `<span class="chip ${cov[k].has_thumb >= cov[k].total ? 'ok' : cov[k].has_thumb > 0 ? 'ac' : ''}" style="font-size:11px">${PLAT_NAME[k]||k}: ${cov[k].has_thumb}/${cov[k].total}</span>`).join('');
      const pct = tj.running ? Math.min(95, Math.max(8, Math.round(100 * (Number(tj.step||0) / Math.max(1, Number(tj.total_steps||4)))))) : 100;
      return `<div id="st-thumb-prog" style="margin-bottom:10px;padding:9px 12px;border-radius:11px;background:var(--surf3);border:1px solid ${tj.running?'var(--ac-bd)':'rgba(16,185,129,.38)'};font-size:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <span><b>${tj.running ? '⏳' : '✓'}</b> ${E(tj.message || '')}</span>
          <span style="display:inline-flex;gap:5px;flex-wrap:wrap;align-items:center">${covChips}${!tj.running ? `<button type="button" class="ghost" id="st-thumb-cls" style="padding:1px 7px;font-size:11px">ซ่อน</button>` : ''}</span>
        </div>
        ${tj.running ? `<div class="bar" style="margin-top:7px"><i style="width:${pct}%"></i></div>` : ''}
      </div>`;
    })() : ''}
    <div id="st-clips-body">
    <div style="overflow-x:auto"><table><thead><tr><th style="text-align:center;width:54px">ช่อง</th><th>รูปพรีวิว</th><th>แบรนด์ / แคมเปญ</th><th>รูปแบบ</th><th>ชื่อโพสต์ / คอนเทนต์</th><th>วันที่ลง</th><th>ยอดวิว</th><th>% ดูจบ</th><th>ความยาว</th></tr></thead>
    <tbody>${filtered.slice(Math.min(ST_PG, Math.max(0, Math.ceil(filtered.length / ST_N) - 1)) * ST_N, (Math.min(ST_PG, Math.max(0, Math.ceil(filtered.length / ST_N) - 1)) + 1) * ST_N).map(p=>{
      const fm = postFmtMeta(p);
      return `<tr><td style="text-align:center"><a href="${E(platUrl(p.platform))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9px;background:var(--surf3);border:1px solid var(--bd);color:inherit;text-decoration:none" title="เปิดช่อง ${E(PLAT_NAME[p.platform]||p.platform)} ↗" aria-label="${E(PLAT_NAME[p.platform]||p.platform)}">${plogo(p.platform,22)}</a></td><td>${postThumbHtml(p, 52)}</td><td>${p.brand ? `<span class="chip" style="background:rgba(241,144,38,.16);color:#fdba74;border:1px solid rgba(241,144,38,.4)">${E(p.brand)}</span>` : '<span class="dim">—</span>'}${p.campaign ? `<div class="dim" style="font-size:11px;margin-top:2px">${E(p.campaign)}</div>` : ''}</td><td><select data-pfmt="${p.id}" class="pf-sel ${fm.cls}" title="ตรวจรูปแบบอัตโนมัติ (คลิกเปลี่ยนเองได้)">${[
        ['reels', String(p.platform||'').toLowerCase()==='youtube' ? '🎬 คลิป · Shorts' : '🎬 คลิป · Reels'],
        ['video', '🎥 คลิป · วิดีโอยาว'],
        ['single_image', '🖼️ โพสต์ · ภาพเดี่ยว'],
        ['album', postMediaUrls(p).length > 1 ? `📚 โพสต์ · อัลบั้ม (${postMediaUrls(p).length} รูป)` : '📚 โพสต์ · อัลบั้ม'],
        ['carousel', postMediaUrls(p).length > 1 ? `🗂️ โพสต์ · Carousel (${postMediaUrls(p).length})` : '🗂️ โพสต์ · Carousel'],
        ['link_post', '🔗 โพสต์ · ลิงก์'],
      ].map(([k,lb])=>`<option value="${k}" ${(p.content_format||'video')===k?'selected':''}>${E(lb)}</option>`).join('')}</select></td><td>${clipTitleHtml(p)}<div class="dim">${E(p.category||'')}</div></td><td class="dim">${thDate(p.published_at)}</td><td><b>${fmt(p.views)}</b></td><td>${Number(p.avg_view_pct) > 0 ? (Number(p.avg_view_pct) > 100 ? `<b title="เกิน 100% = คนดูวนซ้ำ ดูเฉลี่ยยาวกว่าตัวคลิป">${Math.round(p.avg_view_pct)}%</b> <span class="chip ok" style="font-size:10.5px">🔁 ดูวนซ้ำ</span>` : `<b>${Math.round(p.avg_view_pct)}%</b>`) : (Number(p.avg_view_s) > 0 ? `<span class="dim" title="แพลตฟอร์มนี้ส่งมาแค่เวลาดูเฉลี่ย ไม่มีความยาวคลิปให้คิดเป็น %">เฉลี่ย ${(+p.avg_view_s).toFixed(1)} วิ</span>` : `<span class="dim" title="แพลตฟอร์มนี้ไม่ส่ง % ดูจบมาให้">–</span>`)}</td><td>${Number(p.duration_s) > 0 ? `${fmt(p.duration_s)} วิ` : `<span class="dim" title="ไม่มีข้อมูลความยาวคลิป">–</span>`}</td></tr>`;
    }).join('') || '<tr><td colspan="9" class="dim" style="text-align:center;padding:16px">ไม่พบข้อมูลโพสต์ในเงื่อนไขที่เลือก</td></tr>'}</tbody></table></div>
    ${(() => {
      const pages = Math.max(1, Math.ceil(filtered.length / ST_N)), cur = Math.min(ST_PG, pages - 1);
      return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px">
        <div class="stn">${[10, 25, 50].map(n => `<button type="button" class="${ST_N===n?'on':''}" data-stn="${n}">${n}</button>`).join('')}</div>
        <div class="dim" style="font-size:12.5px;display:flex;align-items:center;gap:8px">
          <span>${filtered.length ? cur * ST_N + 1 : 0}–${Math.min(filtered.length, (cur + 1) * ST_N)} จาก ${filtered.length} โพสต์/คลิป</span>
          <button type="button" class="ghost" data-stpg="${cur - 1}" ${cur<=0?'disabled':''} style="padding:3px 10px">‹</button>
          <span>${cur + 1}/${pages}</span>
          <button type="button" class="ghost" data-stpg="${cur + 1}" ${cur>=pages-1?'disabled':''} style="padding:3px 10px">›</button>
        </div></div>`;
    })()}
    </div>
  </div>`}`;
};

W.stats = function(){
  if (!APP.dash || APP.dashKey !== rangeQuery()) loadDash(false);
  if (!APP.loaded.posts) loadPostsAndCalendar(false);
  if (!APP.statsReport) loadStatsReport(false);
  if (prefs.stTab === 'report') { loadAiIntel(false); loadSkillsMeta(false); }
  if (prefs.stTab === 'website') wireWebsiteSeo();
  wireRangeBar(() => loadDash(true));
  wireStBar();
  if (prefs.stTab === 'export' && window.PM_WIRE && window.PM_WIRE.reports) window.PM_WIRE.reports();
  $('page').querySelectorAll('[data-stgo]').forEach(b => b.onclick = () => { prefs.stTab = b.dataset.stgo; savePrefs(); renderNav(); renderPage(); });
  $('page').querySelectorAll('[data-ancmp]').forEach(b => b.onclick = () => {
    const m = b.dataset.ancmp;
    prefs.rangeCompare = m;
    if (m === 'wow') prefs.rangePreset = 'week';
    else if (m === 'mom') prefs.rangePreset = 'month';
    else if (m === 'yoy') prefs.rangePreset = 'year';
    else if (m === 'custom') {
      prefs.rangePreset = 'custom';
      const rng = (APP.dash && APP.dash.range) || {};
      if (!prefs.rangeStart) prefs.rangeStart = rng.start || todayIso();
      if (!prefs.rangeEnd) prefs.rangeEnd = rng.end || todayIso();
      if (!prefs.rangeCmpStart) prefs.rangeCmpStart = rng.prev_start || todayIso();
      if (!prefs.rangeCmpEnd) prefs.rangeCmpEnd = rng.prev_end || todayIso();
      savePrefs(); renderPage(); return;
    }
    savePrefs(); loadDash(true);
  });
  if ($('an-apply-cmp')) $('an-apply-cmp').onclick = () => {
    const s1 = $('an-s1').value, e1 = $('an-e1').value, c1 = $('an-c1').value, c2 = $('an-c2').value;
    if (!s1 || !e1 || !c1 || !c2) return toast('กรุณาเลือกวันที่ให้ครบทั้ง 2 ช่วงเวลาครับ', 'warn');
    prefs.rangePreset = 'custom'; prefs.rangeCompare = 'custom';
    prefs.rangeStart = s1; prefs.rangeEnd = e1;
    prefs.rangeCmpStart = c1; prefs.rangeCmpEnd = c2;
    savePrefs(); loadDash(true);
  };
  if ($('pv-rng')) $('pv-rng').oninput = e => { PV_SHIFT = +e.target.value; renderPage(); };
  // typing/sorting/paging swaps only the table: rebuilding the page made it flash and dropped the cursor
  const clipsRefresh = () => {
    const nw = new DOMParser().parseFromString(R.stats(), 'text/html').getElementById('st-clips-body'), cur = $('st-clips-body');
    if (!nw || !cur) return renderPage();
    cur.innerHTML = nw.innerHTML; wireClips();
  };
  const wireClips = () => {
    $('page').querySelectorAll('[data-stn]').forEach(b => b.onclick = () => { ST_N = +b.dataset.stn; ST_PG = 0; stKeep(); clipsRefresh(); });
    $('page').querySelectorAll('[data-stpg]').forEach(b => b.onclick = () => { ST_PG = Math.max(0, +b.dataset.stpg); stKeep(); clipsRefresh(); });
    $('page').querySelectorAll('[data-pfmt]').forEach(sel => sel.onchange = async () => {
      const pid = +sel.dataset.pfmt, fmt_k = sel.value;
      const r = await api('/api/posts/format', {method:'POST', body:{id:pid, content_format:fmt_k}});
      if (r && r.ok) {
        const p = (APP.posts || []).find(x => Number(x.id) === pid); if (p) p.content_format = fmt_k;
        APP.dashKey = ''; toast('อัปเดตรูปแบบคอนเทนต์แล้ว ✓', 'ok'); clipsRefresh();
      } else toast((r && r.error) || 'อัปเดตไม่สำเร็จ', 'warn');
    });
    wirePostMediaClicks($('st-clips-body') || $('page'));
  };
  wireClips();
  if ($('st-q')) $('st-q').oninput = e => { ST_Q = e.target.value; ST_PG = 0; clipsRefresh(); };
  if ($('st-sort')) $('st-sort').onchange = e => { ST_SORT = e.target.value; ST_PG = 0; stKeep(); clipsRefresh(); };
  if ($('st-fmt')) $('st-fmt').onchange = e => { window.PM_ST_FMT = e.target.value; ST_PG = 0; clipsRefresh(); };
  if ($('st-thumb-cls')) $('st-thumb-cls').onclick = () => { APP.thumbJob = null; renderPage(); };
  const pollThumbJob = () => {
    if (window._pmThumbPollT) clearTimeout(window._pmThumbPollT);
    window._pmThumbPollT = setTimeout(async () => {
      const st = await api('/api/posts/fetch-thumbnails/status');
      if (!st || !st.ok || !st.job) return;
      const prevCov = JSON.stringify((APP.thumbJob && APP.thumbJob.coverage) || {});
      APP.thumbJob = st.job;
      const newCov = JSON.stringify(st.job.coverage || {});
      if (newCov !== prevCov || !st.job.running) await loadPostsAndCalendar(true);
      if (getCurTab() === 'stats' && prefs.stTab === 'clips') renderPage();
      if (st.job.running) pollThumbJob();
      else toast(st.job.message || 'ดึงรูปปกโพสต์ทุกแพลตฟอร์มเสร็จสิ้น ✓', 'ok');
    }, 2500);
  };
  if (APP.thumbJob && APP.thumbJob.running && !window._pmThumbPollT) pollThumbJob();
  if ($('st-fetch-media')) $('st-fetch-media').onclick = async () => {
    if (APP.thumbJob && APP.thumbJob.running) return toast('กำลังดึงรูปปกอยู่ด้านหลัง รอสักครู่ครับ', 'ok');
    const r = await api('/api/posts/fetch-thumbnails', {method:'POST', body:{async_job: true, platform: prefs.stPf || '', limit: 200, pull_posts: true}});
    if (r && r.ok && r.job) {
      APP.thumbJob = r.job;
      toast('เริ่มดึงรูปปก & โพสต์จริงเบื้องหลังแล้ว (YT → TT → IG → FB) อัปเดตอัตโนมัติทีละช่อง…', 'ok');
      renderPage();
      pollThumbJob();
    } else toast((r && r.error) || 'เริ่มดึงรูปปกไม่สำเร็จ', 'warn');
  };
  $('page').querySelectorAll('[data-abadd]').forEach(b => b.onclick = () => {
    const p = (APP.posts||[]).find(x => String(x.id) === String(b.dataset.abadd)); if (!p) return;
    const list = lsGet('ab_tests', []);
    list.unshift({id:p.id, title:p.title, base_views:p.views||0, started:thDate(todayIso()), note:'ปรับปก + ชื่อคลิปใหม่'});
    lsSet('ab_tests', list); toast('เริ่มติดตาม A/B แล้ว ✓', 'ok'); renderPage();
  });
  $('page').querySelectorAll('[data-abdel]').forEach(b => b.onclick = () => {
    const list = lsGet('ab_tests', []); list.splice(+b.dataset.abdel, 1); lsSet('ab_tests', list); renderPage();
  });

  // Wire "แผนจาก Claude" interactive Impact Simulator & Action Plan (re-run after a partial refresh of #rp-pane)
  // ticking must not rebuild the whole page (it flashed): swap only the plan pane, then wire it again
  const rpRefresh = () => {
    const nw = new DOMParser().parseFromString(R.stats(), 'text/html').getElementById('rp-pane'), cur = $('rp-pane');
    if (!nw || !cur) return renderPage();
    cur.innerHTML = nw.innerHTML; wireRp();
  };
  ST_CLOSE_DD = () => { stBarRefresh(); if ($('rp-pane')) rpRefresh(); };
  const wireRp = () => {
  $('page').querySelectorAll('[data-aimodel]').forEach(b => b.onclick = async () => {
    const mid = b.dataset.aimodel;
    const r = await api('/api/analytics/ai-model', {method:'POST', body:{action:'select', model_id:mid}});
    if (r && r.ok) {
      if (APP.aiIntel && APP.aiIntel.ai_model) APP.aiIntel.ai_model.selected = mid;
      toast(r.message || `เลือกโมเดล ${mid} แล้ว ✓`, 'ok');
      rpRefresh();
    } else toast((r && r.error) || 'บันทึกโมเดลไม่สำเร็จ', 'warn');
  });
  if ($('ai-verify-model')) $('ai-verify-model').onclick = async () => {
    const mid = (APP.aiIntel && APP.aiIntel.ai_model && APP.aiIntel.ai_model.selected) || 'claude-sonnet-5-5';
    const r = await api('/api/analytics/ai-model', {method:'POST', body:{action:'verify', model_id:mid}});
    if (r && r.ok) toast(r.message || `ยืนยันโมเดล ${mid} แล้ว ✓`, 'ok');
    else toast((r && r.error) || 'ตรวจสอบโมเดลไม่สำเร็จ', 'warn');
  };
  $('page').querySelectorAll('[data-aigoal]').forEach(b => b.onclick = () => {
    AI_GOAL = b.dataset.aigoal;
    loadAiIntel(true);
  });
  $('page').querySelectorAll('[data-aihor]').forEach(b => b.onclick = () => {
    AI_HORIZON = +b.dataset.aihor || 30;
    loadAiIntel(true);
  });
  $('page').querySelectorAll('[data-aiinsf]').forEach(b => b.onclick = () => {
    AI_INS_F = b.dataset.aiinsf;
    rpRefresh();
  });
  $('page').querySelectorAll('[data-rpck]').forEach(ck => ck.onchange = () => {
    RP_SEL[ck.dataset.rpck] = ck.checked; rpSave(); rpRefresh();
  });
  $('page').querySelectorAll('[data-rppf]').forEach(el => el.onclick = () => {
    const v = el.dataset.rppf;
    rpSetPf((v && RP_PF === v) ? '' : v);
    rpRefresh();
  });
  $('page').querySelectorAll('[data-rppf-set]').forEach(el => el.onclick = e => {
    e.stopPropagation(); ST_DD = ''; rpSetPf(el.dataset.rppfSet); rpRefresh();
  });
  // the platform dropdown sits inside the swapped pane, so its open/close click is wired here too
  if ($('rp-pane')) $('rp-pane').querySelectorAll('[data-stdd]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ST_DD === b.dataset.stdd ? '' : b.dataset.stdd; stBarRefresh(); rpRefresh(); });
  if ($('rp-selall')) $('rp-selall').onclick = () => {
    const acts = (APP.statsReport && APP.statsReport.actions) || [];
    const allOn = acts.every(a => RP_SEL[a.id]);
    acts.forEach(a => RP_SEL[a.id] = !allOn);
    rpSave(); rpRefresh();
  };
  if ($('rp-key-btn')) $('rp-key-btn').onclick = openAnthropicKeyModal;
  if ($('rp-skill-edit')) $('rp-skill-edit').onclick = openSkillEditorModal;
  $('page').querySelectorAll('[data-rpskill]').forEach(b => b.onclick = () => {
    RP_SKILL = b.dataset.rpskill;
    rpRefresh();
  });
  if ($('rp-regen')) $('rp-regen').onclick = () => { toast('กำลังคำนวณแผนจากข้อมูลจริงในเครื่อง (ฟรี 0 โทเคน)…', 'ok'); loadStatsReport(true, 'local_0token'); };
  if ($('rp-regen-claude')) $('rp-regen-claude').onclick = () => { loadStatsReport(true, 'claude_skill'); };
  if ($('rp-copy')) $('rp-copy').onclick = async () => {
    const rep = APP.statsReport || buildLocalFallbackReport();
    const lines = [
      `รายงานวิเคราะห์ช่อง (${rep.updated || ''})`,
      rep.summary || '',
      '',
      'แผนลงมือทำ:',
      ...(rep.actions || []).filter(a => RP_SEL[a.id]).map((a,i) => `${i+1}. [${a.impact_label}] ${a.text}`),
    ].join('\n');
    await copyTextSafe(lines); toast('คัดลอกรายงานเรียบร้อย ✓', 'ok');
  };
  const sendToAssistant = async (items) => {
    if (!items.length) return toast('กรุณาติ๊กเลือกอย่างน้อย 1 ข้อก่อนครับ', 'warn');
    for (const a of items.slice(0, 5)) {
      await api('/api/ideas', {method:'POST', body:{title:`[แผน Claude] ${String(a.text||'').slice(0,85)}`, platform:(a.platforms&&a.platforms[0])||'facebook'}});
    }
    const copBtn = $('copbtn'), copIn = $('copIn'), copSend = $('copSend');
    if (copBtn) copBtn.click();
    if (copIn) {
      copIn.value = `วางแผนลงมือทำ ${items.length} ข้อ: ` + items.map(a => a.text.slice(0, 60)).join(' | ');
      if (copSend) copSend.click();
    }
    toast(`ส่ง ${items.length} ข้อเข้าผู้ช่วยและสมุดจดไอเดียเรียบร้อย ✓`, 'ok');
  };
  if ($('rp-send-sel')) $('rp-send-sel').onclick = () => {
    const acts = (APP.statsReport && APP.statsReport.actions) || [];
    sendToAssistant(acts.filter(a => RP_SEL[a.id]));
  };
  };
  wireRp();
};

// ============================================================================
// 4. MARKETING — การตลาด & กลยุทธ์ (ถอดแบบจาก Mail megel_marketing.py)
// ============================================================================
const CAP_FEATS = [
  ['คำถาม (ไหม/อะไร/ทำไม/?)', t => /\?|ไหม|มั้ย|อะไร|ยังไง|ใคร|ทำไม/.test(t)],
  ['มีตัวเลข / ลำดับข้อ', t => /\d/.test(t)],
  ['มีคำกระตุ้น (ฟรี/วิธี/ห้าม/เปรียบเทียบ)', t => /ฟรี|วิธี|ห้าม|เปรียบเทียบ|เคส|ลับ|สรุป/.test(t)],
  ['มีเครื่องหมาย !', t => /!/.test(t)],
  ['มีแฮชแท็ก (#)', t => /#\S+/.test(t)],
  ['ข้อความสั้นกระชับ ≤35 ตัว', t => t.replace(/#\S+/g,'').trim().length > 0 && t.replace(/#\S+/g,'').trim().length <= 35],
];
let MK_CTA_OFF = 0;  // which of the canned CTA lines the overview card shows (session only)
const CTA_LINES = [
  'ดูจบแล้วคิดยังไงกันบ้างครับ? คอมเมนต์บอกกันหน่อย 👇',
  'ถ้าเป็นคุณจะเลือกข้อไหน? พิมพ์ 1 หรือ 2 ไว้ใต้คลิปเลย!',
  'อยากให้ทำคลิปเจาะลึกเรื่องไหนต่อ คอมเมนต์ขอไว้ได้เลยครับ',
  'สนใจรายละเอียดหรือโปรโมชัน ทักแชทหน้าเพจ / LINE OA ได้เลยครับ',
];

let FN_BRAND = '', FN_PLAT = 'all';

async function loadFunnelKpi(force=false){
  const key = `${FN_BRAND}|${FN_PLAT}|${rangeQuery()}`;
  if (!force && APP.funnelKpi && APP.funnelKpiKey === key) return;
  if (APP.loading.funnelKpi) return;
  APP.loading.funnelKpi = true;
  try {
    const q = new URLSearchParams({
      preset: prefs.rangePreset || 'month',
      start: prefs.rangeStart || '',
      end: prefs.rangeEnd || '',
      brand: FN_BRAND || '',
      platform: FN_PLAT || 'all',
    });
    const r = await api('/api/analytics/funnel-kpi?' + q.toString());
    if (r && r.ok) { APP.funnelKpi = r; APP.funnelKpiKey = key; }
  } finally {
    APP.loading.funnelKpi = false;
    if (getCurTab() === 'marketing' && prefs.mkView === 'tool' && prefs.mkSub === 'funnel') renderPage();
  }
}

function openKpiModal(ed=null){
  const meta = (APP.funnelKpi && APP.funnelKpi.meta) || {};
  const metrics = meta.metrics || [
    {id:'qualified_leads', label:'Qualified Lead', unit:'ราย'},
    {id:'inquiries', label:'จำนวนสอบถาม (Inquiry)', unit:'ราย'},
    {id:'product_page_views', label:'เข้าชมหน้าสินค้า (GA4/UTM)', unit:'ครั้ง'},
    {id:'views', label:'ยอดเห็นคอนเทนต์ (Views/Reach)', unit:'วิว'},
    {id:'engagements', label:'การมีส่วนร่วม (Engagement)', unit:'ครั้ง'},
    {id:'sales_deals', label:'จำนวนดีลปิดการขาย (Sales)', unit:'ดีล'},
    {id:'revenue_thb', label:'ยอดขายจากแคมเปญ (บาท)', unit:'บาท'},
  ];
  const brands = meta.brands || CM_BRANDS_DEF;
  const it = ed || {};
  const isEdit = !!it.id;
  const nowM = todayIso().slice(0, 7);
  const startM = nowM + '-01';
  const endM = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10);
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <div>
        <b style="font-size:16px">${isEdit ? '🎯 แก้ไข Custom KPI' : '+ สร้าง Custom KPI ใหม่'}</b>
        <div class="dim" style="font-size:12px">กำหนด Metric, Target และรอบเวลารายเดือน/ไตรมาส แยกตามแพลตฟอร์ม แบรนด์ ผลิตภัณฑ์ และแคมเปญ</div>
      </div>
      <button type="button" class="ghost" id="kp-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
    </div>
    <div style="display:grid;gap:8px">
      <div><label class="dim">ชื่อ KPI / เป้าหมาย</label><input id="kp-ti" value="${E(it.title || '')}" placeholder="เช่น Qualified Leads — Avision AD345G"></div>
      <div class="grid g3" style="gap:8px">
        <div><label class="dim">Metric ที่วัด</label><select id="kp-mt">${metrics.map(m => `<option value="${E(m.id)}" ${(it.metric||'qualified_leads')===m.id?'selected':''}>${E(m.label)}</option>`).join('')}</select></div>
        <div><label class="dim">Target (ค่าเป้าหมาย)</label><input type="number" id="kp-tg" value="${E(it.target_value || 25)}" min="1"></div>
        <div><label class="dim">รอบเวลา</label><select id="kp-pt"><option value="month" ${(it.period_type||'month')==='month'?'selected':''}>รายเดือน (Monthly)</option><option value="quarter" ${it.period_type==='quarter'?'selected':''}>รายไตรมาส (Quarterly)</option></select></div>
      </div>
      <div class="grid g3" style="gap:8px">
        <div><label class="dim">ชื่อรอบ (เช่น 2026-12 / Q4-2026)</label><input id="kp-pl" value="${E(it.period_label || nowM)}"></div>
        <div><label class="dim">วันเริ่ม</label><input type="date" id="kp-sd" value="${E(it.start_date || startM)}"></div>
        <div><label class="dim">วันสิ้นสุด</label><input type="date" id="kp-ed" value="${E(it.end_date || endM)}"></div>
      </div>
      <div class="grid g2" style="gap:8px">
        <div><label class="dim">แพลตฟอร์ม</label><select id="kp-pf">${[['all','ทุกแพลตฟอร์ม'],['facebook','Facebook'],['instagram','Instagram'],['tiktok','TikTok'],['youtube','YouTube'],['website','Website / GA4']].map(([k,l]) => `<option value="${k}" ${(it.platform||'all')===k?'selected':''}>${l}</option>`).join('')}</select></div>
        <div><label class="dim">แบรนด์ (Brand)</label><select id="kp-br"><option value="">ทุกแบรนด์</option>${brands.map(b => `<option value="${E(b)}" ${it.brand===b?'selected':''}>${E(b)}</option>`).join('')}</select></div>
      </div>
      <div class="grid g2" style="gap:8px">
        <div><label class="dim">ผลิตภัณฑ์ (Product)</label><input id="kp-pr" value="${E(it.product || '')}" placeholder="เช่น AD345G, FineReader OCR"></div>
        <div><label class="dim">แคมเปญ (Campaign)</label><input id="kp-ca" value="${E(it.campaign || '')}" placeholder="เช่น Q4 Paperless Office"></div>
      </div>
      <div><label class="dim">เหตุผล / สมมติฐาน (ถ้ามี)</label><input id="kp-rs" value="${E(it.rationale || '')}" placeholder="ระบุที่มาของเป้าหมาย…"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
        <button type="button" class="ghost" id="kp-can">ยกเลิก</button>
        <button type="button" id="kp-save">${svg('save')} ${isEdit ? 'บันทึกการแก้ไข' : 'บันทึก Custom KPI'}</button>
      </div>
    </div>`);
  $('kp-cls').onclick = $('kp-can').onclick = closeModal;
  $('kp-save').onclick = async () => {
    const title = ($('kp-ti').value || '').trim();
    const target_value = Number($('kp-tg').value || 0);
    if (!title || target_value <= 0) return toast('กรุณากรอกชื่อ KPI และค่าเป้าหมายมากกว่า 0', 'warn');
    const r = await api('/api/kpis', {method:'POST', body:{
      action: isEdit ? 'update' : 'create',
      id: isEdit ? it.id : undefined,
      title, metric:$('kp-mt').value, target_value,
      period_type:$('kp-pt').value, period_label:($('kp-pl').value||'').trim(),
      start_date:$('kp-sd').value, end_date:$('kp-ed').value,
      platform:$('kp-pf').value, brand:$('kp-br').value,
      product:($('kp-pr').value||'').trim(), campaign:($('kp-ca').value||'').trim(),
      rationale:($('kp-rs').value||'').trim(),
    }});
    if (r && r.ok) { closeModal(); toast(isEdit ? 'อัปเดต KPI แล้ว ✓' : 'สร้าง Custom KPI เรียบร้อย ✓', 'ok'); loadFunnelKpi(true); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
}

function renderFunnelKpiPane(){
  const d = APP.funnelKpi;
  if (!d) return '<div class="card" id="fn-wrap"><div class="dim" style="padding:14px">กำลังโหลด Marketing Funnel &amp; KPI…</div></div>';
  const stages = d.funnel || [];
  const kpis = d.kpis || [];
  const recs = d.ai_recommendations || [];
  const brands = (d.meta && d.meta.brands) || CM_BRANDS_DEF;
  const rng = d.range || {};

  return `<div id="fn-wrap">
    <div class="card" id="fn-funnel-card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0">🔻 Conversion Tracking — Marketing Funnel ครบ 6 ขั้น</h3>
          <div class="dim" style="font-size:12px;margin-top:2px">ติดตามเส้นทางจาก เห็นคอนเทนต์ → Engagement → เข้าชมหน้าสินค้า → สอบถาม → Qualified Lead → Sales (UTM · GA4 Events · CRM)</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <span class="chip ac">ช่วง ${E(rng.start||'—')} ถึง ${E(rng.end||'—')}</span>
          <select id="fn-plat" style="width:auto;height:30px;padding:2px 9px;font-size:12px">
            ${[['all','ทุกแพลตฟอร์ม'],['facebook','Facebook'],['instagram','Instagram'],['tiktok','TikTok'],['youtube','YouTube'],['website','Website/GA4']].map(([k,l]) => `<option value="${k}" ${FN_PLAT===k?'selected':''}>${l}</option>`).join('')}
          </select>
          <select id="fn-brand" style="width:auto;height:30px;padding:2px 9px;font-size:12px">
            <option value="">ทุกแบรนด์</option>
            ${brands.map(b => `<option value="${E(b)}" ${FN_BRAND===b?'selected':''}>${E(b)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="fn-grid">
        ${stages.map(s => `<div class="fn-step ${s.step===6?'s6':''}">
          <span class="dim" style="font-size:11px">${E(s.label)}</span>
          <b style="font-size:18px;color:${s.step===6?'var(--ok)':'var(--tx)'}">${fmt(s.value)} <span class="dim" style="font-size:11px;font-weight:600">${E(s.unit)}</span></b>
          ${s.rate_from_prev !== null && s.rate_from_prev !== undefined ? `<span class="chip ${s.step===6?'ok':'ac'}" style="width:fit-content">${s.rate_from_prev}% จากขั้นก่อน</span>` : '<span class="chip" style="width:fit-content">จุดเริ่มต้น Funnel</span>'}
          <span class="dim" style="font-size:10.5px">${E(s.source)}</span>
        </div>`).join('')}
      </div>
    </div>

    <div class="card" id="fn-kpi-card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0">🎯 Custom KPI — เป้าหมายแยกตามแพลตฟอร์ม · แบรนด์ · สินค้า · แคมเปญ</h3>
          <div class="dim" style="font-size:12px;margin-top:2px">กำหนด Metric, Target และรอบเวลารายเดือนหรือไตรมาสได้เอง พร้อมระบบอนุมัติเป้าโดยทีม</div>
        </div>
        <button type="button" id="fn-add-kpi" style="padding:6px 12px;font-size:12.5px">+ เพิ่ม Custom KPI</button>
      </div>
      <div class="kpi-grid">
        ${kpis.map(k => `<div class="kpi-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
            <b style="font-size:13.5px">${E(k.title)}</b>
            <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">
              ${k.approved_by ? `<span class="chip ok" title="อนุมัติโดย ${E(k.approved_by)} (${E(k.approved_at||'')})">✓ อนุมัติแล้ว</span>` : `<button type="button" class="ghost" data-kpappr="${k.id}" style="padding:2px 8px;font-size:11px;border-color:rgba(34,197,94,.45);color:var(--ok)">✓ อนุมัติเป้า</button>`}
              <button type="button" class="ghost" data-kped="${k.id}" style="padding:2px 7px;font-size:11px">แก้</button>
              <button type="button" class="ghost" data-kpdel="${k.id}" style="padding:2px 7px;font-size:11px;color:var(--bad)">ลบ</button>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            <span class="chip">${E(k.metric_label)}</span>
            ${k.brand ? `<span class="chip orng">${E(k.brand)}</span>` : ''}
            ${k.product ? `<span class="chip">${E(k.product)}</span>` : ''}
            ${k.platform && k.platform !== 'all' ? `<span class="chip ac">${E(k.platform)}</span>` : ''}
            ${k.campaign ? `<span class="chip purp">${E(k.campaign)}</span>` : ''}
            <span class="chip">${E(k.period_label)} (${k.period_type==='quarter'?'ไตรมาส':'รายเดือน'})</span>
            ${k.source==='ai_recommended' ? '<span class="chip purp">✨ จาก AI แนะนำ</span>' : ''}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px">
            <span>ผลจริง <b>${fmt(k.actual_value)} / ${fmt(k.target_value)} ${E(k.unit)}</b></span>
            <b style="color:${k.on_track?'var(--ok)':'var(--warn)'}">${k.progress_pct}%</b>
          </div>
          <div class="bar" style="margin:0"><i style="width:${Math.min(100, k.progress_pct)}%;background:${k.on_track?'var(--ok)':'var(--ac)'}"></i></div>
          ${k.rationale ? `<div class="dim" style="font-size:11px">หมายเหตุ: ${E(k.rationale)}</div>` : ''}
        </div>`).join('') || '<div class="dim" style="grid-column:1/-1;padding:14px;text-align:center;border:1px dashed var(--bd);border-radius:10px">ยังไม่ได้สร้าง Custom KPI — กดปุ่ม <b>“+ เพิ่ม Custom KPI”</b> ด้านบน หรือกด <b>“✓ อนุมัติใช้เป้านี้”</b> จากข้อเสนอ AI ด้านล่าง</div>'}
      </div>
    </div>

    <div class="card" id="fn-ai-kpi-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0">✨ AI Recommended KPI — เสนอเป้าจากข้อมูลจริงย้อนหลัง 3–6 เดือน</h3>
          <div class="dim" style="font-size:12px;margin-top:2px">แสดง Baseline · Growth Assumption · สูตรคำนวณ · เหตุผล · แหล่งอ้างอิง — หากข้อมูลน้อยกว่า 3 เดือนจะแสดง <b>N/A</b> ไม่ใช้ Benchmark ที่ไม่มีหลักฐาน</div>
        </div>
        <span class="chip warn">ต้องให้ทีมกดอนุมัติก่อนใช้งานจริง</span>
      </div>
      <div class="ai-kgrid">
        ${recs.map((rc, idx) => rc.sufficient ? `
          <div class="ai-krec">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
              <b style="font-size:13px">${E(rc.title)}</b>
              <button type="button" data-aiappr="${idx}" style="padding:4px 10px;font-size:11.5px;background:var(--ok);color:#052e16;border:0;font-weight:800">✓ อนุมัติใช้เป้านี้</button>
            </div>
            <div><b>Baseline:</b> ${fmt(rc.baseline_monthly)} ${E(rc.unit)}/เดือน · <b>เป้าที่เสนอ:</b> <b style="color:var(--ok);font-size:14px">${fmt(rc.recommended_target)} ${E(rc.unit)}/เดือน (+${rc.growth_assumption_pct}%)</b></div>
            <div class="dim"><b>สูตรคำนวณ:</b> <code>${E(rc.formula)}</code></div>
            <div class="dim"><b>เหตุผล:</b> ${E(rc.rationale)}</div>
            <div class="dim" style="font-size:11px"><b>แหล่งอ้างอิง:</b> ${E(rc.source)} (ข้อมูลจริง ${rc.history_days} วัน)</div>
          </div>` : `
          <div class="ai-kna">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <b style="color:var(--warn);font-size:13px">⚠ ${E(rc.title)}</b>
              <span class="chip bad">N/A (ข้อมูลไม่พอ)</span>
            </div>
            <div>${E(rc.rationale)}</div>
            <div class="dim" style="font-size:11px"><b>แหล่งอ้างอิง:</b> ${E(rc.source)} · เกณฑ์ขั้นต่ำ ≥ ${rc.min_span_days} วัน (3 เดือน)</div>
          </div>`).join('')}
      </div>
    </div>
  </div>`;
}

function wireFunnelKpi(){
  if (!APP.funnelKpi) loadFunnelKpi(false);
  if ($('fn-plat')) $('fn-plat').onchange = e => { FN_PLAT = e.target.value; loadFunnelKpi(true); };
  if ($('fn-brand')) $('fn-brand').onchange = e => { FN_BRAND = e.target.value; loadFunnelKpi(true); };
  if ($('fn-add-kpi')) $('fn-add-kpi').onclick = () => openKpiModal(null);
  $('page').querySelectorAll('[data-kped]').forEach(b => b.onclick = () => {
    const it = ((APP.funnelKpi && APP.funnelKpi.kpis) || []).find(x => Number(x.id) === +b.dataset.kped);
    if (it) openKpiModal(it);
  });
  $('page').querySelectorAll('[data-kpappr]').forEach(b => b.onclick = async () => {
    const r = await api('/api/kpis', {method:'POST', body:{action:'approve', id:+b.dataset.kpappr}});
    if (r && r.ok) { toast('อนุมัติ Custom KPI เรียบร้อย ✓', 'ok'); loadFunnelKpi(true); }
  });
  $('page').querySelectorAll('[data-kpdel]').forEach(b => b.onclick = async () => {
    const r = await api('/api/kpis', {method:'POST', body:{action:'delete', id:+b.dataset.kpdel}});
    if (r && r.ok) { toast('ลบ Custom KPI แล้ว', 'ok'); loadFunnelKpi(true); }
  });
  $('page').querySelectorAll('[data-aiappr]').forEach(b => b.onclick = async () => {
    const rc = ((APP.funnelKpi && APP.funnelKpi.ai_recommendations) || [])[+b.dataset.aiappr];
    if (!rc || !rc.sufficient) return;
    const r = await api('/api/kpis', {method:'POST', body:{
      action:'approve_ai',
      title: rc.title,
      metric: rc.metric,
      target_value: rc.recommended_target,
      unit: rc.unit,
      period_type: 'month',
      platform: FN_PLAT || 'all',
      brand: FN_BRAND || '',
      rationale: `${rc.formula} | อ้างอิง: ${rc.source}`,
    }});
    if (r && r.ok) { toast(`อนุมัติและบันทึกเป้าหมาย "${rc.title}" เรียบร้อย ✓`, 'ok'); loadFunnelKpi(true); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  });
}

R.marketing = function(){
  if (prefs.mkView === 'tool' && prefs.mkSub === 'funnel') return renderFunnelKpiPane();
  const mkView = (prefs.mkView === 'tool' && prefs.mkSub === 'swipe') ? 'tool' : 'platform';  // captions + CTA folded into the platform overview
  const pf = prefs.mkPlat || '';
  const tab = 'swipe';
  const d = APP.dash || {}, cur = d.current || {}, chFol = (d.channel_stats && d.channel_stats.followers) || {};
  const allPosts = APP.posts.length ? APP.posts : ((APP.dash && APP.dash.top_posts) || []);
  const stBr = prefs.stBrand || '';
  const ST_BRANDS = ['Avision','CZUR','ABBYY','Microtek','Contex','SOL 3D'];
  const postMatchesBrand = (p, br) => {
    if (!br) return true;
    const bl = br.toLowerCase();
    return String(p.brand||'').toLowerCase() === bl || `${p.brand||''} ${p.campaign||''} ${p.title||''}`.toLowerCase().includes(bl);
  };
  const rowsByPlat = pf ? allPosts.filter(p => (p.platform||'').toLowerCase() === pf) : allPosts;
  const rows = stBr ? rowsByPlat.filter(p => postMatchesBrand(p, stBr)) : rowsByPlat;
  const stByBrand = {};
  ST_BRANDS.forEach(b => { stByBrand[b] = rowsByPlat.filter(p => postMatchesBrand(p, b)).length; });
  const med = Math.max(1, medianOf(rows.map(r => r.views)));
  const comps = APP.competitors || [];
  const ever = APP.evergreen || [];

  const calcCap = list => CAP_FEATS.map(([name, fn]) => {
    const w = list.filter(r => fn(String(r.title||'')));
    const wo = list.filter(r => !fn(String(r.title||'')));
    const mw = medianOf(w.map(r => r.views)), mwo = medianOf(wo.map(r => r.views));
    const lift = (mw && mwo) ? +(mw / mwo).toFixed(2) : null;
    return {name, nw:w.length, mw, lift};
  }).sort((a,b) => (b.lift||0) - (a.lift||0));

  const calcHeat = list => {
    const now = new Date(), heat = [], byDay = {};
    list.filter(isRealPost)
      .forEach(r => { const ds = String(r.published_at||'').slice(0,10); if (ds) (byDay[ds] = byDay[ds] || []).push(r); });
    let emptyDays = 0, maxGap = 0, curGap = 0;
    for (let i = 29; i >= 0; i--) {
      const dd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      // local date (toISOString is UTC and shifts the day back by one in UTC+7)
      const ds = `${dd.getFullYear()}-${String(dd.getMonth()+1).padStart(2,'0')}-${String(dd.getDate()).padStart(2,'0')}`;
      const items = byDay[ds] || [], n = items.length;
      if (!n) { emptyDays++; curGap++; maxGap = Math.max(maxGap, curGap); } else curGap = 0;
      heat.push({ds, day:dd.getDate(), n, items});
    }
    return {heat, emptyDays, maxGap, posted30: heat.reduce((a,b)=>a+b.n,0)};
  };
  // 30-day grid; click a day to list the clips posted that day
  const heatHtml = heat => {
    const sel = heat.find(h => h.ds === HEAT_SEL);
    return `<div id="heat-wrap"><div class="heat-grid">${heat.map(h=>`<div class="heat-c ${h.n>=2?'h2':h.n===1?'h1':''}" data-heat="${h.ds}" title="${thDate(h.ds)}: ${h.n} คลิป" style="cursor:pointer${h.ds===HEAT_SEL?';outline:2px solid var(--ac);outline-offset:1px':''}">${h.day}</div>`).join('')}</div>
    <div style="margin-top:12px">${sel ? `<div style="font-weight:700;margin-bottom:6px">${thDate(sel.ds)} · ${sel.n} คลิป</div>${sel.items.map(r => `<div class="row" style="flex-wrap:nowrap">${plogo(r.platform,16)}<span class="t ell">${clipTitleHtml(r)}<div class="dim">${fmt(r.views)} วิว</div></span></div>`).join('') || '<div class="dim">วันนี้ไม่ได้ลงคลิป</div>'}` : '<div class="dim" style="font-size:12.5px">กดที่วันที่เพื่อดูว่าวันนั้นลงคลิปอะไรบ้าง</div>'}</div></div>`;
  };

  const mkByPlat = {};
  allPosts.forEach(p => { const k = (p.platform||'').toLowerCase(); mkByPlat[k] = (mkByPlat[k]||0) + 1; });
  const mkCurPl = PLAT_LIST.find(x => x.k === pf);
  const mkPlatLbl = mkCurPl ? mkCurPl.name : 'ทุกช่อง';
  const mkPlatCnt = mkCurPl ? (mkByPlat[mkCurPl.k] || 0) : allPosts.length;

  // Unified platform dashboard: works for BOTH "ทุกช่อง" (all 4 platforms) AND any single platform via the ทุกช่อง dropdown
  if (mkView === 'platform') {
    const isAll = !pf;
    const plObj = isAll ? {k:'all', name:'ทุกแพลตฟอร์ม'} : (PLAT_LIST.find(x => x.k === pf) || {k:pf, name:PLAT_NAME[pf]||pf});
    let totalV = 0;
    if (isAll) {
      PLAT_LIST.forEach(pl => {
        const pr = allPosts.filter(p => (p.platform||'').toLowerCase() === pl.k);
        let tv = pr.reduce((a,b)=>a+Number(b.views||0),0);
        if (pl.k==='facebook' && cur.fb_views) tv = Math.max(tv, Number(cur.fb_views));
        if (pl.k==='youtube' && cur.yt_views) tv = Math.max(tv, Number(cur.yt_views));
        totalV += tv;
      });
    } else {
      totalV = rows.reduce((a,b)=>a+Number(b.views||0),0);
      if (pf==='facebook' && cur.fb_views) totalV = Math.max(totalV, Number(cur.fb_views));
      if (pf==='youtube' && cur.yt_views) totalV = Math.max(totalV, Number(cur.yt_views));
    }
    const platMed = {};
    PLAT_LIST.forEach(pl => {
      const pr = allPosts.filter(p => (p.platform||'').toLowerCase() === pl.k);
      platMed[pl.k] = Math.max(1, medianOf(pr.map(r => r.views)));
    });
    const capRows = calcCap(rows);
    const {heat, emptyDays, maxGap, posted30} = calcHeat(rows);
    const swipes = rows.map(r => {
      const baseM = isAll ? (platMed[(r.platform||'').toLowerCase()] || med) : med;
      return {...r, x: +(Number(r.views||0) / baseM).toFixed(1)};
    }).sort((a,b) => isAll ? (b.x - a.x || Number(b.views||0) - Number(a.views||0)) : (Number(b.views||0) - Number(a.views||0)));
    const viralCount = swipes.filter(s => s.x >= 1.5).length;
    const folNow = isAll
      ? PLAT_LIST.reduce((s, pl) => s + Number((chFol[pl.k] && chFol[pl.k].now) || 0), 0)
      : Number((chFol[pf] && chFol[pf].now) || 0);
    const ctaIdx = isAll ? 0 : Math.max(0, PLAT_LIST.findIndex(x => x.k === pf));
    const ctaTxt = CTA_LINES[(ctaIdx + MK_CTA_OFF) % CTA_LINES.length] || CTA_LINES[0];

    return `
    <div class="card" style="position:relative;z-index:55;overflow:visible;margin-bottom:14px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:10px">
          ${isAll ? `<span style="width:28px;height:28px;border-radius:8px;background:var(--ac-soft);color:var(--ac-ink);display:inline-grid;place-items:center">${svg('globe')}</span>` : plogo(pf,26)}
          <div>
            <b style="font-size:18px">${E(plObj.name)}</b>
            <div class="dim" style="font-size:12.5px">${isAll ? 'หน้าวิเคราะห์การตลาดรวมทุกแพลตฟอร์ม' : `หน้าวิเคราะห์การตลาดเฉพาะช่อง ${E(plObj.name)}`} · ${rows.length} คลิป · ฟรี 0 โทเคน</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        </div>
      </div>
      ${isAll ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;padding-top:9px;border-top:1px solid var(--bd)">
        <span class="dim" style="font-size:11.5px;margin-right:2px">เปิดช่องจริง:</span>
        ${PLAT_LIST.map(pl => `<a href="${E(platUrl(pl.k))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;border:1px solid var(--bd);background:var(--surf3);color:var(--tx2);text-decoration:none;font-size:11.5px;font-weight:600">${plogo(pl.k,13)} ${pl.name} ↗</a>`).join('')}
      </div>` : ''}
    </div>
    <div class="grid g4" style="margin-bottom:14px">
      <div class="card kpi"><div class="dim">ยอดวิวรวม (${isAll?'ทุกช่อง':E(plObj.name)})</div><div class="v">${fmt(totalV)}</div><span class="chip ac">${rows.length} คลิป</span></div>
      <div class="card kpi"><div class="dim">ยอดวิวปกติ / คลิป</div><div class="v">${fmt(med)}</div><span class="chip">${isAll?'เกณฑ์รวมทุกช่อง':'เกณฑ์ช่องนี้'}</span></div>
      <div class="card kpi"><div class="dim">ลงคลิปใน 30 วัน</div><div class="v">${posted30} คลิป</div><span class="chip ${emptyDays<=10?'ok':'warn'}">เว้นห่างสุด ${maxGap} วัน</span></div>
      <div class="card kpi"><div class="dim">${folNow ? (isAll?'ผู้ติดตามรวม 4 ช่อง':'ผู้ติดตามปัจจุบัน') : 'โพสต์/คลิปเด่น'}</div><div class="v">${folNow?fmt(folNow):viralCount+' คลิป'}</div><span class="chip ok">${folNow?`คลิปปัง ${viralCount} คลิป`:'ฮุกเด่นพร้อมต่อยอด'}</span></div>
    </div>
    <div class="grid g2" style="margin-bottom:14px">
      <div class="card">
        <h3>🔥 ${isAll ? 'โพสต์ & คลิปเด่นรวมทุกแพลตฟอร์ม' : `โพสต์ & คลิปเด่นของ ${E(plObj.name)}`}</h3>
        ${swipes.slice(0, 6).map(s => `<div class="row" style="flex-wrap:nowrap">
          ${postThumbHtml(s, 42)}
          ${isAll ? plogo(s.platform,16) : ''}
          ${postFmtBadgeHtml(s)}
          <span class="t ell">${clipTitleHtml(s)}<div class="dim">${fmt(s.views)} วิว · ${thDate(s.published_at)}</div></span>
          <button type="button" class="ghost" data-cpcta="${E(s.title)}" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;flex:none;padding:4px 9px;font-size:11.5px">${svg('copy')} ใช้เป็นแบบ</button>
        </div>`).join('') || `<div class="dim">ยังไม่มีข้อมูลโพสต์ของ ${E(plObj.name)}</div>`}
      </div>
      <div class="card">
        <h3>📝 ${isAll ? 'สูตรแคปชันที่ได้ผลรวมทุกช่อง' : `สูตรแคปชันที่ได้ผลใน ${E(plObj.name)}`}</h3>
        ${capRows.map(c => `<div class="row">
          <span class="t"><b>${E(c.name)}</b><div class="dim">${c.nw} คลิป · ยอดวิวปกติ ${fmt(c.mw)} วิว</div></span>
          ${c.lift!=null?`<span class="chip ${c.lift>=1.2?'ok':c.lift<=0.85?'warn':''}">${c.lift}×</span>`:'<span class="dim">—</span>'}
        </div>`).join('')}
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)">
          <div class="dim" style="margin-bottom:6px">📌 ประโยค CTA ปักหมุดแนะนำ (1 คลิก):</div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span id="mk-cta-txt" style="flex:1;font-size:13px;color:var(--ac-ink)">${E(ctaTxt)}</span>
            <button type="button" class="ghost" data-ctanext="${ctaIdx}" title="สลับเป็นประโยคอื่น" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;flex:none;padding:4px 10px;font-size:12px">${svg('refresh')} สลับ</button>
            <button type="button" class="ghost" id="mk-cta-copy" data-cpcta="${E(ctaTxt)}" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;flex:none;padding:4px 10px;font-size:12px">${svg('copy')} คัดลอก</button>
          </div>
        </div>
      </div>
    </div>
    ${stDeepCard(rows)}`;
  }

  // Dedicated single-tool view (no big duplicate header or redundant tab bars)
  const capRows = calcCap(rows);
  const {heat, emptyDays, maxGap, posted30} = calcHeat(rows);
  const swipes = rows.map(r => ({...r, x: +(Number(r.views||0) / med).toFixed(1)})).filter(r => r.x >= 1.5).sort((a,b) => b.x - a.x);
  const pfSelect = '';

  if (tab === 'captions') return `
  <div class="card">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <div><b style="font-size:17px">📝 แคปชันแบบไหนได้ผล</b><div class="dim" style="font-size:12.5px">เทียบกับยอดวิวปกติ ${fmt(med)} วิว/คลิป · ฟรี 0 โทเคน</div></div>
      ${pfSelect}
    </div>
    <table><thead><tr><th>รูปแบบแคปชัน / พาดหัว</th><th>จำนวนคลิป</th><th>ยอดวิวปกติของกลุ่มนี้</th><th>แรงยกเทียบกลุ่มที่ไม่มี</th></tr></thead>
    <tbody>${capRows.map(c=>`<tr><td><b>${E(c.name)}</b></td><td>${c.nw} คลิป</td><td>${fmt(c.mw)} วิว</td><td>${c.lift!=null?`<span class="chip ${c.lift>=1.2?'ok':c.lift<=0.85?'warn':''}">${c.lift}×</span>`:'<span class="dim">ข้อมูลยังไม่พอ</span>'}</td></tr>`).join('')}</tbody></table>
  </div>`;

  if (tab === 'consistency') return `
  <div class="grid g3" style="margin-bottom:14px">
    <div class="card kpi"><div class="dim">คลิปที่ลงใน 30 วัน</div><div class="v">${posted30} คลิป</div></div>
    <div class="card kpi"><div class="dim">วันว่างที่ไม่ได้ลง</div><div class="v">${emptyDays} วัน</div></div>
    <div class="card kpi"><div class="dim">ช่วงเว้นห่างยาวสุด</div><div class="v">${maxGap} วัน</div></div>
  </div>
  <div class="card">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <h3 style="margin:0">📆 ตารางความสม่ำเสมอ 30 วันล่าสุด</h3>
      ${pfSelect}
    </div>
    ${heatHtml(heat)}
  </div>`;

  if (tab === 'cta') return `
  <div class="card">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div><b style="font-size:17px">📌 ประโยค CTA ปักหมุดคอมเมนต์</b><div class="dim" style="font-size:12.5px">กดคัดลอกแล้ววางปักหมุดใต้คลิปได้เลย · ฟรี 0 โทเคน</div></div>
      ${pfSelect}
    </div>
    ${rows.slice(0, 8).map((r,i) => {
      const cta = CTA_LINES[i % CTA_LINES.length];
      return `<div class="row" style="flex-wrap:wrap">
        ${plogo(r.platform,17)}
        <div class="t" style="min-width:200px">${clipTitleHtml(r)}<div style="font-size:13px;color:var(--ac-ink);margin-top:2px">📌 ${E(cta)}</div></div>
        <button type="button" class="ghost" data-cpcta="${E(cta)}" style="padding:4px 10px;font-size:12px">${svg('copy')} คัดลอก CTA</button>
      </div>`;
    }).join('') || '<div class="dim">ยังไม่มีรายการคลิป</div>'}
  </div>`;

  if (tab === 'swipe') return `
  <div class="card">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div><b style="font-size:17px">🔥 คลังฮุก &amp; ชื่อปัง (${swipes.length} โพสต์/คลิป)</b><div class="dim" style="font-size:12.5px">โพสต์และคลิปที่ได้ ≥1.5× ยอดวิวปกติ (${fmt(med)} วิว) · คลิกรูปปกเพื่อดูใหญ่</div></div>
      ${pfSelect}
    </div>
    <div id="mk-list">${(() => {
      mkLoad();
      const pages = Math.max(1, Math.ceil(swipes.length / MK_N)), cur = Math.min(MK_PG, pages - 1);
      const rowsHtml = swipes.slice(cur * MK_N, (cur + 1) * MK_N).map(s=>`<div class="row" style="flex-wrap:wrap">
      ${postThumbHtml(s, 46)}
      ${plogo(s.platform,17)}
      ${postFmtBadgeHtml(s)}
      <span class="t">${clipTitleHtml(s)}<div class="dim">${fmt(s.views)} วิว · ${thDate(s.published_at)}</div></span>
      <button type="button" class="ghost" data-cpcta="${E(s.title)}" style="padding:4px 9px;font-size:12px">${svg('copy')} ใช้เป็นแบบ</button>
    </div>`).join('') || '<div class="dim">ยังไม่มีโพสต์ที่ทำยอดเกิน 1.5× ยอดวิวปกติ</div>';
      const pager = swipes.length <= 10 ? '' : `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px">
        <div class="stn">${[10, 25, 50].map(n => `<button type="button" class="${MK_N===n?'on':''}" data-mkn="${n}">${n}</button>`).join('')}</div>
        <div class="dim" style="font-size:12.5px;display:flex;align-items:center;gap:8px">
          <span>${cur * MK_N + 1}–${Math.min(swipes.length, (cur + 1) * MK_N)} จาก ${swipes.length} คลิป</span>
          <button type="button" class="ghost" data-mkpg="${cur - 1}" ${cur<=0?'disabled':''} style="padding:3px 10px">‹</button>
          <span>${cur + 1}/${pages}</span>
          <button type="button" class="ghost" data-mkpg="${cur + 1}" ${cur>=pages-1?'disabled':''} style="padding:3px 10px">›</button>
        </div></div>`;
      return rowsHtml + pager;
    })()}</div>
  </div>`;

  return `
  <div class="grid g21" style="margin-bottom:14px">
    <div class="grid g2" style="align-content:start">${comps.map(c => `<div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
        <span style="display:inline-flex;align-items:center;gap:6px">${plogo(c.platform,16)} <b>${E(c.brand_name)}</b></span>
        <span class="chip ${c.is_outlier?'ok':'ac'}">${c.outlier_x}× วิวปกติ</span>
      </div>
      <div style="font-weight:700;margin-bottom:6px">${E(c.title)}</div>
      <div class="dim" style="margin-bottom:6px">ยอดวิว <b>${fmt(c.views)}</b> (ยอดวิวปกติ ${fmt(c.baseline_views)})</div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        ${c.source_url?`<a href="${E(c.source_url)}" target="_blank" rel="noopener" style="font-size:12px">เปิดดูโพสต์ ↗</a>`:'<span></span>'}
        <button type="button" class="ghost" data-compdel="${c.id}" style="padding:3px 8px;font-size:11.5px">ลบ</button>
      </div>
    </div>`).join('') || '<div class="card dim">ยังไม่มีรายการคู่แข่ง</div>'}</div>
    <div class="card">
      <h3>${svg('plus')} เพิ่มโพสต์คู่แข่ง</h3>
      <div style="display:grid;gap:8px">
        <input id="cp-brand" placeholder="ชื่อเพจ / ช่องคู่แข่ง">
        <select id="cp-plat">${PLAT_LIST.map(p=>`<option value="${p.k}">${p.name}</option>`).join('')}</select>
        <input id="cp-title" placeholder="หัวข้อคอนเทนต์ที่ปัง">
        <div class="grid g2" style="gap:8px"><input type="number" id="cp-views" value="35000" placeholder="ยอดวิว"><input type="number" id="cp-base" value="10000" placeholder="ยอดวิวปกติ"></div>
        <button type="button" id="cp-add">${svg('save')} บันทึกคู่แข่ง</button>
      </div>
    </div>
  </div>
  <div class="card">
    <h3>${svg('refresh')} คิวรีโพสต์คลิปปัง Evergreen (${ever.length})</h3>
    ${ever.map(p=>`<div class="row">${plogo(p.platform,16)}<span class="t ell">${clipTitleHtml(p)}</span><span class="dim">${fmt(p.views)} วิว</span></div>`).join('') || '<div class="dim">ยังไม่มีคิว Evergreen</div>'}
  </div>`;
};

const _mkBody = R.marketing;
function mkBarHtml(){
  const pf = prefs.mkPlat || '';
  const all = APP.posts.length ? APP.posts : ((APP.dash && APP.dash.top_posts) || []), by = {};
  all.forEach(p => { const k = (p.platform || '').toLowerCase(); by[k] = (by[k] || 0) + 1; });
  const cp = PLAT_LIST.find(x => x.k === pf);
  return `<div class="card" id="mk-bar" style="position:relative;z-index:56;overflow:visible;margin-bottom:14px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <div class="pm-dd">
        <button type="button" class="pm-dd-btn ${MK_DD==='plat'?'open':''} ${pf?'has-f':''}" data-mkdd="plat"><span class="pm-dd-lbl">${pf ? plogo(pf,15) : ''}${E(cp ? cp.name : 'ทุกช่อง')}${pf ? ` (${by[pf] || 0})` : ''}</span>${ST_IC_CHEV}</button>
        ${MK_DD==='plat' ? `<div class="pm-dd-menu">
          <button type="button" class="pm-dd-it ${!pf?'on':''}" data-mkpf="">${svg('globe')} ทุกช่อง <span class="bd">${all.length}</span></button>
          <div class="pm-dd-sep"></div>
          ${PLAT_LIST.map(pl => `<button type="button" class="pm-dd-it ${pf===pl.k?'on':''}" data-mkpf="${pl.k}">${plogo(pl.k,15)} ${pl.name} <span class="bd">${by[pl.k] || 0}</span></button>`).join('')}
        </div>` : ''}
      </div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      ${pf ? platOpenLink(pf, `เปิดช่อง ${cp ? cp.name : pf}`, 'padding:6px 11px;font-size:12px') : ''}
      <button type="button" class="ghost" id="mk-sync-pf" data-pf="${pf || 'all'}" style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;padding:6px 12px;font-size:12px">${svg('refresh')} ${pf ? `ซิงก์ ${E(cp ? cp.name : pf)}` : 'ซิงก์ทุกช่อง'}</button>
    </div>
  </div>`;
}
R.marketing = function(){ return (prefs.mkView === 'tool' && prefs.mkSub === 'funnel') ? _mkBody() : (mkBarHtml() + _mkBody()); };
// opening/closing the toolbar menus swaps only the toolbar (a whole-page render flashed)
function mkBarRefresh(){
  const nw = new DOMParser().parseFromString(R.marketing(), 'text/html').getElementById('mk-bar'), cur = $('mk-bar');
  if (!nw || !cur) return renderPage();
  cur.innerHTML = nw.innerHTML; wireMkBar();
}
function wireMkBar(){
  const bar = $('mk-bar'); if (!bar) return;
  bar.querySelectorAll('[data-mkdd]').forEach(b => b.onclick = e => { e.stopPropagation(); MK_DD = MK_DD === b.dataset.mkdd ? '' : b.dataset.mkdd; mkBarRefresh(); });
  bar.querySelectorAll('[data-mkpf]').forEach(b => b.onclick = e => { e.stopPropagation(); MK_DD = ''; prefs.mkPlat = b.dataset.mkpf; MK_PG = 0; mkKeep(); renderPage(); });
  if ($('mk-sync-pf')) $('mk-sync-pf').onclick = () => syncConnector($('mk-sync-pf').dataset.pf || 'all');
}
W.marketing = function(){
  wireMkBar();
  _W_marketing();
};
// paging swaps only the list (a whole-page render flashed and jumped to the top)
// picking a day swaps only the heatmap block (a whole-page render flashed)
function wireHeat(){
  $('page').querySelectorAll('[data-heat]').forEach(c => c.onclick = () => {
    HEAT_SEL = HEAT_SEL === c.dataset.heat ? '' : c.dataset.heat;
    const nw = new DOMParser().parseFromString(R.marketing(), 'text/html').getElementById('heat-wrap'), cur = $('heat-wrap');
    if (!nw || !cur) return renderPage();
    cur.innerHTML = nw.innerHTML; wireHeat();
  });
}
function mkListRefresh(){
  const nw = new DOMParser().parseFromString(R.marketing(), 'text/html').getElementById('mk-list'), cur = $('mk-list');
  if (!nw || !cur) return renderPage();
  cur.innerHTML = nw.innerHTML; wireMkList();
}
function wireMkList(){
  const box = $('mk-list'); if (!box) return;
  box.querySelectorAll('[data-mkn]').forEach(b => b.onclick = () => { MK_N = +b.dataset.mkn; MK_PG = 0; mkKeep(); mkListRefresh(); });
  box.querySelectorAll('[data-mkpg]').forEach(b => b.onclick = () => { MK_PG = Math.max(0, +b.dataset.mkpg); mkKeep(); mkListRefresh(); });
  box.querySelectorAll('[data-cpcta]').forEach(b => b.onclick = async () => { await copyTextSafe(b.dataset.cpcta); toast('คัดลอกข้อความแล้ว ✓', 'ok'); });
  wirePostMediaClicks(box);
}
function _W_marketing(){
  if (prefs.mkView === 'tool' && prefs.mkSub === 'funnel') { wireFunnelKpi(); return; }
  wireMkList();
  wirePostMediaClicks($('page'));
  wireStDeep();
  if (!APP.dash) loadDash(false);
  if (!APP.loaded.posts) loadPostsAndCalendar(false);
  if (!APP.loaded.comp) loadCompetitors(false);
  $('page').querySelectorAll('[data-mkp]').forEach(b => b.onclick = () => { prefs.mkView = 'platform'; prefs.mkPlat = b.dataset.mkp; savePrefs(); renderPage(); });
  $('page').querySelectorAll('[data-mks]').forEach(b => b.onclick = () => { prefs.mkView = 'tool'; prefs.mkSub = b.dataset.mks; savePrefs(); renderPage(); });
  if ($('mk-inline-pf')) $('mk-inline-pf').onchange = e => { prefs.mkPlat = e.target.value; savePrefs(); renderPage(); };
  wireHeat();
  $('page').querySelectorAll('[data-cpcta]').forEach(b => b.onclick = async () => { await copyTextSafe(b.dataset.cpcta); toast('คัดลอกข้อความแล้ว ✓', 'ok'); });
  $('page').querySelectorAll('[data-ctanext]').forEach(b => b.onclick = () => {   // cycle the 4 canned CTA lines in place (no re-render)
    MK_CTA_OFF = (MK_CTA_OFF + 1) % CTA_LINES.length;
    const t = CTA_LINES[(+b.dataset.ctanext + MK_CTA_OFF) % CTA_LINES.length];
    if ($('mk-cta-txt')) $('mk-cta-txt').textContent = t;
    if ($('mk-cta-copy')) $('mk-cta-copy').dataset.cpcta = t;
  });
  $('page').querySelectorAll('[data-compdel]').forEach(b => b.onclick = async () => {
    const r = await api('/api/competitors', {method:'POST', body:{action:'delete', id:+b.dataset.compdel}});
    if (r && r.ok) { toast('ลบรายการคู่แข่งแล้ว', 'ok'); loadCompetitors(true); }
  });
  if ($('cp-add')) $('cp-add').onclick = async () => {
    const brand_name = ($('cp-brand').value||'').trim(), title = ($('cp-title').value||'').trim();
    if (!brand_name || !title) return toast('กรอกชื่อคู่แข่งและหัวข้อก่อนครับ', 'warn');
    const r = await api('/api/competitors', {method:'POST', body:{brand_name, platform:$('cp-plat').value, title, views:+($('cp-views').value||0), baseline_views:+($('cp-base').value||5000)}});
    if (r && r.ok) { toast('บันทึกคู่แข่งเรียบร้อย ✓', 'ok'); loadCompetitors(true); }
  };
};

// ============================================================================
// 5. GOAL — เป้าหมาย & YPP (ถอดแบบจาก Mail megel_goal.py + Live /api/goals)
// ============================================================================
// 5. GOAL — เป้าหมาย & เปิดสร้างรายได้ 4 แพลตฟอร์ม (YT · TT · FB · IG + เป้ารายเดือน)
// ============================================================================
R.goal = function(){
  const d = APP.dash || {}, cur = d.current || {};
  const ser = (d.series && d.series.current) || [];
  const goals = APP.goals || [];
  const allPosts = APP.posts.length ? APP.posts : (d.top_posts || []);
  const chStats = d.channel_stats || {};
  const chYpp = chStats.ypp || {};
  const chFol = chStats.followers || {};
  const hasReal = !!chStats.has_real_data;
  const fallback = lsGet('ypp_cfg', {subs:420, subs_day:3.5, shorts90:Math.max(185000, Number(cur.yt_views||0)*3), hours365:680, tt_fol:640, fb_fol:1250, ig_fol:380});
  const ypp = hasReal ? {
    subs: Number(chYpp.subs || 0),
    subs_day: Number(chYpp.net_day || 0),
    shorts90: Number(chYpp.shorts90 || 0),
    hours365: Number(chYpp.hours365 || 0),
    tt_fol: Number((chFol.tiktok && chFol.tiktok.now) || 0),
    fb_fol: Number((chFol.facebook && chFol.facebook.now) || 0),
    ig_fol: Number((chFol.instagram && chFol.instagram.now) || 0),
  } : fallback;

  const cutIso = days => { const dt = new Date(); dt.setDate(dt.getDate() - days); return dt.toISOString().slice(0, 10); };
  const cut30 = cutIso(30), cut60 = cutIso(60);
  const pStats = {};
  PLAT_LIST.forEach(pl => {
    const pr = allPosts.filter(p => (p.platform || '').toLowerCase() === pl.k);
    const r30 = pr.filter(p => String(p.published_at || '').slice(0, 10) >= cut30);
    const r60 = pr.filter(p => String(p.published_at || '').slice(0, 10) >= cut60);
    pStats[pl.k] = {
      fol: Number((chFol[pl.k] && chFol[pl.k].now) || (pl.k==='youtube'?ypp.subs:pl.k==='tiktok'?ypp.tt_fol:pl.k==='facebook'?ypp.fb_fol:ypp.ig_fol) || 0),
      rate: Number((chFol[pl.k] && chFol[pl.k].rate) || (pl.k==='youtube'?ypp.subs_day:0) || 0),
      v30: r30.reduce((a, b) => a + Number(b.views || 0), 0),
      c30: r30.length,
      v60: r60.reduce((a, b) => a + Number(b.views || 0), 0),
      c60: r60.length,
      totalV: pr.reduce((a, b) => a + Number(b.views || 0), 0),
    };
  });

  const etaDate = days => { const dt = new Date(); dt.setDate(dt.getDate() + Math.round(days)); return thDate(dt.toISOString().slice(0,10)); };
  const folProgressLine = (now, target, rate) => {
    const left = Math.max(0, target - now);
    if (left <= 0) return `<b style="color:var(--ok)">ผ่านเกณฑ์ ${fmt(target)} แล้ว ✓</b>`;
    const rTxt = rate > 0 ? `+${rate}/วัน · ` : '';
    if (rate > 0.01) {
      const days = Math.ceil(left / rate);
      if (days > 3650) return `${rTxt}ขาดอีก <b>${fmt(left)}</b> คน · ต้องเร่งอัตราโตเพิ่ม`;
      return `${rTxt}ขาดอีก <b>${fmt(left)}</b> คน · คาดถึงประมาณ <b>${etaDate(days)}</b> (~${fmt(days)} วัน)`;
    }
    return `ขาดอีก <b>${fmt(left)}</b> คน (คิดเป็น ${Math.round(100 * now / Math.max(1, target))}%)`;
  };
  const pctW = (now, target, minW=2) => Math.min(100, Math.max(minW, Math.round(1000 * now / Math.max(1, target)) / 10));

  const sPace = hasReal && chYpp.shorts_pace ? Number(chYpp.shorts_pace) : Math.max(1, Math.round(ypp.shorts90 / 90));
  const hPace = hasReal && chYpp.hours_pace ? Number(chYpp.hours_pace) : Math.max(0.1, +(ypp.hours365 / 365).toFixed(1));
  const needS = Math.round(10000000 / 90), needH = +(4000 / 365).toFixed(1);
  const xS = sPace > 0 ? +(needS / sPace).toFixed(1) : 999, xH = hPace > 0 ? +(needH / hPace).toFixed(1) : 999;
  const bestKey = xS <= xH ? 'shorts' : 'hours';
  const daily7 = chStats.daily_7d || [];

  const pf = prefs.goalPf || '';
  const curPl = PLAT_LIST.find(x => x.k === pf);
  const totalFol = PLAT_LIST.reduce((s, pl) => s + pStats[pl.k].fol, 0);

  const ytCard = `
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <h3 style="margin:0;display:inline-flex;align-items:center;gap:7px">${plogo('yt',20)} YouTube Partner Program (YPP)</h3>
      <div style="display:inline-flex;align-items:center;gap:6px"><span class="chip ${ypp.subs>=1000?'ok':'ac'}">${fmt(ypp.subs)} / 1,000 ซับ</span>${platOpenLink('youtube','เปิดช่อง')}</div>
    </div>
    <div class="gpath">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>1) ผู้ติดตาม (ต้องมี)</b><b>${fmt(ypp.subs)} / 1,000 คน</b></div>
      <div class="gbar"><div class="subs" style="width:${pctW(ypp.subs, 1000)}%"></div></div>
      <div class="dim">${folProgressLine(ypp.subs, 1000, ypp.subs_day)}</div>
    </div>
    <div style="margin:8px 0 4px;font-size:12.5px"><b>2) อย่างใดอย่างหนึ่ง</b> <span class="dim">— ⭐ = ทางที่ใกล้กว่า</span></div>
    <div class="gpath ${bestKey==='shorts'?'best':''}">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>${bestKey==='shorts'?'⭐ ':''}วิว Shorts 90 วัน</b><span>${fmt(ypp.shorts90)} / 10,000,000 วิว</span></div>
      <div class="gbar"><div class="gold" style="width:${pctW(ypp.shorts90, 10000000, 1.5)}%"></div></div>
      <div class="dim">ต้องได้ <b>${fmt(needS)} วิว/วัน</b> · ตอนนี้เฉลี่ย ${fmt(sPace)} วิว/วัน → เพิ่ม <b>${xS}×</b></div>
    </div>
    <div class="gpath ${bestKey==='hours'?'best':''}">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>${bestKey==='hours'?'⭐ ':''}ชั่วโมงดูคลิปยาว 365 วัน</b><span>${fmt(ypp.hours365)} / 4,000 ชม.</span></div>
      <div class="gbar"><div class="gold" style="width:${pctW(ypp.hours365, 4000, 1.5)}%"></div></div>
      <div class="dim">ต้องได้ <b>${needH} ชม./วัน</b> · ตอนนี้เฉลี่ย ${hPace} ชม./วัน → เพิ่ม <b>${xH}×</b></div>
    </div>
  </div>`;

  const tt = pStats.tiktok;
  const ttCard = `
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <h3 style="margin:0;display:inline-flex;align-items:center;gap:7px">${plogo('tt',20)} TikTok (LIVE / Shop &amp; Creator Rewards)</h3>
      <div style="display:inline-flex;align-items:center;gap:6px"><span class="chip ${tt.fol>=1000?'ok':'ac'}">${tt.fol>=1000?'ผ่านขั้น 1 แล้ว ✓':`${Math.round(tt.fol/10)}% ของขั้น 1`}</span>${platOpenLink('tiktok','เปิดช่อง')}</div>
    </div>
    <div class="gpath ${tt.fol>=800&&tt.fol<1000?'best':''}">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>1) เปิด LIVE / TikTok Shop / Inspiration</b><b>${fmt(tt.fol)} / 1,000 คน</b></div>
      <div class="gbar"><div class="subs" style="width:${pctW(tt.fol, 1000)}%"></div></div>
      <div class="dim">${folProgressLine(tt.fol, 1000, tt.rate)}</div>
    </div>
    <div style="margin:8px 0 4px;font-size:12.5px"><b>2) เกณฑ์ Creator Rewards Program</b></div>
    <div class="gpath">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>ผู้ติดตาม 10,000 คน</b><span>${fmt(tt.fol)} / 10,000 คน</span></div>
      <div class="gbar"><div class="gold" style="width:${pctW(tt.fol, 10000)}%"></div></div>
      <div class="dim">${folProgressLine(tt.fol, 10000, tt.rate)}</div>
    </div>
    <div class="gpath">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>ยอดวิว 30 วันล่าสุด</b><span>${fmt(tt.v30)} / 100,000 วิว</span></div>
      <div class="gbar"><div class="gold" style="width:${pctW(tt.v30, 100000)}%"></div></div>
      <div class="dim">${tt.v30>=100000?'<b style="color:var(--ok)">ผ่านเกณฑ์ 100,000 วิวแล้ว ✓</b>':`30 วันล่าสุดลง ${tt.c30} คลิป · เฉลี่ย ${fmt(Math.round(tt.v30/30))} วิว/วัน (ต้องได้ ${fmt(Math.round(100000/30))} วิว/วัน)`}</div>
    </div>
  </div>`;

  const fb = pStats.facebook;
  const fbCard = `
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <h3 style="margin:0;display:inline-flex;align-items:center;gap:7px">${plogo('fb',20)} Facebook (Stars &amp; Reels Monetization)</h3>
      <div style="display:inline-flex;align-items:center;gap:6px"><span class="chip ${fb.fol>=500?'ok':'ac'}">${fb.fol>=500?'ผ่าน Stars แล้ว ✓':`${fmt(fb.fol)} / 500 คน`}</span>${platOpenLink('facebook','เปิดช่อง')}</div>
    </div>
    <div class="gpath">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>1) Facebook Stars (ดาวสนับสนุน)</b><b>${fmt(fb.fol)} / 500 คน</b></div>
      <div class="gbar"><div class="subs" style="width:${pctW(fb.fol, 500)}%"></div></div>
      <div class="dim">${folProgressLine(fb.fol, 500, fb.rate)}</div>
    </div>
    <div style="margin:8px 0 4px;font-size:12.5px"><b>2) เป้าเติบโต &amp; สร้างรายได้จากรีล</b></div>
    <div class="gpath">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>ผู้ติดตาม 5,000 คน</b><span>${fmt(fb.fol)} / 5,000 คน</span></div>
      <div class="gbar"><div class="gold" style="width:${pctW(fb.fol, 5000)}%"></div></div>
      <div class="dim">${folProgressLine(fb.fol, 5000, fb.rate)}</div>
    </div>
    <div class="gpath">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>ยอดวิวรีล 60 วันล่าสุด</b><span>${fmt(fb.v60)} / 100,000 วิว</span></div>
      <div class="gbar"><div class="gold" style="width:${pctW(fb.v60, 100000)}%"></div></div>
      <div class="dim">${fb.v60>=100000?'<b style="color:var(--ok)">ผ่าน 100,000 วิวใน 60 วันแล้ว ✓</b>':`60 วันล่าสุดลง ${fb.c60} คลิป · เฉลี่ย ${fmt(Math.round(fb.v60/60))} วิว/วัน`}</div>
    </div>
  </div>`;

  const ig = pStats.instagram;
  const igCard = `
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <h3 style="margin:0;display:inline-flex;align-items:center;gap:7px">${plogo('ig',20)} Instagram (Gifts &amp; Creator Milestones)</h3>
      <div style="display:inline-flex;align-items:center;gap:6px"><span class="chip ${ig.fol>=1000?'ok':'ac'}">${ig.fol>=1000?'ผ่าน 1,000 แล้ว ✓':`${fmt(ig.fol)} / 1,000 คน`}</span>${platOpenLink('instagram','เปิดช่อง')}</div>
    </div>
    <div class="gpath">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>1) ฐานครีเอเตอร์ 1,000+ ผู้ติดตาม</b><b>${fmt(ig.fol)} / 1,000 คน</b></div>
      <div class="gbar"><div class="subs" style="width:${pctW(ig.fol, 1000)}%"></div></div>
      <div class="dim">${folProgressLine(ig.fol, 1000, ig.rate)}</div>
    </div>
    <div style="margin:8px 0 4px;font-size:12.5px"><b>2) เป้าเติบโตขั้นถัดไป &amp; พลังรีล 30 วัน</b></div>
    <div class="gpath">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>ผู้ติดตาม 5,000 คน (เกณฑ์ Gifts / แบรนด์ดีล)</b><span>${fmt(ig.fol)} / 5,000 คน</span></div>
      <div class="gbar"><div class="gold" style="width:${pctW(ig.fol, 5000)}%"></div></div>
      <div class="dim">${folProgressLine(ig.fol, 5000, ig.rate)}</div>
    </div>
    <div class="gpath ${ig.v30>=100000?'best':''}">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>ยอดวิวรีล 30 วันล่าสุด</b><span>${fmt(ig.v30)} / 100,000 วิว</span></div>
      <div class="gbar"><div class="gold" style="width:${pctW(ig.v30, 100000)}%"></div></div>
      <div class="dim">${ig.v30>=100000?`<b style="color:var(--ok)">ทะลุ 100,000 วิวใน 30 วันแล้ว ✓</b> (${ig.c30} คลิป)`:`30 วันล่าสุดลง ${ig.c30} คลิป · เฉลี่ย ${fmt(Math.round(ig.v30/30))} วิว/วัน`}</div>
    </div>
  </div>`;

  const cardMap = {youtube: ytCard, tiktok: ttCard, facebook: fbCard, instagram: igCard};
  const visibleCards = pf
    ? `<div style="margin-bottom:14px">${cardMap[pf] || ytCard}</div>`
    : `<div class="grid g2" style="margin-bottom:14px">${ytCard}${ttCard}${fbCard}${igCard}</div>`;

  const nowM = todayIso().slice(0, 7);
  const startM = nowM + '-01';
  const endM = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10);

  return `
  <div class="card" style="position:relative;z-index:55;overflow:visible;margin-bottom:14px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <div class="pm-dd">
        <button type="button" class="pm-dd-btn ${GL_DD==='plat'?'open':''} ${pf?'has-f':''}" data-gldd="plat"><span class="pm-dd-lbl">${pf ? plogo(pf,15) : ''}${E(curPl ? curPl.name : 'ทุกช่อง')}${pf ? ` (${fmt(pStats[pf].fol)})` : ''}</span>${ST_IC_CHEV}</button>
        ${GL_DD==='plat' ? `<div class="pm-dd-menu">
          <button type="button" class="pm-dd-it ${!pf?'on':''}" data-glpf="">${svg('globe')} ทุกช่อง (4 แพลตฟอร์ม) <span class="bd">${fmt(totalFol)}</span></button>
          <div class="pm-dd-sep"></div>
          ${PLAT_LIST.map(pl=>`<button type="button" class="pm-dd-it ${pf===pl.k?'on':''}" data-glpf="${pl.k}">${plogo(pl.k,15)} ${pl.name} <span class="bd">${fmt(pStats[pl.k].fol)}</span></button>`).join('')}
        </div>` : ''}
      </div>
      <span class="chip ${hasReal?'ok':'warn'}">${hasReal ? `ผู้ติดตามรวม 4 ช่อง ${fmt(totalFol)} คน${chYpp.data_to?' · อัปเดต '+thDate(chYpp.data_to):''}` : 'ยังไม่มีข้อมูลจริงในฐานข้อมูล'}</span>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <button type="button" class="ghost" id="ypp-edit-btn">${svg('settings')} ปรับตัวเลขช่อง</button>
      <button type="button" class="ghost" id="goal-sync-btn" data-pf="${pf||'all'}">${svg('refresh')} ${curPl ? `อัปเดต ${E(curPl.name)}` : 'อัปเดตทุกช่อง'}</button>
    </div>
  </div>

  ${visibleCards}

  <div class="grid g21">
    <div class="card">
      <h3>📆 รายวัน (7 วันล่าสุดจากฐานข้อมูล) &amp; เป้ารายเดือน</h3>
      ${hasReal && daily7.length ? `
      <div style="overflow-x:auto;margin-bottom:12px"><table><thead><tr><th>วัน</th><th>YT ซับสุทธิ</th><th>YT วิว Shorts</th><th>TikTok</th><th>Facebook</th><th>Instagram</th></tr></thead>
      <tbody>${daily7.map(r=>`<tr><td>${thDate(r.date)}</td><td>${r.yt_subs==null?'<span class="dim">รอ</span>':`<span class="chip ${r.yt_subs>=0?'ok':'bad'}">${r.yt_subs>0?'+':''}${fmt(r.yt_subs)}</span>`}</td><td>${r.yt_shorts==null?'<span class="dim">รอ</span>':fmt(r.yt_shorts)}</td><td>${r.tiktok?fmt(r.tiktok):'<span class="dim">–</span>'}</td><td>${r.facebook?fmt(r.facebook):'<span class="dim">–</span>'}</td><td>${r.instagram?fmt(r.instagram):'<span class="dim">–</span>'}</td></tr>`).join('')}</tbody></table></div>` : `
      <div style="overflow-x:auto;margin-bottom:12px"><table><thead><tr><th>วันที่</th><th>ผู้เข้าชมเว็บ</th><th>วิว Facebook</th><th>วิว YouTube</th><th>ลูกค้าทัก</th></tr></thead>
      <tbody>${ser.slice(-7).reverse().map(x=>`<tr><td>${E(x.label)}</td><td>${fmt(x.visitors)}</td><td>${fmt(x.fb_views)}</td><td>${fmt(x.yt_views)}</td><td><span class="chip ok">${fmt(x.leads)}</span></td></tr>`).join('') || '<tr><td colspan="5" class="dim">ยังไม่มีข้อมูลรายวัน</td></tr>'}</tbody></table></div>`}
      ${goals.map(g => `<div class="gpath"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>รอบเป้า ${E(g.period_label)}</b><div style="display:flex;align-items:center;gap:6px"><span class="chip ${g.on_track?'ok':'warn'}">${g.on_track?'✓ ตามแผน':'⚡ ต้องเร่งยอด'}</span><button type="button" class="ghost" data-gdel="${g.id}" style="padding:2px 8px;font-size:11px">ลบ</button></div></div>
        <div class="dim">ยอดวิวรวม ${fmt(g.actual.visitors)}/${fmt(g.target_visitors)} (${g.pct.visitors}%) · ลูกค้าทัก ${fmt(g.actual.leads)}/${fmt(g.target_leads)} (${g.pct.leads}%) · รายได้ ฿${fmt(g.actual.revenue)}/฿${fmt(g.target_revenue)}</div></div>`).join('') || '<div class="dim">ยังไม่ได้ตั้งเป้ารายเดือน — ตั้งเป้าได้จากกล่องด้านขวา</div>'}
    </div>
    <div class="card">
      <h3>${svg('target')} ตั้งเป้ารายเดือนครีเอเตอร์</h3>
      <div style="display:grid;gap:8px">
        <div class="grid g2" style="gap:8px">
          <div><label class="dim" style="font-size:12px">รอบเป้า</label><input id="g-lbl" value="${nowM}" placeholder="2026-12"></div>
          <div><label class="dim" style="font-size:12px">ประเภท</label><select id="g-type"><option value="month">รายเดือน</option><option value="quarter">รายไตรมาส</option></select></div>
        </div>
        <div class="grid g2" style="gap:8px">
          <div><label class="dim" style="font-size:12px">วันเริ่ม</label><input type="date" id="g-s" value="${startM}"></div>
          <div><label class="dim" style="font-size:12px">วันสิ้นสุด</label><input type="date" id="g-e" value="${endM}"></div>
        </div>
        <div class="grid g2" style="gap:8px">
          <div><label class="dim" style="font-size:12px">เป้ายอดวิวรวม 4 ช่อง</label><input type="number" id="g-vis" value="300000" placeholder="300000"></div>
          <div><label class="dim" style="font-size:12px">เป้าติดต่องาน (ราย)</label><input type="number" id="g-lds" value="30" placeholder="30"></div>
        </div>
        <div class="grid g2" style="gap:8px">
          <div><label class="dim" style="font-size:12px">เป้าปิดดีล (%)</label><input type="number" step="0.5" id="g-conv" value="20" placeholder="20"></div>
          <div><label class="dim" style="font-size:12px">เป้ารายได้สปอน (฿)</label><input type="number" id="g-rev" value="50000" placeholder="50000"></div>
        </div>
        <button type="button" id="g-save">${svg('save')} บันทึกเป้าหมาย</button>
      </div>
    </div>
  </div>`;
};

W.goal = function(){
  if (!APP.dash) loadDash(false);
  if (!APP.loaded.posts) loadPostsAndCalendar(false);
  if (!APP.loaded.goals) loadGoals(false);
  $('page').querySelectorAll('[data-gldd]').forEach(b => b.onclick = e => { e.stopPropagation(); GL_DD = GL_DD === b.dataset.gldd ? '' : b.dataset.gldd; renderPage(); });
  $('page').querySelectorAll('[data-glpf]').forEach(b => b.onclick = e => { e.stopPropagation(); GL_DD = ''; prefs.goalPf = b.dataset.glpf; savePrefs(); renderPage(); });
  if ($('goal-sync-btn')) $('goal-sync-btn').onclick = async () => {
    const p = $('goal-sync-btn').dataset.pf || 'all';
    if (p === 'youtube') {
      toast('กำลังอัปเดตตัวเลข YouTube…', 'ok');
      const r = await api('/api/connectors/youtube-oauth', {method:'POST', body:{launch_login:false}});
      if (r && r.ok) { toast(r.message, 'ok'); loadDash(true); return; }
    }
    syncConnector(p);
  };
  $('page').querySelectorAll('[data-gdel]').forEach(b => b.onclick = async () => {
    const r = await api('/api/goals', {method:'POST', body:{action:'delete', id:+b.dataset.gdel}});
    if (r && r.ok) { APP.goals = r.goals || []; toast('ลบเป้าหมายแล้ว', 'ok'); renderPage(); }
  });
  if ($('ypp-edit-btn')) $('ypp-edit-btn').onclick = () => {
    const ypp = lsGet('ypp_cfg', {subs:420, subs_day:3.5, shorts90:185000, hours365:680, tt_fol:640, fb_fol:1250, ig_fol:380});
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b>ปรับตัวเลขช่อง (YouTube YPP &amp; ผู้ติดตาม 4 ช่อง)</b><button type="button" class="ghost" id="yp-cls" style="padding:4px 10px;font-size:12px">ปิด</button></div>
      <div class="grid g2" style="gap:8px">
        <div><label class="dim">YouTube ผู้ติดตามปัจจุบัน</label><input type="number" id="yp-subs" value="${ypp.subs}"></div>
        <div><label class="dim">อัตราเพิ่มซับ/วัน</label><input type="number" step="0.1" id="yp-sday" value="${ypp.subs_day}"></div>
        <div><label class="dim">วิว Shorts 90 วัน</label><input type="number" id="yp-sh" value="${ypp.shorts90}"></div>
        <div><label class="dim">ชั่วโมงดูคลิปยาว 365 วัน</label><input type="number" id="yp-hr" value="${ypp.hours365}"></div>
        <div><label class="dim">ผู้ติดตาม TikTok</label><input type="number" id="yp-tt" value="${ypp.tt_fol}"></div>
        <div><label class="dim">ผู้ติดตาม Facebook</label><input type="number" id="yp-fb" value="${ypp.fb_fol}"></div>
        <div><label class="dim">ผู้ติดตาม Instagram</label><input type="number" id="yp-ig" value="${ypp.ig_fol}"></div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button type="button" id="yp-save">${svg('save')} บันทึกตัวเลขช่อง</button></div>`);
    $('yp-cls').onclick = closeModal;
    $('yp-save').onclick = () => {
      lsSet('ypp_cfg', {
        subs:+($('yp-subs').value||0), subs_day:+($('yp-sday').value||0),
        shorts90:+($('yp-sh').value||0), hours365:+($('yp-hr').value||0),
        tt_fol:+($('yp-tt').value||0), fb_fol:+($('yp-fb').value||0), ig_fol:+($('yp-ig').value||0),
      });
      closeModal(); renderPage(); toast('บันทึกตัวเลข YPP เรียบร้อย ✓', 'ok');
    };
  };
  if ($('g-save')) $('g-save').onclick = async () => {
    const r = await api('/api/goals', {method:'POST', body:{
      period_label:$('g-lbl').value.trim(), period_type:$('g-type').value,
      start_date:$('g-s').value, end_date:$('g-e').value,
      target_visitors:+($('g-vis').value||0), target_leads:+($('g-lds').value||0),
      target_conv_pct:+($('g-conv').value||20), target_revenue:+($('g-rev').value||0),
    }});
    if (r && r.ok) { APP.goals = r.goals || []; toast('บันทึกเป้าหมายเรียบร้อย ✓', 'ok'); renderPage(); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
};

window.PM_SHARED = {loadDash, loadWebsite, loadPostsAndCalendar, loadCompetitors, loadGoals, syncConnector, syncGSheetsNow, openGaSettingsModal};
})();
