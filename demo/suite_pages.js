/* PulseMetrics Business Suite — Mail-Style Core 5 Pages (Home, Post/Calendar, Stats, Marketing, Goal/YPP) backed by Live PulseMetrics DB/API */
(function(){
'use strict';
const {
  PL, $, E, fmt, svg, plogo, expIcon,
  prefs, savePrefs, APP, hasPerm, api, rangeQuery,
  toast, copyTextSafe, openModal, closeModal, deltaChip, multiLineChart, donutSvg, gradeTitle,
  pageHead, rangeBarHtml, wireRangeBar, nav, renderNav, renderPage, getCurTab, pullBarHtml,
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
function sparkSvg(vals, col){
  if (!vals || vals.length < 2) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), sp = mx - mn || 1, Wd = 160, Ht = 28, pd = 3;
  const xy = vals.map((v,i) => [+(i/(vals.length-1)*(Wd-pd*2)+pd).toFixed(1), +(Ht-pd-((v-mn)/sp)*(Ht-pd*2)).toFixed(1)]);
  const ln = xy.map((p,i) => (i?'L':'M') + p[0] + ',' + p[1]).join(' ');
  const last = xy[xy.length - 1];
  return `<svg viewBox="0 0 ${Wd} ${Ht}" style="width:100%;height:28px;display:block;margin-top:6px"><path d="${ln}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${last[0]}" cy="${last[1]}" r="2.8" fill="${col}"/></svg>`;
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

// ---------- Shared Live Data Loaders ----------
async function loadDash(force=false){
  const key = rangeQuery();
  if (!force && APP.dash && APP.dashKey === key) return;
  if (APP.loading.dash) return;
  APP.loading.dash = true;
  try {
    const [rd, rws, rl] = await Promise.all([
      api('/api/dashboard?' + key),
      hasPerm('settings') ? api('/api/workspace') : Promise.resolve(null),
      hasPerm('leads') ? api('/api/leads') : Promise.resolve(null),
    ]);
    if (rd && rd.ok) { APP.dash = rd; APP.dashKey = key; }
    if (rws && rws.ok) { APP.ws = rws.workspace; APP.syncLogs = rws.sync_logs || []; APP.dataDir = rws.data_dir || ''; }
    if (rl && rl.ok) { APP.leads = rl.leads || []; APP.leadPosts = rl.posts || []; APP.leadSummary = rl.summary || APP.leadSummary; }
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
    if (rc && rc.ok) APP.calendar = rc.items || [];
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
  const d = APP.dash || {};
  const cur = d.current || {};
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

  const totalViews = (cur.fb_views || 0) + (cur.yt_views || 0) + posts.filter(p => !['facebook','youtube'].includes((p.platform||'').toLowerCase())).reduce((a,b) => a + Number(b.views||0), 0);
  const pubDays = new Set(posts.map(p => String(p.published_at||'').slice(0,10)).filter(Boolean)).size;
  const todoList = [];
  if (newDm) todoList.push({level:'bad', text:`แชท & ติดต่องานใหม่รอตอบ ${newDm} ราย`, go:'dm', btn:'เปิดแชท'});
  if (openCm) todoList.push({level:'warn', text:`คอมเมนต์แฟนคลับที่ยังไม่ได้ตอบ ${openCm} รายการ`, go:'inbox', btn:'ตอบคอมเมนต์'});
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
  const quickTiles = [
    {k:'stats', ic:'chart', title:'สถิติ & วิเคราะห์', sub:'เทียบยอดวิวปกติ · แนวโน้ม · ทดลอง A/B', bd:''},
    {k:'marketing', ic:'megaphone', title:'การตลาด & กลยุทธ์', sub:'แคปชันได้ผล · คลังฮุกปัง · ส่องคู่แข่ง', bd:''},
    {k:'goal', ic:'target', title:'เป้าหมาย & YPP', sub:'เกณฑ์เปิดสร้างรายได้ · เป้ารายเดือน', bd:''},
    {k:'post', ic:'upload', title:'ปฏิทิน & ลงคลิป', sub:'TikTok + FB + YT + IG & ตารางคิว', bd:nextCal.length ? String(nextCal.length) : ''},
    {k:'dm', ic:'send', title:'แชท & ติดต่องาน', sub:'DM สปอนเซอร์ · เรทการ์ด · ใบเสนอราคา', bd:newDm ? String(newDm) : ''},
    {k:'inbox', ic:'chats', title:'คอมเมนต์ & แฟนคลับ', sub:'ทุกแพลตฟอร์ม · ขุดไอเดีย · แฟนคลับ VIP', bd:openCm ? String(openCm) : ''},
  ];

  const hs = ['overview','kpis','kanban','plan','digest','spikes'].includes(prefs.homeSub) ? prefs.homeSub : 'overview';

  if (hs === 'kpis') return `
  <div class="card" id="hsec-kpis" style="margin-bottom:14px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      <div><b style="font-size:17px">สถิติ &amp; ดึงข้อมูลแต่ละแพลตฟอร์ม</b> <div class="dim" style="font-size:12.5px">YouTube · TikTok · Facebook · Instagram · เว็บไซต์ · Google GA4</div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="ghost" id="home-cfg-ga4" style="padding:5px 10px;font-size:12px">${plogo('ga4',15)} ตั้งค่า GA4</button>
        <button type="button" id="sync-all-live" ${busy?'disabled':''} style="padding:5px 11px;font-size:12px">${svg('refresh')} ${busy?'กำลังดึงข้อมูล…':'ดึงข้อมูลทั้งหมด'}</button>
      </div>
    </div>
    <div class="grid g3">
      ${perPlat.map(p => `<div class="card" style="padding:13px 15px;background:var(--surf3)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
          <a href="${E(platUrl(p.k))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:14px;color:var(--tx);text-decoration:none" title="เปิดช่อง ${E(p.name)} ↗">${plogo(p.k,19)} ${p.name} <span class="dim" style="font-size:11px">↗</span></a>
          <div style="display:inline-flex;align-items:center;gap:5px">
            <button type="button" class="ghost" data-lsync="${p.k}" ${busy?'disabled':''} style="padding:2px 8px;font-size:11.5px">${busy===p.k?'กำลังซิงก์…':'ซิงก์'}</button>
          </div>
        </div>
        <div style="font-size:23px;font-weight:800;margin-top:8px;font-variant-numeric:tabular-nums">${p.fol ? `${fmt(p.fol)} <span class="dim" style="font-size:12.5px;font-weight:500">ผู้ติดตาม</span>` : `${fmt(p.views)} <span class="dim" style="font-size:12.5px;font-weight:500">วิว</span>`}</div>
        <div class="dim" style="font-size:12px">${p.fol ? `${fmt(p.views)} วิว · ` : ''}${p.n} คลิป · วิวปกติ ${fmt(p.med)}</div>
        ${sparkSvg(p.sp, p.col)}
      </div>`).join('')}
      <div class="card" style="padding:13px 15px;background:var(--surf3)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
          <a href="${E(platUrl('gsc'))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:14px;color:var(--tx);text-decoration:none" title="เปิด Google Search Console ↗">${plogo('web',19)} เว็บไซต์ (Search Console) <span class="dim" style="font-size:11px">↗</span></a>
          <button type="button" class="ghost" data-lsync="gsc" ${busy?'disabled':''} style="padding:2px 8px;font-size:11.5px">ซิงก์</button>
        </div>
        <div style="font-size:23px;font-weight:800;margin-top:8px;font-variant-numeric:tabular-nums">${fmt(cur.gsc_impressions)} <span class="dim" style="font-size:12.5px;font-weight:500">เสิร์ชเจอ</span></div>
        <div class="dim" style="font-size:12px">คลิก ${fmt(cur.gsc_clicks)} · CTR ${cur.gsc_ctr||0}% · อันดับ #${cur.gsc_position||0}</div>
        ${sparkSvg(ser.map(x => Number(x.gsc_imp||0)), '#2563EB')}
      </div>
      <div class="card" style="padding:13px 15px;background:var(--surf3)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
          <a href="${E(platUrl('ga4'))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:14px;color:var(--tx);text-decoration:none" title="เปิด Google Analytics 4 ↗">${plogo('ga4',19)} Google GA4 <span class="dim" style="font-size:11px">↗</span></a>
          <button type="button" class="ghost" data-lsync="ga4" ${busy?'disabled':''} style="padding:2px 8px;font-size:11.5px">ซิงก์</button>
        </div>
        <div style="font-size:23px;font-weight:800;margin-top:8px;font-variant-numeric:tabular-nums">${fmt(cur.visitors)} <span class="dim" style="font-size:12.5px;font-weight:500">ผู้เข้าชม</span></div>
        <div class="dim" style="font-size:12px">${fmt(cur.pageviews)} Pageviews · ${fmt(cur.sessions)} Sessions · ทัก ${fmt(cur.web_leads)}</div>
        ${sparkSvg(ser.map(x => Number(x.visitors||0)), '#F9AB00')}
      </div>
    </div>
  </div>`;

  if (hs === 'kanban') return `
  <div class="card" id="hsec-kanban">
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

  if (hs === 'plan') return `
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
  </div>
  <div class="grid g2">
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
  </div>`;

  if (hs === 'digest') return `
  <div class="card" id="hsec-digest">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
      <div><b style="font-size:17px">สรุปผลงานประจำสัปดาห์ (Weekly Digest)</b> <div class="dim" style="font-size:12.5px">ฟรี 0 โทเคน · คัดลอกข้อความหรือบันทึกเป็นภาพ PNG ส่งรายงานได้ทันที</div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="ghost" id="dg-copy" style="padding:5px 10px;font-size:12px">คัดลอกสรุปสัปดาห์</button>
        <button type="button" class="ghost" id="dg-png" style="padding:5px 10px;font-size:12px">บันทึกเป็นภาพ (PNG)</button>
        <a class="exp-btn xl" href="/api/export/excel?${rangeQuery()}" style="padding:5px 10px;font-size:12px;text-decoration:none">${expIcon('xl')} Excel 6 ชีต</a>
      </div>
    </div>
    <div class="dg-grid">
      <div class="dg-box"><small>คลิปที่บันทึกไว้</small><b>${fmt(posts.length)} คลิป</b><span>คิวรอลง ${nextCal.length} คลิป</span></div>
      <div class="dg-box"><small>วิวรวมทุกช่อง</small><b>${fmt(totalViews)} วิว</b><span>GA4 ${fmt(cur.visitors)} คน</span></div>
      <div class="dg-box"><small>ลูกค้าทัก / ติดต่องาน</small><b>${fmt(cur.total_leads || ls.total)} ราย</b><span>ปิดงาน ฿${fmt(ls.won_thb || cur.won_revenue)}</span></div>
      <div class="dg-box"><small>คลิป MVP เด่นสุด</small><b class="ell" style="font-size:14.5px">${mvp ? E(mvp.title) : '—'}</b><span>${mvp ? `${PLAT_NAME[mvp.platform]||mvp.platform} · ${fmt(mvp.views)} วิว` : 'ยังไม่มีข้อมูล'}</span></div>
    </div>
  </div>`;

  if (hs === 'spikes') return `
  <div class="card" id="hsec-spikes">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <b style="font-size:17px">คลิปกำลังพุ่ง &amp; ยอดวิวล่าสุด</b>
      ${spikes.some(s => !s.seen) ? `<button type="button" class="ghost" id="sp-all" style="padding:3px 9px;font-size:12px">รับทราบทั้งหมด</button>` : ''}
    </div>
    <div class="dim" style="font-size:12.5px;margin:4px 0 8px">คลิปที่ได้วิวเกิน 1.8 เท่าของยอดวิวปกติในช่อง · ฟรี 0 โทเคน · รีบปักหมุดคอมเมนต์หรือทำภาคต่อ</div>
    ${spikes.length ? spikes.map(s => `<div class="sp-row" style="${s.seen?'opacity:.55':''}">
      ${plogo(s.platform,18)}<span class="sp-x">${s.ratio}×</span>
      <span class="ell" style="flex:1;min-width:160px;font-weight:600">${E(s.title)}</span>
      <span class="dim" style="font-size:12px">${fmt(s.views)} วิว (ปกติ ${fmt(s.med)})</span>
      ${s.source_url?`<a class="ghost" href="${E(s.source_url)}" target="_blank" rel="noopener" style="padding:3px 8px;border-radius:8px;border:1px solid var(--bd);text-decoration:none;color:var(--tx);font-size:11.5px">เปิดคลิป ↗</a>`:''}
      ${!s.seen?`<button type="button" class="ghost" data-spdis="${s.id}" style="padding:3px 8px;font-size:11.5px">รับทราบ</button>`:''}
    </div>`).join('') : '<div class="dim" style="padding:12px 0">ยังไม่มีคลิปที่พุ่งเกิน 1.8× ยอดวิวปกติในช่วงนี้</div>'}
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
      <div class="m-hm ac"><small>${totalFollowers ? 'ผู้ติดตามรวม 4 ช่อง' : 'ยอดวิวรวมช่วงนี้'}</small><b>${totalFollowers ? fmt(totalFollowers) + ' คน' : fmt(totalViews) + ' วิว'}</b></div>
      <div class="m-hm"><small>${totalFollowers ? 'ยอดวิวรวมทุกช่อง' : 'ผู้เข้าชมเว็บ (GA4)'}</small><b>${totalFollowers ? fmt(totalViews) + ' วิว' : fmt(cur.visitors) + ' คน'}</b></div>
      <div class="m-hm"><small>คลิปที่ลง · สม่ำเสมอ</small><b>${posts.length} คลิป · ${Math.min(7, pubDays)}/7 วัน</b></div>
      <div class="m-hm"><small>คิวโพสต์ · งานค้าง</small><b>${nextCal.length} คลิป · ${newDm + openCm} งาน</b></div>
    </div>
  </div>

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

  ${!hide.tiles ? `
  <div class="m-tiles">
    ${quickTiles.map(t => `<div class="m-tile" data-nav="${t.k}" role="button" tabindex="0">
      <div class="m-tic">${svg(t.ic)}</div>
      <div class="m-ttx"><b>${E(t.title)}</b><span>${E(t.sub)}</span></div>
      ${t.bd ? `<span class="m-tbd">${E(t.bd)}</span>` : ''}
    </div>`).join('')}
  </div>` : ''}

  ${!hide.todo_next ? `
  <div class="grid g2">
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
  </div>` : ''}`;
};

W.home = function(){
  mountImportDrop();
  if (!APP.dash || APP.dashKey !== rangeQuery()) loadDash(false);
  if (!APP.loaded.posts) loadPostsAndCalendar(false);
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
  $('page').querySelectorAll('[data-lsync]').forEach(b => b.onclick = () => syncConnector(b.dataset.lsync));
  $('page').querySelectorAll('[data-pipego]').forEach(el => el.onclick = () => {
    if (el.dataset.pipego === 'ideas') { const ib = $('ideabtn'); if (ib) ib.click(); }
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
  $('page').querySelectorAll('[data-spdis]').forEach(b => b.onclick = () => {
    const dis = lsGet('spike_dis', {}); dis[b.dataset.spdis] = 1; lsSet('spike_dis', dis); renderPage();
  });
  if ($('sp-all')) $('sp-all').onclick = () => {
    const dis = lsGet('spike_dis', {}); getHomeSpikes().forEach(s => dis[s.id] = 1); lsSet('spike_dis', dis); renderPage();
  };
  if ($('h-layout-btn')) $('h-layout-btn').onclick = () => {
    const secs = [['brief','เช้านี้ทำ 3 อย่างนี้ก่อน (Morning Brief)'],['tiles','การ์ดทางลัด 6 เมนูหลัก'],['kpis','สถิติ & ดึงข้อมูล 4 แพลตฟอร์ม'],['kanban','กระดานสายพานงาน (Content Pipeline)'],['plan','แผนงานวันนี้ (Daily Game Plan)'],['todo_next','สิ่งที่ต้องทำ & โพสต์ถัดไป'],['digest','สรุปผลงานประจำสัปดาห์ (Weekly Digest)'],['spikes','คลิปกำลังพุ่ง & ยอดวิวล่าสุด']];
    const h = prefs.homeHide || {};
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b>จัดหน้าแดชบอร์ดหลัก (ซ่อน/แสดงการ์ด)</b><button type="button" class="ghost" id="hl-cls" style="padding:4px 10px;font-size:12px">ปิด</button></div>
      <div style="display:grid;gap:8px">${secs.map(([k,l]) => `<label style="display:flex;align-items:center;gap:9px;cursor:pointer"><input type="checkbox" data-hlk="${k}" ${!h[k]?'checked':''} style="width:17px;height:17px;accent-color:var(--ac)"><span>${l}</span></label>`).join('')}</div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button type="button" id="hl-save">บันทึกการจัดหน้า</button></div>`);
    $('hl-cls').onclick = closeModal;
    $('hl-save').onclick = () => {
      const nh = {};
      $('quoteBody').querySelectorAll('[data-hlk]').forEach(c => { if (!c.checked) nh[c.dataset.hlk] = 1; });
      prefs.homeHide = nh; savePrefs(); closeModal(); renderPage(); toast('บันทึกการจัดหน้าแดชบอร์ดแล้ว ✓', 'ok');
    };
  };
  const copyPitch = async () => {
    const d = APP.dash || {}, cur = d.current || {}, posts = APP.posts || [];
    const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {name:'PulseMetrics'};
    const totV = (cur.fb_views||0) + (cur.yt_views||0) + posts.filter(p=>!['facebook','youtube'].includes((p.platform||'').toLowerCase())).reduce((a,b)=>a+Number(b.views||0),0);
    const txt = `สรุปสถิติช่อง ${curWs.name} (อัปเดต ${thDate(todayIso())})\n• ยอดวิวรวมช่วงล่าสุด: ${fmt(totV)} วิว (FB ${fmt(cur.fb_views)} · YT ${fmt(cur.yt_views)})\n• ผู้เข้าชมเว็บ (GA4): ${fmt(cur.visitors)} คน\n• จำนวนคลิป/โพสต์ที่เผยแพร่: ${posts.length} คลิป\nสนใจติดต่องานหรือขอเรทการ์ดทักกลับได้เลยครับ`;
    await copyTextSafe(txt); toast('คัดลอกสรุปสถิติส่งสปอนเซอร์แล้ว ✓', 'ok');
  };
  if ($('home-copy-pitch')) $('home-copy-pitch').onclick = copyPitch;
  if ($('dg-copy')) $('dg-copy').onclick = copyPitch;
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
let PF = {title:'', desc:'', tags:'', fb:'', plats:[], date:todayIso(), time:'19:00', url:'/site', fp:'tiktok', batchOpen:false, adaptOpen:false, prEdit:false};
let PF_FILE = null, PF_FILE_URL = '', PF_COVER = null, PF_COVER_URL = '', PF_UP_MSG = '', _pfLoadedWs = 0;

function hydratePostPrefs() {
  const curWsId = (APP.me && APP.me.workspace_id) || 1;
  if (_pfLoadedWs === curWsId) return;
  _pfLoadedWs = curWsId;
  const savedPlats = lsGet('post_plats', null);
  PF.plats = Array.isArray(savedPlats) ? savedPlats : [];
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

R.post = function(){
  hydratePostPrefs();
  const presets = lsGet('post_presets', POST_PRESETS_DEF);
  const fold = !!prefs.postFold;
  const calView = prefs.calView || 'week';
  const gr = gradeTitle(PF.title);
  const origin = baseUrl();
  const cal = APP.calendar || [];
  const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {name:'PulseMetrics'};
  const handle = '@' + String(curWs.name || 'channel').toLowerCase().replace(/[^a-z0-9ก-๙]+/g, '').slice(0, 16);

  // Build calendar days (7 days or current month)
  const now = new Date();
  const days = [];
  if (calView === 'month') {
    const y = now.getFullYear(), m = now.getMonth();
    const lastD = new Date(y, m + 1, 0).getDate();
    for (let i = 1; i <= lastD; i++) {
      const dd = new Date(y, m, i);
      days.push(dd.toISOString().slice(0, 10));
    }
  } else {
    for (let i = 0; i < 7; i++) {
      const dd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      days.push(dd.toISOString().slice(0, 10));
    }
  }
  const byDay = {};
  cal.forEach(it => { const k = String(it.plan_date||'').slice(0,10); (byDay[k] = byDay[k] || []).push(it); });
  const empty7 = [];
  for (let i = 0; i < 7; i++) {
    const ds = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i).toISOString().slice(0, 10);
    if (!byDay[ds] || !byDay[ds].length) empty7.push(ds);
  }

  const cleanTags = [...new Set((PF.tags.match(/#[^\s#]+/g) || ['#คลิปสั้น','#รีวิว']))];
  const adapted = [
    ['TikTok (กระชับ + 4 แท็ก)', `${(PF.title||'ชื่อคลิปใหม่').slice(0,55)}${PF.desc?' — '+PF.desc.slice(0,45):''}\n${cleanTags.slice(0,4).join(' ')}`],
    ['YouTube Shorts (SEO + #shorts)', `${(PF.title||'ชื่อคลิปใหม่').slice(0,85)} #shorts\n\n${PF.desc||'กดติดตามไว้ดูตอนต่อไปได้เลยครับ!'}\n${cleanTags.slice(0,5).join(' ')}`],
    ['Facebook Reels (ชวนแท็กเพื่อน)', `${PF.title||'ชื่อคลิปใหม่'}\n${PF.desc?PF.desc+'\n':''}${PF.fb||'แท็กเพื่อนมาดูด้วยกัน!'}\n${cleanTags.slice(0,4).join(' ')}`],
    ['Instagram Reels (คลีน + ย่อหน้า)', `${PF.title||'ชื่อคลิปใหม่'}\n.\n${PF.desc||'ดูจบแล้วคิดยังไงคอมเมนต์คุยกันได้เลย!'}\n.\n${cleanTags.slice(0,6).join(' ')}`],
  ];
  const checks = [
    [!!PF_FILE, PF_FILE ? `เลือกไฟล์คลิปแล้ว: ${PF_FILE.name} (${(PF_FILE.size/1048576).toFixed(1)} MB)` : 'ยังไม่ได้เลือกไฟล์คลิป'],
    [PF.title.trim().length >= 6, PF.title.trim() ? `ชื่อคลิปยาว ${PF.title.trim().length} ตัวอักษร` : 'ยังไม่ได้ใส่ชื่อคลิป'],
    [PF.plats.length > 0, PF.plats.length ? `เลือก ${PF.plats.length} แพลตฟอร์ม (${PF.plats.map(p=>PLAT_NAME[p]||p).join(', ')})` : 'กรุณาเลือกอย่างน้อย 1 แพลตฟอร์ม'],
    [!!PF.date && !!PF.time, `กำหนดลง ${thDate(PF.date)} เวลา ${PF.time}`],
  ];
  const readyToPost = !!(PF_FILE && PF.title.trim() && PF.plats.length > 0);

  return `
  <div class="pf-top">
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <b style="font-size:19px">ฟอร์มตั้งเวลาลงคลิป</b>
      <span class="dim" style="font-size:13px">${fold ? 'ซ่อนฟอร์มอยู่ — กดขยายหรือคลิกวันว่างในปฏิทินด้านล่าง' : 'TikTok · Facebook · YouTube · Instagram'}</span>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button type="button" class="ghost" id="bt-tog" style="padding:5px 11px;font-size:12.5px">จัดคิวเหมาชุด (Batch)</button>
      <button type="button" class="${fold?'':'ghost'}" id="pf-tog" style="padding:5px 11px;font-size:12.5px">${fold?'ขยายฟอร์มลงคลิป ▾':'ย่อฟอร์มลงคลิป ▴'}</button>
    </div>
  </div>

  ${PF.batchOpen ? `
  <div class="card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div><b>จัดคิวลงคลิปแบบเหมาชุดตามเวลาปัง (Batch Auto-Scheduler)</b><div class="dim" style="font-size:12px">พิมพ์ชื่อคลิปทีละบรรทัด → ระบบจัดลงปฏิทินอัตโนมัติพร้อมสร้างลิงก์ /go/ (ฟรี 0 โทเคน)</div></div>
      <button type="button" class="ghost" id="bt-cls" style="padding:4px 9px;font-size:12px">ปิด</button>
    </div>
    <textarea id="bt-lines" rows="4" placeholder="คลิปที่ 1: รีวิวฟีเจอร์ใหม่...\nคลิปที่ 2: 3 เทคนิคเพิ่มยอดวิว...\nคลิปที่ 3: เบื้องหลังการทำงาน..."></textarea>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:9px">
      <select id="bt-plat" style="width:auto">${PLAT_LIST.map(p=>`<option value="${p.k}">${p.name}</option>`).join('')}</select>
      <input type="date" id="bt-start" value="${todayIso()}" style="width:auto">
      <select id="bt-per" style="width:auto"><option value="1">วันละ 1 คลิป (19:00)</option><option value="2">วันละ 2 คลิป (12:30 / 19:00)</option></select>
      <button type="button" id="bt-run">${svg('save')} บันทึกทั้งหมดเข้าปฏิทิน</button>
    </div>
  </div>` : ''}

  ${!fold ? `
  <div class="pf-grid" style="margin-bottom:16px">
    <div class="card pf">
      <label style="display:flex;justify-content:space-between"><span>ชื่อคลิป / พาดหัวโพสต์ *</span><span class="dim">${PF.title.length}/150</span></label>
      <input id="p-title" maxlength="150" value="${E(PF.title)}" placeholder="พิมพ์ชื่อคลิปที่น่าคลิก...">
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:7px;align-items:center">
        <span class="dim" style="font-size:11.5px">ชุดแฮชแท็ก:</span>
        ${presets.map((pr,i)=>`<button type="button" class="m-qb" data-pr="${i}">${E(pr.name)}</button>`).join('')}
        <button type="button" class="ghost" id="pr-edit-btn" style="padding:2px 8px;font-size:11px;margin-left:auto">${PF.prEdit?'ปิดตัวจัดการ':'จัดการชุด'}</button>
      </div>
      ${PF.prEdit ? `<div style="margin-top:8px;padding:9px;border-radius:10px;background:var(--surf3);border:1px solid var(--bd)">
        <div style="display:flex;gap:6px;margin-bottom:6px"><input id="pr-new-n" placeholder="ชื่อชุด"><input id="pr-new-t" placeholder="#แฮชแท็ก..."><button type="button" id="pr-add" style="padding:5px 10px;font-size:12px">เพิ่ม</button></div>
        ${presets.map((pr,i)=>`<div style="display:flex;gap:6px;align-items:center;font-size:12px;margin-top:4px"><b>${E(pr.name)}</b><span class="dim ell" style="flex:1">${E(pr.tags)}</span><button type="button" class="ghost" data-prdel="${i}" style="padding:2px 7px;font-size:11px">ลบ</button></div>`).join('')}
      </div>` : ''}
      <label>คำอธิบาย</label>
      <textarea id="p-desc" rows="2" placeholder="รายละเอียดเพิ่มเติม...">${E(PF.desc)}</textarea>
      <label>แฮชแท็ก</label>
      <input id="p-tags" value="${E(PF.tags)}" placeholder="#คลิปสั้น #รีวิว #เทคนิค">
      <label>บรรทัดเพิ่มเฉพาะ Facebook (ไม่ใส่ก็ได้)</label>
      <input id="p-fb" value="${E(PF.fb)}" placeholder="แท็กเพื่อนที่ชอบแบบนี้มาดูด้วยกัน...">
      <div style="margin-top:8px"><button type="button" class="ghost" id="p-adapt-btn" style="padding:5px 10px;font-size:12px">แตกแคปชัน 4 แพลตฟอร์มอัตโนมัติ (TikTok / YT / FB / IG)</button></div>
      ${PF.adaptOpen ? `<div class="grid g2" style="gap:8px;margin-top:8px">${adapted.map(([lbl,txt],i)=>`<div style="padding:9px 10px;border-radius:10px;border:1px solid var(--bd);background:var(--surf3);font-size:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b>${E(lbl)}</b><button type="button" class="ghost" data-adcp="${i}" style="padding:2px 7px;font-size:11px">คัดลอก</button></div>
        <div style="white-space:pre-wrap;color:var(--tx2)">${E(txt)}</div>
      </div>`).join('')}</div>` : ''}
      <label>ลงที่</label>
      <div class="plats">
        ${PLAT_LIST.map(pl=>`<label class="plat" style="margin:0"><input type="checkbox" class="p-pl" value="${pl.k}" ${PF.plats.includes(pl.k)?'checked':''}> ${plogo(pl.k,17)} ${pl.name}</label>`).join('')}
      </div>
      <div class="grid g2" style="gap:8px;margin-top:4px">
        <div><label>วันที่จะลง</label><input type="date" id="p-date" value="${E(PF.date)}"></div>
        <div><label>เวลาที่จะลง</label><input type="time" id="p-time" value="${E(PF.time)}"></div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
        ${['12:30','18:00','19:00','20:30'].map(tm=>`<button type="button" class="ghost" data-ptm="${tm}" style="padding:4px 9px;font-size:12px">เวลาปัง ${tm}</button>`).join('')}
        <button type="button" class="ghost" id="p-go-cal" style="padding:4px 9px;font-size:12px;margin-left:auto">${svg('calendar')} ดูปฏิทินด้านล่าง</button>
      </div>
    </div>

    <div style="display:grid;gap:14px">
      <div class="card">
        <h3>${svg('check-circle')} ตรวจก่อนลง &amp; บันทึกเข้าฐานข้อมูล</h3>
        ${checks.map(([ok,t])=>`<div style="font-size:13px;margin-top:5px;color:${ok?'var(--ok)':'var(--warn)'}">${ok?'✓':'•'} ${E(t)}</div>`).join('')}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
          <button type="button" class="ghost" id="p-open-up" style="${PF_FILE ? 'border-color:var(--ok);color:var(--ok)' : ''}">${svg('file')} เลือกไฟล์คลิป${PF_FILE ? ' ✓' : ''}</button>
          <button type="button" class="ghost" id="p-open-cov" style="${PF_COVER ? 'border-color:var(--ok);color:var(--ok)' : ''}">${svg('upload')} ใส่ปกคลิป${PF_COVER ? ' ✓' : ''}</button>
          <button type="button" id="p-publish-now" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:0;opacity:${readyToPost ? '1' : '.68'}">${svg('check-circle')} ยืนยันลงคลิป (${PF.plats.length} ช่อง)</button>
          <button type="button" id="p-save-cal">${svg('calendar')} บันทึกใส่ปฏิทิน (${PF.plats.length} ช่อง)</button>
          <button type="button" class="ghost" id="p-save-pub">${svg('check-circle')} บันทึกเป็นคลิปที่ลงแล้ว</button>
        </div>
        ${(PF_FILE || PF_COVER) ? `<div class="dim" style="font-size:12px;margin-top:8px;display:flex;gap:12px;flex-wrap:wrap;align-items:center">
          ${PF_FILE ? `<span>ไฟล์คลิป: <b style="color:var(--ok)">${E(PF_FILE.name)}</b> (${(PF_FILE.size/1048576).toFixed(1)} MB)</span>` : ''}
          ${PF_COVER ? `<span style="display:inline-flex;align-items:center;gap:5px"><img src="${PF_COVER_URL}" alt="" style="width:20px;height:26px;object-fit:cover;border-radius:4px;border:1px solid var(--bd)"> ปกคลิป: <b style="color:var(--ok)">${E(PF_COVER.name)}</b></span>` : ''}
        </div>` : ''}
        <div id="p-up-st" style="font-size:12.5px;margin-top:8px;${PF_UP_MSG ? 'padding:9px 11px;border-radius:10px;background:var(--surf3);border:1px solid var(--bd)' : 'display:none'}">${PF_UP_MSG}</div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <b>พรีวิวมือถือ 4 แพลตฟอร์ม &amp; คะแนนชื่อคลิป</b>
          <span class="dim" style="font-size:11px">กรอบเขียว = พื้นที่ปลอดภัย</span>
        </div>
        <div class="tabs" style="margin:8px 0 6px">
          ${[['tiktok','TikTok'],['youtube','YT Shorts'],['facebook','FB Reels'],['instagram','IG Reels']].map(([k,l])=>`<button type="button" class="tab-btn ${PF.fp===k?'on':''}" data-fp="${k}" style="padding:3px 10px;font-size:12px">${l}</button>`).join('')}
        </div>
        <div class="fp-wrap">
          <div class="fp-phone">
            ${PF_FILE_URL ? `<video src="${PF_FILE_URL}" muted loop playsinline autoplay style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.88"></video>` : ''}
            <div class="fp-safe"></div>
            <div class="fp-top">${PLAT_NAME[PF.fp]}</div>
            <div class="fp-right"><span></span><span></span><span></span></div>
            <div class="fp-bot"><b>${E(handle)}</b><div>${E((PF.title||'พิมพ์ชื่อคลิปเพื่อดูตำแหน่งตัดข้อความบนมือถือ…').slice(0,85))}</div></div>
          </div>
          <div style="flex:1;min-width:170px">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
              <div class="hs-ring" style="--p:${gr.score}"><div>${gr.score}</div></div>
              <div><b>คะแนนชื่อคลิป (0 โทเคน)</b><div class="dim">${gr.score>=80?'เด่นมาก (A+)':gr.score>=65?'ดีมาก (A)':'ลองเพิ่มฮุก/ตัวเลข'}</div></div>
            </div>
            ${gr.tips.map(([k,t])=>`<div style="font-size:12px;margin-top:4px"><span class="chip ${k}">${k==='ok'?'ผ่าน':'แนะนำ'}</span> ${E(t)}</div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>` : ''}

  <div class="card" id="cal-sec">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <div><b style="font-size:16px">${svg('calendar')} ปฏิทินคิวลงคลิป (${cal.length} รายการ)</b></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="tab-btn ${calView==='week'?'on':''}" data-cv="week" style="padding:4px 11px;font-size:12px">7 วัน</button>
        <button type="button" class="tab-btn ${calView==='month'?'on':''}" data-cv="month" style="padding:4px 11px;font-size:12px">ทั้งเดือน</button>
      </div>
    </div>
    <div style="padding:9px 12px;border-radius:11px;background:var(--surf3);border:1px solid var(--bd);margin-bottom:10px;font-size:12.5px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      <b>วันว่างใน 7 วันข้างหน้า:</b>
      ${empty7.length ? empty7.slice(0,5).map(ds=>`<button type="button" class="ghost" data-filld="${ds}" style="padding:2px 8px;font-size:11.5px">+ เติม ${ds.slice(8,10)}/${ds.slice(5,7)}</button>`).join('') : '<span class="chip ok">คิวครบทั้ง 7 วันข้างหน้าแล้ว ✓</span>'}
    </div>
    <div class="cal-grid">
      ${days.map(ds => {
        const evs = byDay[ds] || [];
        return `<div class="cal-cell ${ds===todayIso()?'today':''}">
          <div class="cal-dh"><span>${thDate(ds)}</span><span style="display:inline-flex;align-items:center;gap:5px"><span class="dim">${evs.length?evs.length+' คิว':'ว่าง'}</span>${evs.length?`<button type="button" class="ghost" data-cdelday="${ds}" data-cdelcnt="${evs.length}" title="ลบคิวทั้งหมดของวันนี้" style="padding:1px 6px;font-size:10px;color:var(--bad);border-color:rgba(248,113,113,.38)">ลบคิว</button>`:''}</span></div>
          ${evs.map(ev=>`<div class="cal-ev">
            <div style="display:flex;align-items:center;gap:4px">${plogo(ev.platform,13)}<b class="ell" style="flex:1">${E(ev.title)}</b></div>
            <div class="dim" style="font-size:10.5px;margin:2px 0">${E(ev.plan_time||'')} · ${ev.status==='published'?'ลงแล้ว ✓':ev.status==='in_progress'?'กำลังทำ':'วางแผน'}</div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px">
              <select data-cst="${ev.id}" style="width:auto;padding:1px 4px;font-size:10.5px"><option value="planned" ${ev.status==='planned'?'selected':''}>วางแผน</option><option value="in_progress" ${ev.status==='in_progress'?'selected':''}>กำลังทำ</option><option value="published" ${ev.status==='published'?'selected':''}>ลงแล้ว ✓</option></select>
              <button type="button" class="ghost" data-cpgo="${E(ev.tracking_code)}" style="padding:1px 5px;font-size:10px" title="คัดลอกลิงก์ /go/">ลิงก์</button>
              <button type="button" class="ghost" data-cdel="${ev.id}" style="padding:1px 5px;font-size:10px">×</button>
            </div>
          </div>`).join('')}
          <button type="button" class="cal-add" data-filld="${ds}">+ เพิ่มคิววันนี้</button>
        </div>`;
      }).join('')}
    </div>
  </div>`;
};

W.post = function(){
  if (!APP.loaded.posts) loadPostsAndCalendar(false);
  if ($('pf-tog')) $('pf-tog').onclick = () => { prefs.postFold = !prefs.postFold; savePrefs(); renderPage(); };
  if ($('bt-tog')) $('bt-tog').onclick = () => { PF.batchOpen = !PF.batchOpen; renderPage(); };
  if ($('bt-cls')) $('bt-cls').onclick = () => { PF.batchOpen = false; renderPage(); };
  if ($('pr-edit-btn')) $('pr-edit-btn').onclick = () => { PF.prEdit = !PF.prEdit; renderPage(); };
  if ($('p-adapt-btn')) $('p-adapt-btn').onclick = () => { PF.adaptOpen = !PF.adaptOpen; renderPage(); };
  if ($('p-go-cal')) $('p-go-cal').onclick = () => $('cal-sec') && $('cal-sec').scrollIntoView({behavior:'smooth'});
  if ($('p-title')) $('p-title').oninput = e => { PF.title = e.target.value; renderPage(); const el = $('p-title'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
  if ($('p-desc')) $('p-desc').oninput = e => { PF.desc = e.target.value; };
  if ($('p-tags')) $('p-tags').oninput = e => { PF.tags = e.target.value; };
  if ($('p-fb')) $('p-fb').oninput = e => { PF.fb = e.target.value; };
  if ($('p-date')) $('p-date').onchange = e => { PF.date = e.target.value; renderPage(); };
  if ($('p-time')) $('p-time').onchange = e => { PF.time = e.target.value; lsSet('post_time', PF.time); renderPage(); };
  $('page').querySelectorAll('.p-pl').forEach(c => c.onchange = () => {
    PF.plats = [...$('page').querySelectorAll('.p-pl:checked')].map(x => x.value);
    lsSet('post_plats', PF.plats);
    renderPage();
  });
  $('page').querySelectorAll('[data-fp]').forEach(b => b.onclick = () => { PF.fp = b.dataset.fp; lsSet('post_fp', PF.fp); renderPage(); });
  $('page').querySelectorAll('[data-ptm]').forEach(b => b.onclick = () => { PF.time = b.dataset.ptm; lsSet('post_time', PF.time); renderPage(); });
  $('page').querySelectorAll('[data-cv]').forEach(b => b.onclick = () => { prefs.calView = b.dataset.cv; savePrefs(); renderPage(); });
  $('page').querySelectorAll('[data-filld]').forEach(b => b.onclick = () => {
    prefs.postFold = false; savePrefs(); PF.date = b.dataset.filld; renderPage();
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
          <label style="display:inline-flex;align-items:center;gap:5px;margin:0;cursor:pointer;font-weight:700"><input type="radio" name="cf-mode" value="now" checked style="width:auto;margin:0"> ลงทันทีตอนนี้</label>
          <label style="display:inline-flex;align-items:center;gap:5px;margin:0;cursor:pointer;font-weight:700"><input type="radio" name="cf-mode" value="schedule" style="width:auto;margin:0"> ตั้งเวลา (${thDate(PF.date)} ${E(PF.time)})</label>
        </div>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
        <button type="button" class="ghost" id="cf-cancel">ยกเลิก</button>
        <button type="button" id="cf-yes" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:0">${svg('upload')} ยืนยันลงคลิปเลย</button>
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
            await api('/api/calendar', {method:'POST', body:{title, platform:pl, plan_date:PF.date, plan_time:PF.time, status:'published', target_url:PF.url||'/site'}});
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
  if ($('p-save-cal')) $('p-save-cal').onclick = async () => {
    if (!PF.title.trim()) return toast('กรุณาใส่ชื่อคลิปก่อนครับ', 'warn');
    if (!PF.plats.length) return toast('เลือกอย่างน้อย 1 แพลตฟอร์มก่อนครับ', 'warn');
    let okN = 0;
    for (const pl of PF.plats) {
      const r = await api('/api/calendar', {method:'POST', body:{title:PF.title.trim(), platform:pl, plan_date:PF.date, plan_time:PF.time, target_url:PF.url||'/site'}});
      if (r && r.ok) okN++;
    }
    toast(`บันทึกลงปฏิทินแล้ว ${okN} ช่อง ✓`, 'ok'); PF.title = ''; loadPostsAndCalendar(true);
  };
  if ($('p-save-pub')) $('p-save-pub').onclick = async () => {
    if (!PF.title.trim()) return toast('กรุณาใส่ชื่อคลิปก่อนครับ', 'warn');
    const pl = PF.plats[0] || 'facebook';
    const r = await api('/api/posts', {method:'POST', body:{title:PF.title.trim(), platform:pl, category:'คลิปสั้น', views:0, leads_count:0}});
    if (r && r.ok) { toast('บันทึกคลิปลงฐานข้อมูลแล้ว · ลิงก์ ' + (r.tracking_url||''), 'ok'); PF.title = ''; loadPostsAndCalendar(true); }
  };
  $('page').querySelectorAll('[data-cpgo]').forEach(b => b.onclick = async () => {
    const url = `${baseUrl()}/go/${b.dataset.cpgo}`;
    await copyTextSafe(url); toast('คัดลอกลิงก์ ' + url + ' แล้ว ✓', 'ok');
  });
  $('page').querySelectorAll('[data-cst]').forEach(sel => sel.onchange = async () => {
    const r = await api('/api/calendar', {method:'POST', body:{action:'status', id:+sel.dataset.cst, status:sel.value}});
    if (r && r.ok) { toast('อัปเดตสถานะแล้ว ✓', 'ok'); loadPostsAndCalendar(true); }
  });
  $('page').querySelectorAll('[data-cdel]').forEach(b => b.onclick = async () => {
    const r = await api('/api/calendar', {method:'POST', body:{action:'delete', id:+b.dataset.cdel}});
    if (r && r.ok) { toast('ลบรายการปฏิทินแล้ว', 'ok'); loadPostsAndCalendar(true); }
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
};

// ============================================================================
// 3. STATS — สถิติ & วิเคราะห์ (ถอดแบบจาก Mail megel_stats_page.py + แผนจาก Claude)
// ============================================================================
let ST_Q = '', ST_SORT = 'views', PV_SHIFT = 50, RP_SEL = {}, RP_PF = '', ST_DD = '', MK_DD = '', GL_DD = '';
const ST_IC_CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
document.addEventListener('click', e => {
  if ((ST_DD || MK_DD || GL_DD) && (!e.target || !e.target.closest || !e.target.closest('.pm-dd'))) {
    ST_DD = ''; MK_DD = ''; GL_DD = '';
    if (['stats', 'marketing', 'goal'].includes(getCurTab())) renderPage();
  }
});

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

async function loadStatsReport(force=false){
  if (!force && APP.statsReport) return;
  if (APP.loading.report) return;
  APP.loading.report = true;
  try {
    const r = await api('/api/stats/report', force ? {method:'POST'} : undefined);
    if (r && r.ok && Array.isArray(r.actions)) {
      APP.statsReport = r;
    } else {
      APP.statsReport = buildLocalFallbackReport();
    }
    (APP.statsReport.actions || []).forEach(a => { if (RP_SEL[a.id] === undefined) RP_SEL[a.id] = true; });
  } catch (e) {
    APP.statsReport = buildLocalFallbackReport();
    (APP.statsReport.actions || []).forEach(a => { if (RP_SEL[a.id] === undefined) RP_SEL[a.id] = true; });
  } finally {
    APP.loading.report = false;
    if (getCurTab() === 'stats') { renderNav(); renderPage(); }
  }
}

function renderStatsReportPane(){
  const rep = APP.statsReport || buildLocalFallbackReport();
  const acts = rep.actions || [];
  acts.forEach(a => { if (RP_SEL[a.id] === undefined) RP_SEL[a.id] = true; });
  const wb = rep.weekly_base || {};
  const chosen = acts.filter(a => RP_SEL[a.id]);

  // Compute interactive per-platform weekly lift
  const perPlatSim = PLAT_LIST.map(pl => {
    const b = wb[pl.k] || {views:0, clips:0};
    const baseV = Number(b.views || 0);
    const matching = chosen.filter(a => (a.platforms || []).includes(pl.k));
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

  return `
  <div class="card" style="margin-bottom:14px;overflow:visible">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <b style="font-size:16.5px">✨ รายงานจาก Claude</b>
        <span class="dim" style="font-size:12px">${E(rep.updated || '')} · ฟรี 0 โทเคน</span>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap">
        <button type="button" class="ghost" id="rp-copy" style="padding:5px 11px;font-size:12px">${svg('copy')} คัดลอกรายงาน</button>
        <button type="button" id="rp-regen" style="padding:5px 12px;font-size:12px">${svg('sparkles')} วิเคราะห์ใหม่</button>
      </div>
    </div>
    <div style="font-size:14px;line-height:1.6;color:var(--tx);margin-bottom:8px">${E(rep.summary || '')}</div>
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
      const pIcons = (a.platforms || []).map(p => `<span title="${E(PLAT_NAME[p] || p)}" style="display:inline-flex;align-items:center">${plogo(p, 16)}</span>`).join('');
      return `<div class="rp-act ${on?'on':''}">
        <input type="checkbox" data-rpck="${E(a.id)}" ${on?'checked':''}>
        <div style="flex:1;min-width:0">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:5px">
            <span class="rp-ptag" style="display:inline-flex;align-items:center;gap:5px;padding:3px 7px">${pIcons}</span>
            <span class="rp-imp">${E(a.impact_label || '')}</span>
          </div>
          <div style="font-size:13.5px;font-weight:700;color:var(--tx);line-height:1.45">${E(a.text)}</div>
          <div class="dim" style="font-size:12px;margin-top:4px">ทำไมยอดจะขึ้น: ${E(a.why || '')}</div>
        </div>
        <button type="button" class="ghost" data-rpdo="${E(a.id)}" style="padding:4px 10px;font-size:12px;flex:none">ทำข้อนี้ในแชท</button>
      </div>`;
    }).join('')}
  </div>`;
}

R.stats = function(){
  const d = APP.dash || {}, cur = d.current || {}, rng = d.range || {};
  const serCur = (d.series && d.series.current) || [], serPrv = (d.series && d.series.previous) || [];
  const allPosts = APP.posts.length ? APP.posts : (d.top_posts || []);
  const pf = prefs.stPf || '';
  const tab = prefs.stTab || 'overview';
  const rows = pf ? allPosts.filter(p => (p.platform||'').toLowerCase() === pf) : allPosts;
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

  const qLow = ST_Q.trim().toLowerCase();
  const filtered = rows.filter(r => !qLow || String(r.title||'').toLowerCase().includes(qLow) || String(r.category||'').toLowerCase().includes(qLow))
    .sort((a,b) => ST_SORT==='leads' ? (b.effective_leads||b.leads_count||0)-(a.effective_leads||a.leads_count||0)
      : ST_SORT==='rev' ? (b.revenue_thb||0)-(a.revenue_thb||0)
      : ST_SORT==='date' ? String(b.published_at||'').localeCompare(String(a.published_at||''))
      : Number(b.views||0)-Number(a.views||0));

  const stByPlat = {};
  allPosts.forEach(p => { const k = (p.platform||'').toLowerCase(); stByPlat[k] = (stByPlat[k]||0) + 1; });
  const stCurPl = PLAT_LIST.find(x => x.k === pf);
  const stPlatLbl = stCurPl ? stCurPl.name : 'ทุกช่อง';
  const stPlatCnt = stCurPl ? (stByPlat[stCurPl.k] || 0) : allPosts.length;
  const stActsCnt = (APP.statsReport && APP.statsReport.actions && APP.statsReport.actions.length) || 6;
  const stTabs = [
    ['overview','chart','ภาพรวมช่อง',''],
    ['pivot','sparkles','จำลองเปลี่ยนแนว (What-If)',''],
    ['timing','clock','เวลา & สูตรคอนเทนต์',''],
    ['optimize','wrench','ปรับปก & ทดลอง A/B',weakRows.length],
    ['report','sparkles','แผนจาก Claude',stActsCnt],
    ['clips','file','รายชื่อคลิปทั้งหมด',rows.length],
  ];
  const stCurTab = stTabs.find(x => x[0] === tab) || stTabs[0];
  const stRanges = [['day','7 วัน'],['month','30 วัน'],['year','1 ปี']];
  const stCurRng = stRanges.find(x => x[0] === prefs.rangePreset) || stRanges[1];

  return `
  <div class="card" style="position:relative;z-index:55;overflow:visible;margin-bottom:14px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <div class="pm-dd">
        <button type="button" class="pm-dd-btn ${ST_DD==='tab'?'open':''} ${tab!=='overview'?'has-f':''}" data-stdd="tab"><span class="pm-dd-lbl">${E(stCurTab[2])}${stCurTab[3]!=='' ? ` (${stCurTab[3]})` : ''}</span>${ST_IC_CHEV}</button>
        ${ST_DD==='tab' ? `<div class="pm-dd-menu">
          ${stTabs.map(([k,ic,lb,bd])=>`<button type="button" class="pm-dd-it ${tab===k?'on':''}" data-sttab="${k}">${svg(ic)} ${E(lb)}${bd!=='' ? ` <span class="bd">${bd}</span>` : ''}</button>`).join('')}
        </div>` : ''}
      </div>
      <div class="pm-dd">
        <button type="button" class="pm-dd-btn ${ST_DD==='plat'?'open':''} ${pf?'has-f':''}" data-stdd="plat"><span class="pm-dd-lbl">${pf ? plogo(pf,15) : ''}${E(stPlatLbl)}${pf ? ` (${stPlatCnt})` : ''}</span>${ST_IC_CHEV}</button>
        ${ST_DD==='plat' ? `<div class="pm-dd-menu">
          <button type="button" class="pm-dd-it ${!pf?'on':''}" data-stpf="">${svg('globe')} ทุกช่อง <span class="bd">${allPosts.length}</span></button>
          <div class="pm-dd-sep"></div>
          ${PLAT_LIST.map(pl=>`<button type="button" class="pm-dd-it ${pf===pl.k?'on':''}" data-stpf="${pl.k}">${plogo(pl.k,15)} ${pl.name} <span class="bd">${stByPlat[pl.k]||0}</span></button>`).join('')}
        </div>` : ''}
      </div>
      <div class="pm-dd">
        <button type="button" class="pm-dd-btn sm ${ST_DD==='range'?'open':''}" data-stdd="range"><span class="pm-dd-lbl">${E(stCurRng[1])}</span>${ST_IC_CHEV}</button>
        ${ST_DD==='range' ? `<div class="pm-dd-menu" style="min-width:160px">
          ${stRanges.map(([k,lb])=>`<button type="button" class="pm-dd-it ${prefs.rangePreset===k?'on':''}" data-strng="${k}">${svg('calendar')} ${E(lb)}</button>`).join('')}
        </div>` : ''}
      </div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      ${pf ? platOpenLink(pf, `เปิดช่อง ${stPlatLbl}`, 'padding:6px 11px;font-size:12px') : ''}
      <button type="button" class="ghost" id="st-sync" style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;padding:6px 12px;font-size:12px">${svg('refresh')} ซิงก์ทุกช่อง</button>
    </div>
  </div>

  ${tab === 'overview' ? `
  <div class="grid g4" style="margin-bottom:14px">
    <div class="card kpi"><div class="dim">ยอดวิวรวม</div><div class="v">${fmt(totalV)}</div><span class="chip ac">${rows.length} คลิป</span></div>
    <div class="card kpi"><div class="dim">ยอดวิวปกติ / คลิป</div><div class="v">${fmt(medViews)}</div><span class="chip">เกณฑ์มาตรฐานช่อง</span></div>
    <div class="card kpi"><div class="dim">ผู้เข้าชมเว็บ (GA4)</div><div class="v">${fmt(cur.visitors)}</div>${deltaChip((d.deltas||{}).visitors)}</div>
    <div class="card kpi"><div class="dim">ลูกค้าทัก / ปิดยอด</div><div class="v">${fmt(totalL || cur.total_leads)}</div><span class="chip ok">฿${fmt(cur.won_revenue)}</span></div>
  </div>
  <div class="card" style="margin-bottom:14px">
    <h3>🚀 คลิปที่วิวกำลังพุ่ง (5 อันดับแรก)</h3>
    <div class="dim" style="margin-bottom:8px">เทียบกับยอดวิวปกติของช่อง (${fmt(medViews)} วิว/คลิป) · คลิกชื่อคลิปเพื่อเปิดดูได้ทันที</div>
    ${top5.map((p,i)=>`<div class="row">
      <b style="min-width:24px;color:var(--ac)">#${i+1}</b>
      ${plogo(p.platform,17)}
      <span class="t ell">${clipTitleHtml(p)}<div class="dim">${thDate(p.published_at)} · ${E(p.category||'ทั่วไป')}</div></span>
      <span class="chip ok">${(Number(p.views||0)/medViews).toFixed(1)}× ปกติ</span>
      <b>${fmt(p.views)} วิว</b>
    </div>`).join('') || '<div class="dim">ยังไม่มีข้อมูลคลิป</div>'}
  </div>
  <div class="card">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <h3 style="margin:0">${svg('trend')} แนวโน้มยอดวิว &amp; ผู้เข้าชม (${E(rng.compare_label||'')})</h3>
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
        ${(pf ? PLAT_LIST.filter(x => x.k === pf) : PLAT_LIST).map(pl => `<a href="${E(platUrl(pl.k))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;border:1px solid var(--bd);background:var(--surf3);color:var(--tx2);text-decoration:none;font-size:11.5px;font-weight:600" title="เปิดช่อง ${E(pl.name)} ↗">${plogo(pl.k,13)} ${pl.name} ↗</a>`).join('')}
      </div>
    </div>
    ${multiLineChart(serCur.map(x=>x.label), [
      {name:'Facebook Views', color:'#1877F2', url:platUrl('facebook'), vals:serCur.map(x=>Number(x.fb_views||0))},
      {name:'YouTube Views', color:'#FF0000', url:platUrl('youtube'), vals:serCur.map(x=>Number(x.yt_views||0))},
      {name:'ผู้เข้าชมเว็บ GA4', color:'#F59E0B', url:platUrl('ga4'), vals:serCur.map(x=>Number(x.visitors||0))},
      ...(serPrv.length ? [{name:'ช่วงก่อนหน้า', color:'#94a3b8', dash:true, vals:serCur.map((_,i)=>Number((serPrv[i]&&serPrv[i].visitors)||0))}] : []),
    ])}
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

  tab === 'timing' ? `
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
  </div>` :

  tab === 'optimize' ? `
  <div class="grid g2">
    <div class="card">
      <h3>🎯 คลิปที่ต่ำกว่ายอดวิวปกติ (แนะนำปรับปก / ชื่อคลิป)</h3>
      ${weakRows.map(p => `<div class="row">
        ${plogo(p.platform,16)}
        <div class="t ell">${clipTitleHtml(p)}<div class="dim">${fmt(p.views)} วิว (${(Number(p.views||0)/medViews).toFixed(1)}× ปกติ)</div></div>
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
      <input id="st-q" value="${E(ST_Q)}" placeholder="ค้นหาชื่อคลิปหรือหมวดหมู่…" style="max-width:260px">
      <select id="st-sort" style="width:auto">
        <option value="views" ${ST_SORT==='views'?'selected':''}>เรียงตามยอดวิวสูงสุด</option>
        <option value="leads" ${ST_SORT==='leads'?'selected':''}>เรียงตามลูกค้าทักมากสุด</option>
        <option value="rev" ${ST_SORT==='rev'?'selected':''}>เรียงตามยอดขายสูงสุด</option>
        <option value="date" ${ST_SORT==='date'?'selected':''}>เรียงตามวันที่ล่าสุด</option>
      </select>
    </div>
    <div style="overflow-x:auto"><table><thead><tr><th>แพลตฟอร์ม</th><th>ชื่อคลิป / โพสต์</th><th>วันที่ลง</th><th>ยอดวิว</th><th>เทียบปกติ</th><th>ลูกค้าทัก</th><th>ยอดขาย</th></tr></thead>
    <tbody>${filtered.map(p=>`<tr><td><a href="${E(platUrl(p.platform))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:5px;color:inherit;text-decoration:none" title="เปิดช่อง ${E(PLAT_NAME[p.platform]||p.platform)} ↗">${plogo(p.platform,16)} ${E(PLAT_NAME[p.platform]||p.platform)}</a></td><td>${clipTitleHtml(p)}<div class="dim">${E(p.category||'')}</div></td><td class="dim">${thDate(p.published_at)}</td><td><b>${fmt(p.views)}</b></td><td><span class="chip ${(Number(p.views||0)/medViews)>=1.5?'ok':''}">${(Number(p.views||0)/medViews).toFixed(1)}×</span></td><td>${fmt(p.effective_leads||p.leads_count)}</td><td><b>฿${fmt(p.revenue_thb)}</b></td></tr>`).join('') || '<tr><td colspan="7" class="dim" style="text-align:center;padding:16px">ไม่พบข้อมูลคลิป</td></tr>'}</tbody></table></div>
  </div>`}`;
};

W.stats = function(){
  mountImportDrop();
  if (!APP.dash || APP.dashKey !== rangeQuery()) loadDash(false);
  if (!APP.loaded.posts) loadPostsAndCalendar(false);
  if (!APP.statsReport) loadStatsReport(false);
  wireRangeBar(() => loadDash(true));
  if ($('st-sync')) $('st-sync').onclick = () => syncConnector('all');
  $('page').querySelectorAll('[data-stdd]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ST_DD === b.dataset.stdd ? '' : b.dataset.stdd; renderPage(); });
  $('page').querySelectorAll('[data-stpf]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ''; prefs.stPf = b.dataset.stpf; savePrefs(); renderPage(); });
  $('page').querySelectorAll('[data-sttab]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ''; prefs.stTab = b.dataset.sttab; savePrefs(); renderPage(); });
  $('page').querySelectorAll('[data-strng]').forEach(b => b.onclick = e => { e.stopPropagation(); ST_DD = ''; prefs.rangePreset = b.dataset.strng; savePrefs(); loadDash(true); renderPage(); });
  if ($('pv-rng')) $('pv-rng').oninput = e => { PV_SHIFT = +e.target.value; renderPage(); };
  if ($('st-q')) $('st-q').oninput = e => { ST_Q = e.target.value; renderPage(); const el = $('st-q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
  if ($('st-sort')) $('st-sort').onchange = e => { ST_SORT = e.target.value; renderPage(); };
  $('page').querySelectorAll('[data-abadd]').forEach(b => b.onclick = () => {
    const p = (APP.posts||[]).find(x => String(x.id) === String(b.dataset.abadd)); if (!p) return;
    const list = lsGet('ab_tests', []);
    list.unshift({id:p.id, title:p.title, base_views:p.views||0, started:thDate(todayIso()), note:'ปรับปก + ชื่อคลิปใหม่'});
    lsSet('ab_tests', list); toast('เริ่มติดตาม A/B แล้ว ✓', 'ok'); renderPage();
  });
  $('page').querySelectorAll('[data-abdel]').forEach(b => b.onclick = () => {
    const list = lsGet('ab_tests', []); list.splice(+b.dataset.abdel, 1); lsSet('ab_tests', list); renderPage();
  });

  // Wire "แผนจาก Claude" interactive Impact Simulator & Action Plan
  $('page').querySelectorAll('[data-rpck]').forEach(ck => ck.onchange = () => {
    RP_SEL[ck.dataset.rpck] = ck.checked; renderPage();
  });
  $('page').querySelectorAll('[data-rppf]').forEach(el => el.onclick = () => {
    const v = el.dataset.rppf;
    RP_PF = (v && RP_PF === v) ? '' : v;
    renderPage();
  });
  $('page').querySelectorAll('[data-rppf-set]').forEach(el => el.onclick = e => {
    e.stopPropagation(); ST_DD = ''; RP_PF = el.dataset.rppfSet; renderPage();
  });
  if ($('rp-selall')) $('rp-selall').onclick = () => {
    const acts = (APP.statsReport && APP.statsReport.actions) || [];
    const allOn = acts.every(a => RP_SEL[a.id]);
    acts.forEach(a => RP_SEL[a.id] = !allOn);
    renderPage();
  };
  if ($('rp-regen')) $('rp-regen').onclick = () => { toast('กำลังวิเคราะห์ข้อมูลล่าสุดเพื่อสร้างแผนใหม่…', 'ok'); loadStatsReport(true); };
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
  $('page').querySelectorAll('[data-rpdo]').forEach(b => b.onclick = () => {
    const acts = (APP.statsReport && APP.statsReport.actions) || [];
    const item = acts.find(a => a.id === b.dataset.rpdo);
    if (item) sendToAssistant([item]);
  });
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
const CTA_LINES = [
  'ดูจบแล้วคิดยังไงกันบ้างครับ? คอมเมนต์บอกกันหน่อย 👇',
  'ถ้าเป็นคุณจะเลือกข้อไหน? พิมพ์ 1 หรือ 2 ไว้ใต้คลิปเลย!',
  'อยากให้ทำคลิปเจาะลึกเรื่องไหนต่อ คอมเมนต์ขอไว้ได้เลยครับ',
  'สนใจรายละเอียดหรือโปรโมชัน ทักแชทหน้าเพจ / LINE OA ได้เลยครับ',
];

R.marketing = function(){
  const mkView = prefs.mkView || 'tool';
  const pf = prefs.mkPlat || '';
  const tab = ['captions','consistency','cta','swipe','radar'].includes(prefs.mkSub) ? prefs.mkSub : 'captions';
  const d = APP.dash || {}, cur = d.current || {}, chFol = (d.channel_stats && d.channel_stats.followers) || {};
  const allPosts = APP.posts.length ? APP.posts : ((APP.dash && APP.dash.top_posts) || []);
  const rows = pf ? allPosts.filter(p => (p.platform||'').toLowerCase() === pf) : allPosts;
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
    list.forEach(r => { const ds = String(r.published_at||'').slice(0,10); if (ds) byDay[ds] = (byDay[ds]||0) + 1; });
    let emptyDays = 0, maxGap = 0, curGap = 0;
    for (let i = 29; i >= 0; i--) {
      const dd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const ds = dd.toISOString().slice(0, 10);
      const n = byDay[ds] || 0;
      if (!n) { emptyDays++; curGap++; maxGap = Math.max(maxGap, curGap); } else curGap = 0;
      heat.push({ds, day:dd.getDate(), n});
    }
    return {heat, emptyDays, maxGap, posted30: heat.reduce((a,b)=>a+b.n,0)};
  };

  const mkByPlat = {};
  allPosts.forEach(p => { const k = (p.platform||'').toLowerCase(); mkByPlat[k] = (mkByPlat[k]||0) + 1; });
  const mkCurPl = PLAT_LIST.find(x => x.k === pf);
  const mkPlatLbl = mkCurPl ? mkCurPl.name : 'ทุกช่อง';
  const mkPlatCnt = mkCurPl ? (mkByPlat[mkCurPl.k] || 0) : allPosts.length;
  const mkPlatDd = (key='plat') => `<div class="pm-dd">
    <button type="button" class="pm-dd-btn ${MK_DD===key?'open':''} ${pf?'has-f':''}" data-mkdd="${key}"><span class="pm-dd-lbl">${pf ? plogo(pf,15) : ''}${E(mkPlatLbl)}${pf ? ` (${mkPlatCnt})` : ''}</span>${ST_IC_CHEV}</button>
    ${MK_DD===key ? `<div class="pm-dd-menu" style="right:0;left:auto">
      <button type="button" class="pm-dd-it ${!pf?'on':''}" data-mkpf="">${svg('globe')} ทุกช่อง <span class="bd">${allPosts.length}</span></button>
      <div class="pm-dd-sep"></div>
      ${PLAT_LIST.map(pl=>`<button type="button" class="pm-dd-it ${pf===pl.k?'on':''}" data-mkpf="${pl.k}">${plogo(pl.k,15)} ${pl.name} <span class="bd">${mkByPlat[pl.k]||0}</span></button>`).join('')}
    </div>` : ''}
  </div>`;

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
    const ctaTxt = CTA_LINES[ctaIdx % CTA_LINES.length] || CTA_LINES[0];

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
          ${mkPlatDd('plat')}
          ${!isAll ? platOpenLink(pf, `เปิดช่อง ${plObj.name}`, 'height:38px;padding:0 12px;font-size:12.5px') : ''}
          <button type="button" class="ghost" id="mk-sync-pf" data-pf="${isAll?'all':pf}" style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;height:38px;padding:0 13px;font-size:12.5px">${svg('refresh')} ${isAll ? 'ซิงก์ทุกช่อง' : `ซิงก์ ${E(plObj.name)}`}</button>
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
      <div class="card kpi"><div class="dim">${folNow ? (isAll?'ผู้ติดตามรวม 4 ช่อง':'ผู้ติดตามปัจจุบัน') : 'คลิปปัง ≥1.5× ปกติ'}</div><div class="v">${folNow?fmt(folNow):viralCount+' คลิป'}</div><span class="chip ok">${folNow?`คลิปปัง ${viralCount} คลิป`:'ฮุกเด่นพร้อมต่อยอด'}</span></div>
    </div>
    <div class="grid g2" style="margin-bottom:14px">
      <div class="card">
        <h3>🔥 ${isAll ? 'คลิปเด่นรวมทุกแพลตฟอร์ม' : `คลิปเด่นของ ${E(plObj.name)}`}</h3>
        ${swipes.slice(0, 6).map(s => `<div class="row" style="flex-wrap:nowrap">
          ${isAll ? plogo(s.platform,16) : ''}
          <span class="chip ${s.x>=1.5?'ok':''}" style="flex:none">${s.x}× ปกติ</span>
          <span class="t ell">${clipTitleHtml(s)}<div class="dim">${fmt(s.views)} วิว · ${thDate(s.published_at)}</div></span>
          <button type="button" class="ghost" data-cpcta="${E(s.title)}" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;flex:none;padding:4px 9px;font-size:11.5px">${svg('copy')} ใช้เป็นแบบ</button>
        </div>`).join('') || `<div class="dim">ยังไม่มีข้อมูลคลิปของ ${E(plObj.name)}</div>`}
      </div>
      <div class="card">
        <h3>📝 ${isAll ? 'สูตรแคปชันที่ได้ผลรวมทุกช่อง' : `สูตรแคปชันที่ได้ผลใน ${E(plObj.name)}`}</h3>
        ${capRows.slice(0, 4).map(c => `<div class="row">
          <span class="t"><b>${E(c.name)}</b><div class="dim">${c.nw} คลิป · ยอดวิวปกติ ${fmt(c.mw)} วิว</div></span>
          ${c.lift!=null?`<span class="chip ${c.lift>=1.2?'ok':c.lift<=0.85?'warn':''}">${c.lift}×</span>`:'<span class="dim">—</span>'}
        </div>`).join('')}
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)">
          <div class="dim" style="margin-bottom:6px">📌 ประโยค CTA ปักหมุดแนะนำ (1 คลิก):</div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="flex:1;font-size:13px;color:var(--ac-ink)">${E(ctaTxt)}</span>
            <button type="button" class="ghost" data-cpcta="${E(ctaTxt)}" style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;flex:none;padding:4px 10px;font-size:12px">${svg('copy')} คัดลอก</button>
          </div>
        </div>
      </div>
    </div>
    <div class="card">
      <h3>📆 ${isAll ? 'ความสม่ำเสมอ 30 วัน (ทุกแพลตฟอร์ม)' : `ความสม่ำเสมอ 30 วันของ ${E(plObj.name)}`}</h3>
      <div class="heat-grid">${heat.map(h=>`<div class="heat-c ${h.n>=2?'h2':h.n===1?'h1':''}" title="${thDate(h.ds)}: ${h.n} คลิป">${h.day}</div>`).join('')}</div>
    </div>`;
  }

  // Dedicated single-tool view (no big duplicate header or redundant tab bars)
  const capRows = calcCap(rows);
  const {heat, emptyDays, maxGap, posted30} = calcHeat(rows);
  const swipes = rows.map(r => ({...r, x: +(Number(r.views||0) / med).toFixed(1)})).filter(r => r.x >= 1.5).sort((a,b) => b.x - a.x);
  const pfSelect = mkPlatDd('tool');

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
    <div class="heat-grid">${heat.map(h=>`<div class="heat-c ${h.n>=2?'h2':h.n===1?'h1':''}" title="${thDate(h.ds)}: ${h.n} คลิป">${h.day}</div>`).join('')}</div>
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
      <div><b style="font-size:17px">🔥 คลังฮุก &amp; ชื่อคลิปปัง (${swipes.length} คลิป)</b><div class="dim" style="font-size:12.5px">คลิปที่ได้ ≥1.5× ยอดวิวปกติ (${fmt(med)} วิว/คลิป)</div></div>
      ${pfSelect}
    </div>
    ${swipes.map(s=>`<div class="row" style="flex-wrap:wrap">
      ${plogo(s.platform,17)}<span class="chip ok">${s.x}× ปกติ</span>
      <span class="t">${clipTitleHtml(s)}<div class="dim">${fmt(s.views)} วิว · ${thDate(s.published_at)}</div></span>
      <button type="button" class="ghost" data-cpcta="${E(s.title)}" style="padding:4px 9px;font-size:12px">${svg('copy')} ใช้เป็นแบบ</button>
    </div>`).join('') || '<div class="dim">ยังไม่มีคลิปที่ทำยอดเกิน 1.5× ยอดวิวปกติ</div>'}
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

W.marketing = function(){
  if (!APP.dash) loadDash(false);
  if (!APP.loaded.posts) loadPostsAndCalendar(false);
  if (!APP.loaded.comp) loadCompetitors(false);
  $('page').querySelectorAll('[data-mkp]').forEach(b => b.onclick = () => { prefs.mkView = 'platform'; prefs.mkPlat = b.dataset.mkp; savePrefs(); renderPage(); });
  $('page').querySelectorAll('[data-mks]').forEach(b => b.onclick = () => { prefs.mkView = 'tool'; prefs.mkSub = b.dataset.mks; savePrefs(); renderPage(); });
  $('page').querySelectorAll('[data-mkdd]').forEach(b => b.onclick = e => { e.stopPropagation(); MK_DD = MK_DD === b.dataset.mkdd ? '' : b.dataset.mkdd; renderPage(); });
  $('page').querySelectorAll('[data-mkpf]').forEach(b => b.onclick = e => { e.stopPropagation(); MK_DD = ''; prefs.mkPlat = b.dataset.mkpf; savePrefs(); renderPage(); });
  if ($('mk-inline-pf')) $('mk-inline-pf').onchange = e => { prefs.mkPlat = e.target.value; savePrefs(); renderPage(); };
  if ($('mk-sync-pf')) $('mk-sync-pf').onclick = () => syncConnector($('mk-sync-pf').dataset.pf || 'all');
  $('page').querySelectorAll('[data-cpcta]').forEach(b => b.onclick = async () => { await copyTextSafe(b.dataset.cpcta); toast('คัดลอกข้อความแล้ว ✓', 'ok'); });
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
