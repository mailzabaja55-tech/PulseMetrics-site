/* PulseMetrics Business Suite — Live CRM, ROAS, Comments, Reports, Feedback, Settings (RBAC/License/Alerts/NAS Backup/Doctor) */
(function(){
'use strict';
const {
  PL, $, E, fmt, svg, plogo, expIcon,
  prefs, savePrefs, applyPrefs, APP, hasPerm, api, rangeQuery, resetWorkspaceCache,
  toast, copyTextSafe, openModal, closeModal, multiLineChart,
  pageHead, rangeBarHtml, wireRangeBar, nav, renderNav, renderPage, renderWsBar, renderThemePanel, lookHtml, bindLook, togglePop, getCurTab, sumViews,
} = window.PM;
const {syncConnector, syncGSheetsNow, openGaSettingsModal} = window.PM_SHARED;

const R = window.PM_RENDERERS = window.PM_RENDERERS || {};
const W = window.PM_WIRE = window.PM_WIRE || {};

// ---------- Live Loaders ----------
async function loadLeads(force=false){
  if (!force && APP.loaded.leads) return;
  if (APP.loading.leads) return;
  APP.loading.leads = true;
  try {
    const p = new URLSearchParams();
    if (APP.leadQ) p.set('q', APP.leadQ);
    if (APP.leadStage) p.set('stage', APP.leadStage);
    if (APP.leadCh) p.set('channel', APP.leadCh);
    const r = await api('/api/leads' + (p.toString() ? '?' + p.toString() : ''));
    if (r && r.ok) {
      APP.leads = r.leads || [];
      APP.leadPosts = r.posts || [];
      APP.leadSummary = r.summary || APP.leadSummary;
      if (r.sla_minutes) APP.inboxSla = Number(r.sla_minutes);
      if (typeof r.courtesy_guard === 'boolean') APP.courtesyGuard = r.courtesy_guard;
    }
    APP.loaded.leads = true;
  } finally {
    APP.loading.leads = false;
    if (getCurTab() === 'crm' || getCurTab() === 'dm') { renderNav(); renderPage(); }
  }
}

function _leadsStableSig(arr){
  return JSON.stringify((arr || []).map(x => [
    x.id, x.customer_name, x.channel, x.message, x.updated_at, x.work_status, x.resolved,
    x.unread_count, x.is_read, x.sla_overdue, x.assignee, x.lead_category, x.handover_team,
    x.handover_status, x.pinned, x.note, x.stage, x.deal_value, x.notes_count,
    (x.thread_msgs_json || '').length, x.read_ts,
  ]));
}

async function loadDmNotes(leadId, force=false){
  if (!leadId) return;
  if (!force && APP.dmNotes[leadId]) return;
  const key = 'dmn_' + leadId;
  if (APP.loading[key]) return;
  APP.loading[key] = true;
  let changed = false;
  try {
    const r = await api('/api/leads/' + leadId + '/notes');
    if (r && r.ok) {
      const prev = APP.dmNotes[leadId] || [];
      const next = r.notes || [];
      APP.dmNotes[leadId] = next;
      changed = force || JSON.stringify(prev) !== JSON.stringify(next);
    }
  } finally {
    APP.loading[key] = false;
    if (changed && getCurTab() === 'dm' && Number(leadId) === Number(DM_SEL)) {
      const msgs = $('ln-msgs');
      if (msgs) {
        // Patch only the in-app note bubbles inside #ln-msgs so switching chats never flashes the whole page
        const atBottom = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 60;
        msgs.querySelectorAll('.ln-app-note').forEach(el => el.remove());
        const notes = (APP.dmNotes[leadId] || []).slice().reverse();
        if (notes.length) {
          msgs.insertAdjacentHTML('beforeend', notes.map(n =>
            `<div class="ln-b out ln-app-note">${E(n.note)}<div class="ln-t">โน้ตในแอป · ${E(n.author_name || 'ทีมงาน')} · ${E(n.created_at || '')}</div></div>`
          ).join(''));
        }
        if (atBottom) msgs.scrollTop = msgs.scrollHeight;
      }
    }
  }
}

async function loadRoi(force=false){
  const key = rangeQuery();
  if (!force && APP.roi && APP.roiKey === key) return;
  if (APP.loading.roi) return;
  APP.loading.roi = true;
  try {
    const r = await api('/api/roi?' + key);
    if (r && r.ok) { APP.roi = r; APP.roiKey = key; }
  } finally {
    APP.loading.roi = false;
    if (getCurTab() === 'roi') renderPage();
  }
}

async function loadComments(force=false){
  if (!force && APP.loaded.comments) return;
  if (APP.loading.comments) return;
  APP.loading.comments = true;
  try {
    const q = APP.commentIntent ? '?intent=' + encodeURIComponent(APP.commentIntent) : '';
    const [rc, rqr] = await Promise.all([api('/api/comments' + q), api('/api/quick-replies')]);
    if (rc && rc.ok) {
      APP.comments = rc.comments || [];
      APP.commentSummary = rc.summary || APP.commentSummary;
      if (rc.sla_minutes) APP.inboxSla = Number(rc.sla_minutes);
    }
    if (rqr && rqr.ok) APP.quickReplies = rqr.replies || [];
    APP.loaded.comments = true;
  } finally {
    APP.loading.comments = false;
    if (getCurTab() === 'inbox') { renderNav(); renderPage(); }
  }
}

async function loadFeedback(force=false){
  if (!force && APP.loaded.fb) return;
  if (APP.loading.fb) return;
  APP.loading.fb = true;
  try {
    const q = APP.fbStatus ? '?status=' + encodeURIComponent(APP.fbStatus) : '';
    const r = await api('/api/feedback' + q);
    if (r && r.ok) { APP.feedbacks = r.feedbacks || []; APP.fbSummary = r.summary || APP.fbSummary; }
    APP.loaded.fb = true;
  } finally {
    APP.loading.fb = false;
    if (getCurTab() === 'feedback') { renderNav(); renderPage(); }
  }
}

async function loadSettingsData(force=false){
  if (!force && APP.loaded.settings) return;
  if (APP.loading.settings) return;
  APP.loading.settings = true;
  try {
    const calls = [
      api('/api/workspace'),
      api('/api/admin/settings'),
      api('/api/system/health'),
      api('/api/system/doctor'),
      hasPerm('users') ? api('/api/users') : Promise.resolve(null),
      hasPerm('nas_admin') ? api('/api/system/backups') : Promise.resolve(null),
      api('/api/connectors/browser/status'),
      api('/api/connectors/status'),
      api('/api/connectors/sheets-settings'),
      hasPerm('nas_admin') ? api('/api/tunnel') : Promise.resolve(null),
      api('/api/connectors/google-oauth'),
      api('/api/connectors/relay'),
      api('/api/system/storage'),
    ];
    const [rws, radm, rhl, rdoc, ru, rbk, rbr, rcs, rsh, rtn, rgo, rrl, rst] = await Promise.all(calls);
    if (rws && rws.ok) { APP.ws = rws.workspace; APP.syncLogs = rws.sync_logs || []; APP.dataDir = rws.data_dir || ''; }
    if (radm && radm.ok) { APP.adminSettings = radm.settings; APP.license = radm.license; APP.requireLogin = radm.settings.require_login === '1'; }
    if (rhl && rhl.ok) APP.health = rhl;
    if (rdoc && rdoc.ok) APP.doctor = rdoc;
    if (ru && ru.ok) APP.users = ru.users || [];
    if (rbk && rbk.ok) APP.backups = rbk.backups || [];
    if (rbr && rbr.ok) APP.browserStatus = rbr;
    if (rcs && rcs.ok) APP.connStatus = rcs.status;
    if (rsh && rsh.ok) APP.sheetCfg = rsh;
    if (rtn && rtn.ok) { APP.tunnel = rtn; APP.publicBase = rtn.base || APP.publicBase; }
    if (rrl && rrl.ok) APP.relay = rrl;
    if (rgo && rgo.ok && (!APP.googleOauth || APP.googleOauth.state !== 'waiting')) APP.googleOauth = rgo;
    if (rst && rst.ok) { APP.storage = rst.storage; APP.storageScan = rst.scan; }
    APP.loaded.settings = true;
  } finally {
    APP.loading.settings = false;
    if (getCurTab() === 'settings' || getCurTab() === 'about') { renderNav(); renderPage(); }
  }
}

// ---------- CRM Modals (Create Lead & Lead Notes) ----------
function openNewLeadModal(){
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <b style="font-size:16px">เพิ่มลูกค้าใหม่เข้า CRM Kanban</b>
      <button type="button" class="ghost" id="nl-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
    </div>
    <div style="display:grid;gap:9px">
      <div class="grid g2" style="gap:8px">
        <div><label class="dim">ชื่อลูกค้า / บริษัท *</label><input id="nl-name" placeholder="เช่น คุณธนกฤต (บจก. สยามเทค)"></div>
        <div><label class="dim">เบอร์โทร / LINE / อีเมล</label><input id="nl-ct" placeholder="081-xxx-xxxx"></div>
      </div>
      <div class="grid g3" style="gap:8px">
        <div><label class="dim">ช่องทางทัก</label><select id="nl-ch"><option value="facebook">Facebook</option><option value="line">LINE OA</option><option value="website">Website</option><option value="tiktok">TikTok</option><option value="instagram">Instagram</option></select></div>
        <div><label class="dim">สถานะ</label><select id="nl-stg"><option value="new">ทักใหม่</option><option value="talking">กำลังคุย</option><option value="quoted">เสนอราคาแล้ว</option><option value="won">ปิดการขายแล้ว</option></select></div>
        <div><label class="dim">มูลค่าดีล (บาท)</label><input type="number" id="nl-val" value="50000"></div>
      </div>
      <div class="grid g2" style="gap:8px">
        <div><label class="dim">ผูกกับโพสต์ต้นทาง</label><select id="nl-post"><option value="">— ไม่ระบุ —</option>${APP.leadPosts.map(p=>`<option value="${p.id}">[${E(p.platform)}] ${E(p.title.slice(0,48))}</option>`).join('')}</select></div>
        <div><label class="dim">วันนัดติดตาม (Follow-up)</label><input type="date" id="nl-fu"></div>
      </div>
      <div><label class="dim">ข้อความ / ความต้องการลูกค้า</label><textarea id="nl-msg" rows="3" placeholder="รายละเอียดที่ลูกค้าสอบถาม..."></textarea></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
        <button type="button" class="ghost" id="nl-cls2">ยกเลิก</button>
        <button type="button" id="nl-save">${svg('save')} บันทึกลูกค้าเข้า CRM</button>
      </div>
    </div>`);
  $('nl-cls').onclick = $('nl-cls2').onclick = closeModal;
  $('nl-save').onclick = async () => {
    const customer_name = ($('nl-name').value || '').trim();
    if (!customer_name) return toast('กรุณาระบุชื่อลูกค้า', 'warn');
    const r = await api('/api/leads', {method:'POST', body:{
      customer_name, contact:$('nl-ct').value.trim(), channel:$('nl-ch').value,
      stage:$('nl-stg').value, deal_value:+($('nl-val').value||0),
      post_id:$('nl-post').value, next_followup:$('nl-fu').value, message:$('nl-msg').value.trim(),
    }});
    if (r && r.ok) { closeModal(); toast('เพิ่มลูกค้าเข้า CRM เรียบร้อย ✓', 'ok'); loadLeads(true); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
}

async function openLeadNotesModal(leadId){
  const r = await api('/api/leads/' + leadId + '/notes');
  if (!r || !r.ok) return toast((r && r.error) || 'โหลดข้อมูลลูกค้าไม่สำเร็จ', 'warn');
  const l = r.lead, notes = r.notes || [];
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <div><b style="font-size:16px">${E(l.customer_name)}</b><div class="dim">${E(l.contact||'-')} · ช่องทาง ${E(l.channel)} · มูลค่า ฿${fmt(l.deal_value)}</div></div>
      <div style="display:flex;gap:6px">
        <a class="ghost" href="/quote/${l.id}" target="_blank" rel="noopener" style="padding:5px 10px;border-radius:9px;border:1px solid var(--bd);text-decoration:none;color:var(--tx);font-size:12px;font-weight:600">${svg('file')} ใบเสนอราคา VAT 7% ↗</a>
        <button type="button" class="ghost" id="ln-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
      </div>
    </div>
    <div class="card" style="background:var(--surf3);margin-bottom:10px;padding:10px 12px">
      <div class="dim" style="font-size:12px;margin-bottom:4px">ข้อความจากลูกค้า:</div>
      <div style="font-size:13.5px">${E(l.message)}</div>
    </div>
    <div class="grid g3" style="gap:8px;margin-bottom:10px">
      <div><label class="dim">สถานะดีล</label><select id="ln-stg">${[['new','ทักใหม่'],['talking','กำลังคุย'],['quoted','เสนอราคาแล้ว'],['won','ปิดการขายแล้ว'],['lost','ไม่ปิด']].map(([k,lb])=>`<option value="${k}" ${l.stage===k?'selected':''}>${lb}</option>`).join('')}</select></div>
      <div><label class="dim">มูลค่าดีล (บาท)</label><input type="number" id="ln-val" value="${Number(l.deal_value||0)}"></div>
      <div><label class="dim">วันนัดติดตาม</label><input type="date" id="ln-fu" value="${E(l.next_followup||'')}"></div>
    </div>
    <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
      <input id="ln-asgn" value="${E(l.assignee||'')}" placeholder="ผู้รับผิดชอบ" style="flex:1;min-width:140px">
      <button type="button" id="ln-upd">${svg('save')} อัปเดตดีล</button>
      <button type="button" class="ghost" id="ln-del" style="color:var(--bad)">${svg('trash')} ลบ</button>
    </div>
    <div style="border-top:1px solid var(--bd);padding-top:10px">
      <b style="font-size:13.5px">โน้ตติดตามงาน (${notes.length})</b>
      <div style="display:flex;gap:7px;margin:8px 0">
        <input id="ln-txt" placeholder="จดบันทึกการโทร / ส่งใบเสนอราคา...">
        <button type="button" id="ln-add">เพิ่มโน้ต</button>
      </div>
      <div style="max-height:190px;overflow-y:auto">
        ${notes.map(n => `<div class="row" style="padding:6px 0"><div class="t"><div style="font-size:13px">${E(n.note)}</div><div class="dim">${E(n.author_name)} · ${E(n.created_at)}</div></div></div>`).join('') || '<div class="dim">ยังไม่มีโน้ตติดตาม</div>'}
      </div>
    </div>`);
  $('ln-cls').onclick = closeModal;
  $('ln-upd').onclick = async () => {
    const res = await api('/api/leads', {method:'POST', body:{
      action:'update', id:l.id, stage:$('ln-stg').value, deal_value:+($('ln-val').value||0),
      assignee:$('ln-asgn').value.trim(), next_followup:$('ln-fu').value,
    }});
    if (res && res.ok) { toast('อัปเดตข้อมูลดีลแล้ว ✓', 'ok'); loadLeads(true); closeModal(); }
  };
  $('ln-del').onclick = async () => {
    if (!confirm('ยืนยันลบลูกค้ารายนี้ออกจาก CRM?')) return;
    const res = await api('/api/leads', {method:'POST', body:{action:'delete', id:l.id}});
    if (res && res.ok) { toast('ลบรายการลูกค้าแล้ว', 'ok'); loadLeads(true); closeModal(); }
  };
  $('ln-add').onclick = async () => {
    const note = ($('ln-txt').value||'').trim(); if (!note) return;
    const res = await api('/api/leads/' + l.id + '/notes', {method:'POST', body:{note, assignee:$('ln-asgn').value.trim(), next_followup:$('ln-fu').value}});
    if (res && res.ok) { toast('เพิ่มโน้ตติดตามแล้ว ✓', 'ok'); openLeadNotesModal(l.id); loadLeads(true); }
  };
}

// ---------- 7. CRM KANBAN & QUOTATION (Live) ----------
R.crm = function(){
  const cols = [['new','ทักใหม่','ac'],['talking','กำลังคุย','warn'],['quoted','เสนอราคาแล้ว','warn'],['won','ปิดการขายแล้ว','ok'],['lost','ไม่ปิด','']];
  const nextMap = {new:'talking', talking:'quoted', quoted:'won'};
  const ls = APP.leadSummary || {};
  return pageHead('CRM Kanban & ใบเสนอราคา VAT 7%', 'จัดการลีดจากทุกช่องทาง พร้อมจับ SLA เกิน 4 ชม., บันทึกโน้ตติดตาม และออกใบเสนอราคา PDF จริง',
    `<button type="button" id="crm-new">${svg('plus')} เพิ่มลูกค้าใหม่</button><a class="exp-btn csv" href="/api/leads/export.csv" style="text-decoration:none">${expIcon('csv')} ส่งออก CSV</a>`) + `
  <div class="grid g4" style="margin-bottom:14px">
    <div class="card kpi"><div class="dim">ลูกค้าทักทั้งหมด</div><div class="v">${fmt(ls.total)}</div><span class="chip ac">ทักใหม่ ${fmt(ls.new)}</span></div>
    <div class="card kpi"><div class="dim">กำลังคุย / เสนอราคา</div><div class="v">${fmt(ls.talking)}</div><span class="chip warn">Pipeline ฿${fmt(ls.pipeline_thb)}</span></div>
    <div class="card kpi"><div class="dim">ปิดการขายแล้ว</div><div class="v">${fmt(ls.won)}</div><span class="chip ok">฿${fmt(ls.won_thb)}</span></div>
    <div class="card kpi"><div class="dim">อัตราปิดการขาย</div><div class="v">${ls.total ? Math.round(100*ls.won/ls.total) : 0}%</div><span class="chip">ข้อมูลจากฐานข้อมูลจริง</span></div>
  </div>
  <div class="card" style="margin-bottom:14px;padding:10px 14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
    <input id="crm-q" value="${E(APP.leadQ)}" placeholder="ค้นหาชื่อลูกค้า, เบอร์โทร, โค้ดโพสต์…" style="max-width:250px">
    <select id="crm-ch" style="width:auto">
      <option value="">ทุกช่องทาง</option>
      ${['facebook','line','website','tiktok','instagram'].map(c=>`<option value="${c}" ${APP.leadCh===c?'selected':''}>${c.toUpperCase()}</option>`).join('')}
    </select>
    <button type="button" class="ghost" id="crm-filter">กรอง</button>
    <button type="button" class="ghost" id="crm-reload" style="margin-left:auto">${svg('refresh')} รีเฟรช</button>
  </div>
  <div class="kb-grid">${cols.map(([st,label,cl]) => {
    const items = APP.leads.filter(l => l.stage === st);
    const sum = items.reduce((a,b) => a + Number(b.deal_value||0), 0);
    return `<div class="kb-col">
      <div class="kb-hd"><span>${label} (${items.length})</span><span class="chip ${cl}">฿${fmt(sum)}</span></div>
      ${items.map(l => `<div class="kb-card">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
          ${plogo(l.channel,16)}<b class="ell" style="flex:1">${E(l.customer_name)}</b>
          ${l.sla_overdue?'<span class="chip bad" title="ทักใหม่เกิน 4 ชม.">SLA!</span>':''}
        </div>
        <div class="dim" style="font-size:12px">${E(l.contact||'')} ${l.tracking_code?`· <code>${E(l.tracking_code)}</code>`:''}</div>
        <div style="font-size:12.5px;margin-top:4px;color:var(--tx2)">${E((l.message||'').slice(0,95))}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
          <b style="color:var(--ac-ink)">฿${fmt(l.deal_value)}</b>
          <span class="dim" style="font-size:11px">${l.notes_count?`โน้ต ${l.notes_count}`:''} ${l.next_followup?`· นัด ${E(l.next_followup)}`:''}</span>
        </div>
        <div class="kb-acts">
          ${nextMap[st]?`<button type="button" class="ghost" data-mv="${l.id}:${nextMap[st]}">เลื่อนขั้น →</button>`:''}
          <button type="button" class="ghost" data-lnote="${l.id}">โน้ต/แก้ไข</button>
          <a href="/quote/${l.id}" target="_blank" rel="noopener" style="padding:5px 8px;border-radius:8px;background:var(--ac);color:var(--on-ac);text-decoration:none;font-size:11.5px;font-weight:700">ใบเสนอราคา</a>
        </div>
      </div>`).join('') || '<div class="dim" style="text-align:center;padding:18px 0">ว่าง</div>'}
    </div>`;
  }).join('')}</div>`;
};
W.crm = function(){
  if (!APP.loaded.leads && !APP.leadQ && !APP.leadCh) loadLeads(false);
  if ($('crm-new')) $('crm-new').onclick = openNewLeadModal;
  if ($('crm-reload')) $('crm-reload').onclick = () => loadLeads(true);
  const doFilter = () => { APP.leadQ = ($('crm-q').value||'').trim(); APP.leadCh = $('crm-ch').value; loadLeads(true); };
  if ($('crm-filter')) $('crm-filter').onclick = doFilter;
  if ($('crm-q')) $('crm-q').onkeydown = e => { if (e.key === 'Enter') doFilter(); };
  if ($('crm-ch')) $('crm-ch').onchange = doFilter;
  $('page').querySelectorAll('[data-mv]').forEach(b => b.onclick = async () => {
    const [id, stage] = b.dataset.mv.split(':');
    const r = await api('/api/leads', {method:'POST', body:{action:'update', id:+id, stage}});
    if (r && r.ok) { toast('อัปเดตสถานะ CRM แล้ว ✓', 'ok'); loadLeads(true); }
  });
  $('page').querySelectorAll('[data-lnote]').forEach(b => b.onclick = () => openLeadNotesModal(+b.dataset.lnote));
};

// ---------- 7B. DM & SPONSOR INBOX (แชท & ติดต่องาน — ถอดแบบจาก Mail mail_dm.py) ----------
const DM_QUICK_DEFAULT = [
  {label:'ขอบคุณครับ', text:'ขอบคุณมากครับที่ติดตามและทักมาคุยกันครับ'},
  {label:'ติดต่องาน/เรท', text:'สวัสดีครับ สนใจติดต่องานสามารถส่งบรีฟและรายละเอียดเบื้องต้นไว้ในแชทนี้ได้เลยครับ เดี๋ยวเช็กแล้วแจ้งเรทกลับครับ'},
  {label:'ขอรายละเอียดเพิ่ม', text:'รบกวนแจ้งช่วงเวลาที่ต้องการลงงาน รูปแบบ และงบประมาณเบื้องต้นได้เลยครับ'},
  {label:'รับทราบครับ', text:'รับทราบครับ เดี๋ยวจัดการให้ครับ'},
];
const RC_DEFAULT = {
  tagline:'สื่อดิจิทัล · คลิปสั้น · รีวิวสินค้าและบริการ',
  contact:'LINE OA / แชทเพจ Facebook',
  items:[
    {name:'คลิปสั้น 1 ช่อง (TikTok / Reels / Shorts)', price:8500},
    {name:'แพ็กเกจเหมา 3 ช่อง (TT + FB + YT)', price:19500},
    {name:'โพสต์รีวิว + ปักหมุด + ลิงก์ติดตามผล', price:12000},
  ],
};
let DM_SEL = 0, DM_SRCH = false;
const DM_DRAFT = {};
const DM_SENDING = {};
const DM_FILE = {};
const DM_IC_CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
let DM_POP = '';
let DM_DD = '';
let IB_DD = '';
document.addEventListener('click', e => {
  if ((DM_DD || IB_DD) && (!e.target || !e.target.closest || !e.target.closest('.pm-dd'))) {
    DM_DD = ''; IB_DD = '';
    if (getCurTab() === 'dm' || getCurTab() === 'inbox') renderPage();
  }
});
const DM_EMOJIS = ['😀','😂','🥰','😍','🤩','🥳','😎','🤔','😅','🙏','👍','👌','👏','🤝','❤️','🩷','🔥','✨','💯','🎉','📸','🎬','💰','✅','📌','⏰','🚀','🙌'];
const DM_IC_IMG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>';
const DM_IC_ZAP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';
const DM_IC_EMO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>';
const lnIni = n => (String(n || '?').trim().charAt(0) || '?').toUpperCase();
const lnCol = n => { let h = 0; for (const ch of String(n || '')) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h} 55% 48%)`; };
const lnAv = (n, sz, av) => {
  const st = sz ? `width:${sz}px;height:${sz}px;font-size:${Math.round(sz*0.4)}px` : '';
  if (av) return `<div class="ln-av" style="background:${lnCol(n)};${st};overflow:hidden;position:relative;isolation:isolate"><span style="position:absolute;inset:0;display:grid;place-items:center">${E(lnIni(n))}</span><img src="${E(av)}" alt="" loading="lazy" style="position:relative;z-index:1;width:100%;height:100%;object-fit:cover;display:block" onerror="this.remove()"></div>`;
  return `<div class="ln-av" style="background:${lnCol(n)};${st}">${E(lnIni(n))}</div>`;
};
let DM_F = 'open', DM_P = '', DM_CAT = '', DM_HO = '', DM_UNREAD_ONLY = false, DM_OPEN = {}, DM_QBOX = false, DM_RCBOX = false, DM_TAXBOX = false;
let IB_CAT = '', IB_HO = '', IB_UNREAD_ONLY = false;

// ---------- Unified Inbox (Section 4 P1): Shared 7-Status, SLA, 4-Category & Handover Model ----------
const UI_STATUSES = [
  {id:'new',              en:'New',                  th:'ใหม่',             cls:'ac',   closed:false},
  {id:'pending',          en:'Pending',              th:'รอตรวจ',           cls:'warn', closed:false},
  {id:'in_progress',      en:'In Progress',          th:'กำลังทำ',          cls:'warn', closed:false},
  {id:'waiting_customer', en:'Waiting for Customer', th:'รอลูกค้าตอบ',      cls:'',     closed:false},
  {id:'resolved',         en:'Resolved',             th:'คุยงานเสร็จแล้ว',  cls:'ok',   closed:true},
  {id:'no_reply',         en:'No Reply Needed',      th:'ไม่ต้องตอบ',       cls:'ok',   closed:true},
  {id:'spam',             en:'Spam',                 th:'สแปม',             cls:'bad',  closed:true},
];
const UI_STATUS_MAP = Object.fromEntries(UI_STATUSES.map(s => [s.id, s]));
const UI_CLOSED = new Set(['resolved', 'no_reply', 'spam']);
const UI_CATS = [
  ['',                  'ยังไม่ระบุหมวด'],
  ['product_inquiry',   'สอบถามสินค้า'],
  ['quotation',         'ขอใบเสนอราคา'],
  ['consultation',      'ขอคำปรึกษา'],
  ['technical_support', 'ปัญหาทางเทคนิค'],
];
const UI_CAT_MAP = Object.fromEntries(UI_CATS);
const UI_HO_TEAMS = {sales:'ฝ่ายขาย (Sales)', technical:'ฝ่ายเทคนิค (Technical)'};
const UI_HO_ST = {pending:'รอรับเรื่อง', in_progress:'กำลังดูแล', done:'ปิดเคสแล้ว'};
const UI_SLA_OPTS = [[30,'30 นาที'],[60,'1 ชม.'],[120,'2 ชม.'],[240,'4 ชม.'],[480,'8 ชม.'],[1440,'24 ชม.']];
function uiSlaLbl(mins){
  const m = Number(mins || APP.inboxSla || 120);
  const f = UI_SLA_OPTS.find(x => x[0] === m);
  if (f) return f[1];
  return m < 60 ? `${m} นาที` : `${Math.round(m / 60)} ชม.`;
}
function uiWsOf(item, isCmt=false){
  const ws = String((item && item.work_status) || '').trim().toLowerCase();
  if (UI_STATUS_MAP[ws]) return ws;
  if (isCmt) return item && item.replied ? 'resolved' : 'new';
  if (item && (item.resolved || item.chat_status === 'done' || item.stage === 'won' || item.stage === 'lost')) return 'resolved';
  if (item && Number(item.unread_count || 0) === 0 && String(item.message || '').trim().startsWith('คุณ:')) return 'waiting_customer';
  if (item && (item.stage === 'talking' || item.stage === 'quoted' || item.chat_status === 'active')) return 'in_progress';
  return 'new';
}
function uiIsUnread(item, isCmt=false){
  if (UI_CLOSED.has(uiWsOf(item, isCmt))) return false;
  if (isCmt) return !(item && item.is_read);
  return Number((item && item.unread_count) || 0) > 0;
}
function uiAssigneeOpts(curVal){
  const names = new Set();
  if (APP.me && APP.me.name) names.add(APP.me.name);
  (APP.users || []).forEach(u => { if (u && u.name) names.add(u.name); });
  ['ฝ่ายขาย (Sales)', 'ทีมเทคนิค (Technical)', 'แอดมินแชท'].forEach(n => names.add(n));
  if (curVal) names.add(curVal);
  return `<option value="">ยังไม่มอบหมาย</option>` + [...names].map(n => `<option value="${E(n)}" ${n===curVal?'selected':''}>${E(n)}</option>`).join('');
}
function uiHandoverVal(item){
  const t = String((item && item.handover_team) || '');
  const s = String((item && item.handover_status) || 'pending');
  return t ? `${t}:${s}` : '';
}
function uiCtrlStripHtml(prefix, item, isCmt=false){
  const ws = uiWsOf(item, isCmt);
  const cat = String(item.lead_category || item.auto_category || '');
  const asg = String(item.assignee || '');
  const hoVal = uiHandoverVal(item);
  const hoOpts = [
    ['', 'ยังไม่ส่งต่อ'],
    ['sales:pending', 'Sales · รอรับเรื่อง'],
    ['sales:in_progress', 'Sales · กำลังดูแล'],
    ['sales:done', 'Sales · ปิดเคสแล้ว'],
    ['technical:pending', 'Technical · รอรับเรื่อง'],
    ['technical:in_progress', 'Technical · กำลังดูแล'],
    ['technical:done', 'Technical · ปิดเคสแล้ว'],
  ];
  return `<div class="ui-ctrl">
    <div class="ui-cf"><label>สถานะงาน (7 แบบ)</label><select data-${prefix}ws="${item.id}">${UI_STATUSES.map(s => `<option value="${s.id}" ${s.id===ws?'selected':''}>${E(s.en)} (${E(s.th)})</option>`).join('')}</select></div>
    <div class="ui-cf"><label>ความต้องการลูกค้า</label><select data-${prefix}cat="${item.id}">${UI_CATS.map(([v,lb]) => `<option value="${v}" ${v===cat?'selected':''}>${E(lb)}</option>`).join('')}</select></div>
    <div class="ui-cf"><label>ผู้รับผิดชอบ</label><select data-${prefix}asg="${item.id}">${uiAssigneeOpts(asg)}</select></div>
    <div class="ui-cf"><label>ส่งต่อทีม (Handover)</label><select data-${prefix}ho="${item.id}">${hoOpts.map(([v,lb]) => `<option value="${v}" ${v===hoVal?'selected':''}>${E(lb)}</option>`).join('')}</select></div>
  </div>`;
}
function uiHandoverBannerHtml(item, extraRightHtml=''){
  if (!item.handover_team && !extraRightHtml) return '';
  const tLbl = UI_HO_TEAMS[item.handover_team] || '';
  const sLbl = UI_HO_ST[item.handover_status] || 'รอรับเรื่อง';
  const sCol = item.handover_status === 'done' ? 'var(--ok)' : item.handover_status === 'in_progress' ? 'var(--ac-ink)' : 'var(--warn)';
  return `<div class="ui-ho">
    <span>${tLbl ? `<b>ส่งต่อทีม:</b> ส่งต่อให้ <b>${E(tLbl)}</b>${item.handover_at ? ' เมื่อ ' + E(dmListTime(item.handover_at)) : ''} · สถานะ: <b style="color:${sCol}">${E(sLbl)}</b>` : '<span class="dim">ยังไม่ได้ส่งต่อทีม Sales / Technical</span>'}</span>
    <span style="display:inline-flex;gap:6px;align-items:center">${extraRightHtml}</span>
  </div>`;
}

// ============================================================================
// Unified Inbox P2 — Central Product & FAQ Knowledge Base + 0-Token AI Draft + Verify Guard
// ============================================================================
const KB_CAT_LIST = [
  ['product',   'สินค้า/สเปก',         'ac'],
  ['pricing',   'ราคา & เงื่อนไข',     'bad'],
  ['faq',       'FAQ ทั่วไป',           'ok'],
  ['technical', 'ปัญหา/เทคนิค',         'warn'],
];
const KB_CAT_MAP = Object.fromEntries(KB_CAT_LIST.map(([k,l,c]) => [k, {label:l, cls:c}]));
const UI_AI_DRAFT = {};     // key = 'dm:id' | 'ib:id' -> {loading, draft, matches, requires_verify, verify_labels, used_kb_ids}
const UI_VERIFY_OK = {};    // key = 'dm:id' | 'ib:id' -> boolean
const UI_SENSITIVE_PATTERNS = [
  ['ราคา / ส่วนลด / ใบเสนอราคา', /(ราคา|เท่าไหร่|เท่าไร|กี่บาท|บาท|ส่วนลด|โปรโมชัน|โปรโมชั่น|ใบเสนอราคา|quotation|price|pricing|งบ|เรท|แพ็กเกจ|แพ็คเกจ|ค่าบริการ|ค่าใช้จ่าย)/i],
  ['เงื่อนไขการขาย / สัญญา / รับประกัน', /(เงื่อนไข|สัญญา|รับประกัน|ประกัน|มัดจำ|ชำระ|เครดิต|วางบิล|ภาษี|\bvat\b|คืนเงิน|ยกเลิก|จัดส่ง|ส่งมอบ|warranty|contract|invoice)/i],
  ['ปัญหา / ข้อมูลทางเทคนิค', /(เทคนิค|\bapi\b|webhook|เชื่อมต่อ|ติดตั้ง|\bnas\b|เซิร์ฟเวอร์|server|error|บั๊ก|\bbug\b|ซิงก์ไม่ได้|เข้าไม่ได้|ระบบเดิม|\berp\b|oauth|database)/i],
];

function uiDetectSensitive(draftText, aiSt, item){
  const t = String(draftText || '').trim();
  const labels = [];
  if (t) {
    UI_SENSITIVE_PATTERNS.forEach(([lbl, rx]) => { if (rx.test(t) && !labels.includes(lbl)) labels.push(lbl); });
  }
  if (aiSt && aiSt.used && aiSt.requires_verify && Array.isArray(aiSt.verify_labels)) {
    aiSt.verify_labels.forEach(lbl => { if (lbl && !labels.includes(lbl)) labels.push(lbl); });
  }
  if (t && item) {
    const cat = String(item.lead_category || '');
    if (cat === 'quotation' && !labels.includes('ราคา / ส่วนลด / ใบเสนอราคา')) labels.push('ราคา / ส่วนลด / ใบเสนอราคา');
    if (cat === 'technical_support' && !labels.includes('ปัญหา / ข้อมูลทางเทคนิค')) labels.push('ปัญหา / ข้อมูลทางเทคนิค');
  }
  return {needsVerify: labels.length > 0, labels};
}

function uiAiDraftCardHtml(prefix, id){
  const key = prefix + ':' + id;
  const st = UI_AI_DRAFT[key];
  if (!st || st.closed) return '';
  if (st.loading) {
    return `<div class="ai-draft-card"><div style="display:flex;align-items:center;gap:8px"><span class="chip purp">✨ กำลังค้นคลังสินค้า &amp; FAQ…</span><span class="dim">ทำงานในเครื่อง ฟรี 0 โทเคน</span></div></div>`;
  }
  const matches = Array.isArray(st.matches) ? st.matches : [];
  const kbTag = matches.map(m => `#KB-${m.id} ${m.title} (${m.score_pct}%)`).join(' · ');
  return `<div class="ai-draft-card" id="${prefix}-aicard-${id}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <b style="color:var(--tx)">✨ คำตอบร่างเบื้องต้น</b>
        <span class="chip purp">คลังกลาง · ฟรี 0 โทเคน</span>
        ${(st.verify_labels || []).map(lb => `<span class="chip warn">⚠ ${E(lb.split('/')[0].trim())}</span>`).join('')}
      </div>
      <button type="button" class="ghost" data-aicls="${key}" style="padding:2px 8px;font-size:11px">ปิด</button>
    </div>
    <div class="ai-draft-txt">${E(st.draft || '')}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span class="dim" style="font-size:11px">${kbTag ? 'อ้างอิง: ' + E(kbTag) : 'อ้างอิงจากคลังสินค้า & FAQ กลาง'}</span>
      <div style="display:flex;gap:6px">
        <button type="button" class="ghost" data-kbopen="1" style="padding:3px 9px;font-size:11.5px">📚 แก้คลัง FAQ</button>
        <button type="button" data-aiuse="${key}" style="padding:4px 11px;font-size:12px">↳ ใช้ร่างนี้ลงกล่องตอบ</button>
      </div>
    </div>
  </div>`;
}

function uiVerifyGuardInnerHtml(prefix, id, draftText, item){
  const key = prefix + ':' + id;
  const st = UI_AI_DRAFT[key];
  const sens = uiDetectSensitive(draftText, st, item);
  if (!sens.needsVerify) return '';
  const ok = !!UI_VERIFY_OK[key];
  return `<div class="ai-guard ${ok ? 'ok' : ''}" id="${prefix}-guard-${id}">
    <div>
      <div style="font-weight:800;color:${ok ? 'var(--ok)' : 'var(--warn)'}">${ok ? '✓ ผ่านการตรวจสอบโดยเจ้าหน้าที่แล้ว — พร้อมส่ง' : '⚠ บังคับตรวจสอบก่อนส่ง (Human-in-the-Loop)'}</div>
      <div class="dim" style="font-size:11.5px">ตรวจพบเนื้อหาเกี่ยวกับ: <b style="color:var(--tx)">${E(sens.labels.join(' · '))}</b></div>
    </div>
    <label><input type="checkbox" data-uiverify="${key}" ${ok ? 'checked' : ''}><span>เจ้าหน้าที่ตรวจราคา / เงื่อนไขการขาย / ข้อมูลเทคนิคแล้ว</span></label>
  </div>`;
}

function uiRefreshVerifyGuard(prefix, id, draftText, item){
  const key = prefix + ':' + id;
  const host = $(prefix + '-guard-wrap-' + id);
  const sens = uiDetectSensitive(draftText, UI_AI_DRAFT[key], item);
  if (host) {
    host.innerHTML = uiVerifyGuardInnerHtml(prefix, id, draftText, item);
    const cb = host.querySelector('[data-uiverify]');
    if (cb) cb.onchange = () => {
      UI_VERIFY_OK[key] = !!cb.checked;
      uiRefreshVerifyGuard(prefix, id, draftText, item);
    };
  }
  const sendBtn = $('page') && $('page').querySelector(`[data-${prefix}send="${id}"]`);
  if (sendBtn) {
    const locked = sens.needsVerify && !UI_VERIFY_OK[key];
    sendBtn.classList.toggle('locked', locked);
    sendBtn.innerHTML = locked ? '🔒 รอตรวจ' : svg('send');
    sendBtn.title = locked ? 'กรุณาติ๊กยืนยันตรวจสอบราคา/เงื่อนไข/เทคนิคก่อนส่ง' : 'ส่งข้อความ (กด Enter)';
  }
}

async function triggerAiDraft(prefix, id, item){
  const key = prefix + ':' + id;
  UI_AI_DRAFT[key] = {loading: true, closed: false};
  renderPage();
  const r = await api('/api/inbox/ai-draft', {
    method: 'POST',
    body: {
      kind: prefix === 'ib' ? 'comment' : 'dm',
      id: Number(id),
      inquiry_category: (item && item.lead_category) || '',
      customer_name: (item && (item.customer_name || item.author)) || '',
    },
  });
  if (r && r.ok) {
    UI_AI_DRAFT[key] = {
      loading: false,
      closed: false,
      used: false,
      draft: r.draft || '',
      matches: r.matches || [],
      requires_verify: !!r.requires_verify,
      verify_labels: r.verify_labels || [],
      used_kb_ids: (r.matches || []).map(m => m.id).join(','),
    };
  } else {
    delete UI_AI_DRAFT[key];
    toast((r && r.error) || 'ร่างคำตอบไม่สำเร็จ', 'warn');
  }
  renderPage();
}

async function loadKbItems(force=false){
  if (!force && Array.isArray(APP.kbItems) && APP.kbItems.length) return APP.kbItems;
  const r = await api('/api/kb');
  if (r && r.ok) {
    APP.kbItems = r.items || [];
    APP.kbCounts = r.counts || {};
  }
  return APP.kbItems || [];
}

async function openKbModal(initCat=''){
  await loadKbItems(true);
  let fCat = initCat || '';
  let fQ = '';
  let editId = 0;

  const paint = () => {
    const items = (APP.kbItems || []).filter(it => {
      if (fCat && it.category !== fCat) return false;
      if (fQ) {
        const hay = `${it.title||''} ${it.keywords||''} ${it.answer_template||''}`.toLowerCase();
        if (!hay.includes(fQ.toLowerCase())) return false;
      }
      return true;
    });
    const ed = editId ? (APP.kbItems || []).find(x => Number(x.id) === Number(editId)) : null;
    const cnts = APP.kbCounts || {all: (APP.kbItems||[]).length};
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
        <div>
          <b style="font-size:16px">📚 ฐานข้อมูลกลางด้านผลิตภัณฑ์ &amp; FAQ (Knowledge Base)</b>
          <div class="dim" style="font-size:12px">ใช้ร่วมกันทั้งหน้า แชท &amp; ติดต่องาน และ ตอบคอมเมนต์ · ช่วยร่างคำตอบฟรี 0 โทเคน</div>
        </div>
        <button type="button" class="ghost" id="kb-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
        <button type="button" class="tab-btn ${!fCat?'on':''}" data-kbcat="">ทั้งหมด (${cnts.all || (APP.kbItems||[]).length})</button>
        ${KB_CAT_LIST.map(([k,l]) => `<button type="button" class="tab-btn ${fCat===k?'on':''}" data-kbcat="${k}">${E(l)} (${cnts[k]||0})</button>`).join('')}
        <input id="kb-q" value="${E(fQ)}" placeholder="ค้นหาสินค้า, คำสำคัญ, FAQ…" style="flex:1;min-width:170px;height:32px;padding:4px 10px;font-size:12.5px">
      </div>
      <div class="kb-list">
        ${items.map(it => {
          const cm = KB_CAT_MAP[it.category] || {label:it.category, cls:''};
          return `<div class="kb-card ${it.requires_verify?'v':''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <b style="font-size:13px">#KB-${it.id} ${E(it.title)}</b>
                <span class="chip ${cm.cls}">${E(cm.label)}</span>
                ${it.requires_verify ? '<span class="chip warn">⚠ ต้องตรวจก่อนส่ง</span>' : '<span class="chip ok">ตอบทั่วไป</span>'}
              </div>
              <div style="display:flex;gap:5px">
                <button type="button" class="ghost" data-kbed="${it.id}" style="padding:2px 8px;font-size:11px">แก้ไข</button>
                <button type="button" class="ghost" data-kbdel="${it.id}" style="padding:2px 8px;font-size:11px;color:var(--bad)">ลบ</button>
              </div>
            </div>
            ${it.keywords ? `<div class="dim" style="font-size:11.5px"><b>คำสำคัญ:</b> ${E(it.keywords)}</div>` : ''}
            <div style="font-size:12px;line-height:1.5;color:var(--tx2);white-space:pre-wrap">${E(it.answer_template)}</div>
          </div>`;
        }).join('') || '<div class="dim" style="padding:12px;text-align:center">ไม่พบรายการที่ค้นหา</div>'}
      </div>
      <div class="card" style="background:var(--surf2);padding:10px 12px;margin-top:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px">
          <b style="font-size:13px">${ed ? `แก้ไขรายการ #KB-${ed.id}` : '+ เพิ่มข้อมูลสินค้า / FAQ ใหม่'}</b>
          ${ed ? '<button type="button" class="ghost" id="kb-new" style="padding:2px 8px;font-size:11px">+ เพิ่มรายการใหม่</button>' : ''}
        </div>
        <div class="grid g2" style="gap:7px;margin-bottom:7px">
          <input id="kb-ti" value="${E(ed ? ed.title : '')}" placeholder="ชื่อหัวข้อ (เช่น แพ็กเกจองค์กร 5 สาขา)">
          <select id="kb-ct">${KB_CAT_LIST.map(([k,l]) => `<option value="${k}" ${(ed?ed.category:'product')===k?'selected':''}>${E(l)}</option>`).join('')}</select>
        </div>
        <input id="kb-kw" value="${E(ed ? ed.keywords : '')}" placeholder="คำสำคัญคั่นด้วยจุลภาค (เช่น ราคา, แพ็กเกจ, 5 สาขา, สัญญา)" style="margin-bottom:7px">
        <textarea id="kb-ans" rows="3" placeholder="เนื้อหาคำตอบต้นแบบสำหรับช่วยร่างคำตอบ…" style="margin-bottom:7px">${E(ed ? ed.answer_template : '')}</textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer">
            <input type="checkbox" id="kb-reqv" ${(ed ? !!ed.requires_verify : false) ? 'checked' : ''} style="width:15px;height:15px">
            <span>บังคับเจ้าหน้าที่ตรวจราคา / เงื่อนไข / เทคนิคก่อนส่ง</span>
          </label>
          <button type="button" id="kb-save" style="padding:6px 14px;font-size:12.5px">${svg('save')} ${ed ? 'บันทึกการแก้ไข' : 'เพิ่มเข้าคลังกลาง'}</button>
        </div>
      </div>`);

    if ($('kb-cls')) $('kb-cls').onclick = closeModal;
    if ($('kb-new')) $('kb-new').onclick = () => { editId = 0; paint(); };
    if ($('kb-ct')) $('kb-ct').onchange = () => {
      const v = $('kb-ct').value;
      if ($('kb-reqv')) $('kb-reqv').checked = (v === 'pricing' || v === 'technical');
    };
    if ($('kb-q')) $('kb-q').oninput = e => { fQ = e.target.value; paint(); const iq = $('kb-q'); if (iq) { iq.focus(); iq.setSelectionRange(fQ.length, fQ.length); } };
    document.querySelectorAll('[data-kbcat]').forEach(b => b.onclick = () => { fCat = b.dataset.kbcat; paint(); });
    document.querySelectorAll('[data-kbed]').forEach(b => b.onclick = () => { editId = +b.dataset.kbed; paint(); });
    document.querySelectorAll('[data-kbdel]').forEach(b => b.onclick = async () => {
      const r = await api('/api/kb/' + b.dataset.kbdel, {method:'DELETE'});
      if (r && r.ok) { toast('ลบรายการออกจากคลังแล้ว', 'ok'); if (editId === +b.dataset.kbdel) editId = 0; await loadKbItems(true); paint(); }
    });
    if ($('kb-save')) $('kb-save').onclick = async () => {
      const body = {
        id: editId || undefined,
        title: ($('kb-ti').value || '').trim(),
        category: $('kb-ct').value,
        keywords: ($('kb-kw').value || '').trim(),
        answer_template: ($('kb-ans').value || '').trim(),
        requires_verify: !!($('kb-reqv') && $('kb-reqv').checked),
      };
      if (!body.title || !body.answer_template) return toast('กรุณากรอกชื่อหัวข้อและเนื้อหาคำตอบต้นแบบ', 'warn');
      const r = await api('/api/kb', {method:'POST', body});
      if (r && r.ok) {
        toast(editId ? 'อัปเดตคลังสินค้า & FAQ แล้ว ✓' : 'เพิ่มรายการเข้าคลังสินค้า & FAQ แล้ว ✓', 'ok');
        editId = 0;
        await loadKbItems(true);
        paint();
      } else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
    };
  };
  paint();
}
async function saveInboxSla(mins, reloadTab){
  const r = await api('/api/inbox/sla', {method:'POST', body:{sla_minutes: Number(mins)}});
  if (r && r.ok) {
    APP.inboxSla = Number(r.sla_minutes || mins);
    toast(r.message || 'อัปเดตเวลา SLA แล้ว ✓', 'ok');
    if (reloadTab === 'dm') await loadLeads(true);
    else if (reloadTab === 'inbox') await loadComments(true);
  } else toast((r && r.error) || 'ตั้งเวลา SLA ไม่สำเร็จ', 'warn');
}
async function ibMeta(id, patch){
  const r = await api('/api/comments', {method:'POST', body:{action:'meta', id, ...patch}});
  if (!r || !r.ok) { toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn'); return false; }
  const c = (APP.comments || []).find(x => Number(x.id) === Number(id));
  if (c) {
    Object.assign(c, {
      work_status: r.work_status, replied: r.replied, is_read: r.is_read,
      assignee: r.assignee, lead_category: r.lead_category,
      handover_team: r.handover_team, handover_status: r.handover_status, handover_at: r.handover_at,
      is_closed: UI_CLOSED.has(r.work_status),
      sla_overdue: UI_CLOSED.has(r.work_status) || r.work_status === 'waiting_customer' ? false : c.sla_overdue,
    });
  }
  const cmAll = APP.comments || [];
  APP.commentSummary = Object.assign(APP.commentSummary || {}, {
    total: cmAll.length,
    open: cmAll.filter(x => !UI_CLOSED.has(uiWsOf(x, true))).length,
    unread: cmAll.filter(x => uiIsUnread(x, true)).length,
    overdue: cmAll.filter(x => x.sla_overdue && !UI_CLOSED.has(uiWsOf(x, true)) && uiWsOf(x, true) !== 'waiting_customer').length,
  });
  renderNav(); renderPage(); return true;
}
function dmWsKey(k){ return 'pm_ws' + ((APP.me && APP.me.workspace_id) || 1) + '_' + k; }
function dmLsGet(k, def){ try { const v = localStorage.getItem(dmWsKey(k)); return v ? JSON.parse(v) : def; } catch(e){ return def; } }
function dmLsSet(k, v){ try { localStorage.setItem(dmWsKey(k), JSON.stringify(v)); } catch(e){} }
const isWorkLead = l => Number(l.deal_value||0) > 0 || /(สปอน|sponsor|เรท|ติดต่องาน|บรีฟ|รีวิว|ราคา|งบ|โปรโมท|collab|โฆษณา|เอเจนซี่|agency|ใบเสนอราคา|แพ็กเกจ)/i.test((l.message||'') + ' ' + (l.customer_name||''));

function downloadMediaKitPng(){
  const rc = dmLsGet('ratecard', RC_DEFAULT);
  const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {name:'PulseMetrics'};
  const d = APP.dash || {}, cur = d.current || {}, posts = APP.posts || [];
  const totV = sumViews(posts);
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 720;
  const g = cv.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 1080, 720);
  grd.addColorStop(0, '#14101f'); grd.addColorStop(1, '#2b1433');
  g.fillStyle = grd; g.fillRect(0, 0, 1080, 720);
  g.fillStyle = '#FF6FAE'; g.fillRect(0, 0, 1080, 12);
  g.fillStyle = '#ffffff'; g.font = 'bold 40px Segoe UI, sans-serif'; g.fillText((curWs.name||'PulseMetrics') + ' · Media Kit & Rate Card', 48, 82);
  g.fillStyle = '#d4cae0'; g.font = '20px Segoe UI, sans-serif'; g.fillText(rc.tagline || '', 48, 118);
  const stats = [['ยอดวิวรวมทุกช่อง', fmt(totV)+' วิว'], ['ผู้เข้าชมเว็บ (GA4)', fmt(cur.visitors)+' คน'], ['คลิป/โพสต์ที่ลงแล้ว', fmt(posts.length)+' คลิป']];
  stats.forEach((s,i) => {
    const x = 48 + i*332, y = 152;
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.roundRect(x, y, 312, 116, 16); g.fill();
    g.fillStyle = '#cbbdd8'; g.font = '18px Segoe UI, sans-serif'; g.fillText(s[0], x+22, y+40);
    g.fillStyle = '#ffffff'; g.font = 'bold 30px Segoe UI, sans-serif'; g.fillText(s[1], x+22, y+86);
  });
  g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.roundRect(48, 296, 984, 300, 18); g.fill();
  g.fillStyle = '#FF9DC8'; g.font = 'bold 22px Segoe UI, sans-serif'; g.fillText('อัตราค่าบริการ (Rate Card)', 72, 340);
  (rc.items||[]).slice(0,5).forEach((it,i) => {
    const y = 392 + i*48;
    g.fillStyle = '#ffffff'; g.font = '21px Segoe UI, sans-serif'; g.fillText('• ' + String(it.name||'').slice(0,55), 74, y);
    g.fillStyle = '#FF9DC8'; g.font = 'bold 22px Segoe UI, sans-serif'; g.fillText('฿' + fmt(it.price), 860, y);
  });
  g.fillStyle = '#d4cae0'; g.font = '20px Segoe UI, sans-serif'; g.fillText('ช่องทางติดต่องาน: ' + (rc.contact||''), 48, 662);
  const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'MediaKit_RateCard.png'; a.click();
}

const DM_TH_MO = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
function dmDayLbl(ms){
  const d = new Date(Number(ms)); if (!isFinite(d.getTime())) return '';
  return `${d.getDate()} ${DM_TH_MO[d.getMonth()]} ${d.getFullYear() + 543}`;
}
function dmFullTs(ms){
  const d = new Date(Number(ms)); if (!isFinite(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${DM_TH_MO[d.getMonth()]} ${d.getFullYear() + 543} · ${hh}:${mm} น.`;
}
function dmListTime(iso){
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}:\d{2}))?/);
  if (!m) return String(iso || '').slice(5, 16);
  const y = +m[1], mo = +m[2] - 1, day = +m[3], hm = m[4] || '';
  const nowY = new Date().getFullYear();
  if (y === nowY) return `${day} ${DM_TH_MO[mo] || ''}${hm ? ' ' + hm : ''}`;
  return `${day} ${DM_TH_MO[mo] || ''} ${String((y + 543) % 100).padStart(2, '0')}`;
}
const DM_SEP_RE = /^(\d{1,2}\s+(ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\d{1,2}\/\d{1,2}\/\d{2,4}\s+\d{1,2}:\d{2}|(จ\.|อ\.|พ\.|พฤ\.|ศ\.|ส\.|อา\.|Mon|Tue|Wed|Thu|Fri|Sat|Sun|วันนี้|เมื่อวาน|Today|Yesterday)\s+\d{1,2}:\d{2})/i;

// chat housekeeping (work_status, read/unread, handover, category, owner, tags, resolved): saved without moving the chat
async function dmMeta(id, patch){
  const r = await api('/api/leads', {method:'POST', body:{action:'meta', id, ...patch}});
  if (!r || !r.ok) { toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn'); return false; }
  const l = (APP.leads || []).find(x => x.id === id);
  if (l) {
    Object.assign(l, {
      tags:r.tags, assignee:r.assignee, next_followup:r.next_followup, resolved:r.resolved, note:r.note,
      pinned:r.pinned, chat_status:r.chat_status, work_status:r.work_status, unread_count:r.unread_count,
      is_read:r.is_read, lead_category:r.lead_category, handover_team:r.handover_team,
      handover_status:r.handover_status, handover_at:r.handover_at,
      is_closed: UI_CLOSED.has(r.work_status),
      sla_overdue: (UI_CLOSED.has(r.work_status) || r.work_status === 'waiting_customer') ? false : l.sla_overdue,
    });
  }
  if (APP.leadSummary) {
    const allL = APP.leads || [];
    APP.leadSummary.open = allL.filter(x => !UI_CLOSED.has(uiWsOf(x, false))).length;
    APP.leadSummary.unread = allL.filter(x => uiIsUnread(x, false)).length;
    APP.leadSummary.overdue = allL.filter(x => x.sla_overdue && !UI_CLOSED.has(uiWsOf(x, false)) && uiWsOf(x, false) !== 'waiting_customer').length;
    APP.leadSummary.new = allL.filter(x => uiWsOf(x, false) === 'new').length;
  }
  renderNav(); renderPage(); return true;
}
function dmTagList(l){ return String(l.tags || '').split(',').map(t => t.trim()).filter(Boolean); }
const dmIsPin = (l, pins) => !!(l.pinned || (pins && pins[l.id]));
// status chip: who is talking / done (a closed case always reads "เสร็จแล้ว")
function dmStChip(l){
  if (l.resolved) return '<span class="chip ok" style="font-size:10px">เสร็จแล้ว</span>';
  if (l.chat_status === 'active') return `<span class="chip ac" style="font-size:10px">กำลังคุย${l.assignee ? ' · ' + E(l.assignee) : ''}</span>`;
  return '';
}
function dmCtxClose(){ const m = document.getElementById('dmctx'); if (m) m.remove(); }
function dmCtxMenu(id, x, y){
  const l = (APP.leads || []).find(v => v.id === id); if (!l) return;
  dmCtxClose();
  const me = String((APP.me && (APP.me.name || APP.me.email)) || '').trim();
  const pinned = dmIsPin(l, dmLsGet('dm_pins', {}));
  const items = [
    ['talk', '💬', 'ลูกค้ากำลังคุย · ฉันดูแล', l.chat_status === 'active' && !l.resolved],
    ['done', '✅', 'เสร็จแล้ว', !!l.resolved],
    ['clear', '↺', 'ล้างสถานะ', false, !(l.resolved || l.chat_status)],
    ['sep'],
    ['note', '📝', l.note ? 'แก้โน้ต' : 'เพิ่มโน้ต'],
    ['pin', '📌', pinned ? 'เลิกปักหมุด' : 'ปักหมุด'],
  ];
  const m = document.createElement('div'); m.id = 'dmctx'; m.className = 'dm-ctx';
  m.innerHTML = `<div class="dm-ctx-hd ell">${E(l.customer_name)}</div>` + items.map(it => it[0] === 'sep' ? '<div class="dm-ctx-sep"></div>'
    : `<button type="button" data-k="${it[0]}" class="${it[3] ? 'on' : ''}"${it[4] ? ' disabled' : ''}><span>${it[1]}</span>${it[2]}</button>`).join('');
  document.body.appendChild(m);
  m.style.left = Math.max(6, Math.min(x, innerWidth - m.offsetWidth - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(y, innerHeight - m.offsetHeight - 6)) + 'px';
  m.onclick = async e => {
    const b = e.target.closest('button[data-k]'); if (!b || b.disabled) return;
    dmCtxClose();
    const k = b.dataset.k;
    if (k === 'talk') dmMeta(id, {chat_status:'active', assignee: l.assignee || me});
    else if (k === 'done') dmMeta(id, {chat_status:'done'});
    else if (k === 'clear') dmMeta(id, {chat_status:''});
    else if (k === 'pin') { const pins = dmLsGet('dm_pins', {}); delete pins[id]; dmLsSet('dm_pins', pins); dmMeta(id, {pinned: !pinned}); }
    else if (k === 'note') dmNoteModal(id);
  };
}
function dmNoteModal(id){
  const l = (APP.leads || []).find(v => v.id === id); if (!l) return;
  openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px"><b style="font-size:16px">โน้ตแชท · ${E(l.customer_name)}</b><button type="button" class="ghost" id="dn-cls" style="padding:4px 10px;font-size:12px">ปิด</button></div>
    <input id="dn-tx" maxlength="80" value="${E(l.note || '')}" placeholder="เช่น รอส่งใบเสนอราคา Avision / ประสานงานฝ่ายเทคนิค" style="margin-bottom:12px">
    <button type="button" id="dn-ok">${svg('save')} บันทึก</button>`);
  $('dn-cls').onclick = closeModal;
  const go = async () => { if (await dmMeta(id, {note: $('dn-tx').value})) closeModal(); };
  $('dn-ok').onclick = go; $('dn-tx').onkeydown = e => { if (e.key === 'Enter') go(); };
  $('dn-tx').focus();
}
document.addEventListener('mousedown', e => { if (!e.target.closest || !e.target.closest('#dmctx')) dmCtxClose(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') dmCtxClose(); });
window.addEventListener('blur', dmCtxClose);
function openChatMetaModal(id){
  const l = (APP.leads || []).find(x => x.id === id); if (!l) return;
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px"><b style="font-size:16px">ตามลูกค้า · ${E(l.customer_name)}</b><button type="button" class="ghost" id="cm-cls" style="padding:4px 10px;font-size:12px">ปิด</button></div>
    <label class="dim">วันนัดติดตาม</label>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 12px;align-items:center">
      <input type="date" id="cm-fu" value="${E(l.next_followup || '')}" style="width:auto">
      ${[['พรุ่งนี้',1],['3 วัน',3],['7 วัน',7]].map(([t,n]) => `<button type="button" class="ghost" data-cmday="${day(n)}" style="padding:4px 10px;font-size:12px">${t}</button>`).join('')}
      <button type="button" class="ghost" data-cmday="" style="padding:4px 10px;font-size:12px">ล้างวันนัด</button>
    </div>
    <label class="dim">ผู้ดูแลแชทนี้</label>
    <input id="cm-as" value="${E(l.assignee || '')}" placeholder="เช่น ชื่อคนในทีม" style="margin:4px 0 12px">
    <label class="dim">แท็ก (คั่นด้วยจุลภาค)</label>
    <input id="cm-tg" value="${E(dmTagList(l).join(', '))}" placeholder="เช่น ขอใบเสนอราคา, Avision, ลูกค้าองค์กร" style="margin:4px 0 14px">
    <button type="button" id="cm-ok">${svg('save')} บันทึก</button>`);
  $('cm-cls').onclick = closeModal;
  document.querySelectorAll('[data-cmday]').forEach(b => b.onclick = () => { $('cm-fu').value = b.dataset.cmday; });
  $('cm-ok').onclick = async () => { if (await dmMeta(id, {next_followup:$('cm-fu').value, assignee:$('cm-as').value.trim(), tags:$('cm-tg').value})) { closeModal(); toast('บันทึกแล้ว ✓', 'ok'); } };
}

// LINE-style two-pane chat: conversation list (left) + bubbles & input (right)
function dmLine(rows, pins, quicks){
  const sel = rows.find(l => l.id === DM_SEL) || rows[0] || null;
  if (sel) DM_SEL = sel.id;
  const list = rows.map(l => {
    const ws = uiWsOf(l, false);
    const wm = UI_STATUS_MAP[ws] || UI_STATUSES[0];
    const unread = uiIsUnread(l, false);
    const cat = String(l.lead_category || l.auto_category || '');
    const rightPill = l.sla_overdue
      ? `<span class="chip bad" style="font-size:10px;white-space:nowrap;flex-shrink:0" title="เกิน SLA (${uiSlaLbl(APP.inboxSla)})">ค้าง ${E(l.pending_label || '')}</span>`
      : (!wm.closed && l.pending_label)
        ? `<span class="chip warn" style="font-size:10px;white-space:nowrap;flex-shrink:0">ค้าง ${E(l.pending_label)}</span>`
        : wm.closed
          ? `<span class="chip ${ws==='spam'?'bad':'ok'}" style="font-size:10px;white-space:nowrap;flex-shrink:0">${E(wm.th)}</span>`
          : (l.last_replied_at ? `<span class="chip" style="font-size:10px;white-space:nowrap;flex-shrink:0">ตอบ ${E(dmListTime(l.last_replied_at))}</span>` : '');
    return `<div class="ln-item ${sel && l.id === sel.id ? 'on' : ''}" data-dmsel="${l.id}" style="${wm.closed ? 'opacity:.72' : ''}">${lnAv(l.customer_name, 0, l.avatar_url)}
      <div class="ln-meta"><div class="ln-nm"><span class="ell">${unread ? '<span class="ui-udot" title="ยังไม่อ่าน"></span>' : ''}${dmIsPin(l, pins) ? '📌 ' : ''}${E(l.customer_name)}</span>${rightPill || `<time title="${E(l.updated_at || l.created_at || '')}">${E(dmListTime(l.updated_at || l.created_at || ''))}</time>`}</div>
      <div class="ln-pv">${plogo(l.channel, 12)}<span class="ell" style="flex:1">${E(l.message || l.contact || '-')}</span>${unread && Number(l.unread_count||0) > 0 ? `<span class="ln-bd">${Number(l.unread_count)}</span>` : ''}</div>
      <div class="ui-tags">
        <span class="chip ${wm.cls}">${E(wm.en)}</span>
        ${(!unread && !wm.closed) ? '<span class="chip" title="เปิดอ่านแล้ว แต่สถานะงานยังไม่ปิด">อ่านแล้ว · ยังค้าง</span>' : ''}
        ${cat && UI_CAT_MAP[cat] ? `<span class="chip warn">${E(UI_CAT_MAP[cat])}</span>` : ''}
        ${l.handover_team ? `<span class="chip purp">→ ${l.handover_team === 'sales' ? 'Sales' : 'Technical'}</span>` : ''}
        ${l.note ? `<span class="dim ell" style="font-size:10.5px">📝 ${E(l.note)}</span>` : ''}
      </div></div></div>`;
  }).join('')
    || '<div class="dim" style="padding:24px;text-align:center">ไม่พบรายการแชทที่ตรงเงื่อนไข</div>';
  let chat = '<div class="ln-empty">เลือกแชทจากรายการด้านซ้าย</div>';
  if (sel) {
    const ws = uiWsOf(sel, false);
    const wm = UI_STATUS_MAP[ws] || UI_STATUSES[0];
    const unread = uiIsUnread(sel, false);
    const notes = (APP.dmNotes[sel.id] || []).slice().reverse();
    let tmsgs = [];
    try { const parsed = JSON.parse(sel.thread_msgs_json || '[]'); if (Array.isArray(parsed)) tmsgs = parsed; } catch(e){}
    const pinned = dmIsPin(sel, pins), work = isWorkLead(sel);
    const extUrl = /^https?:\/\//i.test(sel.landing_page || '') ? sel.landing_page : '';
    let msgBubbles = '';
    if (tmsgs.length) {
      let lastDay = '', lastSep = '';
      const readTs = Number(sel.read_ts || 0);
      let lastRead = -1;
      if (readTs) tmsgs.forEach((m, i) => { if (m.me && Number(m.ts || 0) && Number(m.ts) <= readTs) lastRead = i; });
      msgBubbles = tmsgs.map((m, mi) => {
        const rawTxt = String(m.text || '').trim();
        if (m.sep || (!m.ts && !m.img && rawTxt.length <= 42 && DM_SEP_RE.test(rawTxt))) {
          lastSep = rawTxt;
          return `<div class="ln-day"><span>${E(rawTxt)}</span></div>`;
        }
        let dayHtml = '';
        if (m.ts) {
          const dl = dmDayLbl(m.ts);
          if (dl && dl !== lastDay) { lastDay = dl; dayHtml = `<div class="ln-day"><span>${E(dl)}</span></div>`; }
        }
        const imgHtml = m.video ? `<video class="ln-img" src="${E(m.video)}"${m.img ? ` poster="${E(m.img)}"` : ''} controls preload="metadata" playsinline onerror="this.remove()"></video>`
          : m.img ? `<img class="ln-img" src="${E(m.img)}" alt="รูปภาพในแชท" fetchpriority="high" data-dmzoom="${E(m.img)}" onerror="this.remove()"><a class="ln-dl" href="${E(m.img)}" download target="_blank" rel="noopener">⬇ ดาวน์โหลด</a>` : '';
        // a shared reel / post: its link (https only) under the preview picture
        const linkHtml = /^https?:\/\//i.test(m.link || '') ? `<a class="ln-link" href="${E(m.link)}" target="_blank" rel="noopener">🔗 ${E(m.ltitle || m.link)}</a><br>` : '';
        const hideGeneric = (m.img || m.video || m.link) && ['[รูปภาพ]', '[ไฟล์แนบ]', '[วิดีโอ]'].includes(rawTxt);
        // links: text is escaped first, so only the matched URL becomes an <a>; trailing punctuation stays outside it
        const bodyHtml = hideGeneric ? '' : E(rawTxt).replace(/https?:\/\/[^\s<]+/g, u => { const [, url, tail] = u.match(/^(.*?)([.,!?)]*)$/); return `<a class="ln-link" href="${url}" target="_blank" rel="noopener">${url}</a>${tail}`; });
        const tsTxt = m.ts ? dmFullTs(m.ts) : (m.tstr || lastSep || '');
        return `${dayHtml}<div class="ln-b ${m.me ? 'out' : 'in'}">${imgHtml}${linkHtml}${bodyHtml}<div class="ln-t">${E(m.who || (m.me ? 'คุณ' : sel.customer_name))}${tsTxt ? ' · ' + E(tsTxt) : ''}${mi === lastRead ? ' · <span class="ln-read">อ่านแล้ว ✓</span>' : ''}</div></div>`;
      }).join('');
    } else {
      const dtShow = dmListTime(sel.updated_at || sel.created_at || '');
      msgBubbles = `<div class="ln-b in">${E(sel.message || '(ไม่มีข้อความ)')}<div class="ln-t">${E(sel.contact || sel.customer_name)} · ${E(dtShow)}</div></div>`;
    }
    const slaChip = sel.sla_overdue
      ? `<span class="chip bad">เกิน SLA · ค้าง ${E(sel.pending_label)}</span>`
      : (!wm.closed && sel.pending_label ? `<span class="chip warn">ค้าง ${E(sel.pending_label)}</span>` : `<span class="chip ${wm.cls}">${E(wm.en)} (${E(wm.th)})</span>`);
    const metaSub = `ตอบล่าสุด: <b>${sel.last_replied_at ? E(dmListTime(sel.last_replied_at)) : 'ยังไม่ตอบ'}</b> · ผู้รับผิดชอบ: <b>${E(sel.assignee || 'ยังไม่มอบหมาย')}</b> · สถานะอ่าน: <b>${unread ? 'ยังไม่อ่าน' : 'อ่านแล้ว'}</b>`;
    chat = `<div class="ln-hd">${lnAv(sel.customer_name, 36, sel.avatar_url)}
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <b>${E(sel.customer_name)}</b> ${plogo(sel.channel, 14)} ${slaChip}
            ${work && sel.deal_value ? `<span class="chip warn">฿${fmt(sel.deal_value)}</span>` : ''}
          </div>
          <div class="dim" style="font-size:11.5px;margin-top:2px">${metaSub}</div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
          <button type="button" class="ghost ui-qbtn" data-dmquickws="${sel.id}:resolved" style="border-color:var(--ac-bd);background:var(--ac-soft);color:var(--ac-ink)">✓ คุยงานเสร็จแล้ว</button>
          <button type="button" class="ghost ui-qbtn" data-dmquickws="${sel.id}:no_reply" style="border-color:rgba(34,197,94,.42);color:var(--ok)">✓ ไม่ต้องตอบ</button>
          <button type="button" class="ghost ui-qbtn" data-dmread="${sel.id}:${unread?1:0}">${unread ? 'ทำเครื่องหมายว่าอ่านแล้ว' : 'ทำเป็นยังไม่อ่าน'}</button>
          <button type="button" class="ghost ui-qbtn" data-dmquickws="${sel.id}:spam" style="border-color:rgba(239,68,68,.4);color:var(--bad)">สแปม</button>
          ${['tiktok','instagram','facebook','line'].includes(String(sel.channel||'').toLowerCase()) ? `<button type="button" class="ghost ui-qbtn" data-dmhist="${sel.id}">โหลดแชทย้อนหลัง</button>` : ''}
          ${extUrl ? `<a class="ghost ui-qbtn" href="${E(extUrl)}" target="_blank" rel="noopener" style="border:1px solid var(--bd);text-decoration:none;color:var(--tx)">เปิดแชทจริง ↗</a>` : ''}
          <a class="ghost ui-qbtn" href="/quote/${sel.id}" target="_blank" rel="noopener" style="border:1px solid var(--bd);text-decoration:none;color:var(--tx)">ใบเสนอราคา</a>
          <button type="button" class="ghost ui-qbtn ${DM_SRCH ? 'on' : ''}" data-dmsrch="1">ค้นหา</button>
          <button type="button" class="ghost ui-qbtn" data-dmedit="${sel.id}">ดีล/โน้ต</button>
          <button type="button" class="ghost ui-qbtn" data-dmpin="${sel.id}">${pinned ? 'เลิกปักหมุด' : 'ปักหมุด'}</button>
        </div></div>
      ${uiCtrlStripHtml('dm', sel, false)}
      ${DM_SRCH ? `<div class="ln-srch"><input id="ln-q" placeholder="ค้นหาข้อความในแชทนี้…" autocomplete="off"><span class="dim" id="ln-qc" style="font-size:12px"></span></div>` : ''}
      <div class="ln-msgs" id="ln-msgs">
        ${msgBubbles}
        ${notes.map(n => `<div class="ln-b out ln-app-note">${E(n.note)}<div class="ln-t">โน้ตในแอป · ${E(n.author_name || 'ทีมงาน')} · ${E(n.created_at || '')}</div></div>`).join('')}
      </div>
      ${uiHandoverBannerHtml(sel, `<button type="button" class="ghost ui-qbtn" id="dm-cguard-btn" style="padding:2px 9px;font-size:11px;border-color:${APP.courtesyGuard!==false?'rgba(34,197,94,.45)':'var(--bd)'};color:${APP.courtesyGuard!==false?'var(--ok)':'var(--dim)'}" title="เมื่อแชทคุยงานเสร็จแล้ว หากลูกค้าส่งแค่สติกเกอร์หรือคำขอบคุณสั้นๆ จะไม่เด้งกลับเป็นยังไม่อ่าน (แต่ถ้าทักคำถามใหม่จะ Auto-Reopen ทันที)">🛡️ กันสติกเกอร์/คำขอบคุณ: ${APP.courtesyGuard!==false?'เปิดอยู่':'ปิดอยู่'}</button>`)}
      <div class="ln-comp">
        ${DM_POP === 'quick' ? `<div class="ln-pop left"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:12.5px">คำตอบด่วน &amp; แพ็กเกจสินค้า</b><button type="button" class="ghost" data-dmqopen="1" style="padding:2px 8px;font-size:11px">จัดการ</button></div><div class="ln-qkpop">${quicks.map((qk, qi) => `<button type="button" data-dmuse="${sel.id}:${qi}"><span>${E(qk.label)}</span><span class="dim ell" style="max-width:170px;font-weight:400">${E(qk.text)}</span></button>`).join('')}<button type="button" data-dmrate="${sel.id}" style="border-color:var(--ac-bd);color:var(--ac-ink)"><span>ใส่แพ็กเกจสินค้า 1 คลิก</span><span>⚡</span></button></div></div>` : ''}
        ${DM_POP === 'emoji' ? `<div class="ln-pop right"><div class="ln-emogrid">${DM_EMOJIS.map(em => `<button type="button" data-dmepick="${sel.id}:${em}">${em}</button>`).join('')}</div></div>` : ''}
        ${uiAiDraftCardHtml('dm', sel.id)}
        <div id="dm-guard-wrap-${sel.id}">${uiVerifyGuardInnerHtml('dm', sel.id, DM_DRAFT[sel.id] || '', sel)}</div>
        ${DM_FILE[sel.id] ? `<div class="ln-att"><img src="${E(DM_FILE[sel.id].url)}" alt=""><div style="flex:1;min-width:0"><div class="ell" style="font-size:12.5px;font-weight:600">${E(DM_FILE[sel.id].name)}</div><div class="dim" style="font-size:11px">พร้อมส่งรูปภาพ${String(sel.channel||'').toLowerCase()==='tiktok' ? ' (TikTok เว็บไม่รองรับแนบรูป)' : ''}</div></div><button type="button" class="ghost" data-dmfclr="${sel.id}" style="padding:3px 9px;font-size:12px">× เอาออก</button></div>` : ''}
        <div class="ln-in msgr">
          <input type="file" id="dm-file-${sel.id}" data-dmfile="${sel.id}" accept="image/*" style="display:none">
          <button type="button" class="ln-ico" data-dmimg="${sel.id}" title="แนบรูปภาพ (หรือกด Ctrl+V วางรูป)">${DM_IC_IMG}</button>
          <button type="button" class="ln-ico ${DM_POP === 'quick' ? 'on' : ''}" data-dmqkpop="${sel.id}" title="คำตอบด่วน &amp; แพ็กเกจสินค้า">${DM_IC_ZAP}</button>
          <button type="button" class="ai-draft-btn" data-dmaidraft="${sel.id}" title="ร่างคำตอบเบื้องต้นจากคลังสินค้า &amp; FAQ (ฟรี 0 โทเคน)">✨ ร่างคำตอบ</button>
          <div class="ln-pill">
            <textarea rows="${((DM_DRAFT[sel.id] || '').length > 65 || (DM_DRAFT[sel.id] || '').includes('\n')) ? 2 : 1}" id="dmta-${sel.id}" data-dmta="${sel.id}" placeholder="Aa">${E(DM_DRAFT[sel.id] || '')}</textarea>
            <button type="button" class="ln-emo ${DM_POP === 'emoji' ? 'on' : ''}" data-dmemo="${sel.id}" title="แทรกอีโมจิ">${DM_IC_EMO}</button>
          </div>
          ${(() => { const _s = uiDetectSensitive(DM_DRAFT[sel.id] || '', UI_AI_DRAFT['dm:'+sel.id], sel); const _lk = _s.needsVerify && !UI_VERIFY_OK['dm:'+sel.id]; return `<button type="button" class="ln-send ${_lk?'locked':''}" data-dmsend="${sel.id}" title="${_lk?'กรุณาติ๊กยืนยันตรวจสอบราคา/เงื่อนไข/เทคนิคก่อนส่ง':'ส่งข้อความ (กด Enter)'}">${_lk ? '🔒 รอตรวจ' : svg('send')}</button>`; })()}
        </div>
      </div>`;
  }
  return `<div class="ln"><div class="ln-list"><div style="padding:8px;border-bottom:1px solid var(--bd);position:sticky;top:0;background:var(--surf);z-index:10"><input id="dm-q" value="${E(APP.dmQ)}" placeholder="ค้นหาชื่อหรือข้อความ…"></div>${list}</div><div class="ln-chat">${chat}</div></div>`;
}

R.dm = function(){
  const leads = APP.leads || [];
  const ls = APP.leadSummary || {};
  const pins = dmLsGet('dm_pins', {});
  const quicks = dmLsGet('dm_quicks', DM_QUICK_DEFAULT);
  const rc = dmLsGet('ratecard', RC_DEFAULT);
  const stLbl = {new:'ทักใหม่', talking:'กำลังคุย', quoted:'เสนอราคาแล้ว', won:'ปิดงานแล้ว', lost:'ไม่ปิด'};
  const byPlat = {}, byWs = {};
  leads.forEach(l => {
    const p = (l.channel||'facebook').toLowerCase(); byPlat[p] = (byPlat[p]||0) + 1;
  });
  const scopedLeads = DM_P ? leads.filter(l => String(l.channel||'').toLowerCase() === DM_P) : leads;
  scopedLeads.forEach(l => {
    const w = uiWsOf(l, false); byWs[w] = (byWs[w]||0) + 1;
  });
  const openCnt = scopedLeads.filter(l => !UI_CLOSED.has(uiWsOf(l, false))).length;
  const unreadCnt = scopedLeads.filter(l => uiIsUnread(l, false)).length;
  const workCnt = scopedLeads.filter(isWorkLead).length;
  const dealLeads = scopedLeads.filter(l => isWorkLead(l) || Number(l.deal_value || 0) > 0 || l.stage === 'quoted' || l.stage === 'won');
  window.PM_SUB_STATE = Object.assign(window.PM_SUB_STATE || {}, {dmF: DM_F, dmWorkCnt: workCnt, dmDealsCnt: dealLeads.length});
  const slaList = scopedLeads.filter(l => l.sla_overdue && !UI_CLOSED.has(uiWsOf(l, false)) && uiWsOf(l, false) !== 'waiting_customer');

  const q = (APP.dmQ || '').trim().toLowerCase();
  const rows = leads.filter(l => {
    const ws = uiWsOf(l, false);
    if (DM_F === 'open' && UI_CLOSED.has(ws)) return false;
    else if (UI_STATUS_MAP[DM_F] && ws !== DM_F) return false;
    else if (DM_F === 'unread' && !uiIsUnread(l, false)) return false;
    else if (DM_F === 'work' && !isWorkLead(l)) return false;
    else if (DM_F === 'followup' && (!l.next_followup || UI_CLOSED.has(ws))) return false;
    else if (DM_F === 'resolved' && ws !== 'resolved') return false;
    if (DM_UNREAD_ONLY && !uiIsUnread(l, false)) return false;
    if (DM_P && String(l.channel||'').toLowerCase() !== DM_P) return false;
    if (DM_CAT && String(l.lead_category || l.auto_category || '') !== DM_CAT) return false;
    if (DM_HO === 'sla' && !l.sla_overdue) return false;
    else if (DM_HO && DM_HO !== 'sla' && String(l.handover_team || '') !== DM_HO) return false;
    if (q && !(String(l.customer_name||'') + ' ' + String(l.contact||'') + ' ' + String(l.message||'') + ' ' + String(l.assignee||'')).toLowerCase().includes(q)) return false;
    return true;
  }).sort((a,b) => (dmIsPin(b, pins)?1:0) - (dmIsPin(a, pins)?1:0));

  const wonTotal = leads.filter(l=>l.stage==='won').reduce((a,b)=>a+Number(b.deal_value||0), 0);
  const wht3 = Math.round(wonTotal * 0.03);
  const netAfterTax = wonTotal - wht3;
  const dmPlatMap = {tiktok:'TikTok', instagram:'Instagram', facebook:'Facebook Page', line:'LINE OA'};
  const dmPlatLbl = DM_P ? (dmPlatMap[DM_P] || DM_P) : 'ทุกช่อง';
  const dmPlatCnt = DM_P ? (byPlat[DM_P] || 0) : leads.length;
  const dmStLbl = DM_F === 'open' ? `งานค้าง (Open) (${openCnt})`
    : DM_F === 'all' ? `ทั้งหมด (${scopedLeads.length})`
    : UI_STATUS_MAP[DM_F] ? `${UI_STATUS_MAP[DM_F].en} (${byWs[DM_F]||0})`
    : ({work:'ติดต่องาน', followup:'ต้องติดตาม', deals:'ดีลลูกค้าองค์กร'}[DM_F] || `งานค้าง (${openCnt})`);
  const dmCatLbl = DM_CAT ? (UI_CAT_MAP[DM_CAT] || DM_CAT) : 'หมวดความต้องการ';
  const dmHoLbl = DM_HO === 'sla' ? `เกิน SLA (${slaList.length})` : DM_HO ? (UI_HO_TEAMS[DM_HO] || DM_HO) : 'ส่งต่อทีม';

  return pageHead('แชท & CRM (Unified Inbox)', 'แยกสถานะงาน 7 แบบออกจากอ่านแล้ว/ยังไม่อ่าน · ตั้งเวลา SLA · จำแนกความต้องการ & ส่งต่อ Sales/Technical (ฟรี 0 โทเคน)') + `
  <div class="m-bar">
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn sm ${DM_DD==='plat'?'open':''} ${DM_P?'has-f':''}" data-dmdd="plat"><span class="pm-dd-lbl">${DM_P ? plogo(DM_P,15) : ''}${E(dmPlatLbl)}${DM_P ? ` (${dmPlatCnt})` : ''}</span>${DM_IC_CHEV}</button>
      ${DM_DD==='plat' ? `<div class="pm-dd-menu">
        <button type="button" class="pm-dd-it ${!DM_P?'on':''}" data-dmp="">${svg('globe')} ทุกช่อง <span class="bd">${leads.length}</span></button>
        <div class="pm-dd-sep"></div>
        ${[['tiktok','TikTok'],['instagram','Instagram'],['facebook','Facebook Page'],['line','LINE OA']].map(([k,lb])=>`<button type="button" class="pm-dd-it ${DM_P===k?'on':''}" data-dmp="${k}">${plogo(k,15)} ${lb} <span class="bd">${byPlat[k]||0}</span></button>`).join('')}
      </div>` : ''}
    </div>
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn ${DM_DD==='st'?'open':''} ${DM_F!=='all'?'has-f':''}" data-dmdd="st"><span class="pm-dd-lbl">${E(dmStLbl)}</span>${DM_IC_CHEV}</button>
      ${DM_DD==='st' ? `<div class="pm-dd-menu">
        <button type="button" class="pm-dd-it ${DM_F==='open'?'on':''}" data-dmf="open">งานค้างทั้งหมด (Open) <span class="bd">${openCnt}</span></button>
        <button type="button" class="pm-dd-it ${DM_F==='all'?'on':''}" data-dmf="all">ทั้งหมด <span class="bd">${scopedLeads.length}</span></button>
        <div class="pm-dd-sep"></div>
        ${UI_STATUSES.map(s => `<button type="button" class="pm-dd-it ${DM_F===s.id?'on':''}" data-dmf="${s.id}">${E(s.en)} (${E(s.th)}) <span class="bd">${byWs[s.id]||0}</span></button>`).join('')}
      </div>` : ''}
    </div>
    <button type="button" class="ghost ${DM_UNREAD_ONLY?'on':''}" data-dmunread="1" style="height:38px;padding:0 13px;border-radius:12px;font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap">${svg('bell')} ยังไม่อ่าน (${unreadCnt})</button>
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn sm ${DM_DD==='cat'?'open':''} ${DM_CAT?'has-f':''}" data-dmdd="cat"><span class="pm-dd-lbl">${E(dmCatLbl)}</span>${DM_IC_CHEV}</button>
      ${DM_DD==='cat' ? `<div class="pm-dd-menu">
        <button type="button" class="pm-dd-it ${!DM_CAT?'on':''}" data-dmcatf="">ทุกหมวดความต้องการ</button>
        <div class="pm-dd-sep"></div>
        ${UI_CATS.slice(1).map(([k,lb]) => `<button type="button" class="pm-dd-it ${DM_CAT===k?'on':''}" data-dmcatf="${k}">${E(lb)}</button>`).join('')}
      </div>` : ''}
    </div>
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn sm ${DM_DD==='ho'?'open':''} ${DM_HO?'has-f':''}" data-dmdd="ho"><span class="pm-dd-lbl">${E(dmHoLbl)}</span>${DM_IC_CHEV}</button>
      ${DM_DD==='ho' ? `<div class="pm-dd-menu">
        <button type="button" class="pm-dd-it ${!DM_HO?'on':''}" data-dmhof="">ทั้งหมด</button>
        <div class="pm-dd-sep"></div>
        <button type="button" class="pm-dd-it ${DM_HO==='sales'?'on':''}" data-dmhof="sales">→ ฝ่ายขาย (Sales)</button>
        <button type="button" class="pm-dd-it ${DM_HO==='technical'?'on':''}" data-dmhof="technical">→ ฝ่ายเทคนิค (Technical)</button>
        <button type="button" class="pm-dd-it ${DM_HO==='sla'?'on':''}" data-dmhof="sla">⏰ เกิน SLA (${slaList.length})</button>
      </div>` : ''}
    </div>
    <span style="flex:1"></span>
    <button type="button" class="ghost" data-kbopen="1" style="height:38px;padding:0 13px;border-radius:12px;font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;border-color:rgba(139,92,246,.45);color:var(--tx)">📚 คลังสินค้า &amp; FAQ</button>
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn sm ${DM_DD==='sla'?'open':''}" data-dmdd="sla" style="border-color:rgba(245,158,11,.45)!important;color:var(--warn)!important"><span class="pm-dd-lbl">${svg('clock')} ตั้ง SLA: ${E(uiSlaLbl(APP.inboxSla))}</span>${DM_IC_CHEV}</button>
      ${DM_DD==='sla' ? `<div class="pm-dd-menu right">
        ${UI_SLA_OPTS.map(([m,lb]) => `<button type="button" class="pm-dd-it ${Number(APP.inboxSla)===m?'on':''}" data-dmsla="${m}">แจ้งเตือนเมื่อค้างเกิน ${E(lb)}</button>`).join('')}
      </div>` : ''}
    </div>
    <button type="button" class="ghost" id="dm-pull" style="height:38px;padding:0 13px;border-radius:12px;font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap">${svg('download')} ${DM_P ? 'ดึงแชท ' + DM_P.toUpperCase() : 'ดึงแชทจริง'}</button>
  </div>
  ${DM_F !== 'deals' ? `<div class="ui-scope">
    <span><b>ขอบเขตข้อมูลย้อนหลัง:</b> LINE OA (นับจากวันเชื่อม Webhook) · Facebook / IG / TikTok (ดึงตามประวัติกล่องข้อความล่าสุด) · ไม่นับ Resolved / ไม่ต้องตอบ / สแปม เป็นงานค้าง</span>
    ${slaList.length ? `<button type="button" class="chip bad" data-dmhof="${DM_HO==='sla'?'':'sla'}" style="cursor:pointer;border:1px solid rgba(239,68,68,.45)">เกิน SLA ${slaList.length} เคส ${DM_HO==='sla'?'(กำลังกรอง)':'→'}</button>` : '<span class="chip ok">ไม่มีแชทเกิน SLA ✓</span>'}
  </div>` : ''}

  ${DM_QBOX ? `
  <div class="card" style="margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>จัดการข้อความตอบด่วน 1 คลิก (ฟรี 0 โทเคน)</b><button type="button" class="ghost" id="dm-qcls" style="padding:3px 9px;font-size:12px">ปิด</button></div>
    <div style="display:flex;gap:6px;margin-bottom:8px"><input id="dmq-lbl" placeholder="ชื่อปุ่ม" style="max-width:160px"><input id="dmq-txt" placeholder="ข้อความตอบด่วนที่จะเติม"><button type="button" id="dmq-add" style="padding:5px 11px;font-size:12px">เพิ่ม</button></div>
    ${quicks.map((it,i)=>`<div class="row" style="padding:5px 0"><b style="min-width:120px">${E(it.label)}</b><span class="t dim">${E(it.text)}</span><button type="button" class="ghost" data-dmqdel="${i}" style="padding:2px 8px;font-size:11px">ลบ</button></div>`).join('')}
  </div>` : ''}

  ${DM_F === 'deals' ? `
  <div class="grid g4" style="margin-bottom:12px">
    <div class="card kpi"><div class="dim">ดีลทั้งหมด</div><div class="v">${fmt(ls.total)}</div><span class="chip ac">ทักใหม่ ${fmt(ls.new)}</span></div>
    <div class="card kpi"><div class="dim">กำลังคุย / ต่อรอง</div><div class="v">${fmt(ls.talking)}</div><span class="chip warn">Pipeline ฿${fmt(ls.pipeline_thb)}</span></div>
    <div class="card kpi"><div class="dim">รับงาน / ปิดดีลแล้ว</div><div class="v">฿${fmt(wonTotal)}</div><span class="chip ok">${fmt(ls.won)} ดีล</span></div>
    <div class="card kpi"><div class="dim">หัก ณ ที่จ่าย 3%</div><div class="v">฿${fmt(wht3)}</div><span class="chip">รับสุทธิ ฿${fmt(netAfterTax)}</span></div>
  </div>
  <div class="m-bar" style="margin-bottom:12px">
    <button type="button" id="dm-new" style="padding:5px 10px;font-size:12px;display:inline-flex;align-items:center;gap:5px">${svg('plus')} เพิ่มดีล</button>
    <button type="button" class="ghost" id="dm-taxbtn" style="padding:5px 10px;font-size:12px">สรุปยอดปิดดีล &amp; ภาษี 3%</button>
    <button type="button" class="ghost" id="dm-rcbtn" style="padding:5px 10px;font-size:12px">แคตตาล็อก &amp; แพ็กเกจสินค้า</button>
    <button type="button" class="ghost" id="dm-pitch" style="padding:5px 10px;font-size:12px">คัดลอกสรุปข้อมูลบริษัท</button>
    <button type="button" class="ghost" id="dm-mkpng2" style="padding:5px 10px;font-size:12px">สร้างภาพสรุปข้อมูล (PNG)</button>
    <a class="exp-btn csv" href="/api/leads/export.csv" style="padding:5px 10px;font-size:12px;text-decoration:none;margin-left:auto">${expIcon('csv')} โหลด CSV</a>
  </div>
  ${DM_TAXBOX ? `<div class="card" style="margin-bottom:12px"><b>สรุปยอดขายปิดดีล (CRM Won) &amp; ภาษีหัก ณ ที่จ่าย 3%</b><div class="dim" style="margin-top:4px">ยอดปิดงานทั้งหมด: <b>฿${fmt(wonTotal)}</b> · หัก ณ ที่จ่าย 3%: <b>฿${fmt(wht3)}</b> · ยอดโอนรับสุทธิ: <b style="color:var(--ok)">฿${fmt(netAfterTax)}</b></div></div>` : ''}
  ${DM_RCBOX ? `<div class="card" style="margin-bottom:12px">
    <b>แคตตาล็อก &amp; แพ็กเกจสินค้า (ใช้กับปุ่ม "ใส่แพ็กเกจสินค้า 1 คลิก" และภาพสรุป PNG อัตโนมัติ)</b>
    <div class="grid g2" style="gap:8px;margin:8px 0"><input id="rc-tag" value="${E(rc.tagline||'')}" placeholder="คำอธิบายจุดเด่นองค์กร / สินค้า"><input id="rc-con" value="${E(rc.contact||'')}" placeholder="ช่องทางติดต่อฝ่ายขาย"></div>
    ${(rc.items||[]).map((it,i)=>`<div style="display:flex;gap:6px;margin-bottom:6px"><input class="rc-n" value="${E(it.name)}" placeholder="รุ่นสินค้า / แพ็กเกจ"><input class="rc-p" type="number" value="${Number(it.price||0)}" style="max-width:130px"><button type="button" class="ghost" data-rcdel="${i}" style="padding:3px 8px;font-size:11px">ลบ</button></div>`).join('')}
    <div style="display:flex;gap:7px;margin-top:8px"><button type="button" class="ghost" id="rc-add" style="padding:4px 10px;font-size:12px">+ เพิ่มรุ่น / แพ็กเกจ</button><button type="button" id="rc-save" style="padding:4px 11px;font-size:12px">${svg('save')} บันทึกแคตตาล็อก</button></div>
  </div>` : ''}
  <div class="card">
    ${leads.map(l => `<div class="row" style="flex-wrap:wrap">
      ${plogo(l.channel,18)}
      <div class="t" style="min-width:200px"><b>${E(l.customer_name)}</b> <span class="chip ${l.stage==='won'?'ok':l.stage==='new'?'ac':'warn'}">${E(stLbl[l.stage]||l.stage)}</span><div class="dim">${E(l.contact||'-')} · ${E((l.message||'').slice(0,80))}</div></div>
      <b style="color:var(--ac-ink)">฿${fmt(l.deal_value)}</b>
      <button type="button" class="ghost" data-dmedit="${l.id}" style="padding:4px 9px;font-size:12px">แก้ไข / โน้ต</button>
      <a class="ghost" href="/quote/${l.id}" target="_blank" rel="noopener" style="padding:4px 9px;border-radius:8px;border:1px solid var(--bd);text-decoration:none;color:var(--tx);font-size:12px">ใบเสนอราคา VAT 7% ↗</a>
    </div>`).join('') || '<div class="dim">ยังไม่มีดีลลูกค้าองค์กร</div>'}
  </div>` : `

  ${dmLine(rows, pins, quicks)}`}`;
};

// webhook messages arrive on their own: refresh the open chat page, keeping the cursor in the reply box
async function dmRefresh(){
  const box = () => { const a = document.activeElement; return a && String(a.id).startsWith('dmta-') ? a : null; };
  const busy = () => /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName) && !box();   // any other field
  if (getCurTab() !== 'dm' || document.hidden || !APP.loaded.leads || APP.leadQ || APP.leadStage || APP.leadCh || busy()) return;
  const r = await api('/api/leads');   // not loadLeads(): it re-renders every time, which would jump the scroll
  if (!r || !r.ok || busy()) return;
  const nextLeads = r.leads || [];
  if (_leadsStableSig(nextLeads) === _leadsStableSig(APP.leads)) {
    APP.leads = nextLeads;
    APP.leadSummary = r.summary || APP.leadSummary;
    return;
  }
  APP.leads = nextLeads; APP.leadSummary = r.summary || APP.leadSummary;
  const ta = box(), keep = ta && [ta.id, ta.selectionStart, ta.selectionEnd, ta.style.height];
  const list = () => $('page').querySelector('.ln-list'), listTop = list() ? list().scrollTop : 0;
  const m = $('ln-msgs'), readingUp = m && m.scrollHeight - m.scrollTop - m.clientHeight > 80 ? m.scrollTop : null;
  renderNav(); renderPage();
  if (list()) list().scrollTop = listTop;
  if (readingUp !== null && $('ln-msgs')) $('ln-msgs').scrollTop = readingUp;
  if (keep && $(keep[0])) { const el = $(keep[0]); el.style.height = keep[3]; el.focus(); el.setSelectionRange(keep[1], keep[2]); }
}
setInterval(dmRefresh, 3000);
document.addEventListener('visibilitychange', dmRefresh);

// Facebook / TikTok photos live inside the chat, so opening one here loads it (this marks it read: owner's choice)
const DM_PHOTOS = {};
async function dmAutoPhotos(id){
  const find = () => (APP.leads || []).find(x => x.id === id);
  const key = x => x.message + '|' + x.updated_at;
  const l = find();
  if (!l || !['facebook', 'tiktok'].includes(l.channel) || DM_PHOTOS[id] === key(l)) return;
  DM_PHOTOS[id] = key(l);   // also stops a second load while this one runs
  toast('กำลังโหลดรูปและข้อความในแชทนี้…', 'ok');
  const r = await api('/api/connectors/browser/dm-history', {method:'POST', body:{lead_id:id, confirm_unread:true}});
  if (!r || !r.ok) { delete DM_PHOTOS[id]; return toast((r && r.error) || 'โหลดแชทไม่สำเร็จ', 'warn'); }
  await dmRefresh();
  const now = find(); if (now) DM_PHOTOS[id] = key(now);
}

// size the chat panel to what is left of the window below the headers, so the message box is always on screen
function fitChatPanel(){
  const el = document.querySelector('#page .ln');
  if (!el) return;
  if (window.innerWidth <= 820) { el.style.height = ''; return; }
  const top = el.getBoundingClientRect().top + (window.scrollY || 0);
  const hasPullBar = !!(APP.ws && APP.ws.last_ok);
  const reserveBottom = hasPullBar ? 68 : 20;
  el.style.height = Math.max(360, Math.floor(window.innerHeight - top - reserveBottom)) + 'px';
}
window.addEventListener('resize', fitChatPanel);
W.dm = function(){
  fitChatPanel();
  if (!APP.loaded.leads) loadLeads(false);
  if (DM_SEL && !APP.dmNotes[DM_SEL]) loadDmNotes(DM_SEL, false);
  const lm = $('ln-msgs'); if (lm) lm.scrollTop = lm.scrollHeight;
  $('page').querySelectorAll('[data-dmdd]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    DM_DD = (DM_DD === b.dataset.dmdd) ? '' : b.dataset.dmdd;
    renderPage();
  });
  $('page').querySelectorAll('[data-dmf]').forEach(el => el.onclick = e => {
    e.stopPropagation();
    DM_F = el.dataset.dmf; prefs.dmF = DM_F; savePrefs(); DM_DD = ''; renderPage();
  });
  $('page').querySelectorAll('[data-dmp]').forEach(el => el.onclick = e => {
    e.stopPropagation();
    if (DM_F === 'deals') DM_F = 'all';
    DM_P = el.dataset.dmp || '';
    DM_DD = ''; renderPage();
  });
  $('page').querySelectorAll('[data-dmunread]').forEach(b => b.onclick = () => { DM_UNREAD_ONLY = !DM_UNREAD_ONLY; renderPage(); });
  $('page').querySelectorAll('[data-dmcatf]').forEach(el => el.onclick = e => { e.stopPropagation(); DM_CAT = el.dataset.dmcatf || ''; DM_DD = ''; renderPage(); });
  $('page').querySelectorAll('[data-dmhof]').forEach(el => el.onclick = e => { e.stopPropagation(); DM_HO = el.dataset.dmhof || ''; DM_DD = ''; renderPage(); });
  $('page').querySelectorAll('[data-dmsla]').forEach(el => el.onclick = e => { e.stopPropagation(); DM_DD = ''; saveInboxSla(+el.dataset.dmsla, 'dm'); });
  $('page').querySelectorAll('[data-dmread]').forEach(b => b.onclick = () => { const [id, rd] = b.dataset.dmread.split(':'); dmMeta(+id, {is_read: rd === '1'}); });
  $('page').querySelectorAll('[data-dmquickws]').forEach(b => b.onclick = () => {
    const [id, ws] = b.dataset.dmquickws.split(':');
    dmMeta(+id, {work_status: ws}).then(ok => {
      if (!ok) return;
      const msg = ws === 'spam'
        ? 'ทำเครื่องหมายเป็นสแปมแล้ว (ไม่นับงานค้าง)'
        : ws === 'resolved'
          ? 'ปิดแชทเป็น “คุยงานเสร็จแล้ว” แล้ว (ไม่ขึ้นยังไม่อ่าน/ไม่นับงานค้าง)'
          : 'ปิดเป็นไม่ต้องตอบแล้ว (ไม่นับงานค้าง)';
      toast(msg, 'ok');
    });
  });
  if ($('dm-cguard-btn')) $('dm-cguard-btn').onclick = async () => {
    const next = !(APP.courtesyGuard !== false);
    const r = await api('/api/inbox/courtesy-guard', {method:'POST', body:{enabled: next}});
    if (r && r.ok) { APP.courtesyGuard = !!r.enabled; toast(r.message || 'อัปเดตแล้ว ✓', 'ok'); renderPage(); }
    else toast((r && r.error) || 'อัปเดตไม่สำเร็จ', 'warn');
  };
  $('page').querySelectorAll('[data-dmws]').forEach(sel => sel.onchange = () => dmMeta(+sel.dataset.dmws, {work_status: sel.value}));
  $('page').querySelectorAll('[data-dmcat]').forEach(sel => sel.onchange = () => dmMeta(+sel.dataset.dmcat, {lead_category: sel.value}));
  $('page').querySelectorAll('[data-dmasg]').forEach(sel => sel.onchange = () => dmMeta(+sel.dataset.dmasg, {assignee: sel.value}));
  $('page').querySelectorAll('[data-dmho]').forEach(sel => sel.onchange = () => {
    const [team, st] = (sel.value || ':').split(':');
    dmMeta(+sel.dataset.dmho, {handover_team: team || '', handover_status: team ? (st || 'pending') : ''});
  });
  $('page').querySelectorAll('[data-dmtool]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const t = b.dataset.dmtool; DM_DD = '';
    if (t === 'new') { renderPage(); openNewLeadModal(); }
    else if (t === 'quick') { DM_QBOX = !DM_QBOX; renderPage(); }
    else if (t === 'kit') { renderPage(); downloadMediaKitPng(); toast('บันทึกภาพ Media Kit PNG แล้ว ✓', 'ok'); }
    else if (t === 'pitch') {
      renderPage();
      const rc = dmLsGet('ratecard', RC_DEFAULT);
      const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {name:'PulseMetrics'};
      const txt = `สวัสดีครับ จาก ${curWs.name}\n${rc.tagline}\n\nแพ็กเกจและเรทราคาเบื้องต้น:\n` + (rc.items||[]).map(x=>`• ${x.name}: ฿${fmt(x.price)}`).join('\n') + `\n\nติดต่อ: ${rc.contact}`;
      copyTextSafe(txt); toast('คัดลอกสรุปข้อมูล & แพ็กเกจสินค้าแล้ว ✓', 'ok');
    }
  });
  $('page').querySelectorAll('[data-dmqopen]').forEach(b => b.onclick = () => { DM_POP = ''; DM_QBOX = true; renderPage(); });
  if ($('dm-new')) $('dm-new').onclick = openNewLeadModal;
  if ($('dm-pull')) $('dm-pull').onclick = async () => {
    const btn = $('dm-pull');
    const targets = DM_P ? [DM_P] : ['tiktok', 'instagram', 'facebook', 'line'];
    if (btn) btn.disabled = true;
    try {
      let okCnt = 0, msgs = [];
      for (const pl of targets) {
        toast(`กำลังดึงแชท ${pl.toUpperCase()} (อ่านอย่างเดียว ไม่ขึ้น Seen)…`, 'ok');
        const r = await api('/api/connectors/browser/dm', {method:'POST', body:{platform:pl}});
        if (r && r.ok) { okCnt++; msgs.push(r.message || `${pl.toUpperCase()} สำเร็จ`); }
        else if (DM_P) msgs.push((r && r.error) || `${pl.toUpperCase()} ไม่สำเร็จ`);
      }
      toast(msgs.join(' · ') || (okCnt ? 'ดึงแชทเสร็จแล้ว ✓' : 'ยังไม่มีช่องที่ล็อกอินไว้ในเบราว์เซอร์'), okCnt ? 'ok' : 'warn');
      const rws = await api('/api/workspace');
      if (rws && rws.ok) APP.ws = rws.workspace;
      APP.dmNotes = {};
      await loadLeads(true);
    } finally {
      if (btn) btn.disabled = false;
    }
  };
  $('page').querySelectorAll('[data-dmhist]').forEach(b => b.onclick = async e => {
    e.stopPropagation();
    const id = +b.dataset.dmhist;
    const l = (APP.leads || []).find(x => x.id === id);
    const isUnread = l && (Number(l.unread_count || 0) > 0 || l.stage === 'new');
    let confirmUnread = false;
    if (isUnread && String(l.channel || '').toLowerCase() !== 'line') {
      if (!confirm('แชทนี้ยังไม่อ่าน — การโหลดแชทย้อนหลังจะต้องเปิดห้องแชท ทำให้ผู้ส่งเห็นว่าอ่านแล้ว (Seen) ยืนยันหรือไม่?')) return;
      confirmUnread = true;
    }
    b.disabled = true;
    try {
      toast('กำลังโหลดแชทย้อนหลัง…', 'ok');
      const r = await api('/api/connectors/browser/dm-history', {method:'POST', body:{lead_id:id, confirm_unread:confirmUnread}});
      toast((r && (r.message || r.error)) || 'โหลดแชทย้อนหลังแล้ว', r && r.ok ? 'ok' : 'warn');
      if (r && r.ok) { DM_SEL = id; await loadLeads(true); }
    } finally {
      b.disabled = false;
    }
  });
  if ($('dm-qbtn')) $('dm-qbtn').onclick = () => { DM_QBOX = !DM_QBOX; renderPage(); };
  if ($('dm-qcls')) $('dm-qcls').onclick = () => { DM_QBOX = false; renderPage(); };
  if ($('dm-taxbtn')) $('dm-taxbtn').onclick = () => { DM_TAXBOX = !DM_TAXBOX; renderPage(); };
  if ($('dm-rcbtn')) $('dm-rcbtn').onclick = () => { DM_RCBOX = !DM_RCBOX; renderPage(); };
  if ($('dm-mkpng')) $('dm-mkpng').onclick = () => { downloadMediaKitPng(); toast('บันทึกภาพ Media Kit PNG แล้ว ✓', 'ok'); };
  if ($('dm-mkpng2')) $('dm-mkpng2').onclick = () => { downloadMediaKitPng(); toast('บันทึกภาพ Media Kit PNG แล้ว ✓', 'ok'); };
  if ($('dm-pitch')) $('dm-pitch').onclick = async () => {
    const rc = dmLsGet('ratecard', RC_DEFAULT);
    const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {name:'PulseMetrics'};
    const txt = `สวัสดีครับ จาก ${curWs.name}\n${rc.tagline}\n\nแพ็กเกจและเรทราคาเบื้องต้น:\n` + (rc.items||[]).map(x=>`• ${x.name}: ฿${fmt(x.price)}`).join('\n') + `\n\nติดต่อ: ${rc.contact}`;
    await copyTextSafe(txt); toast('คัดลอกสรุปข้อมูล & แพ็กเกจสินค้าแล้ว ✓', 'ok');
  };
  if ($('dmq-add')) $('dmq-add').onclick = () => {
    const l = ($('dmq-lbl').value||'').trim(), t = ($('dmq-txt').value||'').trim();
    if (!l || !t) return toast('กรอกชื่อปุ่มและข้อความก่อนครับ', 'warn');
    const qk = dmLsGet('dm_quicks', DM_QUICK_DEFAULT); qk.push({label:l, text:t}); dmLsSet('dm_quicks', qk); renderPage();
  };
  $('page').querySelectorAll('[data-dmqdel]').forEach(b => b.onclick = () => {
    const qk = dmLsGet('dm_quicks', DM_QUICK_DEFAULT); qk.splice(+b.dataset.dmqdel, 1); dmLsSet('dm_quicks', qk); renderPage();
  });
  if ($('rc-add')) $('rc-add').onclick = () => {
    const rc = dmLsGet('ratecard', RC_DEFAULT); rc.items.push({name:'แพ็กเกจใหม่', price:10000}); dmLsSet('ratecard', rc); renderPage();
  };
  $('page').querySelectorAll('[data-rcdel]').forEach(b => b.onclick = () => {
    const rc = dmLsGet('ratecard', RC_DEFAULT); rc.items.splice(+b.dataset.rcdel, 1); dmLsSet('ratecard', rc); renderPage();
  });
  if ($('rc-save')) $('rc-save').onclick = () => {
    const ns = [...$('page').querySelectorAll('.rc-n')].map(x=>x.value.trim());
    const ps = [...$('page').querySelectorAll('.rc-p')].map(x=>Number(x.value||0));
    const items = ns.map((name,i)=>({name, price:ps[i]||0})).filter(x=>x.name);
    dmLsSet('ratecard', {tagline:($('rc-tag').value||'').trim(), contact:($('rc-con').value||'').trim(), items});
    toast('บันทึกแคตตาล็อกสินค้าเรียบร้อย ✓', 'ok'); DM_RCBOX = false; renderPage();
  };
  if ($('dm-q')) $('dm-q').oninput = e => {
    APP.dmQ = e.target.value; renderPage();
    const el = $('dm-q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  };
  $('page').querySelectorAll('[data-dmsel]').forEach(el => el.onclick = () => {
    const lst = $('page').querySelector('.ln-list'), keepTop = lst ? lst.scrollTop : 0;
    DM_SEL = +el.dataset.dmsel; DM_POP = ''; renderPage();
    const lst2 = $('page').querySelector('.ln-list'); if (lst2) lst2.scrollTop = keepTop;
    dmAutoPhotos(DM_SEL);
  });
  $('page').querySelectorAll('[data-dmsel]').forEach(el => el.oncontextmenu = e => { e.preventDefault(); dmCtxMenu(+el.dataset.dmsel, e.clientX, e.clientY); });
  $('page').querySelectorAll('[data-dmimg]').forEach(b => b.onclick = () => { const fi = $('dm-file-' + b.dataset.dmimg); if (fi) fi.click(); });
  $('page').querySelectorAll('[data-dmfile]').forEach(fi => fi.onchange = () => {
    const id = +fi.dataset.dmfile, f = fi.files && fi.files[0];
    if (!f) return;
    if (DM_FILE[id] && DM_FILE[id].url) try { URL.revokeObjectURL(DM_FILE[id].url); } catch(e){}
    DM_FILE[id] = {file: f, url: URL.createObjectURL(f), name: f.name || 'image.jpg'};
    DM_POP = ''; renderPage();
  });
  $('page').querySelectorAll('[data-dmfclr]').forEach(b => b.onclick = () => {
    const id = +b.dataset.dmfclr;
    if (DM_FILE[id] && DM_FILE[id].url) try { URL.revokeObjectURL(DM_FILE[id].url); } catch(e){}
    delete DM_FILE[id]; renderPage();
  });
  $('page').querySelectorAll('[data-dmemo]').forEach(b => b.onclick = () => { DM_POP = (DM_POP === 'emoji' ? '' : 'emoji'); renderPage(); });
  $('page').querySelectorAll('[data-dmqkpop]').forEach(b => b.onclick = () => { DM_POP = (DM_POP === 'quick' ? '' : 'quick'); renderPage(); });
  $('page').querySelectorAll('[data-dmepick]').forEach(b => b.onclick = () => {
    const i = b.dataset.dmepick.indexOf(':');
    const id = +b.dataset.dmepick.slice(0, i), em = b.dataset.dmepick.slice(i + 1);
    const ta = $('dmta-' + id);
    if (ta) {
      const s = ta.selectionStart ?? ta.value.length, e = ta.selectionEnd ?? ta.value.length;
      ta.value = ta.value.slice(0, s) + em + ta.value.slice(e);
      DM_DRAFT[id] = ta.value;
      DM_POP = ''; renderPage();
      const ta2 = $('dmta-' + id);
      if (ta2) { ta2.focus(); try { ta2.setSelectionRange(s + em.length, s + em.length); } catch(err){} }
    }
  });
  $('page').querySelectorAll('[data-dmpin]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const pins = dmLsGet('dm_pins', {}), id = +b.dataset.dmpin, l = (APP.leads || []).find(x => x.id === id);
    if (!l) return;
    const was = dmIsPin(l, pins); delete pins[id]; dmLsSet('dm_pins', pins); dmMeta(id, {pinned: !was});
  });
  $('page').querySelectorAll('[data-dmedit]').forEach(b => b.onclick = e => { e.stopPropagation(); openLeadNotesModal(+b.dataset.dmedit); });
  $('page').querySelectorAll('[data-dmfu]').forEach(b => b.onclick = e => { e.stopPropagation(); openChatMetaModal(+b.dataset.dmfu); });
  $('page').querySelectorAll('[data-dmres]').forEach(b => b.onclick = e => { e.stopPropagation(); const l = (APP.leads || []).find(x => x.id === +b.dataset.dmres); if (l) dmMeta(l.id, {resolved: !l.resolved}); });
  $('page').querySelectorAll('[data-dmsrch]').forEach(b => b.onclick = e => { e.stopPropagation(); DM_SRCH = !DM_SRCH; renderPage(); if (DM_SRCH && $('ln-q')) $('ln-q').focus(); });
  // search inside the open chat: hides the other bubbles without rebuilding the page (typing must not flash)
  if ($('ln-q')) $('ln-q').oninput = e => {
    const q = e.target.value.trim().toLowerCase(); let n = 0;
    document.querySelectorAll('#ln-msgs .ln-b').forEach(b => { const hit = !q || b.textContent.toLowerCase().includes(q); b.style.display = hit ? '' : 'none'; if (q && hit) n++; });
    document.querySelectorAll('#ln-msgs .ln-day').forEach(d => d.style.display = q ? 'none' : '');
    if ($('ln-qc')) $('ln-qc').textContent = q ? `พบ ${n} ข้อความ` : '';
  };
  $('page').querySelectorAll('[data-dmuse]').forEach(b => b.onclick = () => {
    const [id, qi] = b.dataset.dmuse.split(':');
    const qk = dmLsGet('dm_quicks', DM_QUICK_DEFAULT)[+qi];
    const ta = $('dmta-' + id);
    if (ta && qk) {
      ta.value = ta.value.trim() ? ta.value.trim() + ' ' + qk.text : qk.text;
      DM_DRAFT[+id] = ta.value;
      DM_POP = ''; renderPage();
      const ta2 = $('dmta-' + id); if (ta2) ta2.focus();
    }
  });
  $('page').querySelectorAll('[data-dmrate]').forEach(b => b.onclick = () => {
    const id = +b.dataset.dmrate;
    const rc = dmLsGet('ratecard', RC_DEFAULT);
    const txt = 'อัตราค่าบริการเบื้องต้น:\n' + (rc.items||[]).map(x=>`• ${x.name}: ฿${fmt(x.price)}`).join('\n') + (rc.contact ? `\nติดต่อ: ${rc.contact}` : '');
    const ta = $('dmta-' + id);
    if (ta) {
      ta.value = ta.value.trim() ? ta.value.trim() + '\n' + txt : txt;
      DM_DRAFT[id] = ta.value;
      DM_POP = ''; renderPage();
      const ta2 = $('dmta-' + id); if (ta2) ta2.focus();
    }
  });
  const saveDmNote = async (id, note) => {
    const l = APP.leads.find(x => x.id === id);
    const r = await api('/api/leads/' + id + '/notes', {method:'POST', body:{note}});
    if (r && r.ok) {
      if (l && l.stage === 'new') await api('/api/leads', {method:'POST', body:{action:'update', id, stage:'talking'}});
      toast('บันทึกโน้ตในแอปแล้ว ✓', 'ok');
      delete DM_DRAFT[id];
      delete APP.dmNotes[id]; DM_SEL = id;
      await Promise.all([loadLeads(true), loadDmNotes(id, true)]);
    } else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
  const doSendDm = async id => {
    const ta = $('dmta-' + id) || $('page').querySelector(`[data-dmta="${id}"]`) || $('page').querySelector('.ln-comp textarea');
    const text = (ta && ta.value || '').trim();
    const att = DM_FILE[id] || null;
    if (!text && !att) return toast('พิมพ์ข้อความหรือแนบรูปก่อนส่งครับ', 'warn');
    const l = (APP.leads || []).find(x => Number(x.id) === Number(id));
    if (!l) return toast('ไม่พบห้องแชทนี้ ลองรีเฟรชหน้าอีกครั้งครับ', 'warn');
    const dmKey = 'dm:' + id;
    const sens = uiDetectSensitive(text, UI_AI_DRAFT[dmKey], l);
    if (sens.needsVerify && !UI_VERIFY_OK[dmKey]) {
      uiRefreshVerifyGuard('dm', id, text, l);
      const gd = $('dm-guard-' + id);
      if (gd) gd.scrollIntoView({block:'nearest', behavior:'smooth'});
      return toast('กรุณาติ๊กยืนยันว่าตรวจสอบราคา / เงื่อนไขการขาย / ข้อมูลเทคนิคแล้วก่อนส่งครับ', 'warn');
    }
    const wasVerified = sens.needsVerify && !!UI_VERIFY_OK[dmKey];
    const usedKbIds = (UI_AI_DRAFT[dmKey] && UI_AI_DRAFT[dmKey].used_kb_ids) || '';
    const ch = String(l.channel || '').toLowerCase();
    const canReal = ['tiktok', 'instagram', 'facebook', 'line'].includes(ch) && (l.external_id || /^https?:\/\//i.test(l.landing_page || ''));
    if (!canReal) {
      if (wasVerified) api('/api/inbox/verify-log', {method:'POST', body:{kind:'dm', id, kb_ids: usedKbIds}}).catch(()=>{});
      delete UI_AI_DRAFT[dmKey]; delete UI_VERIFY_OK[dmKey];
      return saveDmNote(id, text || `[แนบรูป: ${att.name}]`);
    }
    const plName = {facebook:'Facebook', instagram:'Instagram', tiktok:'TikTok', line:'LINE OA'}[ch] || ch.toUpperCase();
    // sends straight away (owner's choice, no confirm window); one send per chat at a time so Enter twice cannot double-send
    if (DM_SENDING[id]) return toast('กำลังส่งข้อความก่อนหน้าอยู่ รอสักครู่ครับ', 'warn');
    DM_SENDING[id] = true;
    delete DM_DRAFT[id]; delete DM_FILE[id]; delete UI_AI_DRAFT[dmKey]; delete UI_VERIFY_OK[dmKey]; DM_POP = ''; DM_SEL = id; renderPage();
    if (wasVerified) api('/api/inbox/verify-log', {method:'POST', body:{kind:'dm', id, kb_ids: usedKbIds}}).catch(()=>{});
    const box = $('dmta-' + id); if (box) box.focus();
    toast(`กำลังส่ง${att ? 'รูป' : 'ข้อความ'}ไปที่ ${plName}…`, 'ok');
    let r;
    try {
      if (att && att.file) {
        const fd = new FormData();
        fd.append('lead_id', String(id));
        fd.append('text', text);
        fd.append('image', att.file, att.name);
        r = await api('/api/connectors/browser/dm-send', {method:'POST', body:fd});
      } else {
        r = await api('/api/connectors/browser/dm-send', {method:'POST', body:{lead_id:id, text}});
      }
    } catch (err) {
      r = {ok:false, error:'ส่งข้อความไม่สำเร็จ: ' + String(err)};
    } finally {
      delete DM_SENDING[id];
    }
    if (r && r.ok) {
      toast(r.message || 'ส่งข้อความเรียบร้อย ✓', 'ok');
      if (att && att.url) try { URL.revokeObjectURL(att.url); } catch(e){}
      delete APP.dmNotes[id];
      await Promise.all([loadLeads(true), loadDmNotes(id, true)]);
    } else {
      // give the unsent message back, in front of anything typed meanwhile
      DM_DRAFT[id] = [text, DM_DRAFT[id]].filter(Boolean).join('\n');
      if (att && !DM_FILE[id] && !(r && r.image_sent)) DM_FILE[id] = att;  // the picture went: only the text comes back
      if (r && r.image_sent) { delete APP.dmNotes[id]; await Promise.all([loadLeads(true), loadDmNotes(id, true)]); }
      renderPage();
      toast((r && r.error) || 'ส่งข้อความไม่สำเร็จ', 'warn');
    }
  };
  $('page').querySelectorAll('[data-dmsend]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); doSendDm(+b.dataset.dmsend); });
  $('page').querySelectorAll('[data-kbopen]').forEach(b => b.onclick = () => openKbModal());
  $('page').querySelectorAll('[data-dmaidraft]').forEach(b => b.onclick = () => {
    const id = +b.dataset.dmaidraft;
    const l = (APP.leads || []).find(x => Number(x.id) === id);
    triggerAiDraft('dm', id, l);
  });
  $('page').querySelectorAll('[data-aicls]').forEach(b => b.onclick = () => {
    const st = UI_AI_DRAFT[b.dataset.aicls];
    if (st) st.closed = true;
    renderPage();
  });
  $('page').querySelectorAll('[data-aiuse]').forEach(b => b.onclick = () => {
    const key = b.dataset.aiuse;
    const [pfx, sid] = key.split(':'), id = +sid;
    const st = UI_AI_DRAFT[key];
    if (pfx === 'dm' && st && st.draft) {
      DM_DRAFT[id] = st.draft;
      st.used = true;
      st.closed = true;
      UI_VERIFY_OK[key] = false;
      renderPage();
      const ta2 = $('dmta-' + id); if (ta2) { ta2.focus(); ta2.style.height = Math.min(ta2.scrollHeight, 110) + 'px'; }
    }
  });
  $('page').querySelectorAll('[data-uiverify]').forEach(cb => cb.onchange = () => {
    const key = cb.dataset.uiverify;
    const [pfx, sid] = key.split(':'), id = +sid;
    UI_VERIFY_OK[key] = !!cb.checked;
    if (pfx === 'dm') {
      const l = (APP.leads || []).find(x => Number(x.id) === id);
      uiRefreshVerifyGuard('dm', id, DM_DRAFT[id] || '', l);
    }
  });
  $('page').querySelectorAll('[data-dmta]').forEach(ta => {
    ta.oninput = () => {
      const id = +ta.dataset.dmta;
      DM_DRAFT[id] = ta.value;
      UI_VERIFY_OK['dm:' + id] = false;
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 110) + 'px';
      const l = (APP.leads || []).find(x => Number(x.id) === id);
      uiRefreshVerifyGuard('dm', id, ta.value, l);
    };
    ta.onpaste = e => {
      const its = e.clipboardData && e.clipboardData.items;
      if (!its) return;
      for (const it of its) {
        if (it.type && it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) {
            e.preventDefault();
            const id = +ta.dataset.dmta;
            if (DM_FILE[id] && DM_FILE[id].url) try { URL.revokeObjectURL(DM_FILE[id].url); } catch(err){}
            DM_FILE[id] = {file: f, url: URL.createObjectURL(f), name: f.name || 'clipboard.png'};
            renderPage();
            break;
          }
        }
      }
    };
    ta.onkeydown = e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); doSendDm(+ta.dataset.dmta); }
    };
  });
  $('page').querySelectorAll('[data-dmzoom]').forEach(im => im.onclick = () => {
    const src = im.dataset.dmzoom;
    openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <b>รูปภาพในแชท</b>
        <div style="display:flex;gap:6px"><a class="ghost" href="${E(src)}" target="_blank" rel="noopener" style="padding:4px 10px;border-radius:8px;border:1px solid var(--bd);text-decoration:none;color:var(--tx);font-size:12px">เปิดรูปเต็ม ↗</a><button type="button" class="ghost" id="dmz-cls" style="padding:4px 10px;font-size:12px">ปิด</button></div>
      </div>
      <div style="text-align:center"><img src="${E(src)}" style="max-width:100%;max-height:74vh;border-radius:12px;object-fit:contain"></div>`);
    if ($('dmz-cls')) $('dmz-cls').onclick = closeModal;
  });
  $('page').querySelectorAll('[data-dmcp]').forEach(b => b.onclick = async () => {
    const ta = $('dmta-' + b.dataset.dmcp);
    const v = (ta && ta.value || '').trim();
    if (!v) return toast('ยังไม่มีข้อความให้คัดลอก', 'warn');
    await copyTextSafe(v); toast('คัดลอกข้อความแล้ว ✓', 'ok');
  });
};

// ---------- 8. AD SPEND & ROAS (Live) ----------
R.roi = function(){
  const d = APP.roi || {};
  const s = d.summary || {};
  const camps = d.campaigns || [];
  const plats = d.platforms || [];
  const todayStr = new Date().toISOString().slice(0, 10);
  return pageHead('ยิงแอด & ROI / ROAS', 'บันทึกงบโฆษณาจริง คำนวณ CPL (ต้นทุนต่อลีด), CAC, ROAS และกำไรสุทธิแยกแพลตฟอร์ม') +
  rangeBarHtml(`<button type="button" class="ghost" id="roi-reload" style="padding:6px 10px;font-size:12.5px">${svg('refresh')} รีเฟรช</button>`) + `
  <div class="grid g4" style="margin-bottom:14px">
    <div class="card kpi"><div class="dim">งบโฆษณารวม</div><div class="v">฿${fmt(s.spend_thb)}</div><span class="chip">${camps.length} แคมเปญ</span></div>
    <div class="card kpi"><div class="dim">ลีดที่ได้ / CPL เฉลี่ย</div><div class="v">${fmt(s.leads_cnt)} คน</div><span class="chip ok">CPL ฿${fmt(s.cpl)} · CAC ฿${fmt(s.cac)}</span></div>
    <div class="card kpi"><div class="dim">รายได้ที่สร้างได้</div><div class="v">฿${fmt(s.revenue_thb)}</div><span class="chip ok">ROI ${s.roi_pct||0}%</span></div>
    <div class="card kpi"><div class="dim">ROAS เฉลี่ย</div><div class="v">${s.roas||0}×</div><span class="chip ${Number(s.roas)>=3?'ok':'ac'}">${Number(s.roas)>=3?'คุ้มค่ามาก':'ติดตามใกล้ชิด'}</span></div>
  </div>
  <div class="grid g21" style="margin-bottom:14px">
    <div class="card">
      <h3>${svg('chart')} สรุปแยกตามแพลตฟอร์มยิงแอด</h3>
      <div style="overflow-x:auto"><table><thead><tr><th>แพลตฟอร์ม</th><th>แคมเปญ</th><th>งบแอด</th><th>ลีด</th><th>CPL</th><th>รายได้</th><th>ROAS</th></tr></thead>
      <tbody>${plats.map(p=>`<tr><td>${plogo(p.platform,16)} <b>${E(p.platform)}</b></td><td>${p.campaigns}</td><td>฿${fmt(p.spend_thb)}</td><td>${fmt(p.leads_cnt)}</td><td>฿${fmt(p.cpl)}</td><td><b>฿${fmt(p.revenue_thb)}</b></td><td><span class="chip ok">${p.roas}×</span></td></tr>`).join('') || '<tr><td colspan="7" class="dim" style="text-align:center;padding:16px">ยังไม่มีแคมเปญในช่วงนี้</td></tr>'}</tbody></table></div>
    </div>
    <div class="card">
      <h3>${svg('plus')} บันทึกแคมเปญยิงแอดใหม่</h3>
      <div style="display:grid;gap:8px">
        <div><label class="dim">ชื่อแคมเปญ *</label><input id="ad-name" placeholder="เช่น FB Lead Gen โปรเดือนนี้"></div>
        <div class="grid g2" style="gap:8px">
          <div><label class="dim">แพลตฟอร์ม</label><select id="ad-plat"><option value="facebook">Facebook</option><option value="google">Google Ads</option><option value="tiktok">TikTok</option><option value="instagram">Instagram</option><option value="youtube">YouTube</option><option value="line">LINE Ads</option></select></div>
          <div><label class="dim">วันที่</label><input type="date" id="ad-dt" value="${todayStr}"></div>
        </div>
        <div class="grid g2" style="gap:8px">
          <div><label class="dim">งบแอด (บาท)</label><input type="number" id="ad-sp" value="10000"></div>
          <div><label class="dim">รายได้ (บาท)</label><input type="number" id="ad-rev" value="45000"></div>
        </div>
        <div class="grid g2" style="gap:8px">
          <div><label class="dim">จำนวนคลิก</label><input type="number" id="ad-clk" value="500"></div>
          <div><label class="dim">ลูกค้าทัก (ลีด)</label><input type="number" id="ad-ld" value="15"></div>
        </div>
        <button type="button" id="ad-add">${svg('save')} บันทึกแคมเปญ</button>
      </div>
    </div>
  </div>
  <div class="card">
    <h3>${svg('file')} รายการแคมเปญทั้งหมด (${camps.length})</h3>
    <div style="overflow-x:auto"><table><thead><tr><th>วันที่</th><th>แคมเปญ</th><th>ช่องทาง</th><th>งบแอด</th><th>คลิก</th><th>ลีด</th><th>CPL</th><th>รายได้</th><th>ROAS</th><th></th></tr></thead>
    <tbody>${camps.map(c=>`<tr><td class="dim">${E(c.dt)}</td><td><b>${E(c.campaign_name)}</b></td><td>${plogo(c.platform,15)} ${E(c.platform)}</td><td>฿${fmt(c.spend_thb)}</td><td>${fmt(c.clicks)}</td><td>${fmt(c.leads_cnt)}</td><td>฿${fmt(c.cpl)}</td><td><b>฿${fmt(c.revenue_thb)}</b></td><td><span class="chip ok">${c.roas}×</span></td><td><button type="button" class="ghost" data-addel="${c.id}" style="padding:3px 7px;font-size:11px">${svg('trash')}</button></td></tr>`).join('') || '<tr><td colspan="10" class="dim" style="text-align:center;padding:16px">ยังไม่มีแคมเปญ</td></tr>'}</tbody></table></div>
  </div>`;
};
W.roi = function(){
  if (!APP.roi || APP.roiKey !== rangeQuery()) loadRoi(false);
  wireRangeBar(() => loadRoi(true));
  if ($('roi-reload')) $('roi-reload').onclick = () => loadRoi(true);
  if ($('ad-add')) $('ad-add').onclick = async () => {
    const campaign_name = ($('ad-name').value||'').trim();
    if (!campaign_name) return toast('กรุณากรอกชื่อแคมเปญ', 'warn');
    const r = await api('/api/roi', {method:'POST', body:{
      campaign_name, platform:$('ad-plat').value, dt:$('ad-dt').value,
      spend_thb:+($('ad-sp').value||0), revenue_thb:+($('ad-rev').value||0),
      clicks:+($('ad-clk').value||0), leads_cnt:+($('ad-ld').value||0),
    }});
    if (r && r.ok) { toast('บันทึกแคมเปญโฆษณาเรียบร้อย ✓', 'ok'); loadRoi(true); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
  $('page').querySelectorAll('[data-addel]').forEach(b => b.onclick = async () => {
    const r = await api('/api/roi', {method:'POST', body:{action:'delete', id:+b.dataset.addel}});
    if (r && r.ok) { toast('ลบแคมเปญแล้ว', 'ok'); loadRoi(true); }
  });
};

// ---------- 9. COMMENTS HUB & SUPERFANS (คอมเมนต์ & แฟนคลับ — ถอดแบบจาก Mail mail_inbox.py) ----------
let IB_F = prefs.ibF || 'open', IB_VIEW = 'list', IB_P = prefs.ibP || '', IB_Q = false, IB_REQ = false, IB_VIP = false, IB_SEARCH = '', IB_SEL = 0, IB_SELID = 0, IB_POP = '';
const IB_DRAFT = {};
const IB_KEEP = new Set();  // answered in this session: stays in the list so the reply can be checked
const IB_FAQS = [
  {label:'ตอบแฟนคลับ VIP', text:'ขอบคุณมากครับที่ติดตามชมกันตลอด ดีใจที่ชอบคลิปนี้นะครับ!'},
  {label:'ถามตอนต่อไป / EP', text:'ตอนต่อไปกำลังตัดอยู่ครับ ลงให้ดูเร็วๆ นี้ กดติดตามรอไว้ได้เลย!'},
  {label:'ติดต่องาน / สอบถาม', text:'สนใจรายละเอียดหรือติดต่องาน ทักแชทหน้าเพจหรือ LINE OA ได้เลยครับ'},
];
const ibIsQ = t => /(\?|？|ไหม|มั้ย|อะไร|ยังไง|เมื่อไหร่|ที่ไหน|ราคา|เท่าไหร่|โหลด|ทำยังไง)/i.test(String(t||''));
const ibIsReq = t => /(ขอตอน|ภาคต่อ|ตอนต่อไป|อยากดู|อยากเห็น|ทำคลิป|ช่วยเล่น|รีวิว|ขออีก)/i.test(String(t||''));

function ibLine(rows, authorCnt, quicks){
  const sel = rows[IB_SEL] || null;
  IB_SELID = sel ? sel.id : 0;
  const list = rows.map((c, ri) => {
    const ws = uiWsOf(c, true);
    const wm = UI_STATUS_MAP[ws] || UI_STATUSES[0];
    const unread = uiIsUnread(c, true);
    const cat = String(c.lead_category || c.auto_category || '');
    const rightPill = c.sla_overdue
      ? `<span class="chip bad" style="font-size:10px" title="เกิน SLA (${uiSlaLbl(APP.inboxSla)})">ค้าง ${E(c.pending_label || '')}</span>`
      : (!wm.closed && c.pending_label)
        ? `<span class="chip warn" style="font-size:10px">ค้าง ${E(c.pending_label)}</span>`
        : wm.closed
          ? `<span class="chip ${ws==='spam'?'bad':'ok'}" style="font-size:10px">${E(wm.th)}</span>`
          : (c.last_replied_at ? `<span class="chip" style="font-size:10px">ตอบ ${E(dmListTime(c.last_replied_at))}</span>` : '');
    return `<div class="ln-item ${ri === IB_SEL ? 'on' : ''}" data-ibri="${ri}" style="${wm.closed ? 'opacity:.72' : ''}">${lnAv(c.author, 0, c.avatar_url)}
      <div class="ln-meta"><div class="ln-nm"><span class="ell">${unread ? '<span class="ui-udot" title="ยังไม่อ่าน"></span>' : ''}${(authorCnt[(c.author || '').trim()] || 0) >= 2 ? '★ ' : ''}${E(c.author)}</span>${rightPill || `<time title="${E(c.created_at || '')}">${E(dmListTime(c.created_at || ''))}</time>`}</div>
      <div class="ln-pv">${plogo(c.platform, 12)}<span class="ell" style="flex:1">${E(c.content)}</span>${unread ? '<span class="ln-bd">1</span>' : ''}</div>
      <div class="ui-tags">
        <span class="chip ${wm.cls}">${E(wm.en)}</span>
        ${(!unread && !wm.closed) ? '<span class="chip" title="เปิดอ่านแล้ว แต่สถานะงานยังไม่ปิด">อ่านแล้ว · ยังค้าง</span>' : ''}
        ${cat && UI_CAT_MAP[cat] ? `<span class="chip warn">${E(UI_CAT_MAP[cat])}</span>` : ''}
        ${c.handover_team ? `<span class="chip purp">→ ${c.handover_team === 'sales' ? 'Sales' : 'Technical'}</span>` : ''}
      </div></div></div>`;
  }).join('')
    || '<div class="dim" style="padding:24px;text-align:center">ไม่มีคอมเมนต์ที่ตรงเงื่อนไข</div>';
  let chat = '<div class="ln-empty">เลือกคอมเมนต์จากรายการด้านซ้าย</div>';
  if (sel) {
    const ws = uiWsOf(sel, true);
    const wm = UI_STATUS_MAP[ws] || UI_STATUSES[0];
    const unread = uiIsUnread(sel, true);
    const vip = (authorCnt[(sel.author || '').trim()] || 0) >= 2;
    const extUrl = /^https?:\/\//i.test(sel.source_url || '') ? sel.source_url : '';
    const postLbl = String(sel.post_title || sel.post_code || '').split('\n')[0].trim();
    const dtTxt = dmListTime(sel.created_at || '');
    const allQk = [...IB_FAQS, ...quicks];
    const draftVal = (IB_DRAFT[sel.id] !== undefined) ? IB_DRAFT[sel.id] : '';
    const slaChip = sel.sla_overdue
      ? `<span class="chip bad">เกิน SLA · ค้าง ${E(sel.pending_label)}</span>`
      : (!wm.closed && sel.pending_label ? `<span class="chip warn">ค้าง ${E(sel.pending_label)}</span>` : `<span class="chip ${wm.cls}">${E(wm.en)} (${E(wm.th)})</span>`);
    const metaSub = `ตอบล่าสุด: <b>${sel.last_replied_at ? E(dmListTime(sel.last_replied_at)) : (sel.replied ? 'ตอบแล้ว' : 'ยังไม่ตอบ')}</b> · ผู้รับผิดชอบ: <b>${E(sel.assignee || 'ยังไม่มอบหมาย')}</b> · สถานะอ่าน: <b>${unread ? 'ยังไม่อ่าน' : 'อ่านแล้ว'}</b>`;
    chat = `<div class="ln-hd">${lnAv(sel.author, 36, sel.avatar_url)}
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <b>${E(sel.author)}</b> ${plogo(sel.platform, 14)} ${slaChip}
            ${vip ? `<span class="chip ac">★ VIP (${authorCnt[sel.author.trim()]})</span>` : ''}
          </div>
          <div class="dim" style="font-size:11.5px;margin-top:2px">${metaSub}</div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
          <button type="button" class="ghost ui-qbtn" data-ibread="${sel.id}:${unread?1:0}">${unread ? 'ทำเครื่องหมายว่าอ่านแล้ว' : 'ทำเป็นยังไม่อ่าน'}</button>
          <button type="button" class="ghost ui-qbtn" data-ibquickws="${sel.id}:no_reply" style="border-color:rgba(34,197,94,.42);color:var(--ok)">✓ ไม่ต้องตอบ</button>
          <button type="button" class="ghost ui-qbtn" data-ibquickws="${sel.id}:spam" style="border-color:rgba(239,68,68,.4);color:var(--bad)">สแปม</button>
          ${extUrl ? `<a class="ghost ui-qbtn" href="${E(extUrl)}" target="_blank" rel="noopener" style="border:1px solid var(--bd);text-decoration:none;color:var(--tx)">เปิดโพสต์ ↗</a>` : ''}
          <button type="button" class="ghost ui-qbtn" data-ibidea="${sel.id}">+ เก็บเป็นไอเดีย</button>
          ${!sel.converted_lead_id ? `<button type="button" class="ghost ui-qbtn" data-ibconv="${sel.id}">ส่งเข้าแชทงาน →</button>` : '<span class="chip ok">เข้าแชทงานแล้ว</span>'}
        </div></div>
      ${uiCtrlStripHtml('ib', sel, true)}
      <div class="ln-msgs" id="ln-msgs">
        <div class="ln-day"><span>${postLbl ? 'ใต้คลิป/โพสต์: ' + E(postLbl.slice(0, 80)) : 'คอมเมนต์'}${dtTxt ? ' · ' + E(dtTxt) : ''}</span></div>
        <div class="ln-b in">${E(sel.content)}<div class="ln-t">${E(sel.author)}${dtTxt ? ' · ' + E(dtTxt) : ''}</div></div>
        ${sel.replied && sel.reply_text ? `<div class="ln-b out">${E(sel.reply_text)}<div class="ln-t">คุณตอบแล้ว${sel.last_replied_at ? ' · ' + E(dmListTime(sel.last_replied_at)) : ''}</div></div>` : (sel.replied ? '<div class="ln-day"><span>ทำเครื่องหมายว่าตอบแล้ว</span></div>' : '')}
      </div>
      ${uiHandoverBannerHtml(sel, extUrl ? `<a class="chip ok" href="${E(extUrl)}" target="_blank" rel="noopener" style="text-decoration:none">เปิดโพสต์จริง ↗</a>` : '')}
      <div class="ln-comp">
        ${IB_POP === 'quick' ? `<div class="ln-pop left"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:12.5px">คำตอบด่วน &amp; FAQ</b><span class="dim" style="font-size:11px">คลิกเพื่อเติมข้อความ</span></div><div class="ln-qkpop">${allQk.map((q, qi) => `<button type="button" data-ibq="${sel.id}:${qi}"><span>${E(q.label)}</span><span class="dim ell" style="max-width:170px;font-weight:400">${E(q.text)}</span></button>`).join('')}</div></div>` : ''}
        ${IB_POP === 'emoji' ? `<div class="ln-pop right"><div class="ln-emogrid">${DM_EMOJIS.map(em => `<button type="button" data-ibepick="${sel.id}:${em}">${em}</button>`).join('')}</div></div>` : ''}
        ${uiAiDraftCardHtml('ib', sel.id)}
        <div id="ib-guard-wrap-${sel.id}">${uiVerifyGuardInnerHtml('ib', sel.id, draftVal, sel)}</div>
        <div class="ln-in msgr">
          <button type="button" class="ln-ico ${IB_POP === 'quick' ? 'on' : ''}" data-ibqkpop="${sel.id}" title="คำตอบด่วน &amp; FAQ">${DM_IC_ZAP}</button>
          <button type="button" class="ai-draft-btn" data-ibaidraft="${sel.id}" title="ร่างคำตอบเบื้องต้นจากคลังสินค้า &amp; FAQ (ฟรี 0 โทเคน)">✨ ร่างคำตอบ</button>
          <div class="ln-pill">
            <textarea rows="${(draftVal.length > 65 || draftVal.includes('\n')) ? 2 : 1}" id="ibta-${sel.id}" data-ibta="${sel.id}" placeholder="${sel.replied ? 'ตอบเพิ่ม หรือแก้ไขคำตอบ…' : 'Aa'}">${E(draftVal)}</textarea>
            <button type="button" class="ln-emo ${IB_POP === 'emoji' ? 'on' : ''}" data-ibemo="${sel.id}" title="แทรกอีโมจิ">${DM_IC_EMO}</button>
          </div>
          ${(() => { const _s = uiDetectSensitive(draftVal, UI_AI_DRAFT['ib:'+sel.id], sel); const _lk = _s.needsVerify && !UI_VERIFY_OK['ib:'+sel.id]; return `<button type="button" class="ln-send ${_lk?'locked':''}" data-ibsend="${sel.id}" title="${_lk?'กรุณาติ๊กยืนยันตรวจสอบราคา/เงื่อนไข/เทคนิคก่อนส่ง':'ส่งคำตอบ (กด Enter)'}">${_lk ? '🔒 รอตรวจ' : svg('send')}</button>`; })()}
        </div>
      </div>`;
  }
  return `<div class="ln"><div class="ln-list"><div style="padding:8px;border-bottom:1px solid var(--bd);position:sticky;top:0;background:var(--surf);z-index:10"><input id="ib-srch" value="${E(IB_SEARCH)}" placeholder="ค้นหาคอมเมนต์, ชื่อคนเม้น หรือชื่อคลิป…"></div>${list}</div><div class="ln-chat">${chat}</div></div>`;
}

R.inbox = function(){
  window.PM_SUB_STATE = Object.assign(window.PM_SUB_STATE || {}, {ibF: IB_F, ibView: IB_VIEW, ibQ: IB_Q, ibReq: IB_REQ, ibVip: IB_VIP});
  const all = APP.comments || [];
  const quicks = (APP.quickReplies && APP.quickReplies.length) ? APP.quickReplies : [
    {label:'ขอบคุณครับ', text:'ขอบคุณมากครับที่ติดตามชมกันตลอด!'},
    {label:'แจ้งรายละเอียด', text:'ส่งรายละเอียดเพิ่มเติมให้ทางแชทแล้วนะครับ ลองเช็กดูได้เลยครับ'},
    {label:'ติดต่องาน', text:'สนใจรายละเอียด/ติดต่องาน ทักแชทหน้าเพจหรือ LINE OA ได้เลยครับ'},
  ];
  const byPlat = {}, byWs = {};
  const authorCnt = {};
  all.forEach(c => {
    const a = (c.author||'').trim(); if (a && a !== 'ผู้ชม') authorCnt[a] = (authorCnt[a]||0) + 1;
    const p = String(c.platform||'').toLowerCase(); if (p) byPlat[p] = (byPlat[p]||0) + 1;
  });
  const scopedCmts = IB_P ? all.filter(c => String(c.platform||'').toLowerCase() === IB_P) : all;
  scopedCmts.forEach(c => {
    const w = uiWsOf(c, true); byWs[w] = (byWs[w]||0) + 1;
  });
  const fans = Object.entries(authorCnt).map(([name, count]) => {
    const items = all.filter(c => (c.author||'').trim() === name);
    const av = (items.find(x => x.avatar_url) || {}).avatar_url || '';
    return {name, count, avatar: av, plats:[...new Set(items.map(x=>x.platform))], last:(items[0]&&items[0].created_at)||'', items};
  }).sort((a,b) => b.count - a.count);

  const slaList = scopedCmts.filter(c => c.sla_overdue && !UI_CLOSED.has(uiWsOf(c, true)) && uiWsOf(c, true) !== 'waiting_customer');
  const openCnt = scopedCmts.filter(c => !UI_CLOSED.has(uiWsOf(c, true))).length;
  const unreadCnt = scopedCmts.filter(c => uiIsUnread(c, true)).length;
  const qLow = IB_SEARCH.trim().toLowerCase();
  const rows = all.filter(c => {
    const ws = uiWsOf(c, true);
    if (IB_F === 'open' && UI_CLOSED.has(ws) && !IB_KEEP.has(c.id)) return false;
    else if (IB_F === 'done' && !UI_CLOSED.has(ws)) return false;
    else if (UI_STATUS_MAP[IB_F] && ws !== IB_F) return false;
    if (IB_UNREAD_ONLY && !uiIsUnread(c, true)) return false;
    if (IB_P && String(c.platform||'').toLowerCase() !== IB_P) return false;
    if (IB_CAT && String(c.lead_category || c.auto_category || '') !== IB_CAT) return false;
    if (IB_HO === 'sla' && !c.sla_overdue) return false;
    else if (IB_HO && IB_HO !== 'sla' && String(c.handover_team || '') !== IB_HO) return false;
    if (IB_Q && !ibIsQ(c.content)) return false;
    if (IB_REQ && !ibIsReq(c.content)) return false;
    if (IB_VIP && (authorCnt[(c.author||'').trim()] || 0) < 2) return false;
    if (qLow && !(String(c.author||'') + ' ' + String(c.content||'') + ' ' + String(c.post_title||'') + ' ' + String(c.assignee||'')).toLowerCase().includes(qLow)) return false;
    return true;
  });
  const ibDone = c => UI_CLOSED.has(uiWsOf(c, true)) && !IB_KEEP.has(c.id) ? 1 : 0;
  rows.sort((a, b) => ibDone(a) - ibDone(b) || String(b.created_at || '').localeCompare(String(a.created_at || '')));
  if (IB_SEL >= rows.length) IB_SEL = Math.max(0, rows.length - 1);
  const mined = all.filter(c => ibIsQ(c.content) || ibIsReq(c.content));
  window.PM_SUB_STATE = Object.assign(window.PM_SUB_STATE || {}, {ibF: IB_F, ibView: IB_VIEW, ibQ: IB_Q, ibReq: IB_REQ, ibVip: IB_VIP, ibMinedCnt: mined.length, ibFansCnt: fans.length});
  const ibViewLbl = IB_VIEW === 'miner' ? `ขุดไอเดีย (${mined.length})`
    : IB_VIEW === 'viplb' ? `VIP (${fans.length})`
    : IB_F === 'open' ? `งานค้าง (Open) (${openCnt})`
    : IB_F === 'all' ? `ทั้งหมด (${scopedCmts.length})`
    : IB_F === 'done' ? `ปิดแล้ว (${scopedCmts.length - openCnt})`
    : UI_STATUS_MAP[IB_F] ? `${UI_STATUS_MAP[IB_F].en} (${byWs[IB_F]||0})`
    : `งานค้าง (${openCnt})`;
  const ibPlatMap = {tiktok:'TikTok', instagram:'Instagram', facebook:'Facebook', youtube:'YouTube'};
  const ibPlatLbl = IB_P ? (ibPlatMap[IB_P] || IB_P) : 'ทุกช่อง';
  const ibPlatCnt = IB_P ? (byPlat[IB_P] || 0) : all.length;
  const ibCatLbl = IB_CAT ? (UI_CAT_MAP[IB_CAT] || IB_CAT) : 'หมวดความต้องการ';
  const ibHoLbl = IB_HO === 'sla' ? `เกิน SLA (${slaList.length})` : IB_HO ? (UI_HO_TEAMS[IB_HO] || IB_HO) : 'ส่งต่อทีม';

  return pageHead('คอมเมนต์ลูกค้า (Unified Inbox)', 'หน้าตาและระบบเดียวกับหน้าแชท: สถานะงาน 7 แบบ · แยกอ่านแล้ว/ยังไม่อ่าน · SLA · หมวด 4 ประเภท & ส่งต่อ Sales/Technical (ฟรี 0 โทเคน)') + `
  <div class="m-bar">
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn sm ${IB_DD==='plat'?'open':''} ${IB_P?'has-f':''}" data-ibdd="plat"><span class="pm-dd-lbl">${IB_P ? plogo(IB_P,15) : ''}${E(ibPlatLbl)}${IB_P ? ` (${ibPlatCnt})` : ''}</span>${DM_IC_CHEV}</button>
      ${IB_DD==='plat' ? `<div class="pm-dd-menu">
        <button type="button" class="pm-dd-it ${!IB_P?'on':''}" data-ibp="">${svg('globe')} ทุกช่อง <span class="bd">${all.length}</span></button>
        <div class="pm-dd-sep"></div>
        ${[['tiktok','TikTok'],['instagram','Instagram'],['facebook','Facebook'],['youtube','YouTube']].map(([k,l])=>`<button type="button" class="pm-dd-it ${IB_P===k?'on':''}" data-ibp="${k}">${plogo(k,15)} ${l} <span class="bd">${byPlat[k]||0}</span></button>`).join('')}
      </div>` : ''}
    </div>
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn ${IB_DD==='view'?'open':''} ${(IB_VIEW!=='list'||IB_F!=='all')?'has-f':''}" data-ibdd="view"><span class="pm-dd-lbl">${E(ibViewLbl)}</span>${DM_IC_CHEV}</button>
      ${IB_DD==='view' ? `<div class="pm-dd-menu">
        <button type="button" class="pm-dd-it ${IB_VIEW==='list'&&IB_F==='open'?'on':''}" data-ibf="open">งานค้างทั้งหมด (Open) <span class="bd">${openCnt}</span></button>
        <button type="button" class="pm-dd-it ${IB_VIEW==='list'&&IB_F==='all'?'on':''}" data-ibf="all">ทั้งหมด <span class="bd">${scopedCmts.length}</span></button>
        <div class="pm-dd-sep"></div>
        ${UI_STATUSES.map(s => `<button type="button" class="pm-dd-it ${IB_VIEW==='list'&&IB_F===s.id?'on':''}" data-ibf="${s.id}">${E(s.en)} (${E(s.th)}) <span class="bd">${byWs[s.id]||0}</span></button>`).join('')}
      </div>` : ''}
    </div>
    <button type="button" class="ghost ${IB_UNREAD_ONLY?'on':''}" data-ibunread="1" style="height:38px;padding:0 13px;border-radius:12px;font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap">${svg('bell')} ยังไม่อ่าน (${unreadCnt})</button>
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn sm ${IB_DD==='cat'?'open':''} ${IB_CAT?'has-f':''}" data-ibdd="cat"><span class="pm-dd-lbl">${E(ibCatLbl)}</span>${DM_IC_CHEV}</button>
      ${IB_DD==='cat' ? `<div class="pm-dd-menu">
        <button type="button" class="pm-dd-it ${!IB_CAT?'on':''}" data-ibcatf="">ทุกหมวดความต้องการ</button>
        <div class="pm-dd-sep"></div>
        ${UI_CATS.slice(1).map(([k,lb]) => `<button type="button" class="pm-dd-it ${IB_CAT===k?'on':''}" data-ibcatf="${k}">${E(lb)}</button>`).join('')}
      </div>` : ''}
    </div>
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn sm ${IB_DD==='ho'?'open':''} ${IB_HO?'has-f':''}" data-ibdd="ho"><span class="pm-dd-lbl">${E(ibHoLbl)}</span>${DM_IC_CHEV}</button>
      ${IB_DD==='ho' ? `<div class="pm-dd-menu">
        <button type="button" class="pm-dd-it ${!IB_HO?'on':''}" data-ibhof="">ทั้งหมด</button>
        <div class="pm-dd-sep"></div>
        <button type="button" class="pm-dd-it ${IB_HO==='sales'?'on':''}" data-ibhof="sales">→ ฝ่ายขาย (Sales)</button>
        <button type="button" class="pm-dd-it ${IB_HO==='technical'?'on':''}" data-ibhof="technical">→ ฝ่ายเทคนิค (Technical)</button>
        <button type="button" class="pm-dd-it ${IB_HO==='sla'?'on':''}" data-ibhof="sla">⏰ เกิน SLA (${slaList.length})</button>
      </div>` : ''}
    </div>
    <span style="flex:1"></span>
    <button type="button" class="ghost" data-kbopen="1" style="height:38px;padding:0 13px;border-radius:12px;font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;border-color:rgba(139,92,246,.45);color:var(--tx)">📚 คลังสินค้า &amp; FAQ</button>
    <div class="pm-dd">
      <button type="button" class="pm-dd-btn sm ${IB_DD==='sla'?'open':''}" data-ibdd="sla" style="border-color:rgba(245,158,11,.45)!important;color:var(--warn)!important"><span class="pm-dd-lbl">${svg('clock')} ตั้ง SLA: ${E(uiSlaLbl(APP.inboxSla))}</span>${DM_IC_CHEV}</button>
      ${IB_DD==='sla' ? `<div class="pm-dd-menu right">
        ${UI_SLA_OPTS.map(([m,lb]) => `<button type="button" class="pm-dd-it ${Number(APP.inboxSla)===m?'on':''}" data-ibsla="${m}">แจ้งเตือนเมื่อค้างเกิน ${E(lb)}</button>`).join('')}
      </div>` : ''}
    </div>
    <button type="button" class="ghost" id="cm-reload" style="height:38px;padding:0 13px;border-radius:12px;font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap">${svg('download')} ${IB_P ? 'ดึงคอมเมนต์ ' + IB_P.toUpperCase() : 'ดึงคอมเมนต์จริง'}</button>
  </div>
  ${IB_VIEW === 'list' ? `<div class="ui-scope">
    <span><b>ขอบเขตข้อมูลย้อนหลัง:</b> YouTube (API 100 คอมเมนต์ล่าสุด/ช่อง) · Facebook / IG / TikTok (ดึงจาก 10–25 โพสต์ล่าสุด) · ไม่นับ Resolved / ไม่ต้องตอบ / สแปม เป็นงานค้าง</span>
    ${slaList.length ? `<button type="button" class="chip bad" data-ibhof="${IB_HO==='sla'?'':'sla'}" style="cursor:pointer;border:1px solid rgba(239,68,68,.45)">เกิน SLA ${slaList.length} เคส ${IB_HO==='sla'?'(กำลังกรอง)':'→'}</button>` : '<span class="chip ok">ไม่มีคอมเมนต์เกิน SLA ✓</span>'}
  </div>` : ''}

  ${IB_VIEW === 'miner' ? `
  <div class="card" style="margin-bottom:10px"><b>ขุดคำถาม &amp; คำขอทำคลิปจากคนดู (${mined.length} รายการ · ฟรี 0 โทเคน)</b><div class="dim" style="font-size:12px">กดเก็บเข้าสมุดจดไอเดีย (Alt+N) เพื่อเอาไปต่อยอดทำคลิปตอบได้ทันที</div></div>
  <div class="grid g2">${mined.map(c => `<div class="cm" style="margin:0">
    <div class="hd">${lnAv(c.author, 28, c.avatar_url)}${plogo(c.platform,16)}<b>${E(c.author)}</b><span class="chip ${ibIsReq(c.content)?'ac':'warn'}">${ibIsReq(c.content)?'ขอทำคลิป':'คำถามคนดู'}</span><span style="flex:1"></span><span class="dim">${E(dmListTime(c.created_at||''))}</span></div>
    <div class="tx">${E(c.content)}</div>
    <div class="vd">ใต้โพสต์: ${E(c.post_title || c.post_code || '-')}</div>
    <div style="display:flex;gap:6px;margin-top:8px"><button type="button" data-ibidea="${c.id}" style="padding:4px 10px;font-size:12px">+ เก็บเข้าสมุดไอเดีย</button></div>
  </div>`).join('') || '<div class="card dim">ยังไม่พบคอมเมนต์คำถามหรือคำขอจากคนดู</div>'}</div>` :

  IB_VIEW === 'viplb' ? `
  <div class="card" style="margin-bottom:10px"><b>Superfan / VIP Leaderboard — อันดับแฟนคลับขาประจำ (${fans.length} คน)</b></div>
  ${fans.map((f,i)=>`<details class="cm"><summary class="hd" style="list-style:none">
    <b style="min-width:26px;color:${i<3?'var(--ac)':'var(--dim)'}">#${i+1}</b>
    ${lnAv(f.name, 30, f.avatar)}
    <b>${E(f.name)}</b><span class="chip ac">${f.count} คอมเมนต์</span>
    <span class="dim">${f.plats.join(' · ')} · ล่าสุด ${E(dmListTime(f.last||''))}</span>
    <span style="flex:1"></span>
    <button type="button" class="ghost" data-ibwho="${E(f.name)}" style="padding:3px 9px;font-size:11.5px">ดูเมนต์คนนี้</button>
  </summary><div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--bd)">${f.items.map(it=>`<div style="font-size:13px;margin-bottom:5px">${plogo(it.platform,13)} ${E(it.content)} <span class="dim">(${E((it.created_at||'').slice(0,10))})</span></div>`).join('')}</div></details>`).join('') || '<div class="card dim">ยังไม่มีข้อมูลแฟนคลับ</div>'}` : `

  ${ibLine(rows, authorCnt, quicks)}`}`;
};

W.inbox = function(){
  if (!APP.loaded.comments) loadComments(false);
  if ($('cm-reload')) $('cm-reload').onclick = async () => {
    const btn = $('cm-reload');
    const plats = IB_P ? [IB_P] : ['instagram', 'facebook', 'tiktok'];
    if (btn) btn.disabled = true;
    try {
      let okN = 0, addedN = 0, errs = [];
      for (const pl of plats) {
        toast(`กำลังดึงคอมเมนต์ ${pl.toUpperCase()}…`, 'ok');
        const r = pl === 'youtube'
          ? await api('/api/connectors/sync', {method:'POST', body:{platform:'youtube'}})
          : await api('/api/connectors/browser/comments', {method:'POST', body:{platform:pl}});
        if (r && r.ok) { okN++; addedN += Number(r.added || 0); }
        else errs.push(`${pl.toUpperCase()}: ${(r && r.error) || 'ไม่สำเร็จ'}`);
      }
      if (okN) toast(`ดึงคอมเมนต์เสร็จแล้ว (${okN}/${plats.length} ช่อง · ใหม่ ${addedN}) ✓`, 'ok');
      if (errs.length) toast(errs.slice(0, 2).join(' | '), 'warn');
      await loadComments(true);
    } finally {
      if (btn) btn.disabled = false;
    }
  };
  $('page').querySelectorAll('[data-ibdd]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    IB_DD = (IB_DD === b.dataset.ibdd) ? '' : b.dataset.ibdd;
    renderPage();
  });
  $('page').querySelectorAll('[data-ibf]').forEach(el => el.onclick = e => { e.stopPropagation(); IB_VIEW = 'list'; IB_F = el.dataset.ibf; prefs.ibF = IB_F; savePrefs(); IB_SEL = 0; IB_DD = ''; renderPage(); });
  $('page').querySelectorAll('[data-ibv]').forEach(el => el.onclick = e => { e.stopPropagation(); IB_VIEW = el.dataset.ibv; IB_DD = ''; renderPage(); });
  $('page').querySelectorAll('[data-ibp]').forEach(el => el.onclick = e => {
    e.stopPropagation();
    IB_P = el.dataset.ibp || ''; prefs.ibP = IB_P; savePrefs();
    IB_DD = ''; renderPage();
  });
  if ($('ib-tq')) $('ib-tq').onclick = e => { e.stopPropagation(); IB_VIEW = 'list'; IB_Q = !IB_Q; renderPage(); };
  if ($('ib-treq')) $('ib-treq').onclick = e => { e.stopPropagation(); IB_VIEW = 'list'; IB_REQ = !IB_REQ; renderPage(); };
  if ($('ib-tvip')) $('ib-tvip').onclick = e => { e.stopPropagation(); IB_VIEW = 'list'; IB_VIP = !IB_VIP; renderPage(); };
  if ($('ib-fclr')) $('ib-fclr').onclick = e => { e.stopPropagation(); IB_Q = false; IB_REQ = false; IB_VIP = false; IB_DD = ''; renderPage(); };
  $('page').querySelectorAll('[data-ibunread]').forEach(b => b.onclick = () => { IB_UNREAD_ONLY = !IB_UNREAD_ONLY; IB_SEL = 0; renderPage(); });
  $('page').querySelectorAll('[data-ibcatf]').forEach(el => el.onclick = e => { e.stopPropagation(); IB_CAT = el.dataset.ibcatf || ''; IB_SEL = 0; IB_DD = ''; renderPage(); });
  $('page').querySelectorAll('[data-ibhof]').forEach(el => el.onclick = e => { e.stopPropagation(); IB_HO = el.dataset.ibhof || ''; IB_SEL = 0; IB_DD = ''; renderPage(); });
  $('page').querySelectorAll('[data-ibsla]').forEach(el => el.onclick = e => { e.stopPropagation(); IB_DD = ''; saveInboxSla(+el.dataset.ibsla, 'inbox'); });
  $('page').querySelectorAll('[data-ibread]').forEach(b => b.onclick = () => { const [id, rd] = b.dataset.ibread.split(':'); ibMeta(+id, {is_read: rd === '1'}); });
  $('page').querySelectorAll('[data-ibquickws]').forEach(b => b.onclick = () => {
    const [id, ws] = b.dataset.ibquickws.split(':');
    ibMeta(+id, {work_status: ws}).then(ok => { if (ok) toast(ws === 'spam' ? 'ทำเครื่องหมายเป็นสแปมแล้ว (ไม่นับงานค้าง)' : 'ปิดเป็นไม่ต้องตอบแล้ว (ไม่นับงานค้าง)', 'ok'); });
  });
  $('page').querySelectorAll('[data-ibws]').forEach(sel => sel.onchange = () => ibMeta(+sel.dataset.ibws, {work_status: sel.value}));
  $('page').querySelectorAll('[data-ibcat]').forEach(sel => sel.onchange = () => ibMeta(+sel.dataset.ibcat, {lead_category: sel.value}));
  $('page').querySelectorAll('[data-ibasg]').forEach(sel => sel.onchange = () => ibMeta(+sel.dataset.ibasg, {assignee: sel.value}));
  $('page').querySelectorAll('[data-ibho]').forEach(sel => sel.onchange = () => {
    const [team, st] = (sel.value || ':').split(':');
    ibMeta(+sel.dataset.ibho, {handover_team: team || '', handover_status: team ? (st || 'pending') : ''});
  });
  fitChatPanel();
  if ($('ib-srch')) $('ib-srch').oninput = e => {
    IB_SEARCH = e.target.value; renderPage();
    const el = $('ib-srch'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  };
  $('page').querySelectorAll('[data-ibri]').forEach(el => el.onclick = () => {
    const lst = $('page').querySelector('.ln-list'), keepTop = lst ? lst.scrollTop : 0;
    IB_SEL = +el.dataset.ibri; IB_POP = ''; renderPage();
    const lst2 = $('page').querySelector('.ln-list'); if (lst2) lst2.scrollTop = keepTop;
  });
  const lm = $('ln-msgs'); if (lm) lm.scrollTop = lm.scrollHeight;
  $('page').querySelectorAll('[data-ibwho]').forEach(b => b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    IB_SEARCH = b.dataset.ibwho; IB_VIEW = 'list'; IB_F = 'all'; IB_POP = ''; renderPage();
  });
  $('page').querySelectorAll('[data-ibemo]').forEach(b => b.onclick = () => { IB_POP = (IB_POP === 'emoji' ? '' : 'emoji'); renderPage(); });
  $('page').querySelectorAll('[data-ibqkpop]').forEach(b => b.onclick = () => { IB_POP = (IB_POP === 'quick' ? '' : 'quick'); renderPage(); });
  $('page').querySelectorAll('[data-ibepick]').forEach(b => b.onclick = () => {
    const i = b.dataset.ibepick.indexOf(':');
    const id = +b.dataset.ibepick.slice(0, i), em = b.dataset.ibepick.slice(i + 1);
    const ta = $('ibta-' + id);
    if (ta) {
      const s = ta.selectionStart ?? ta.value.length, e = ta.selectionEnd ?? ta.value.length;
      ta.value = ta.value.slice(0, s) + em + ta.value.slice(e);
      IB_DRAFT[id] = ta.value;
      IB_POP = ''; renderPage();
      const ta2 = $('ibta-' + id);
      if (ta2) { ta2.focus(); try { ta2.setSelectionRange(s + em.length, s + em.length); } catch(err){} }
    }
  });
  const quicks = (APP.quickReplies && APP.quickReplies.length) ? APP.quickReplies : [
    {label:'ขอบคุณครับ', text:'ขอบคุณมากครับที่ติดตามชมกันตลอด!'},
    {label:'แจ้งรายละเอียด', text:'ส่งรายละเอียดเพิ่มเติมให้ทางแชทแล้วนะครับ ลองเช็กดูได้เลยครับ'},
    {label:'ติดต่องาน', text:'สนใจรายละเอียด/ติดต่องาน ทักแชทหน้าเพจหรือ LINE OA ได้เลยครับ'},
  ];
  const allQk = [...IB_FAQS, ...quicks];
  $('page').querySelectorAll('[data-ibq]').forEach(b => b.onclick = () => {
    const [id, qi] = b.dataset.ibq.split(':'), q = allQk[+qi], ta = $('ibta-' + id);
    if (ta && q) {
      ta.value = ta.value.trim() ? ta.value.trim() + ' ' + q.text : q.text;
      IB_DRAFT[+id] = ta.value;
      IB_POP = ''; renderPage();
      const ta2 = $('ibta-' + id); if (ta2) ta2.focus();
    }
  });
  const saveIbLocal = async (id, reply_text, verified=false, kb_ids='') => {
    const r = await api('/api/comments', {method:'POST', body:{id, reply_text, verified_by_human: verified, kb_ids}});
    if (r && r.ok) {
      delete IB_DRAFT[id];
      delete UI_AI_DRAFT['ib:' + id];
      delete UI_VERIFY_OK['ib:' + id];
      IB_KEEP.add(id);
      toast('บันทึกว่าตอบแล้วในแอปเรียบร้อย ✓', 'ok');
      await loadComments(true);
    } else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
  const doSendIb = async id => {
    const ta = $('ibta-' + id) || $('page').querySelector(`[data-ibta="${id}"]`) || $('page').querySelector('.ln-comp textarea');
    const reply_text = (ta && ta.value || '').trim();
    if (!reply_text) return toast('กรุณาพิมพ์คำตอบก่อนส่งครับ', 'warn');
    const c = (APP.comments || []).find(x => Number(x.id) === Number(id));
    const ibKey = 'ib:' + id;
    const sens = uiDetectSensitive(reply_text, UI_AI_DRAFT[ibKey], c);
    if (sens.needsVerify && !UI_VERIFY_OK[ibKey]) {
      uiRefreshVerifyGuard('ib', id, reply_text, c);
      const gd = $('ib-guard-' + id);
      if (gd) gd.scrollIntoView({block:'nearest', behavior:'smooth'});
      return toast('กรุณาติ๊กยืนยันว่าตรวจสอบราคา / เงื่อนไขการขาย / ข้อมูลเทคนิคแล้วก่อนส่งครับ', 'warn');
    }
    const wasVerified = sens.needsVerify && !!UI_VERIFY_OK[ibKey];
    const usedKbIds = (UI_AI_DRAFT[ibKey] && UI_AI_DRAFT[ibKey].used_kb_ids) || '';
    const pl = String((c && c.platform) || '').toLowerCase();
    const plName = {instagram:'Instagram', facebook:'Facebook', tiktok:'TikTok', youtube:'YouTube'}[pl] || pl.toUpperCase();
    const canReal = ['instagram', 'facebook', 'youtube', 'tiktok'].includes(pl) && /^https?:\/\//i.test((c && c.source_url) || '');
    if (canReal) {  // no confirm window: send straight away, like the chat does
      if (ta) ta.disabled = true;
      toast(`กำลังส่งคำตอบไปที่ ${plName}…`, 'ok');
      const r = await api('/api/connectors/browser/comment-reply', {method:'POST', body:{comment_id:id, text:reply_text}});
      if (ta) ta.disabled = false;
      if (r && r.ok) {
        if (wasVerified) api('/api/inbox/verify-log', {method:'POST', body:{kind:'comment', id, kb_ids: usedKbIds}}).catch(()=>{});
        delete IB_DRAFT[id];
        delete UI_AI_DRAFT[ibKey];
        delete UI_VERIFY_OK[ibKey];
        IB_KEEP.add(id);
        toast(r.message || `ส่งคำตอบไปที่ ${plName} เรียบร้อย ✓`, 'ok');
        await loadComments(true);
      } else toast((r && r.error) || 'ส่งคำตอบไม่สำเร็จ', 'warn');
      return;
    }
    {  // platforms the app cannot post to itself, or a comment with no post link: copy the reply, open the post, mark it answered
      await copyTextSafe(reply_text);
      if (c && c.source_url) window.open(c.source_url, '_blank', 'noopener');
      await saveIbLocal(id, reply_text, wasVerified, usedKbIds);
      toast(`คัดลอกคำตอบแล้ว วางใต้คอมเมนต์ใน ${plName} ที่เปิดให้ ✓`, 'ok');
      return;
    }
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <b style="font-size:15.5px;display:inline-flex;align-items:center;gap:7px">${plogo(pl, 18)} ยืนยันการตอบคอมเมนต์</b>
        <button type="button" class="ghost" id="ibs-cls" style="padding:4px 10px;font-size:12px">ปิด</button>
      </div>
      <div class="dim" style="margin-bottom:6px">ตอบกลับ: <b style="color:var(--tx)">${E((c && c.author) || '')}</b> · ช่องทาง <b>${E(plName)}</b></div>
      <div class="dim" style="font-size:12px;margin-bottom:8px;padding:6px 10px;border-left:3px solid var(--bd);background:var(--surf2);border-radius:6px">“${E(String((c && c.content) || '').slice(0, 140))}”</div>
      <div class="card" style="background:var(--surf3);padding:10px 12px;margin-bottom:14px;white-space:pre-wrap;font-size:13.5px">${E(reply_text)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
        <button type="button" class="ghost" id="ibs-cancel">ยกเลิก</button>
        <button type="button" class="ghost" id="ibs-local">${svg('save')} บันทึกในแอปอย่างเดียว</button>
        ${canReal
          ? `<button type="button" id="ibs-real">${svg('send')} ตอบจริงใต้คอมเมนต์ ${E(plName)}</button>`
          : `<button type="button" id="ibs-open">${svg('send')} คัดลอก + เปิดโพสต์ ${E(plName)} ↗</button>`}
      </div>`);
    if ($('ibs-cls')) $('ibs-cls').onclick = closeModal;
    if ($('ibs-cancel')) $('ibs-cancel').onclick = closeModal;
    if ($('ibs-local')) $('ibs-local').onclick = async () => { closeModal(); await saveIbLocal(id, reply_text); };
    if ($('ibs-open')) $('ibs-open').onclick = async () => {
      closeModal();
      await copyTextSafe(reply_text);
      if (c && c.source_url) window.open(c.source_url, '_blank', 'noopener');
      await saveIbLocal(id, reply_text);
      toast('คัดลอกคำตอบและเปิดโพสต์ต้นทางแล้ว ✓', 'ok');
    };
    if ($('ibs-real')) $('ibs-real').onclick = async () => {
      const btn = $('ibs-real');
      btn.disabled = true; btn.textContent = 'กำลังส่งคำตอบ…';
      toast(`กำลังส่งคำตอบไปที่ ${plName}…`, 'ok');
      const r = await api('/api/connectors/browser/comment-reply', {method:'POST', body:{comment_id:id, text:reply_text}});
      if (r && r.ok) {
        closeModal();
        delete IB_DRAFT[id];
        toast(r.message || `ส่งคำตอบไปที่ ${plName} เรียบร้อย ✓`, 'ok');
        await loadComments(true);
      } else {
        btn.disabled = false; btn.innerHTML = `${svg('send')} ตอบจริงใต้คอมเมนต์ ${E(plName)}`;
        toast((r && r.error) || 'ส่งคำตอบไม่สำเร็จ', 'warn');
      }
    };
  };
  $('page').querySelectorAll('[data-ibsend]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); doSendIb(+b.dataset.ibsend); });
  $('page').querySelectorAll('[data-kbopen]').forEach(b => b.onclick = () => openKbModal());
  $('page').querySelectorAll('[data-ibaidraft]').forEach(b => b.onclick = () => {
    const id = +b.dataset.ibaidraft;
    const c = (APP.comments || []).find(x => Number(x.id) === id);
    triggerAiDraft('ib', id, c);
  });
  $('page').querySelectorAll('[data-aicls]').forEach(b => b.onclick = () => {
    const st = UI_AI_DRAFT[b.dataset.aicls];
    if (st) st.closed = true;
    renderPage();
  });
  $('page').querySelectorAll('[data-aiuse]').forEach(b => b.onclick = () => {
    const key = b.dataset.aiuse;
    const [pfx, sid] = key.split(':'), id = +sid;
    const st = UI_AI_DRAFT[key];
    if (pfx === 'ib' && st && st.draft) {
      IB_DRAFT[id] = st.draft;
      st.used = true;
      st.closed = true;
      UI_VERIFY_OK[key] = false;
      renderPage();
      const ta2 = $('ibta-' + id); if (ta2) ta2.focus();
    }
  });
  $('page').querySelectorAll('[data-uiverify]').forEach(cb => cb.onchange = () => {
    const key = cb.dataset.uiverify;
    const [pfx, sid] = key.split(':'), id = +sid;
    UI_VERIFY_OK[key] = !!cb.checked;
    if (pfx === 'ib') {
      const c = (APP.comments || []).find(x => Number(x.id) === id);
      uiRefreshVerifyGuard('ib', id, IB_DRAFT[id] || '', c);
    }
  });
  $('page').querySelectorAll('[data-ibta]').forEach(ta => {
    ta.oninput = () => {
      const id = +ta.dataset.ibta;
      IB_DRAFT[id] = ta.value;
      UI_VERIFY_OK['ib:' + id] = false;
      const c = (APP.comments || []).find(x => Number(x.id) === id);
      uiRefreshVerifyGuard('ib', id, ta.value, c);
    };
    ta.onkeydown = e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); doSendIb(+ta.dataset.ibta); }
    };
  });
  $('page').querySelectorAll('[data-ibidea]').forEach(b => b.onclick = async e => {
    e.stopPropagation();
    const c = APP.comments.find(x => x.id === +b.dataset.ibidea); if (!c) return;
    const r = await api('/api/ideas', {method:'POST', body:{title:`[ไอเดียจากคอมเมนต์] ${String(c.content||'').slice(0,75)}`, platform:c.platform||'facebook'}});
    if (r && r.ok) toast('เก็บเข้าสมุดจดไอเดียแล้ว ✓ (กด Alt+N เพื่อดู)', 'ok');
  });
  $('page').querySelectorAll('[data-ibconv]').forEach(b => b.onclick = async e => {
    e.stopPropagation();
    const r = await api('/api/comments/convert-lead', {method:'POST', body:{comment_id:+b.dataset.ibconv}});
    if (r && r.ok) { toast(r.message || 'ส่งเข้าแชท & ติดต่องานเรียบร้อย ✓', 'ok'); loadComments(true); loadLeads(true); }
    else toast((r && r.error) || 'แปลงไม่สำเร็จ', 'warn');
  });
};

// ---------- 10. REPORTS & EXPORTS (Monthly Report N2NSP CI #F19026 + Live Exports) ----------
let MR_MONTH = new Date().toISOString().slice(0, 7);
let MR_DATA = null;
let MR_LOADED_MO = '';

async function loadMonthlyRep(force=false){
  if (!force && MR_DATA && MR_LOADED_MO === MR_MONTH) return;
  const r = await api('/api/reports/monthly?view=executive&month=' + encodeURIComponent(MR_MONTH));
  if (r && r.ok) { MR_DATA = r; MR_LOADED_MO = MR_MONTH; renderPage(); }
}

R.reports = function(){
  const s9 = (MR_DATA && MR_DATA.sections && MR_DATA.sections['9_next_month_action_plan']) || {};
  const plan = Array.isArray(s9.action_plan) && s9.action_plan.length ? s9.action_plan : [
    {task:'ผลิตคลิป Demo เทียบสแกนเนอร์ + OCR ไทย 4 ชิ้น พร้อมลิงก์ UTM', brand_channel:'Avision / ABBYY · FB+YT', owner:'ทีม MarCom', deadline:'สัปดาห์ที่ 1–2', kpi:'Qualified Lead ≥ 25 ราย'},
    {task:'ปรับหน้าสินค้าใส่ตารางสเปก + Schema FAQPage รองรับ AEO', brand_channel:'6 แบรนด์ N2NSP · Website', owner:'MarCom + IT', deadline:'ภายในวันที่ 15', kpi:'Impressions +25% · 7 Events ✓'},
  ];
  const nm = s9.note_meta || {};
  return pageHead('รายงานรายเดือน (Monthly Report) & ส่งออกข้อมูล', 'รายงานอัตโนมัติครบ 9 หมวด ด้วย CI ของ N2NSP สีส้ม #F19026 · ขาว · เทา สลับ Executive / Detailed Report จากข้อมูลชุดเดียวกัน') + `
  <div class="card" id="mr-hub-card" style="margin-bottom:14px;border-color:rgba(241,144,38,.55)">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
      <div>
        <h3 style="margin:0;color:#fdba74">📊 Monthly Marketing Report — CI N2NSP (#F19026 · ขาว · เทา)</h3>
        <div class="dim" style="font-size:12px;margin-top:2px">ดึงข้อมูลจริงครบ 9 หมวดจากข้อ 1–6 อัตโนมัติ (Executive Summary → KPI → Channel → Website/SEO/AEO → Content → Audience → AI Insights → Forecast &amp; Risks → Action Plan)</div>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center">
        <label class="dim" style="font-size:12px">เลือกรอบเดือน:</label>
        <input type="month" id="mr-month" value="${E(MR_MONTH)}" style="width:auto;height:34px;padding:3px 9px;font-size:12.5px">
        <a class="exp-btn" id="mr-open-exec" href="/report?view=executive&month=${encodeURIComponent(MR_MONTH)}" style="text-decoration:none;background:#F19026;color:#fff;border-color:#F19026">👔 เปิด Executive Report (ผู้บริหาร) →</a>
        <a class="exp-btn" id="mr-open-det" href="/report?view=detailed&month=${encodeURIComponent(MR_MONTH)}" style="text-decoration:none;background:var(--surf3);color:var(--tx);border-color:rgba(241,144,38,.55)">🛠 เปิด Detailed Report (ทีม MarCom) →</a>
      </div>
    </div>

    <div class="card" style="background:var(--surf2);padding:12px 14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <b style="font-size:13.5px">📝 Review &amp; Next Steps สำหรับรอบรายงาน ${E(MR_MONTH)}</b>
        <span class="chip ${nm.saved?'ok':'warn'}">${nm.saved ? `บันทึกแล้วโดย ${E(nm.updated_by)} (${E(nm.updated_at)})` : 'ใช้ข้อความเริ่มต้น · แก้ไขและบันทึกได้'}</span>
      </div>
      <div class="grid g3" style="gap:9px;margin-bottom:10px">
        <div>
          <label class="dim" style="font-size:11.5px;display:block;margin-bottom:3px">เหตุผลของงานที่ไม่บรรลุเป้าหมาย (Missed KPI Review)</label>
          <textarea id="mr-missed" rows="3" style="font-size:12px">${E(s9.missed_kpi_reasons || '')}</textarea>
        </div>
        <div>
          <label class="dim" style="font-size:11.5px;display:block;margin-bottom:3px">ข้อเสนอที่ต้องตัดสินใจ (Management Decisions)</label>
          <textarea id="mr-decs" rows="3" style="font-size:12px">${E(s9.decisions_needed || '')}</textarea>
        </div>
        <div>
          <label class="dim" style="font-size:11.5px;display:block;margin-bottom:3px">ข้อมูล / ทรัพยากรที่ต้องการจากฝ่ายอื่น</label>
          <textarea id="mr-reqs" rows="3" style="font-size:12px">${E(s9.cross_team_requests || '')}</textarea>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <b style="font-size:12.5px">แผนงานเดือนถัดไป (Next Month Action Plan — ระบุผู้รับผิดชอบ, กำหนดเวลา และ KPI)</b>
        <button type="button" class="ghost" id="mr-add-row" style="padding:3px 9px;font-size:11.5px">+ เพิ่มแถวแผนงาน</button>
      </div>
      <div id="mr-plan-rows" style="display:grid;gap:6px;margin-bottom:10px">
        ${plan.map((a, idx) => `<div class="mr-arow" style="display:grid;grid-template-columns:2fr 1.1fr .9fr .9fr 1.2fr auto;gap:6px;align-items:center">
          <input class="mr-t" value="${E(a.task||'')}" placeholder="แผนงานเดือนถัดไป" style="font-size:12px;padding:5px 8px">
          <input class="mr-b" value="${E(a.brand_channel||'')}" placeholder="แบรนด์/ช่องทาง" style="font-size:12px;padding:5px 8px">
          <input class="mr-o" value="${E(a.owner||'')}" placeholder="ผู้รับผิดชอบ" style="font-size:12px;padding:5px 8px">
          <input class="mr-d" value="${E(a.deadline||'')}" placeholder="กำหนดเวลา" style="font-size:12px;padding:5px 8px">
          <input class="mr-k" value="${E(a.kpi||'')}" placeholder="KPI เป้าหมาย" style="font-size:12px;padding:5px 8px">
          <button type="button" class="ghost" data-mrdel="${idx}" style="padding:4px 8px;font-size:11px;color:var(--bad)">×</button>
        </div>`).join('')}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px">
        <button type="button" id="mr-save-notes" style="background:#F19026;color:#fff;border:0;font-weight:800;padding:7px 15px">${svg('save')} บันทึก Review &amp; แผนเดือนถัดไปลงรายงาน</button>
      </div>
    </div>
  </div>

  <div class="grid g2" style="margin-bottom:14px">
    <div class="card">
      <h3>${expIcon('xl')} Excel 6 ชีต (.xlsx จริงจากเซิร์ฟเวอร์)</h3>
      <p class="dim">ไฟล์ Excel แท้ 6 แท็บ (ภาพรวม, รายวัน, เว็บเพจ/GA4, โพสต์, คอมเมนต์, ลีด CRM) รองรับภาษาไทย 100%</p>
      <a class="exp-btn xl" href="/api/export/excel?${rangeQuery()}" style="text-decoration:none;display:inline-flex">${expIcon('xl')} ดาวน์โหลด Excel (.xlsx)</a>
    </div>
    <div class="card">
      <h3>${expIcon('gs')} ซิงก์ตรงขึ้น Google Sheets (6 แท็บ)</h3>
      <p class="dim">อัปเดตข้อมูลล่าสุดขึ้น Google Spreadsheet ของบริษัทอัตโนมัติ (ตั้งค่า Sheet ID &amp; Service Account ได้ที่หน้าตั้งค่า)</p>
      <button type="button" class="exp-btn gs" id="rep-gs-live">${expIcon('gs')} ซิงก์ขึ้น Google Sheets ทันที</button>
    </div>
    <div class="card" style="grid-column:1/-1">
      <h3>${svg('bell')} ส่ง Weekly Digest เข้ามือถือ &amp; Export CRM CSV</h3>
      <p class="dim">ยิงรายงานสรุปรายสัปดาห์เข้า Discord / Telegram / LINE ที่ตั้งค่าไว้ หรือโหลดรายชื่อลูกค้า CRM เป็น CSV</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" id="rep-digest">${svg('send')} ส่ง Weekly Digest ทันที</button>
        <a class="exp-btn csv" href="/api/leads/export.csv" style="text-decoration:none">${expIcon('csv')} โหลด CRM CSV</a>
      </div>
    </div>
  </div>`;
};
W.reports = function(){
  if (!MR_DATA || MR_LOADED_MO !== MR_MONTH) loadMonthlyRep(false);
  if ($('mr-month')) $('mr-month').onchange = e => {
    MR_MONTH = e.target.value || todayIso().slice(0, 7);
    MR_LOADED_MO = '';
    loadMonthlyRep(true);
  };
  const collectPlan = () => [...document.querySelectorAll('#mr-plan-rows .mr-arow')].map(row => ({
    task: (row.querySelector('.mr-t').value || '').trim(),
    brand_channel: (row.querySelector('.mr-b').value || '').trim(),
    owner: (row.querySelector('.mr-o').value || '').trim(),
    deadline: (row.querySelector('.mr-d').value || '').trim(),
    kpi: (row.querySelector('.mr-k').value || '').trim(),
  })).filter(x => x.task);
  if ($('mr-add-row')) $('mr-add-row').onclick = () => {
    const host = $('mr-plan-rows'); if (!host) return;
    const div = document.createElement('div');
    div.className = 'mr-arow';
    div.style.cssText = 'display:grid;grid-template-columns:2fr 1.1fr .9fr .9fr 1.2fr auto;gap:6px;align-items:center';
    div.innerHTML = `<input class="mr-t" placeholder="แผนงานเดือนถัดไป" style="font-size:12px;padding:5px 8px">
      <input class="mr-b" placeholder="แบรนด์/ช่องทาง" style="font-size:12px;padding:5px 8px">
      <input class="mr-o" placeholder="ผู้รับผิดชอบ" style="font-size:12px;padding:5px 8px">
      <input class="mr-d" placeholder="กำหนดเวลา" style="font-size:12px;padding:5px 8px">
      <input class="mr-k" placeholder="KPI เป้าหมาย" style="font-size:12px;padding:5px 8px">
      <button type="button" class="ghost" style="padding:4px 8px;font-size:11px;color:var(--bad)" onclick="this.parentElement.remove()">×</button>`;
    host.appendChild(div);
  };
  $('page').querySelectorAll('[data-mrdel]').forEach(b => b.onclick = () => b.parentElement && b.parentElement.remove());
  if ($('mr-save-notes')) $('mr-save-notes').onclick = async () => {
    const r = await api('/api/reports/notes', {method:'POST', body:{
      period_label: MR_MONTH,
      missed_kpi_reasons: ($('mr-missed') && $('mr-missed').value) || '',
      decisions_needed: ($('mr-decs') && $('mr-decs').value) || '',
      cross_team_requests: ($('mr-reqs') && $('mr-reqs').value) || '',
      action_plan: collectPlan(),
    }});
    if (r && r.ok) { toast(`บันทึก Review & แผนเดือนถัดไป (${MR_MONTH}) เรียบร้อย ✓`, 'ok'); loadMonthlyRep(true); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
  if ($('rep-gs-live')) $('rep-gs-live').onclick = syncGSheetsNow;
  if ($('rep-digest')) $('rep-digest').onclick = async () => {
    const r = await api('/api/alerts/digest', {method:'POST'});
    toast((r && (r.message || r.error)) || 'ดำเนินการแล้ว', r && r.ok ? 'ok' : 'warn');
  };
};

// ---------- 11. FEEDBACK INBOX (Live) ----------
R.feedback = function(){
  const s = APP.fbSummary || {};
  return pageHead('ฟีดแบคลูกค้า (Feedback Inbox)', 'รับฟีดแบคจากหน้าเว็บ /site หรือแบบฟอร์มลูกค้า พร้อมเปลี่ยนสถานะและซิงก์คลาวด์',
    `<button type="button" class="ghost" id="fb-sync">${svg('refresh')} ซิงก์คลาวด์</button>`) + `
  <div class="grid g4" style="margin-bottom:14px">
    <div class="card kpi"><div class="dim">ฟีดแบคทั้งหมด</div><div class="v">${fmt(s.total)}</div></div>
    <div class="card kpi"><div class="dim">รายการใหม่</div><div class="v">${fmt(s.new)}</div></div>
    <div class="card kpi"><div class="dim">กำลังตรวจสอบ</div><div class="v">${fmt(s.reviewing)}</div></div>
    <div class="card kpi"><div class="dim">คะแนนเฉลี่ย</div><div class="v">${s.avg_rating||0} / 5</div></div>
  </div>
  <div class="tabs">
    ${[['','ทั้งหมด'],['new','ใหม่'],['reviewing','กำลังดู'],['done','เสร็จแล้ว']].map(([k,l])=>`<button type="button" class="tab-btn ${APP.fbStatus===k?'on':''}" data-fbst="${k}">${l}</button>`).join('')}
  </div>
  <div class="card">
    ${APP.feedbacks.map(f => `<div class="row" style="align-items:flex-start;flex-wrap:wrap;gap:10px">
      <div class="t" style="min-width:240px">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <b>${E(f.sender_name)}</b><span class="chip ac">${E(f.category)}</span><span class="chip ok">⭐ ${f.rating}/5</span><span class="dim">${E(f.created_at)}</span>
        </div>
        <div style="margin:5px 0">${E(f.message)}</div>
      </div>
      <div style="display:flex;gap:6px;align-items:center">
        <select data-fbu="${f.id}" style="width:auto;padding:4px 8px;font-size:12px">
          <option value="new" ${f.status==='new'?'selected':''}>ใหม่</option>
          <option value="reviewing" ${f.status==='reviewing'?'selected':''}>กำลังตรวจสอบ</option>
          <option value="done" ${f.status==='done'?'selected':''}>เสร็จแล้ว ✓</option>
        </select>
        <button type="button" class="ghost" data-fbdel="${f.id}" style="padding:4px 8px;font-size:12px">${svg('trash')}</button>
      </div>
    </div>`).join('') || '<div class="dim" style="padding:18px;text-align:center">ยังไม่มีรายการฟีดแบค</div>'}
  </div>`;
};
W.feedback = function(){
  if (!APP.loaded.fb) loadFeedback(false);
  $('page').querySelectorAll('[data-fbst]').forEach(b => b.onclick = () => { APP.fbStatus = b.dataset.fbst; loadFeedback(true); });
  if ($('fb-sync')) $('fb-sync').onclick = async () => {
    const r = await api('/api/feedback/sync', {method:'POST'});
    toast((r && (r.message || r.error)) || 'ซิงก์ฟีดแบคแล้ว', r && r.ok ? 'ok' : 'warn');
    loadFeedback(true);
  };
  $('page').querySelectorAll('[data-fbu]').forEach(sel => sel.onchange = async () => {
    const r = await api('/api/feedback', {method:'POST', body:{action:'update', id:+sel.dataset.fbu, status:sel.value}});
    if (r && r.ok) { toast('อัปเดตสถานะฟีดแบคแล้ว ✓', 'ok'); loadFeedback(true); }
  });
  $('page').querySelectorAll('[data-fbdel]').forEach(b => b.onclick = async () => {
    const r = await api('/api/feedback', {method:'POST', body:{action:'delete', id:+b.dataset.fbdel}});
    if (r && r.ok) { toast('ลบรายการฟีดแบคแล้ว', 'ok'); loadFeedback(true); }
  });
};

// ---------- 12. PRODUCTION SETTINGS (5 Tabs: Connectors, Brand/License/Auth, Users/Workspaces, Alerts, NAS Backups/Doctor) ----------
R.settings = function(){
  const ws = APP.ws || {};
  const cs = ws.api_config_status || {};
  const st = APP.adminSettings || {};
  const lic = APP.license || {};
  const hl = APP.health || {};
  const doc = APP.doctor || {};
  const origin = (location.origin && location.origin !== 'null') ? location.origin : 'http://127.0.0.1:8090';
  const wsId = ws.id || 1;
  const isExec = hasPerm('branding');
  const badgeCfg = k => (cs[k] && cs[k].configured) ? `<span class="chip ok">ตั้งค่าแล้ว (${E(cs[k].preview||'')})</span>` : '<span class="chip warn">ยังไม่ใส่คีย์</span>';

  const HUB = [
    ['connectors','link','เชื่อมต่อ API & Live Mode','คีย์ YouTube/Google/Facebook, นำเข้า CSV, Sheets, Sync'],
    ['brand','shield','แบรนด์, ลิขสิทธิ์ & ความปลอดภัย','ชื่อแบรนด์, Login Gate, รหัสผ่าน Admin'],
    ['team','users','ทีมงาน (RBAC) & บริษัท','สิทธิ์ผู้ใช้งาน, ข้อมูลบริษัท'],
    ['alerts','bell','แจ้งเตือนหน้าจอคอม & มือถือ','เด้งมุมจอ Windows / Mac (ฟรี 0 ขั้นตอน) · Discord · Telegram · LINE'],
    ['look','palette','หน้าตาแอป','ธีมทั้ง 23 แบบ, สีกำหนดเอง, ฟอนต์, ขนาด, การเคลื่อนไหว'],
    ['nas','wrench','สำรองข้อมูล NAS & พื้นที่เก็บข้อมูล','พื้นที่ DB / Media, นโยบายเก็บข้อมูล, สำรอง/กู้คืน SQLite, Doctor'],
  ];
  const sub = prefs.setSub || 'hub';
  const isHub = !HUB.some(h => h[0] === sub);
  const curHub = HUB.find(h => h[0] === sub);
  const topRight = isHub
    ? `<input id="set-filter" placeholder="กรองหัวข้อตั้งค่า…" style="min-width:220px">`
    : '';
  const hubCards = `<style>.set-card .ic,.set-card svg{width:44px;height:44px;stroke-width:1.6}.set-card:hover{border-color:var(--ac)}</style><div class="grid g3" id="set-hub" style="gap:14px">${HUB.map(h => `
    <div role="button" tabindex="0" class="card set-card" data-ssub="${h[0]}" data-kw="${E((h[2]+' '+h[3]).toLowerCase())}" style="text-align:center;cursor:pointer;padding:26px 14px;display:flex;flex-direction:column;align-items:center;gap:8px">
      <span style="width:44px;height:44px;color:var(--ac)">${svg(h[1])}</span>
      <b style="font-size:15px">${h[2]}</b><span class="dim" style="font-size:12.5px">${h[3]}</span>
    </div>`).join('')}</div>`;

  return pageHead(isHub ? 'ตั้งค่า & ระบบ' : curHub[2], isHub ? 'เลือกหัวข้อที่ต้องการตั้งค่า' : curHub[3], topRight) + `
  ${isHub ? hubCards : ''}

  ${isHub ? '' : prefs.setSub === 'connectors' ? `
  <div class="card" style="position:sticky;top:10px;z-index:40;margin-bottom:14px;padding:11px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;backdrop-filter:blur(10px);box-shadow:0 8px 24px rgba(0,0,0,.18);border-color:var(--ac-bd)">
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0">
      <span class="chip ${Number(ws.demo_mode)===1?'warn':'ok'}">${Number(ws.demo_mode)===1?'Demo Mode':'● Live Mode'}</span>
      <span class="dim" style="font-size:12px">แก้ช่องด้านล่างแล้วกด “บันทึก” ก่อนทดสอบ/ซิงก์ · ซิงก์ทุกช่องรวม API + เบราว์เซอร์ที่ล็อกอินไว้</span>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <button type="button" id="c-save-all">${svg('save')} บันทึกการเชื่อมต่อทั้งหมด</button>
      <button type="button" class="ghost" id="c-sync-all">${svg('refresh')} ซิงก์ทุกช่องทางทันที</button>
    </div>
  </div>
  ${syncResultsHtml()}
  <div class="card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <div><b>แนวทางที่ 1: ดึงข้อมูลอัตโนมัติทุกแพลตฟอร์ม (ตั้งความถี่แยกแต่ละช่องได้)</b>
        <div class="dim" style="font-size:12px">YouTube ใช้ API ทางการ · TikTok / Facebook / Instagram / LINE OA ดึงผ่านเบราว์เซอร์ที่ล็อกอินไว้ (แยกคุกกี้เฉพาะบริษัท #${wsId})</div>
      </div>
      <span class="chip ${(APP.browserStatus && APP.browserStatus.playwright_ready)?'ok':'warn'}">${(APP.browserStatus && APP.browserStatus.playwright_ready)?'Playwright พร้อมใช้งาน ✓':'ยังไม่พบ Playwright'}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">
      ${(() => {
        const sf = ws.sync_freq || {};
        const freqOpts = (val) => [['1h','ทุก 1 ชม.'],['3h','ทุก 3 ชม. (แนะนำ)'],['6h','ทุก 6 ชม.'],['daily','ทุกวัน (08:00)'],['manual','ปิด (ซิงก์เอง)']].map(([v,l]) => `<option value="${v}" ${val===v?'selected':''}>${l}</option>`).join('');
        const ytReady = !!(ws.yt_channel_id && cs.yt_api_key && cs.yt_api_key.configured);
        const ytCard = `<div class="card" style="padding:10px 12px;background:var(--surf3);display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700">${plogo('youtube',16)} YouTube</span>
            <span class="chip ${ytReady?'ok':''}" style="font-size:10.5px">${ytReady?'เชื่อม API แล้ว':'ยังไม่เชื่อม'}</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            <button type="button" data-plsync="youtube" style="padding:3px 9px;font-size:11.5px">ดึงข้อมูล + YPP</button>
            <button type="button" class="ghost" data-ctest="youtube" style="padding:3px 8px;font-size:11.5px">ทดสอบ</button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:6px;border-top:1px solid var(--bd)">
            <span class="dim" style="font-size:11.5px;white-space:nowrap">ซิงก์อัตโนมัติ:</span>
            <select data-plfreq="youtube" style="width:auto;font-size:11.5px;padding:3px 7px;border-radius:8px">${freqOpts(sf.youtube||'1h')}</select>
          </div>
        </div>`;
        const brCards = [['tiktok','TikTok'],['facebook','Facebook'],['instagram','Instagram'],['line','LINE OA']].map(([k,lb]) => {
          const ps = (APP.browserStatus && APP.browserStatus.platforms && APP.browserStatus.platforms[k]) || {};
          return `<div class="card" style="padding:10px 12px;background:var(--surf3);display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700">${plogo(k,16)} ${lb}</span>
              <span class="chip ${ps.expired?'warn':ps.logged_in?'ok':''}" style="font-size:10.5px"${ps.expired?' title="ถ้าล็อกอินใหม่แล้ว ป้ายจะหายหลังดึงข้อมูลสำเร็จรอบถัดไป"':''}>${ps.expired?'หลุด · ล็อกอินใหม่':ps.logged_in?'ล็อกอินแล้ว':'ยังไม่ล็อกอิน'}</span>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <button type="button" class="ghost" data-brlogin="${k}" style="padding:3px 8px;font-size:11.5px">ล็อกอิน Chrome</button>
              ${k!=='line'?`<button type="button" data-brsync="${k}" style="padding:3px 8px;font-size:11.5px">ดึงข้อมูล</button>`:''}
              ${(k==='tiktok'||k==='facebook'||k==='instagram')?`<button type="button" class="ghost" data-brcm="${k}" style="padding:3px 8px;font-size:11.5px">ดึงคอมเมนต์</button>`:''}
              <button type="button" class="ghost" data-brdm="${k}" style="padding:3px 8px;font-size:11.5px">ดึงแชท</button>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:auto;padding-top:6px;border-top:1px solid var(--bd)">
              <span class="dim" style="font-size:11.5px;white-space:nowrap">ซิงก์อัตโนมัติ:</span>
              <select data-plfreq="${k}" style="width:auto;font-size:11.5px;padding:3px 7px;border-radius:8px">${freqOpts(sf[k]||'3h')}</select>
            </div>
          </div>`;
        }).join('');
        return ytCard + brCards;
      })()}
    </div>
  </div>
  ${Number(ws.demo_mode)===1 ? `<div class="card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div>
        <b>สถานะข้อมูลของบริษัท: ${E(ws.name||'-')}</b>
        <div class="dim">กำลังแสดงข้อมูลตัวอย่าง (Demo Seed) — เมื่อพร้อมใช้งานจริง กดปุ่มขวาเพื่อล้างข้อมูลตัวอย่าง (ระบบสำรอง .db ก่อนล้างอัตโนมัติ)</div>
      </div>
      ${hasPerm('nas_admin') ? `<button type="button" id="set-clear-demo" style="background:var(--bad);color:#fff">${svg('trash')} ล้างข้อมูลตัวอย่าง → เริ่มใช้งานจริง</button>` : ''}
    </div>
  </div>` : ''}
  ${wizardCard()}
  <div class="grid g2" style="margin-bottom:14px">
    <div class="card">
      <h3>${plogo('ga4',18)}${plogo('sheets',18)} Google Analytics 4, Search Console &amp; Google Sheets</h3>
      <div style="display:grid;gap:9px">
        <div><label class="dim">เว็บไซต์หลัก (Website URL)</label><input id="c-web" value="${E(ws.website_url||'')}"></div>
        <div><label class="dim">GA4 Property ID</label><input id="c-ga4" value="${E(ws.ga4_property_id||'')}" placeholder="properties/123456789"></div>
        <div><label class="dim">Search Console Site URL</label><input id="c-gsc" value="${E(ws.gsc_site_url||'')}" placeholder="https://example.com/"></div>
        <div><label class="dim">Google Spreadsheet ID (ส่งออก 6 ชีต)</label><input id="c-gsheet" value="${E(ws.gsheet_id||'')}" placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs..."></div>
        <div>
          <div style="display:flex;justify-content:space-between;margin-bottom:4px"><label class="dim">Google Service Account JSON (เว้นว่าง = ใช้ของเดิม)</label>${badgeCfg('google_service_account_json')}</div>
          <textarea id="c-gsa" rows="3" placeholder='{"type":"service_account",...}'></textarea>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="ghost" data-ctest="ga4">ทดสอบ GA4</button>
          <button type="button" class="ghost" data-ctest="gsc">ทดสอบ GSC</button>
          <button type="button" class="ghost" data-ctest="gsheets">ทดสอบ Sheets</button>
        </div>
      </div>
    </div>
    <div class="card">
      <h3>${plogo('fb',18)}${plogo('yt',18)} Facebook Page, YouTube &amp; LINE OA</h3>
      <div style="display:grid;gap:9px">
        <div class="grid g2" style="gap:8px">
          <div><label class="dim">Facebook Page ID</label><input id="c-fbid" value="${E(ws.fb_page_id||'')}"></div>
          <div><label class="dim">ชื่อเพจ Facebook</label><input id="c-fbname" value="${E(ws.fb_page_name||'')}"></div>
        </div>
        <div><div style="display:flex;justify-content:space-between;margin-bottom:4px"><label class="dim">Facebook Page Access Token</label>${badgeCfg('fb_page_token')}</div><input type="password" id="c-fbtok" placeholder="EAAG... (เว้นว่าง = ใช้ของเดิม)"></div>
        <div class="grid g2" style="gap:8px">
          <div><label class="dim">YouTube Channel ID</label><input id="c-ytid" value="${E(ws.yt_channel_id||'')}"></div>
          <div><label class="dim">ชื่อช่อง YouTube</label><input id="c-ytname" value="${E(ws.yt_channel_name||'')}"></div>
        </div>
        <div><div style="display:flex;justify-content:space-between;margin-bottom:4px"><label class="dim">YouTube Data API v3 Key</label>${badgeCfg('yt_api_key')}</div><input type="password" id="c-ytkey" placeholder="AIza... (เว้นว่าง = ใช้ของเดิม)"></div>
        <div><div style="display:flex;justify-content:space-between;margin-bottom:4px"><label class="dim">LINE OA Channel Secret (Webhook)</label>${badgeCfg('line_channel_secret')}</div><input type="password" id="c-linesec" placeholder="เว้นว่าง = ใช้ของเดิม"></div>
        <div><div style="display:flex;justify-content:space-between;margin-bottom:4px"><label class="dim">LINE OA Channel Access Token (ส่งแชท API ไม่เปิด Chrome)</label>${badgeCfg('line_channel_access_token')}</div><input type="password" id="c-linetok" placeholder="เว้นว่าง = ใช้ของเดิม"></div>
        <div><div style="display:flex;justify-content:space-between;margin-bottom:4px"><label class="dim">Meta App Secret (Webhook Facebook)</label>${badgeCfg('fb_app_secret')}</div><input type="password" id="c-fbsec" placeholder="เว้นว่าง = ใช้ของเดิม"></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="ghost" data-ctest="facebook">ทดสอบ FB</button>
          <button type="button" class="ghost" data-ctest="youtube">ทดสอบ YT</button>
          <button type="button" class="ghost" data-ctest="line">ทดสอบ LINE</button>
        </div>
      </div>
    </div>
  </div>
  ${sheetsCard()}
  ${tunnelCard()}
  ${relayCard()}
  <div class="card" style="margin-bottom:14px">${importCardInner()}</div>

  <div class="card" style="margin-bottom:14px">
    <h3>${plogo('yt',18)}${plogo('ig',18)}${plogo('tt',18)} แนวทางที่ 2: YouTube OAuth (YPP) · Instagram API</h3>
    <div style="display:grid;gap:8px">
      <div>
        <div style="display:flex;justify-content:space-between;margin-bottom:3px"><label class="dim">YouTube OAuth client_secret.json (สำหรับดึง YPP 90/365 วัน)</label>${badgeCfg('yt_oauth_token_json')}</div>
        <textarea id="c-ytoauth" rows="2" placeholder='วางเนื้อหาไฟล์ client_secret.json จาก Google Cloud (Desktop App)'></textarea>
        <div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap">
          <button type="button" class="ghost" id="c-yt-login" style="padding:4px 10px;font-size:12px">ล็อกอิน &amp; ดึง YPP (OAuth)</button>
          <button type="button" class="ghost" id="c-yt-pull" style="padding:4px 10px;font-size:12px">ดึง YPP ล่าสุด</button>
        </div>
      </div>
      <div class="grid g2" style="gap:7px">
        <div><label class="dim">Instagram Account ID (เว้นว่าง = me)</label><input id="c-igid" value="${E((cs.ig_account_id && cs.ig_account_id.preview) || '')}" placeholder="178414..."></div>
        <div><div style="display:flex;justify-content:space-between"><label class="dim">IG Access Token</label>${badgeCfg('ig_access_token')}</div><input type="password" id="c-igtok" placeholder="IGAA..."></div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="ghost" id="c-ig-sync" style="padding:4px 10px;font-size:12px">${plogo('ig',14)} ซิงก์ Instagram API</button>
      </div>
      <div style="border-top:1px solid var(--bd);padding-top:8px;display:grid;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <label class="dim"><b>TikTok Content Posting API</b> (ลงคลิปตรงไม่เปิด Chrome)</label>
          ${cs.tiktok_refresh_token && cs.tiktok_refresh_token.configured ? '<span class="chip ok">OAuth ต่ออายุอัตโนมัติ ✓</span>' : badgeCfg('tiktok_access_token')}
        </div>
        <div class="grid g2" style="gap:7px">
          <div><div style="display:flex;justify-content:space-between"><label class="dim">TikTok Client Key</label>${badgeCfg('tiktok_client_key')}</div><input id="c-ttkey" value="${E((cs.tiktok_client_key && cs.tiktok_client_key.preview) || '')}" placeholder="sbaw... หรือ aw..."></div>
          <div><div style="display:flex;justify-content:space-between"><label class="dim">TikTok Client Secret</label>${badgeCfg('tiktok_client_secret')}</div><input type="password" id="c-ttsec" placeholder="เว้นว่าง = ใช้ของเดิม"></div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <button type="button" id="c-tt-oauth" style="padding:5px 12px;font-size:12px">${plogo('tt',14)} เชื่อมต่อ TikTok 1 คลิก (OAuth)</button>
          <button type="button" class="ghost" data-ctest="tiktok" style="padding:5px 10px;font-size:12px">ทดสอบ TikTok</button>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <input type="password" id="c-tttok" placeholder="หรือวาง Access Token เอง (เว้นว่าง = ใช้จาก OAuth / ของเดิม)" style="flex:1">
        </div>
      </div>
      <div class="dim" style="border-top:1px solid var(--bd);padding-top:8px;font-size:12px">นำเข้าไฟล์ TikTok/YouTube/Meta/GA4 ได้ที่กล่อง “ลากวาง CSV / Excel” ด้านบน</div>
    </div>
  </div>` :

  prefs.setSub === 'brand' ? `
  <div class="grid g2" style="margin-bottom:14px">
    <div class="card">
      <h3>${svg('shield')} ลิขสิทธิ์ขายขาด (One-Time License)</h3>
      <div style="margin-bottom:10px"><span class="chip ${lic.status==='verified'?'ok':'warn'}">${E(lic.message || 'โหมดทดลอง')}</span></div>
      <div style="display:grid;gap:9px">
        <div><label class="dim">ชื่อบริษัทผู้ถือสิทธิ์ (Holder)</label><input id="l-holder" value="${E(st.license_holder||'')}"></div>
        <div><label class="dim">รุ่นลิขสิทธิ์ (Edition)</label><input id="l-ed" value="${E(st.license_edition||'')}"></div>
        <div><label class="dim">License Key (PM3-...)</label><input id="l-key" value="${E(st.license_key||'')}" placeholder="PM3-PRO-XXXX-XXXX-XXXX-XXXX"></div>
        <button type="button" id="l-verify" ${isExec?'':'disabled'}>${svg('check-circle')} ตรวจสอบ &amp; เปิดใช้งานลิขสิทธิ์</button>
      </div>
    </div>
    <div class="card">
      <h3>${svg('lock')} ความปลอดภัย &amp; เปลี่ยนรหัสผ่าน</h3>
      <div class="row" style="padding:8px 0;margin-bottom:10px">
        <div class="t"><b>เปิดบังคับล็อกอิน (Production Login Gate)</b><div class="dim">ต้องเปิดเมื่อส่งมอบลูกค้าจริงหรือวางบน NAS ออฟฟิศ</div></div>
        <input type="checkbox" id="s-reqlogin" ${st.require_login==='1'?'checked':''} ${isExec?'':'disabled'} style="width:20px;height:20px;accent-color:var(--ac)">
      </div>
      <div style="display:grid;gap:8px;border-top:1px solid var(--bd);padding-top:10px">
        <b style="font-size:13px">เปลี่ยนรหัสผ่านบัญชีของฉัน (${E((APP.me && APP.me.email) || '')})</b>
        <input type="password" id="pw-cur" placeholder="รหัสผ่านเดิม">
        <input type="password" id="pw-new" placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)">
        <button type="button" id="pw-save">${svg('lock')} เปลี่ยนรหัสผ่านทันที</button>
      </div>
    </div>
  </div>
  <div class="card">
    <h3>${svg('palette')} White-Label แบรนด์ &amp; ข้อมูลบริษัทบนใบเสนอราคา PDF</h3>
    <div class="grid g2" style="gap:10px;margin-bottom:10px">
      <div><label class="dim">ชื่อแบรนด์ (แสดงบนหัวแอป &amp; PDF)</label><input id="b-name" value="${E(st.brand_name||'PulseMetrics')}"></div>
      <div><label class="dim">คำโปรย (Tagline)</label><input id="b-tag" value="${E(st.brand_tagline||'')}"></div>
      <div><label class="dim">เลขผู้เสียภาษีบริษัท (Tax ID)</label><input id="b-tax" value="${E(st.company_tax_id||'')}"></div>
      <div><label class="dim">เบอร์โทร / อีเมลติดต่อ</label><input id="b-phone" value="${E(st.contact_phone||'')}"></div>
      <div style="grid-column:1/-1"><label class="dim">ที่อยู่บริษัทบนใบเสนอราคา</label><input id="b-addr" value="${E(st.company_address||'')}"></div>
    </div>
    <button type="button" id="b-save" ${isExec?'':'disabled'}>${svg('save')} บันทึกการตั้งค่าแบรนด์ &amp; Login Gate</button>
  </div>` :

  prefs.setSub === 'team' ? `
  <div class="grid g2" style="margin-bottom:14px">
    <div class="card">
      <h3>${svg('users')} บัญชีผู้ใช้งาน &amp; สิทธิ์ (RBAC)</h3>
      ${APP.users.map(u => `<div class="row">
        <div class="t"><b>${E(u.name)}</b><div class="dim">${E(u.email)}</div></div>
        <span class="chip ${u.role==='executive'?'ac':u.role==='marketing'?'ok':''}">${E(u.role)}</span>
        ${hasPerm('users') ? `<button type="button" class="ghost" data-udel="${u.id}" style="padding:3px 8px;font-size:11.5px">${svg('trash')}</button>` : ''}
      </div>`).join('') || '<div class="dim">เฉพาะผู้บริหาร (Executive) จึงจะจัดการบัญชีผู้ใช้ได้</div>'}
    </div>
    <div class="card">
      <h3>${svg('plus')} เพิ่มผู้ใช้ใหม่</h3>
      <div style="display:grid;gap:8px">
        <input id="u-name" placeholder="ชื่อ-นามสกุล">
        <input id="u-email" type="email" placeholder="อีเมล (เช่น team@company.com)">
        <select id="u-role"><option value="marketing">Marketing (ดูสถิติ/โพสต์/ตั้งค่า API)</option><option value="chat_admin">Sales &amp; Chat Admin (CRM/คอมเมนต์)</option><option value="executive">Executive (สิทธิ์เต็มทั้งหมด)</option></select>
        <input id="u-pw" type="password" placeholder="รหัสผ่านเริ่มต้น (อย่างน้อย 6 ตัว)">
        <button type="button" id="u-add" ${hasPerm('users')?'':'disabled'}>${svg('save')} สร้างบัญชีผู้ใช้</button>
      </div>
      <div style="border-top:1px solid var(--bd);margin-top:14px;padding-top:12px">
        <b style="font-size:13.5px">สร้างบริษัท / Workspace ใหม่</b>
        <div style="display:flex;gap:7px;margin-top:7px">
          <input id="ws-new-name" placeholder="ชื่อบริษัท / แบรนด์ใหม่">
          <button type="button" id="ws-new-add" ${hasPerm('nas_admin')?'':'disabled'}>สร้าง</button>
        </div>
      </div>
    </div>
  </div>` :

  prefs.setSub === 'look' ? `
  <div class="card" id="look-card" style="max-width:640px"><h3>${svg('palette')} หน้าตาแอป (ธีม · สี · ฟอนต์ · ขนาด)</h3>${lookHtml()}</div>` :

  prefs.setSub === 'alerts' ? `
  <div class="card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <div>
        <h3 style="margin:0">${svg('bell')} แจ้งเตือนเด้งมุมจอคอม (Windows / Mac Desktop Notification)</h3>
        <div class="dim" style="font-size:12px">พร้อมใช้ทันทีทั้ง Windows และ Mac ไม่ต้องสมัครหรือใส่คีย์ใดๆ · เด้งมุมจอคอมอัตโนมัติเมื่อมีแชทใหม่หรือฟีดแบคใหม่ แม้พับหน้าต่างแอปอยู่</div>
      </div>
      <span class="chip ${st.alert_desktop_notify!=='0'?'ok':'warn'}">${st.alert_desktop_notify!=='0'?'● เปิดใช้งานอยู่':'ปิดอยู่'}</span>
    </div>
    <div style="display:flex;gap:10px 22px;flex-wrap:wrap;align-items:center;margin-bottom:14px;font-size:13.5px">
      <label style="display:inline-flex;gap:7px;align-items:center;font-weight:600;white-space:nowrap;cursor:pointer"><input type="checkbox" id="al-desk" ${st.alert_desktop_notify!=='0'?'checked':''} style="width:16px;height:16px;flex:0 0 auto;accent-color:var(--ac)"> เปิดแจ้งเตือนเด้งมุมจอคอม (แนะนำ)</label>
      <label style="display:inline-flex;gap:7px;align-items:center;white-space:nowrap;cursor:pointer"><input type="checkbox" id="al-lead" ${st.alert_on_new_lead==='1'?'checked':''} style="width:16px;height:16px;flex:0 0 auto;accent-color:var(--ac)"> แจ้งเมื่อมีแชท / ลูกค้าทักใหม่</label>
      <label style="display:inline-flex;gap:7px;align-items:center;white-space:nowrap;cursor:pointer"><input type="checkbox" id="al-fb" ${st.alert_on_feedback==='1'?'checked':''} style="width:16px;height:16px;flex:0 0 auto;accent-color:var(--ac)"> แจ้งเมื่อมีฟีดแบคใหม่</label>
      <label style="display:inline-flex;gap:7px;align-items:center;white-space:nowrap;cursor:pointer"><input type="checkbox" id="al-wk" ${st.alert_weekly_digest==='1'?'checked':''} style="width:16px;height:16px;flex:0 0 auto;accent-color:var(--ac)"> ส่งสรุปรายสัปดาห์อัตโนมัติ (จันทร์ 08:00)</label>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" id="al-save" ${isExec?'':'disabled'}>${svg('save')} บันทึกการแจ้งเตือน</button>
      <button type="button" class="ghost" id="al-test">${svg('send')} ทดสอบเด้งแจ้งเตือนตอนนี้</button>
      <button type="button" class="ghost" id="al-digest">${svg('bar-chart')} ส่งสรุปรายสัปดาห์ตอนนี้</button>
    </div>
  </div>
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div>
        <h3 style="margin:0">${svg('send')} แจ้งเตือนเข้ามือถือเพิ่มเติม (ไม่บังคับ — Discord / Telegram / LINE)</h3>
        <div class="dim" style="font-size:12px">เสริมเฉพาะกรณีอยากให้เด้งเข้ามือถือด้วย — ไม่ตั้งค่าก็ยังได้แจ้งเตือนมุมจอคอมครบทุกอย่าง</div>
      </div>
      ${st.alert_discord_webhook || st.alert_telegram_bot_token || st.alert_line_token
        ? '<span class="chip ok">● เชื่อมมือถือแล้ว</span>'
        : '<span class="chip">ไม่บังคับ</span>'}
    </div>
    <div class="grid g2" style="gap:10px">
      <div style="grid-column:1/-1">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <label class="dim">Discord Webhook URL <span style="opacity:.75">(ฟรีไม่จำกัด · วางลิงก์เดียวจบ)</span></label>
          ${st.alert_discord_webhook ? '<span class="chip ok">เชื่อม Discord แล้ว</span>' : ''}
        </div>
        <input id="al-dc" value="${E(st.alert_discord_webhook||'')}" placeholder="https://discord.com/api/webhooks/...">
        <details style="margin-top:6px">
          <summary class="dim" style="cursor:pointer;font-size:12px">วิธีสร้าง Discord Webhook (ฟรี ทำใน 30 วินาที)</summary>
          <ol class="dim" style="font-size:12px;line-height:1.75;padding-left:18px;margin:5px 0 0">
            <li>เปิดแอป <b>Discord</b> → เข้าเซิร์ฟเวอร์ส่วนตัว (หรือกด <b>+</b> สร้างเซิร์ฟเวอร์ใหม่ฟรี) → กดเฟืองตั้งค่าห้อง (<b>Edit Channel</b>)</li>
            <li>ไปที่ <b>Integrations (การเชื่อมต่อ) → Webhooks → New Webhook</b></li>
            <li>กด <b>Copy Webhook URL</b> แล้วนำมาวางในช่องด้านบน → กด <b>บันทึกการแจ้งเตือน</b> → กด <b>ทดสอบเด้งแจ้งเตือนตอนนี้</b></li>
          </ol>
        </details>
      </div>
      <div><label class="dim">Telegram Bot Token</label><input id="al-tg-tok" value="${E(st.alert_telegram_bot_token||'')}"></div>
      <div><label class="dim">Telegram Chat ID</label><input id="al-tg-id" value="${E(st.alert_telegram_chat_id||'')}"></div>
      <div><label class="dim">LINE Channel Access Token</label><input id="al-ln-tok" value="${E(st.alert_line_token||'')}"></div>
      <div><label class="dim">LINE User / Group ID</label><input id="al-ln-id" value="${E(st.alert_line_target_id||'')}"></div>
    </div>
  </div>` : (() => {
    const sto = APP.storage || null;
    const scan = APP.storageScan || null;
    const dbInfo = (sto && sto.db) || {};
    const dbCnt = dbInfo.counts || {};
    const upInfo = (sto && sto.uploads) || {};
    const cmInfo = (sto && sto.chat_media) || {};
    const bkInfo = (sto && sto.backups_exports) || {};
    const ret = (sto && sto.retention) || {uploads_days:60, exports_days:30, logs_days:90, backups_keep:20};
    const cand = (scan && scan.candidates) || {};
    const candTotalItems = (cand.uploads_files||0) + (cand.exports_files||0) + (cand.backups_files||0) + (cand.sync_logs_rows||0);
    const optSel = (val, opts) => opts.map(([v, lbl]) => `<option value="${v}" ${Number(val)===Number(v)?'selected':''}>${lbl}</option>`).join('');
    const segW = p => Math.max(p > 0 ? 1.5 : 0, Number(p || 0));
    return `
  <div class="card" id="pm-storage-card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
      <h3 style="margin:0">${svg('save')} พื้นที่จัดเก็บ &amp; แยกชั้นข้อมูล (Database vs Media Storage)</h3>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <span class="chip ok">แยก DB / Media แล้ว</span>
        <span class="chip ac">รวมใช้ ${sto ? sto.total_mb : '—'} MB</span>
        <span class="chip">ดิสก์ว่าง ${sto ? sto.disk_free_gb : (hl.disk_free_gb||'—')} / ${sto ? sto.disk_total_gb : (hl.disk_total_gb||'—')} GB</span>
      </div>
    </div>
    <div class="pm-st-bar" title="สัดส่วนพื้นที่ใช้งานจริงแยกตามประเภทข้อมูล">
      <div class="pm-st-seg" style="width:${segW(upInfo.pct)}%;background:#f59e0b" title="วิดีโออัปโหลด: ${upInfo.mb||0} MB (${upInfo.pct||0}%)"></div>
      <div class="pm-st-seg" style="width:${segW(bkInfo.pct)}%;background:#a855f7" title="Backup & ส่งออก: ${bkInfo.mb||0} MB (${bkInfo.pct||0}%)"></div>
      <div class="pm-st-seg" style="width:${segW(cmInfo.pct)}%;background:#3b82f6" title="รูปแชท & โปรไฟล์: ${cmInfo.mb||0} MB (${cmInfo.pct||0}%)"></div>
      <div class="pm-st-seg" style="width:${segW(dbInfo.pct)}%;background:#22c55e" title="Database SQLite: ${dbInfo.mb||0} MB (${dbInfo.pct||0}%)"></div>
    </div>
    <div class="pm-st-grid">
      <div class="pm-st-box">
        <div class="pm-st-k"><span class="pm-st-dot" style="background:#22c55e"></span>Database (SQLite ${E(dbInfo.journal_mode||hl.journal_mode||'WAL')})</div>
        <div class="pm-st-v" style="color:var(--ok)">${dbInfo.mb !== undefined ? dbInfo.mb : '—'} MB</div>
        <div class="pm-st-s">สถิติ ${fmt(dbCnt.daily_metrics||0)} · โพสต์ ${fmt(dbCnt.posts||0)} · แชท ${fmt(dbCnt.leads||0)} · คอมเมนต์ ${fmt(dbCnt.comments||0)}<br>KB/FAQ ${fmt(dbCnt.kb_items||0)} · KPI ${fmt(dbCnt.custom_kpis||0)} · AEO ${fmt(dbCnt.aeo_citations||0)} · Report ${fmt(dbCnt.monthly_report_notes||0)}</div>
      </div>
      <div class="pm-st-box">
        <div class="pm-st-k"><span class="pm-st-dot" style="background:#f59e0b"></span>วิดีโออัปโหลด (uploads/)</div>
        <div class="pm-st-v" style="color:var(--warn)">${upInfo.mb !== undefined ? upInfo.mb : '—'} MB</div>
        <div class="pm-st-s">${fmt(upInfo.files||0)} ไฟล์ (${upInfo.pct||0}%) · โตเร็วที่สุด</div>
      </div>
      <div class="pm-st-box">
        <div class="pm-st-k"><span class="pm-st-dot" style="background:#3b82f6"></span>รูปแชท &amp; โปรไฟล์ (แยกนอก DB)</div>
        <div class="pm-st-v" style="color:var(--ac-ink)">${cmInfo.mb !== undefined ? cmInfo.mb : '—'} MB</div>
        <div class="pm-st-s">รูปแชท ${fmt(cmInfo.dm_media_files||0)} (${cmInfo.dm_media_mb||0} MB) · โปรไฟล์ ${fmt(cmInfo.dm_avatars_files||0)} (${cmInfo.dm_avatars_mb||0} MB)</div>
      </div>
      <div class="pm-st-box">
        <div class="pm-st-k"><span class="pm-st-dot" style="background:#a855f7"></span>Backup &amp; ไฟล์ส่งออก</div>
        <div class="pm-st-v" style="color:#a855f7">${bkInfo.mb !== undefined ? bkInfo.mb : '—'} MB</div>
        <div class="pm-st-s">Backup ${fmt(bkInfo.backups_files||0)} ไฟล์ (${bkInfo.backups_mb||0} MB) · Export ${fmt(bkInfo.exports_files||0)} (${bkInfo.exports_mb||0} MB)</div>
      </div>
    </div>
    <div class="pm-st-meta">
      <div class="pm-st-mbox"><b>ความเร็ว &amp; การลดข้อมูลซ้ำ</b>โหมด SQLite WAL ทำงานในเครื่อง (&lt;30ms) + Dedupe กันโพสต์/แชท/คอมเมนต์ซ้ำอัตโนมัติ</div>
      <div class="pm-st-mbox"><b>ประมาณการเติบโต 1 ปี</b>ฐานข้อมูลโต ~3–5 MB/ปี · วิดีโออัปโหลด ~1.5–4 GB/ปี (คุมพื้นที่คงที่ได้ด้วยนโยบาย Retention ด้านล่าง)</div>
      <div class="pm-st-mbox"><b>ต้นทุนพื้นที่ / API / AI (สอดคล้องข้อ 2 &amp; 7)</b>ในเครื่อง/NAS 0 บ. · วิเคราะห์ในแอป 0 โทเคน · Official API (YT/GA4/GSC) ฟรีในโควต้า · Claude Sonnet 5.5 (~250–600 บ./เดือน เมื่อเปิดใช้ API)</div>
    </div>
  </div>

  <div class="card" id="pm-retention-card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
      <h3 style="margin:0">${svg('clock')} นโยบายระยะเวลาเก็บข้อมูล &amp; ล้างไฟล์เก่า (Data Retention)</h3>
      <span class="chip ${candTotalItems > 0 ? 'warn' : 'ok'}" id="ret-scan-badge">
        ${scan ? (candTotalItems > 0 ? `สแกนพบล้างได้ ${scan.reclaim_mb} MB · ${candTotalItems} รายการ (ยังไม่ลบ)` : 'สะอาดตามนโยบายแล้ว ✓') : 'กำลังสแกน…'}
      </span>
    </div>
    <div class="pm-ret-grid">
      <div class="pm-ret-f">
        <label for="ret-uploads">เก็บไฟล์วิดีโอใน uploads/ ที่โพสต์เสร็จแล้ว</label>
        <select id="ret-uploads" ${hasPerm('nas_admin')?'':'disabled'}>${optSel(ret.uploads_days, [[30,'30 วัน'],[60,'60 วัน (แนะนำ)'],[90,'90 วัน'],[180,'180 วัน'],[0,'ไม่ลบอัตโนมัติ']])}</select>
        <small>ไม่ลบคลิปที่ยังตั้งคิวรอลงในปฏิทิน</small>
      </div>
      <div class="pm-ret-f">
        <label for="ret-exports">เก็บไฟล์ส่งออกรายงาน (exports/)</label>
        <select id="ret-exports" ${hasPerm('nas_admin')?'':'disabled'}>${optSel(ret.exports_days, [[14,'14 วัน'],[30,'30 วัน (แนะนำ)'],[90,'90 วัน'],[0,'ไม่ลบอัตโนมัติ']])}</select>
        <small>ไฟล์ Excel / CSV / PNG เก่าสามารถกดส่งออกใหม่ได้เสมอ</small>
      </div>
      <div class="pm-ret-f">
        <label for="ret-logs">เก็บประวัติการซิงก์ (sync_logs)</label>
        <select id="ret-logs" ${hasPerm('nas_admin')?'':'disabled'}>${optSel(ret.logs_days, [[30,'30 วัน'],[90,'90 วัน (แนะนำ)'],[180,'180 วัน'],[365,'365 วัน'],[0,'เก็บตลอดไป']])}</select>
        <small>เก็บประวัติซิงก์ล่าสุดของทุกช่องไว้เสมอ เพื่อแสดงแถบสถานะเชื่อมต่อ</small>
      </div>
      <div class="pm-ret-f">
        <label for="ret-backups">จำนวนจุดสำรองฐานข้อมูล (backups/)</label>
        <select id="ret-backups" ${hasPerm('nas_admin')?'':'disabled'}>${optSel(ret.backups_keep, [[10,'เก็บล่าสุด 10 ไฟล์'],[20,'เก็บล่าสุด 20 ไฟล์ (แนะนำ)'],[30,'เก็บล่าสุด 30 ไฟล์'],[50,'เก็บล่าสุด 50 ไฟล์']])}</select>
        <small>ล้างไฟล์สำรองเก่าเกินโควต้า (คง pre_restore ล่าสุดไว้เสมอ)</small>
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <button type="button" id="ret-save" ${hasPerm('nas_admin')?'':'disabled'}>บันทึกนโยบายเก็บข้อมูล</button>
      <button type="button" class="ghost" id="ret-scan">สแกนดูไฟล์ที่ล้างได้ (ยังไม่ลบจริง)</button>
      <button type="button" class="ghost" id="ret-clean" ${hasPerm('nas_admin')?'':'disabled'} style="border-color:rgba(34,197,94,.42);color:var(--ok)">ล้างตามนโยบาย + บีบอัด DB (VACUUM)</button>
    </div>
    ${scan ? `<div class="pm-ret-scan" id="ret-scan-out">
      <b>ผลสแกนล่าสุด (โหมดตรวจดูก่อน ยังไม่ลบจริง):</b>
      วิดีโอเก่าใน <code>uploads/</code>: <b>${cand.uploads_files||0} ไฟล์ (${cand.uploads_mb||0} MB)</b> ·
      ไฟล์ส่งออก <code>exports/</code>: <b>${cand.exports_files||0} ไฟล์ (${cand.exports_mb||0} MB)</b> ·
      Backup เกินโควต้า: <b>${cand.backups_files||0} ไฟล์ (${cand.backups_mb||0} MB)</b> ·
      Log ซิงก์เก่า: <b>${cand.sync_logs_rows||0} รายการ</b>
      — คืนพื้นที่ได้รวม <b>${scan.reclaim_mb} MB</b>
    </div>` : ''}
    <div class="pm-ret-safe"><b>ข้อมูลธุรกิจปลอดภัย 100%:</b> ระบบจะ <b>ไม่ลบ</b> สถิติรายวัน, โพสต์, แชทลูกค้า, คอมเมนต์, รูปภาพในแชท หรือคลิปที่ยังค้างคิวรอโพสต์</div>
  </div>

  <div class="grid g2">
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <h3 style="margin:0">${svg('save')} จุดสำรองฐานข้อมูล SQLite (${APP.backups.length})</h3>
        <button type="button" id="bk-now" ${hasPerm('nas_admin')?'':'disabled'} style="padding:5px 10px;font-size:12px">+ สำรองข้อมูลตอนนี้</button>
      </div>
      <div class="dim" style="margin-bottom:8px;font-size:12px">โฟลเดอร์ข้อมูล: <code>${E(hl.data_dir||APP.dataDir||'-')}</code> · โหมด ${E(hl.journal_mode||'WAL')}</div>
      <div style="max-height:280px;overflow-y:auto">
        ${APP.backups.map(b => `<div class="row">
          <div class="t"><b style="font-size:12.5px">${E(b.filename)}</b><div class="dim">${b.size_kb} KB · ${E(b.created_at)}</div></div>
          <a class="ghost" href="/api/system/backups/${encodeURIComponent(b.filename)}" style="padding:3px 8px;border-radius:8px;border:1px solid var(--bd);text-decoration:none;color:var(--tx);font-size:11.5px">โหลด</a>
          <button type="button" class="ghost" data-brest="${E(b.filename)}" style="padding:3px 8px;font-size:11.5px">กู้คืน</button>
        </div>`).join('') || '<div class="dim">ยังไม่มีจุดสำรองข้อมูล</div>'}
      </div>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <h3 style="margin:0">${svg('wrench')} System Doctor (${doc.score||0}/100)</h3>
        <button type="button" class="ghost" id="doc-fix" ${hasPerm('nas_admin')?'':'disabled'} style="padding:5px 10px;font-size:12px">ซ่อมอัตโนมัติ (1 คลิก)</button>
      </div>
      ${(doc.checks || []).map(ch => `<div class="row"><span class="chip ${ch.ok?'ok':'warn'}">${ch.ok?'ผ่าน':'เตือน'}</span><div class="t"><b>${E(ch.label)}</b><div class="dim">${E(ch.detail)}</div></div></div>`).join('') || '<div class="dim">กำลังตรวจสุขภาพระบบ…</div>'}
    </div>
  </div>`; })()}`;
};
W.settings = function(){
  if (!APP.loaded.settings) loadSettingsData(false);
  if ($('set-filter')) $('set-filter').oninput = e => { const q = e.target.value.trim().toLowerCase(); $('page').querySelectorAll('.set-card').forEach(c => c.style.display = (!q || c.dataset.kw.includes(q)) ? '' : 'none'); };
  $('page').querySelectorAll('[data-ssub]').forEach(b => b.onclick = () => { prefs.setSub = b.dataset.ssub; savePrefs(); renderPage(); });
  if ($('look-card')) { const redo = () => { $('look-card').innerHTML = '<h3>' + svg('palette') + ' หน้าตาแอป (ธีม · สี · ฟอนต์ · ขนาด)</h3>' + lookHtml(); bindLook($('look-card'), redo); }; bindLook($('look-card'), redo); }

  // Tab 1: Connectors & Clear Demo
  bindWizard(); bindSheets(); bindTunnel(); bindImportDrop(); bindRelay();
  $('page').querySelectorAll('[data-ctest]').forEach(b => b.onclick = async () => {
    const r = await api('/api/connectors/test', {method:'POST', body:{platform:b.dataset.ctest}});
    toast((r && (r.message || r.error)) || 'ทดสอบแล้ว', r && r.ok ? 'ok' : 'warn');
  });
  if ($('c-save-all')) $('c-save-all').onclick = async () => {
    const body = {
      website_url:$('c-web').value.trim(), ga4_property_id:$('c-ga4').value.trim(), gsc_site_url:$('c-gsc').value.trim(),
      gsheet_id:$('c-gsheet').value.trim(), fb_page_id:$('c-fbid').value.trim(), fb_page_name:$('c-fbname').value.trim(),
      yt_channel_id:$('c-ytid').value.trim(), yt_channel_name:$('c-ytname').value.trim(),
      api_credentials: {},
    };
    if ($('c-gsa') && $('c-gsa').value.trim()) body.api_credentials.google_service_account_json = $('c-gsa').value.trim();
    if ($('c-fbtok') && $('c-fbtok').value.trim()) body.api_credentials.fb_page_token = $('c-fbtok').value.trim();
    if ($('c-ytkey') && $('c-ytkey').value.trim()) body.api_credentials.yt_api_key = $('c-ytkey').value.trim();
    if ($('c-linesec') && $('c-linesec').value.trim()) body.api_credentials.line_channel_secret = $('c-linesec').value.trim();
    if ($('c-linetok') && $('c-linetok').value.trim()) body.api_credentials.line_channel_access_token = $('c-linetok').value.trim();
    if ($('c-fbsec') && $('c-fbsec').value.trim()) body.api_credentials.fb_app_secret = $('c-fbsec').value.trim();
    if ($('c-ytoauth') && $('c-ytoauth').value.trim()) body.api_credentials.yt_oauth_client_json = $('c-ytoauth').value.trim();
    if ($('c-igid') && $('c-igid').value.trim()) body.api_credentials.ig_account_id = $('c-igid').value.trim();
    if ($('c-igtok') && $('c-igtok').value.trim()) body.api_credentials.ig_access_token = $('c-igtok').value.trim();
    if ($('c-ttkey') && $('c-ttkey').value.trim()) body.api_credentials.tiktok_client_key = $('c-ttkey').value.trim();
    if ($('c-ttsec') && $('c-ttsec').value.trim()) body.api_credentials.tiktok_client_secret = $('c-ttsec').value.trim();
    if ($('c-tttok') && $('c-tttok').value.trim()) body.api_credentials.tiktok_access_token = $('c-tttok').value.trim();
    if ($('c-maildir') && $('c-maildir').value.trim()) body.api_credentials.mail_stats_dir = $('c-maildir').value.trim();
    const r = await api('/api/workspace', {method:'POST', body});
    if (r && r.ok) { toast('บันทึกการตั้งค่า API เรียบร้อย ✓', 'ok'); loadSettingsData(true); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
  if ($('c-sync-all')) $('c-sync-all').onclick = () => syncConnector('all');
  if ($('c-mail-go')) $('c-mail-go').onclick = async () => {
    const clear_demo = !!($('c-mail-clr') && $('c-mail-clr').checked);
    const stats_dir = ($('c-maildir') && $('c-maildir').value || '').trim();
    toast('กำลังดึงข้อมูลจริงจากแอป Mail…', 'ok');
    const r = await api('/api/connectors/import-mail', {method:'POST', body:{stats_dir, clear_demo}});
    if (r && r.ok) {
      toast(r.message || 'ซิงก์ข้อมูลจากแอป Mail สำเร็จ ✓', 'ok');
      resetWorkspaceCache();
      const me = await api('/api/auth/me'); if (me && me.ok) APP.workspaces = me.workspaces || [];
      loadSettingsData(true);
    } else toast((r && r.error) || 'ซิงก์ไม่สำเร็จ', 'warn');
  };
  if ($('c-yt-login')) $('c-yt-login').onclick = async () => {
    if ($('c-ytoauth') && $('c-ytoauth').value.trim()) {
      await api('/api/workspace', {method:'POST', body:{api_credentials:{yt_oauth_client_json:$('c-ytoauth').value.trim()}}});
    }
    toast('กำลังเปิดหน้าต่าง Google OAuth สำหรับ YouTube…', 'ok');
    const r = await api('/api/connectors/youtube-oauth', {method:'POST', body:{launch_login:true}});
    toast((r && (r.message || r.error)) || 'ดำเนินการแล้ว', r && r.ok ? 'ok' : 'warn');
    if (r && r.ok) { resetWorkspaceCache(); loadSettingsData(true); }
  };
  if ($('c-yt-pull')) $('c-yt-pull').onclick = async () => {
    toast('กำลังดึงข้อมูล YouTube Analytics & YPP…', 'ok');
    const r = await api('/api/connectors/youtube-oauth', {method:'POST', body:{launch_login:false}});
    toast((r && (r.message || r.error)) || 'ดำเนินการแล้ว', r && r.ok ? 'ok' : 'warn');
    if (r && r.ok) { resetWorkspaceCache(); loadSettingsData(true); }
  };
  if ($('c-ig-sync')) $('c-ig-sync').onclick = async () => {
    const creds = {};
    if ($('c-igid') && $('c-igid').value.trim()) creds.ig_account_id = $('c-igid').value.trim();
    if ($('c-igtok') && $('c-igtok').value.trim()) creds.ig_access_token = $('c-igtok').value.trim();
    if (Object.keys(creds).length) await api('/api/workspace', {method:'POST', body:{api_credentials:creds}});
    syncConnector('instagram');
  };
  if ($('c-tt-oauth')) $('c-tt-oauth').onclick = async () => {
    const body = {};
    if ($('c-ttkey') && $('c-ttkey').value.trim()) body.client_key = $('c-ttkey').value.trim();
    if ($('c-ttsec') && $('c-ttsec').value.trim()) body.client_secret = $('c-ttsec').value.trim();
    const r = await api('/api/oauth/tiktok/start', {method:'POST', body});
    if (!r || !r.ok || !r.auth_url) return toast((r && r.error) || 'เริ่มเชื่อมต่อ TikTok ไม่สำเร็จ', 'warn');
    const pop = window.open(r.auth_url, 'pm_tiktok_oauth', 'width=560,height=740');
    if (!pop) toast('กรุณาอนุญาตป๊อปอัปเพื่อเปิดหน้าล็อกอิน TikTok', 'warn');
    else toast('เปิดหน้าอนุญาต TikTok แล้ว — กดยอมรับในหน้าต่างป๊อปอัปครับ', 'ok');
    const onMsg = (ev) => {
      if (!ev || !ev.data || ev.data.type !== 'tiktok_oauth_done') return;
      window.removeEventListener('message', onMsg);
      if (ev.data.ok) {
        toast('เชื่อมต่อ TikTok OAuth สำเร็จ (ต่ออายุอัตโนมัติ) ✓', 'ok');
        loadSettingsData(true);
      } else {
        toast(ev.data.error || 'เชื่อมต่อ TikTok ไม่สำเร็จ', 'warn');
      }
    };
    window.addEventListener('message', onMsg);
  };
  $('page').querySelectorAll('[data-plsync]').forEach(b => b.onclick = () => syncConnector(b.dataset.plsync));
  $('page').querySelectorAll('[data-plfreq]').forEach(sel => sel.onchange = async () => {
    const pl = sel.dataset.plfreq, val = sel.value;
    const r = await api('/api/workspace', {method:'POST', body:{sync_freq: {[pl]: val}}});
    if (r && r.ok) {
      if (APP.ws) { APP.ws.sync_freq = Object.assign({}, APP.ws.sync_freq || {}, {[pl]: val}); }
      const nm = {youtube:'YouTube', tiktok:'TikTok', facebook:'Facebook', instagram:'Instagram', line:'LINE OA'}[pl] || pl;
      toast(`บันทึกความถี่ซิงก์อัตโนมัติของ ${nm} แล้ว ✓`, 'ok');
    } else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  });
  $('page').querySelectorAll('[data-brlogin]').forEach(b => b.onclick = async () => {
    const r = await api('/api/connectors/browser/login', {method:'POST', body:{platform:b.dataset.brlogin}});
    toast((r && (r.message || r.error)) || 'เปิด Chrome แล้ว', r && r.ok ? 'ok' : 'warn');
    setTimeout(() => loadSettingsData(true), 2500);
  });
  $('page').querySelectorAll('[data-brsync]').forEach(b => b.onclick = async () => {
    toast(`กำลังดึงข้อมูล ${b.dataset.brsync.toUpperCase()} ผ่านเบราว์เซอร์…`, 'ok');
    const r = await api('/api/connectors/browser/sync', {method:'POST', body:{platform:b.dataset.brsync}});
    toast((r && (r.message || r.error)) || 'ดึงข้อมูลแล้ว', r && r.ok ? 'ok' : 'warn');
    if (r && r.ok) { resetWorkspaceCache(); loadSettingsData(true); }
  });
  $('page').querySelectorAll('[data-brcm]').forEach(b => b.onclick = async () => {
    toast(`กำลังดึงคอมเมนต์ ${b.dataset.brcm.toUpperCase()} ผ่านเบราว์เซอร์… (อาจใช้เวลา 1–3 นาที)`, 'ok');
    const r = await api('/api/connectors/browser/comments', {method:'POST', body:{platform:b.dataset.brcm}});
    toast((r && (r.message || r.error)) || 'ดึงคอมเมนต์แล้ว', r && r.ok ? 'ok' : 'warn');
    if (r && r.ok) { resetWorkspaceCache(); loadSettingsData(true); }
  });
  $('page').querySelectorAll('[data-brdm]').forEach(b => b.onclick = async () => {
    toast(`กำลังดึงแชท ${b.dataset.brdm.toUpperCase()} ผ่านเบราว์เซอร์… (อ่านอย่างเดียว ไม่ขึ้น Seen)`, 'ok');
    const r = await api('/api/connectors/browser/dm', {method:'POST', body:{platform:b.dataset.brdm}});
    toast((r && (r.message || r.error)) || 'ดึงแชทแล้ว', r && r.ok ? 'ok' : 'warn');
    if (r && r.ok) { resetWorkspaceCache(); loadSettingsData(true); }
  });
  if ($('set-clear-demo')) $('set-clear-demo').onclick = async () => {
    if (!confirm('ยืนยันล้างข้อมูลตัวอย่างของบริษัทนี้และสลับเป็น Live Mode?\n(ระบบจะสำรองไฟล์ .db ให้อัตโนมัติก่อนล้าง)')) return;
    const r = await api('/api/workspace/clear-demo', {method:'POST', body:{confirm:'CLEAR_DEMO'}});
    if (r && r.ok) {
      toast(r.message || 'สลับเป็น Live Mode เรียบร้อย ✓', 'ok');
      resetWorkspaceCache();
      const me = await api('/api/auth/me'); if (me && me.ok) APP.workspaces = me.workspaces || [];
      loadSettingsData(true);
    } else toast((r && r.error) || 'ล้างข้อมูลไม่สำเร็จ', 'warn');
  };

  // Tab 2: Brand, License, Login Gate, Password
  if ($('l-verify')) $('l-verify').onclick = async () => {
    const r = await api('/api/admin/license/verify', {method:'POST', body:{
      license_holder:$('l-holder').value.trim(), license_edition:$('l-ed').value.trim(), license_key:$('l-key').value.trim(),
    }});
    if (r && r.license) {
      APP.license = r.license;
      toast(r.license.message, r.license.valid ? 'ok' : 'warn');
      loadSettingsData(true);
    }
  };
  if ($('b-save')) $('b-save').onclick = async () => {
    const r = await api('/api/admin/settings', {method:'POST', body:{
      brand_name:$('b-name').value.trim() || 'PulseMetrics',
      brand_tagline:$('b-tag').value.trim(),
      company_tax_id:$('b-tax').value.trim(),
      contact_phone:$('b-phone').value.trim(),
      company_address:$('b-addr').value.trim(),
      require_login:$('s-reqlogin').checked ? '1' : '0',
    }});
    if (r && r.ok) {
      APP.adminSettings = r.settings;
      APP.brand.brand_name = r.settings.brand_name;
      APP.brand.brand_tagline = r.settings.brand_tagline;
      APP.requireLogin = r.settings.require_login === '1';
      applyPrefs(); renderWsBar();
      toast('บันทึกการตั้งค่าแบรนด์และความปลอดภัยแล้ว ✓', 'ok');
    } else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
  if ($('pw-save')) $('pw-save').onclick = async () => {
    const r = await api('/api/auth/change-password', {method:'POST', body:{current_password:$('pw-cur').value, new_password:$('pw-new').value}});
    toast((r && (r.message || r.error)) || 'ไม่สำเร็จ', r && r.ok ? 'ok' : 'warn');
    if (r && r.ok) { $('pw-cur').value = ''; $('pw-new').value = ''; }
  };

  // Tab 3: Users & Workspaces
  if ($('u-add')) $('u-add').onclick = async () => {
    const r = await api('/api/users', {method:'POST', body:{
      action:'create', name:$('u-name').value.trim(), email:$('u-email').value.trim(), role:$('u-role').value, password:$('u-pw').value,
    }});
    if (r && r.ok) { toast('เพิ่มผู้ใช้ใหม่เรียบร้อย ✓', 'ok'); loadSettingsData(true); }
    else toast((r && r.error) || 'สร้างผู้ใช้ไม่สำเร็จ', 'warn');
  };
  $('page').querySelectorAll('[data-udel]').forEach(b => b.onclick = async () => {
    if (!confirm('ยืนยันลบผู้ใช้นี้?')) return;
    const r = await api('/api/users', {method:'POST', body:{action:'delete', id:+b.dataset.udel}});
    if (r && r.ok) { toast('ลบผู้ใช้แล้ว', 'ok'); loadSettingsData(true); }
    else toast((r && r.error) || 'ลบไม่สำเร็จ', 'warn');
  });
  if ($('ws-new-add')) $('ws-new-add').onclick = async () => {
    const name = ($('ws-new-name').value||'').trim(); if (!name) return;
    const r = await api('/api/workspace', {method:'POST', body:{action:'create_workspace', name}});
    if (r && r.ok) {
      toast('สร้างบริษัทใหม่เรียบร้อย ✓', 'ok');
      const me = await api('/api/auth/me'); if (me && me.ok) APP.workspaces = me.workspaces || [];
      renderWsBar(); loadSettingsData(true);
    } else toast((r && r.error) || 'สร้างไม่สำเร็จ', 'warn');
  };

  // Tab 4: Alerts
  const saveAlerts = async (silent) => {
    const r = await api('/api/admin/settings', {method:'POST', body:{
      alert_desktop_notify:($('al-desk') ? ($('al-desk').checked ? '1' : '0') : '1'),
      alert_discord_webhook:$('al-dc').value.trim(),
      alert_telegram_bot_token:$('al-tg-tok').value.trim(),
      alert_telegram_chat_id:$('al-tg-id').value.trim(),
      alert_line_token:$('al-ln-tok').value.trim(),
      alert_line_target_id:$('al-ln-id').value.trim(),
      alert_on_new_lead:$('al-lead').checked ? '1' : '0',
      alert_on_feedback:$('al-fb').checked ? '1' : '0',
      alert_weekly_digest:$('al-wk').checked ? '1' : '0',
    }});
    if (r && r.ok) { APP.adminSettings = r.settings; if (!silent) { toast('บันทึกการตั้งค่าแจ้งเตือนแล้ว ✓', 'ok'); renderPage(); } return true; }
    if (!silent) toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
    return false;
  };
  if ($('al-save')) $('al-save').onclick = () => saveAlerts(false);
  if ($('al-test')) $('al-test').onclick = async () => {
    if (hasPerm('branding') && $('al-dc')) await saveAlerts(true);
    const r = await api('/api/alerts/test', {method:'POST'});
    toast((r && (r.message || r.error)) || 'ทดสอบแล้ว', r && r.ok ? 'ok' : 'warn');
    if (r && r.ok) renderPage();
  };
  if ($('al-digest')) $('al-digest').onclick = async () => {
    if (hasPerm('branding') && $('al-dc')) await saveAlerts(true);
    toast('กำลังส่งสรุปรายสัปดาห์…', 'ok');
    const r = await api('/api/alerts/digest', {method:'POST'});
    toast((r && (r.message || r.error)) || 'ส่งแล้ว', r && r.ok ? 'ok' : 'warn');
  };

  // Tab 5: Storage, Retention, Backups & Doctor
  if ($('ret-save')) $('ret-save').onclick = async () => {
    const body = {
      retention_uploads_days: Number($('ret-uploads').value),
      retention_exports_days: Number($('ret-exports').value),
      retention_logs_days: Number($('ret-logs').value),
      retention_backups_keep: Number($('ret-backups').value),
    };
    const r = await api('/api/system/retention', {method:'POST', body});
    if (r && r.ok) {
      APP.storage = r.storage;
      APP.storageScan = r.scan;
      toast(r.message || 'บันทึกนโยบายระยะเวลาเก็บข้อมูลแล้ว ✓', 'ok');
      renderPage();
    } else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
  if ($('ret-scan')) $('ret-scan').onclick = async () => {
    const r = await api('/api/system/storage');
    if (r && r.ok) {
      APP.storage = r.storage;
      APP.storageScan = r.scan;
      toast(`สแกนเสร็จแล้ว: พบพื้นที่ที่คืนได้ ${r.scan.reclaim_mb} MB (ยังไม่ลบจริง)`, 'ok');
      renderPage();
    }
  };
  if ($('ret-clean')) $('ret-clean').onclick = async () => {
    const pre = await api('/api/system/storage');
    if (!pre || !pre.ok) return;
    APP.storage = pre.storage; APP.storageScan = pre.scan;
    const c = (pre.scan && pre.scan.candidates) || {};
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
        <b style="font-size:16px">ยืนยันการล้างไฟล์เก่าตามนโยบาย + บีบอัด DB</b>
        <button type="button" class="ghost" id="rc-x" style="padding:3px 10px">ปิด</button>
      </div>
      <div class="dim" style="font-size:13px;line-height:1.6;margin-bottom:12px">
        ระบบจะลบเฉพาะไฟล์เก่าที่เกินระยะเวลาที่ตั้งไว้เท่านั้น:<br>
        • วิดีโอเก่าใน <code>uploads/</code>: <b>${c.uploads_files||0} ไฟล์ (${c.uploads_mb||0} MB)</b><br>
        • ไฟล์ส่งออก <code>exports/</code>: <b>${c.exports_files||0} ไฟล์ (${c.exports_mb||0} MB)</b><br>
        • ไฟล์สำรองเกินโควต้า <code>backups/</code>: <b>${c.backups_files||0} ไฟล์ (${c.backups_mb||0} MB)</b><br>
        • ประวัติซิงก์เก่า <code>sync_logs</code>: <b>${c.sync_logs_rows||0} รายการ</b><br>
        • พร้อมรัน <code>VACUUM</code> บีบอัดคืนพื้นที่ฐานข้อมูล SQLite<br><br>
        <span style="color:var(--ok)"><b>ปลอดภัย 100%:</b> ไม่ลบสถิติรายวัน โพสต์ แชทลูกค้า คอมเมนต์ หรือรูปภาพในแชท</span>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button type="button" class="ghost" id="rc-no">ยกเลิก</button>
        <button type="button" id="rc-go">ยืนยันล้างเลย (คืนพื้นที่ ~${pre.scan.reclaim_mb} MB)</button>
      </div>`);
    $('rc-x').onclick = closeModal;
    $('rc-no').onclick = closeModal;
    $('rc-go').onclick = async () => {
      $('rc-go').disabled = true; $('rc-go').textContent = 'กำลังล้างและบีบอัด DB…';
      const res = await api('/api/system/storage/cleanup', {method:'POST', body:{dry_run:false, vacuum:true}});
      closeModal();
      if (res && res.ok) {
        APP.storage = res.storage;
        APP.storageScan = res.scan || null;
        if (res.backups) APP.backups = res.backups;
        const d = res.deleted || {};
        toast(`ล้างเรียบร้อย: วิดีโอ ${d.uploads||0} · ส่งออก ${d.exports||0} · สำรอง ${d.backups||0} · Log ${d.sync_logs||0}${d.vacuumed?' · บีบอัด DB แล้ว':''} ✓`, 'ok');
        renderPage();
      } else toast((res && res.error) || 'ล้างข้อมูลไม่สำเร็จ', 'warn');
    };
  };
  if ($('bk-now')) $('bk-now').onclick = async () => {
    const r = await api('/api/system/backups', {method:'POST', body:{tag:'manual'}});
    if (r && r.ok) { toast('สำรองฐานข้อมูลเรียบร้อย: ' + r.backup.filename, 'ok'); loadSettingsData(true); }
  };
  $('page').querySelectorAll('[data-brest]').forEach(b => b.onclick = async () => {
    if (!confirm('ยืนยันกู้คืนฐานข้อมูลจาก ' + b.dataset.brest + '?')) return;
    const r = await api('/api/system/restore', {method:'POST', body:{filename:b.dataset.brest}});
    if (r && r.ok) { toast('กู้คืนฐานข้อมูลเรียบร้อย ✓', 'ok'); resetWorkspaceCache(); loadSettingsData(true); }
    else toast((r && r.error) || 'กู้คืนไม่สำเร็จ', 'warn');
  });
  if ($('doc-fix')) $('doc-fix').onclick = async () => {
    const r = await api('/api/system/doctor/fix', {method:'POST'});
    if (r && r.ok) { APP.doctor = r; toast(r.message || 'บำรุงรักษาระบบเรียบร้อย ✓', 'ok'); loadSettingsData(true); }
  };
};

// ---------- 13. GUIDE & ABOUT (Live System Health) ----------
R.guide = function(){
  return pageHead('คู่มือเริ่มใช้งานจริง (Go-Live Checklist)', 'สรุปขั้นตอนตั้งค่า, ระบบแจ้งเตือนหน้าจอคอม & มือถือ, การเชื่อมต่อครบทุกแพลตฟอร์ม และคีย์ลัด') + `
  <div class="grid g2" style="margin-bottom:14px">
    <div class="card">
      <h3>${svg('check-circle')} เช็กลิสต์เริ่มใช้งานจริง 4 ขั้นตอน</h3>
      <div class="row"><span class="chip ac">ขั้นที่ 1</span><span class="t"><b>เชื่อมต่อช่องทาง:</b> ไปที่ <b>ตั้งค่า → เชื่อมต่อ API &amp; Live Mode</b> กดล็อกอินผ่านเบราว์เซอร์ (TikTok · Facebook · Instagram · LINE OA) หรือเชื่อม <b>Google 1 คลิก</b> (YouTube · GA4 · Search Console · Sheets) และตั้งความถี่ซิงก์อัตโนมัติแยกแต่ละช่อง</span></div>
      <div class="row"><span class="chip ac">ขั้นที่ 2</span><span class="t"><b>Google Sheets &amp; นำเข้าไฟล์:</b> กดปุ่ม <b>สร้างชีตใหม่ 1 คลิก</b> เพื่อซิงก์ข้อมูลขึ้นชีตอัตโนมัติ (ทุกวัน/ทุกชั่วโมง) หรือลากวางไฟล์ <code>.csv / .xlsx</code> จาก TikTok / YouTube / Meta Studio ได้ทันที</span></div>
      <div class="row"><span class="chip ac">ขั้นที่ 3</span><span class="t"><b>แจ้งเตือนอัตโนมัติ:</b> แอปเปิด <b>แจ้งเตือนเด้งมุมจอคอม (Windows / Mac / Linux)</b> ให้ทันทีโดยไม่ต้องตั้งค่า — กดทดสอบได้ที่ <b>ตั้งค่า → แจ้งเตือนหน้าจอคอม &amp; มือถือ</b> (หรือวางลิงก์ Discord / Telegram / LINE เพิ่มถ้าอยากให้เด้งเข้ามือถือด้วย)</span></div>
      <div class="row"><span class="chip ac">ขั้นที่ 4</span><span class="t"><b>ความปลอดภัย &amp; สำรองข้อมูล:</b> เปลี่ยนรหัสผ่าน Admin และเปิด <b>Login Gate</b> ใน <b>แบรนด์, ลิขสิทธิ์ &amp; ความปลอดภัย</b> (จำเป็นก่อนเปิด HTTPS Tunnel) พร้อมกดสำรอง SQLite 1 คลิก</span></div>
    </div>
    <div class="card">
      <h3>${svg('bell')} แจ้งเตือนเด้งมุมจอคอม &amp; มือถือ</h3>
      <div class="row"><span class="chip ok">พร้อมใช้ทันที</span><span class="t">รองรับ <b>Windows 10/11, macOS และ Linux</b> ในตัว ฟรี 0 ขั้นตอน · 0 โทเคน ไม่ต้องลงโปรแกรมเสริมหรือใส่ API Key</span></div>
      <div class="row"><span class="chip ac">เด้งอัตโนมัติเมื่อ</span><span class="t">มีแชทใหม่จาก TikTok / IG / FB / LINE OA, มีฟีดแบคใหม่ หรือถึงเวลาส่งสรุปรายสัปดาห์ (จันทร์ 08:00) แม้พับหน้าต่างแอปอยู่</span></div>
      <div class="row"><span class="chip warn">ถ้าไม่เห็นเด้ง</span><span class="t">เช็กว่าไม่ได้เปิดโหมด <b>ห้ามรบกวน (Focus Assist / Do Not Disturb)</b> บน Windows หรือ Mac (หากเปิดไว้ ข้อความจะรออยู่ในถาดแจ้งเตือนมุมจอแทน)</span></div>
      <div class="row"><span class="chip">รันบน NAS</span><span class="t">การเด้งมุมจอทำงานบนเครื่องที่รันแอปโดยตรง — หากเปิดใช้งานข้ามเครื่องผ่าน NAS/มือถือ แนะนำเชื่อม <b>Discord / Telegram / LINE</b> เสริมในหน้าตั้งค่าแจ้งเตือน</span></div>
    </div>
  </div>
  <div class="grid g2">
    <div class="card">
      <h3>${svg('link')} ขอบเขตการเชื่อมต่อครบทุกแพลตฟอร์ม</h3>
      <div class="row"><span class="chip ok">YouTube &amp; Google</span><span class="t">ซิงก์ยอดวิว, ผู้ติดตาม, คอมเมนต์, เกณฑ์เปิดสร้างรายได้ <b>YPP (90/365 วัน)</b>, GA4, Search Console และ Google Sheets (6 แท็บหรือแท็บกำหนดเอง)</span></div>
      <div class="row"><span class="chip ok">TikTok · FB · IG · LINE</span><span class="t">ล็อกอินผ่านเบราว์เซอร์ 1 ครั้ง ดึงผู้ติดตามรายวัน, ยอดวิวคลิป, คอมเมนต์, แชท DM, ตอบแชทจริง และติดตามเป้าเปิดสร้างรายได้ครบ 4 แพลตฟอร์ม (LIVE/Shop · Stars/Reels · Gifts)</span></div>
      <div class="row"><span class="chip">เว็บไซต์ &amp; ลิงก์ติดตาม</span><span class="t">แปะโค้ด <code>/tracker.js</code> 1 บรรทัด หรือใช้ลิงก์ <code>/go/รหัสโพสต์</code> วัดจำนวนคลิกและลูกค้าทักรายโพสต์</span></div>
    </div>
    <div class="card">
      <h3>${svg('bulb')} คีย์ลัด &amp; ทิปการใช้งาน (ฟรี 0 โทเคน)</h3>
      <div class="row"><span class="chip">คีย์ลัดด่วน</span><span class="t"><code>Ctrl+K</code> ค้นหาทั้งแอป · <code>Alt+T</code> สลับธีมมืด/สว่าง · <code>Alt+N</code> สมุดจดไอเดีย · <code>Alt+F</code> โหมดโฟกัส</span></div>
      <div class="row"><span class="chip">เกณฑ์เทียบคลิป</span><span class="t">ใช้ <b>ยอดวิวปกติ</b> ของแต่ละช่องเป็นฐานเทียบความปังอย่างยุติธรรม พร้อมคำนวณตัวคูณไวรัลและสูตรแคปชันแยกแพลตฟอร์ม</span></div>
      <div class="row"><span class="chip ok">0 โทเคน 100%</span><span class="t">ระบบวิเคราะห์สถิติ, กลยุทธ์, เป้าหมาย 4 แพลตฟอร์ม, แจ้งเตือนมุมจอคอม และซิงก์ข้อมูลทั้งหมดรันในเครื่องฟรี ไม่มีค่า API รายเดือน</span></div>
    </div>
  </div>`;
};

R.about = function(){
  const hl = APP.health || {};
  const doc = APP.doctor || {};
  const lic = (hl.license || APP.license || {});
  const cnt = hl.counts || {};
  return pageHead('สถานะระบบ & System Doctor', 'ตรวจสอบความสมบูรณ์ของฐานข้อมูล SQLite, ลิขสิทธิ์ขายขาด และจุดสำรองข้อมูลแบบเรียลไทม์',
    `<button type="button" class="ghost" id="ab-reload">${svg('refresh')} ตรวจใหม่</button>`) + `
  <div class="grid g2">
    <div class="card">
      <h3>${svg('info')} ข้อมูลเซิร์ฟเวอร์จริง</h3>
      <div class="row"><span class="dim">เวอร์ชันระบบ</span><b style="margin-left:auto">PulseMetrics Business v${E(hl.version||'3.2.0')}</b></div>
      <div class="row"><span class="dim">สถานะลิขสิทธิ์</span><span class="chip ${lic.status==='verified'?'ok':'warn'}" style="margin-left:auto">${E(lic.message||'กำลังตรวจสอบ')}</span></div>
      <div class="row"><span class="dim">โหมด SQLite</span><b style="margin-left:auto">${E(hl.journal_mode||'WAL')} (${hl.db_size_kb||0} KB)</b></div>
      <div class="row"><span class="dim">พื้นที่ว่างดิสก์ / NAS</span><b style="margin-left:auto">${hl.disk_free_gb||0} GB / ${hl.disk_total_gb||0} GB</b></div>
      <div class="row"><span class="dim">ข้อมูลในฐานข้อมูล</span><span class="dim" style="margin-left:auto">${fmt(cnt.workspaces)} บริษัท · ${fmt(cnt.leads)} ลีด · ${fmt(cnt.posts)} โพสต์ · ${fmt(cnt.daily_metrics)} แถวสถิติ</span></div>
    </div>
    <div class="card">
      <h3>${svg('wrench')} ผลตรวจ System Doctor (${doc.passed||0}/${doc.total||7} ผ่าน)</h3>
      ${(doc.checks || []).map(ch => `<div class="row"><span class="chip ${ch.ok?'ok':'warn'}">${ch.ok?'ผ่าน':'เตือน'}</span><div class="t"><b>${E(ch.label)}</b><div class="dim">${E(ch.detail)}</div></div></div>`).join('') || '<div class="dim">กำลังตรวจสุขภาพระบบ…</div>'}
    </div>
  </div>`;
};
W.about = function(){
  if (!APP.loaded.settings) loadSettingsData(false);
  if ($('ab-reload')) $('ab-reload').onclick = () => loadSettingsData(true);
};

// Contextual Sub-Sidebar handler for DM & Inbox
window.PM_SUB_HANDLER = function(ns, val){
  if (ns === 'dmf') { DM_F = val; prefs.dmF = val; savePrefs(); renderPage(); return; }
  if (ns === 'dm') {
    if (val === 'new') openNewLeadModal();
    else if (val === 'quick') { DM_QBOX = !DM_QBOX; renderPage(); }
    else if (val === 'pitch') {
      const rc = dmLsGet('ratecard', RC_DEFAULT);
      const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {name:'PulseMetrics'};
      const txt = `สวัสดีครับ จาก ${curWs.name}\n${rc.tagline}\n\nแพ็กเกจและเรทราคาเบื้องต้น:\n` + (rc.items||[]).map(x=>`• ${x.name}: ฿${fmt(x.price)}`).join('\n') + `\n\nติดต่อ: ${rc.contact}`;
      copyTextSafe(txt); toast('คัดลอกสรุปข้อมูล & แพ็กเกจสินค้าแล้ว ✓', 'ok');
    }
    else if (val === 'kit') { downloadMediaKitPng(); toast('บันทึกภาพ Media Kit PNG แล้ว ✓', 'ok'); }
    return;
  }
  if (ns === 'ib') {
    if (val === 'open' || val === 'done' || val === 'all') { IB_VIEW = 'list'; IB_F = val; prefs.ibF = val; savePrefs(); IB_SEL = 0; }
    else if (val === 'miner' || val === 'viplb') { IB_VIEW = val; }
    else if (val === 'q') { IB_VIEW = 'list'; IB_Q = !IB_Q; }
    else if (val === 'req') { IB_VIEW = 'list'; IB_REQ = !IB_REQ; }
    else if (val === 'vip') { IB_VIEW = 'list'; IB_VIP = !IB_VIP; }
    renderPage();
  }
};

// Boot the unified production suite!
if (typeof window.PM_BOOT === 'function') window.PM_BOOT();


// ============================================================================
// v364 — Universal importer drop-zone · Setup Wizard · Google OAuth 1-click · Sheets custom-tab mode · HTTPS Tunnel
// ============================================================================
function baseUrl(){
  return APP.publicBase || ((location.origin && location.origin !== 'null') ? location.origin : 'http://127.0.0.1:8090');
}
function copyText(t, okMsg){
  const done = () => toast(okMsg || 'คัดลอกแล้ว ✓', 'ok');
  try {
    if (navigator.clipboard && window.isSecureContext !== false) { navigator.clipboard.writeText(t).then(done, () => fallbackCopy(t, done)); return; }
  } catch(e){}
  fallbackCopy(t, done);
}
function fallbackCopy(t, done){
  const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch(e){ toast('คัดลอกไม่ได้ — ลองเลือกข้อความแล้วกด Ctrl+C', 'warn'); }
  ta.remove();
}
function b64OfFile(f){
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      const bytes = new Uint8Array(fr.result); let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      res(btoa(bin));
    };
    fr.onerror = () => rej(fr.error);
    fr.readAsArrayBuffer(f);
  });
}

// ---------- Universal CSV / Excel importer (one shared drop-zone for Settings, Stats and Home) ----------
function importCardInner(){
  return `
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <label id="imp-zone" title="คลิกเลือกไฟล์ หรือลากไฟล์มาวางบนปุ่ม · รองรับ TikTok Studio · YouTube Studio · Meta Business Suite · GA4 ตรวจรูปแบบให้อัตโนมัติ (ฟรี 0 โทเคน) · .csv .tsv .xlsx เลือกได้หลายไฟล์" style="display:inline-flex;align-items:center;gap:6px;border:1px dashed var(--bd);border-radius:10px;padding:7px 14px;font-size:13px;font-weight:600;cursor:pointer;background:var(--surf3)">
        ${svg('download')} นำเข้าไฟล์ CSV / Excel
        <input type="file" id="imp-file" multiple accept=".csv,.tsv,.txt,.xlsx,.xlsm" style="display:none">
      </label>
      <span class="dim" style="font-size:12px">ลากไฟล์มาวางบนปุ่มได้ · TikTok · YouTube · Meta · GA4</span>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-left:auto">
        <select id="imp-fmt" style="font-size:12px;padding:4px 6px"><option value="">ตรวจอัตโนมัติ</option><option value="tiktok">TikTok Studio</option><option value="youtube">YouTube Studio</option><option value="facebook">Meta Business Suite (Facebook)</option><option value="instagram">Instagram</option><option value="ga4">GA4</option></select>
        <input type="number" id="imp-fol" placeholder="ผู้ติดตามตอนนี้ (ถ้ามี)" style="width:150px;padding:4px 8px;font-size:12px">
      </div>
    </div>
    <div id="imp-res" style="margin-top:8px;display:grid;gap:5px"></div>`;
}
function bindImportDrop(){
  const z = $('imp-zone'), inp = $('imp-file');
  if (!z || !inp) return;
  const run = async files => {
    const out = $('imp-res'); out.innerHTML = '';
    let anyOk = false;
    for (const f of files) {
      const row = document.createElement('div'); row.className = 'dim'; row.textContent = `กำลังนำเข้า ${f.name}…`; out.appendChild(row);
      try {
        const data_b64 = await b64OfFile(f);
        const r = await api('/api/connectors/import-file', {method:'POST', body:{filename:f.name, data_b64, format:$('imp-fmt').value, followers:Number($('imp-fol').value || 0)}});
        const ok = !!(r && r.ok); anyOk = anyOk || ok;
        row.innerHTML = `<span class="chip ${ok?'ok':'warn'}">${ok?'สำเร็จ':'ไม่สำเร็จ'}</span> <b>${E(f.name)}</b> — ${E((r && (r.message || r.error)) || 'ไม่ทราบสาเหตุ')}${ok ? ` <span class="dim">(ตรวจพบ: ${E(r.format_label)} · ${r.rows} แถว)</span>` : ''}`;
      } catch(e) { row.innerHTML = `<span class="chip warn">ผิดพลาด</span> ${E(f.name)} — อ่านไฟล์ไม่ได้`; }
    }
    if (anyOk) { resetWorkspaceCache(); loadDash(true); loadPostsAndCalendar(true); }
  };
  inp.onchange = () => { if (inp.files.length) run([...inp.files]); inp.value = ''; };
  ['dragenter','dragover'].forEach(ev => z.addEventListener(ev, e => { e.preventDefault(); z.style.borderColor = 'var(--ac)'; }));
  ['dragleave','drop'].forEach(ev => z.addEventListener(ev, e => { e.preventDefault(); z.style.borderColor = 'var(--bd)'; }));
  z.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) run([...e.dataTransfer.files]); });
}
function mountImportDrop(){
  const pg = $('page');
  if (!pg || $('imp-wrap') || !hasPerm('sync')) return;
  const d = document.createElement('div');
  d.id = 'imp-wrap'; d.className = 'card'; d.style.marginTop = '14px';
  d.innerHTML = importCardInner();
  pg.appendChild(d);
  bindImportDrop();
}

// ---------- Setup Wizard ----------
const WIZ = {
  google: {label:'Google (GA4 · Search Console · YouTube · Sheets)', logo:'ga4', test:'google_oauth', stKey:'google', steps:[
    {t:'สร้าง OAuth Client (ชนิด Desktop app) แล้ววางไฟล์ client_secret.json', link:'https://console.cloud.google.com/apis/credentials', ll:'เปิด Google Cloud Credentials', field:'wz-gclient'},
    {t:'เปิดใช้ API 4 ตัว (กด Enable ทีละตัว)', links:[['GA4 Data','https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com'],['Search Console','https://console.cloud.google.com/apis/library/searchconsole.googleapis.com'],['YouTube Analytics','https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com'],['Sheets','https://console.cloud.google.com/apis/library/sheets.googleapis.com']]},
    {t:'กดเชื่อมต่อ Google 1 คลิก แล้วติ๊กอนุญาตทุกช่อง (ใช้บัญชีเดียวได้ทั้ง 4 บริการ)', act:'wz-gconnect', al:'เชื่อมต่อ Google 1 คลิก'},
    {t:'กรอก GA4 Property ID / Search Console URL / Sheet ID ในช่องด้านล่างของหน้านี้ แล้วกดบันทึก'},
  ]},
  facebook: {label:'Facebook Page', logo:'fb', test:'facebook', stKey:'facebook', steps:[
    {t:'เปิด Graph API Explorer แล้วสร้าง Page Access Token', link:'https://developers.facebook.com/tools/explorer/', ll:'เปิด Graph API Explorer'},
    {t:'ใส่ Facebook Page ID + Page Access Token ในช่องด้านล่าง แล้วกดบันทึก'},
  ]},
  instagram: {label:'Instagram', logo:'ig', test:'instagram', stKey:'instagram', steps:[
    {t:'สร้างแอปและขอ Instagram Access Token (บัญชี Business/Creator)', link:'https://developers.facebook.com/apps/', ll:'เปิด Meta for Developers'},
    {t:'ใส่ Instagram Account ID + Access Token ในช่องด้านล่าง แล้วกดบันทึก'},
  ]},
  youtube: {label:'YouTube (API Key)', logo:'yt', test:'youtube', stKey:'youtube', steps:[
    {t:'สร้าง API Key และเปิด YouTube Data API v3', link:'https://console.cloud.google.com/apis/credentials', ll:'เปิด Google Cloud Credentials'},
    {t:'ใส่ Channel ID + API Key ในช่องด้านล่าง แล้วกดบันทึก'},
  ]},
  tiktok: {label:'TikTok (ล็อกอิน Chrome หรือนำเข้าไฟล์)', logo:'tt', test:'browser_tiktok', stKey:'browser_tiktok', steps:[
    {t:'กดล็อกอิน TikTok ใน Chrome (ปิดหน้าต่างเมื่อล็อกอินเสร็จ)', act:'wz-brlogin-tiktok', al:'ล็อกอิน TikTok'},
    {t:'หรือส่งออกไฟล์จาก TikTok Studio แล้วลากวางในกล่องนำเข้าไฟล์ด้านล่าง', link:'https://www.tiktok.com/tiktokstudio/analytics', ll:'เปิด TikTok Studio'},
  ]},
  line: {label:'LINE OA Webhook', logo:'line', test:'line', stKey:'line', steps:[
    {t:'เปิด LINE Developers Console แล้วคัดลอก Channel Secret', link:'https://developers.line.biz/console/', ll:'เปิด LINE Developers'},
    {t:'ใส่ Channel Secret ในช่องด้านล่าง แล้วกดบันทึก'},
    {t:'เปิด HTTPS Tunnel (การ์ดด้านล่าง) แล้ววาง LINE Webhook URL ในหน้า LINE Console'},
  ]},
};
function wizardCard(){
  const sel = Array.isArray(prefs.wizSel) ? prefs.wizSel : [];
  const stat = APP.connStatus || {};
  const g = APP.googleOauth || {};
  const light = (ok, unknown) => `<span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${unknown?'#9aa3b2':ok?'#22c55e':'#ef4444'};vertical-align:middle"></span>`;
  const chips = Object.entries(WIZ).map(([k, w]) => `<button type="button" class="tab-btn ${sel.includes(k)?'on':''}" data-wzsel="${k}" style="padding:4px 10px;font-size:12px">${plogo(w.logo,14)} ${E(w.label.split(' (')[0])}</button>`).join('');
  const body = sel.map(k => {
    const w = WIZ[k]; const ok = k === 'google' ? (stat.google_oauth || stat.google) : stat[w.stKey];
    const tr = (APP.wizTest || {})[k];
    return `<div class="card" style="padding:12px;background:var(--surf3);margin-top:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <b>${light(tr ? tr.ok : ok, !tr && stat.google === undefined)} ${plogo(w.logo,16)} ${E(w.label)}</b>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          ${tr ? `<span class="chip ${tr.ok?'ok':'warn'}" style="max-width:380px;white-space:normal">${E(tr.msg)}</span>` : ''}
          <button type="button" class="ghost" data-wztest="${k}" style="padding:3px 10px;font-size:12px">ทดสอบการเชื่อมต่อ</button>
        </div>
      </div>
      ${w.steps.map((s, i) => `<div class="row" style="align-items:flex-start"><span class="chip ac">ขั้น ${i+1}</span><div class="t" style="flex:1">${E(s.t)}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:5px;align-items:center">
          ${s.link ? `<a href="${E(s.link)}" target="_blank" rel="noopener" class="chip" style="text-decoration:none">${E(s.ll)} ↗</a>` : ''}
          ${(s.links||[]).map(([n,u]) => `<a href="${E(u)}" target="_blank" rel="noopener" class="chip" style="text-decoration:none">${E(n)} ↗</a>`).join('')}
          ${s.act ? `<button type="button" id="${s.act}" style="padding:3px 10px;font-size:12px">${E(s.al)}</button>` : ''}
        </div>
        ${s.field ? `<textarea id="${s.field}" rows="2" style="margin-top:6px;width:100%" placeholder='${stat.google_oauth_client ? 'มี OAuth Client แล้ว (วางใหม่เพื่อเปลี่ยน)' : 'วางเนื้อหา client_secret.json ที่นี่'}'></textarea>` : ''}
        ${s.act === 'wz-gconnect' && g.state ? `<div class="dim" style="margin-top:5px">${E(g.message||'')}${g.auth_url && g.state==='waiting' ? ` · <a href="${E(g.auth_url)}" target="_blank" rel="noopener">เปิดหน้าอนุญาตด้วยตัวเอง</a>` : ''}</div>` : ''}
      </div></div>`).join('')}
    </div>`;
  }).join('');
  return `<div class="card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div><b>${svg('link')} Setup Wizard — ตั้งค่าทีละขั้น</b><div class="dim" style="font-size:12px">เลือกช่องทางที่คุณมี แล้วทำตามขั้นตอน ไฟ <span style="color:#22c55e">เขียว</span> = พร้อมใช้ · <span style="color:#ef4444">แดง</span> = ยังไม่ผ่าน · เทา = ยังไม่ได้ทดสอบ</div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${chips}</div>
    </div>
    ${body || '<div class="dim" style="margin-top:8px">กดเลือกช่องทางด้านบนเพื่อเริ่ม (เลือกไว้จะจำให้ในเครื่องนี้)</div>'}
  </div>`;
}
function bindWizard(){
  $('page').querySelectorAll('[data-wzsel]').forEach(b => b.onclick = () => {
    const k = b.dataset.wzsel; const a = Array.isArray(prefs.wizSel) ? prefs.wizSel.slice() : [];
    const i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else a.push(k);
    prefs.wizSel = a; savePrefs(); renderPage();
  });
  $('page').querySelectorAll('[data-wztest]').forEach(b => b.onclick = async () => {
    const k = b.dataset.wztest; const w = WIZ[k];
    let plat = w.test;
    if (k === 'google' && !(APP.connStatus || {}).google_oauth) plat = 'ga4';
    b.disabled = true; b.textContent = 'กำลังทดสอบ…';
    const r = await api('/api/connectors/test', {method:'POST', body:{platform: plat}});
    APP.wizTest = Object.assign(APP.wizTest || {}, {[k]: {ok: !!(r && r.ok), msg: (r && (r.message || r.error)) || 'ทดสอบไม่สำเร็จ'}});
    const st = await api('/api/connectors/status'); if (st && st.ok) APP.connStatus = st.status;
    renderPage();
  });
  const gc = $('wz-gconnect');
  if (gc) gc.onclick = async () => {
    const cj = ($('wz-gclient') && $('wz-gclient').value.trim()) || '';
    const r = await api('/api/connectors/google-oauth', {method:'POST', body:{action:'start', client_json: cj}});
    if (!r || !r.ok) return toast((r && r.error) || 'เริ่มเชื่อมต่อ Google ไม่สำเร็จ', 'warn');
    APP.googleOauth = {state:'waiting', message: r.message, auth_url: r.auth_url}; renderPage();
    toast(r.message || 'เปิดหน้าต่าง Google แล้ว', 'ok');
    pollGoogleOauth();
  };
  const tl = $('wz-brlogin-tiktok');
  if (tl) tl.onclick = async () => {
    const r = await api('/api/connectors/browser/login', {method:'POST', body:{platform:'tiktok'}});
    toast((r && (r.message || r.error)) || 'เปิด Chrome แล้ว', r && r.ok ? 'ok' : 'warn');
  };
}
async function pollGoogleOauth(){
  for (let i = 0; i < 160; i++) {
    await new Promise(r => setTimeout(r, 2000));
    if (getCurTab() !== 'settings') return;
    const r = await api('/api/connectors/google-oauth');
    if (!r || !r.ok) continue;
    if (r.state === 'waiting') continue;
    APP.googleOauth = r;
    toast(r.message || 'เสร็จสิ้น', r.state === 'done' ? 'ok' : 'warn');
    if (r.state === 'done') { await loadSettingsData(true); } else renderPage();
    return;
  }
}

// ---------- Google Sheets: standard 6 tabs OR custom tab in the customer's existing sheet ----------
function sheetsCard(){
  const sc = APP.sheetCfg;
  if (!sc) return '';
  const ws = APP.ws || {};
  const sid = (ws.gsheet_id || '').trim();
  const freq = (ws.gsheet_sync_freq || 'daily').toLowerCase();
  const st = sc.settings, cat = (sc.catalog[st.dataset] || {cols:[]});
  const f = sc.formulas || {};
  const custom = st.mode === 'custom';
  return `<div class="card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div><b style="display:inline-flex;align-items:center;gap:6px">${plogo('sheets',18)} Google Sheets — ซิงก์ข้อมูลอัตโนมัติ</b><div class="dim" style="font-size:12px">${sid ? `ผูกชีตแล้ว (<code>${E(sid.slice(0,14))}…</code>)` : 'ยังไม่มี Sheet ID — กดสร้างชีตใหม่ 1 คลิกได้เลย หรือวาง ID ชีตเดิมด้านบน'} · ฟรี 0 โทเคน</div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <button type="button" id="sh-create" style="padding:4px 10px;font-size:12px">${svg('plus')} สร้างชีตใหม่ 1 คลิก</button>
        ${sid ? `<a id="sh-open" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(sid)}/edit" target="_blank" rel="noopener" class="chip ok" style="text-decoration:none;padding:4px 10px;font-size:12px">เปิด Google Sheet ↗</a>` : ''}
        <button type="button" class="ghost" id="sh-test" style="padding:4px 10px;font-size:12px">ทดสอบ Sheets</button>
        <button type="button" class="ghost" id="sh-push" style="padding:4px 10px;font-size:12px">${svg('refresh')} ส่งเข้าชีตตอนนี้</button>
      </div>
    </div>
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
      <label style="display:inline-flex;gap:6px;align-items:center"><input type="radio" name="sh-mode" value="standard" ${!custom?'checked':''}> โหมดมาตรฐาน — 6 แท็บสำเร็จรูป</label>
      <label style="display:inline-flex;gap:6px;align-items:center"><input type="radio" name="sh-mode" value="custom" ${custom?'checked':''}> โหมดแท็บกำหนดเองใน Sheet เดิมของคุณ</label>
      <label style="display:inline-flex;gap:6px;align-items:center;margin-left:auto;font-size:12.5px;white-space:nowrap"><span class="dim" style="white-space:nowrap">ซิงก์อัตโนมัติ:</span>
        <select id="sh-freq" style="width:auto;font-size:12px;padding:4px 8px">
          <option value="daily" ${freq==='daily'?'selected':''}>ทุกวัน (08:00)</option>
          <option value="hourly" ${freq==='hourly'?'selected':''}>ทุกชั่วโมง</option>
          <option value="manual" ${freq==='manual'?'selected':''}>ส่งเองเมื่อกดปุ่ม</option>
        </select>
      </label>
    </div>
    ${custom ? `<div class="grid g2" style="gap:9px">
      <div><label class="dim">ชื่อแท็บที่จะส่งเข้า (ไม่แตะแท็บอื่น)</label><input id="sh-tab" value="${E(st.tab)}"></div>
      <div><label class="dim">ข้อมูลที่ส่ง</label><select id="sh-ds">${Object.entries(sc.catalog).map(([k,v]) => `<option value="${k}" ${st.dataset===k?'selected':''}>${E(v.label)}</option>`).join('')}</select></div>
      <div><label class="dim">วิธีเขียน</label><select id="sh-write"><option value="overwrite" ${st.write==='overwrite'?'selected':''}>เขียนทับแท็บนี้ทุกครั้ง</option><option value="append" ${st.write==='append'?'selected':''}>ต่อท้ายแถวใหม่ (Append, วันละ 1 ครั้งต่อรายการ)</option></select></div>
      <div class="dim" style="font-size:12px;align-self:end">${st.write==='append' ? 'โหมดต่อท้ายจะใส่คอลัมน์รหัสเชื่อมข้อมูลและ “ซิงก์เมื่อ” ให้อัตโนมัติ และจะไม่ลงซ้ำในวันเดียวกัน' : 'ข้อมูลทั้งหมดถูกเขียนใหม่ในแท็บนี้เท่านั้น'}</div>
    </div>
    <div style="margin-top:8px"><label class="dim">เลือกคอลัมน์ที่ต้องการส่ง</label>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px">${cat.cols.map(c => `<label style="display:inline-flex;gap:5px;align-items:center;font-size:13px"><input type="checkbox" data-shcol="${c.key}" ${st.columns.includes(c.key)?'checked':''}> ${E(c.label)}</label>`).join('')}</div></div>
    <div style="margin-top:9px"><button type="button" id="sh-save">${svg('save')} บันทึกโหมด Sheets</button></div>
    <div style="border-top:1px solid var(--bd);margin-top:10px;padding-top:9px">
      <b style="font-size:13px">สูตรสำเร็จรูปสำหรับ Sheet เดิมของคุณ</b>
      <div class="dim" style="font-size:12px;margin:3px 0 6px">${(f.notes||[]).map(E).join('<br>')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
        <button type="button" class="ghost" data-shcopy="${E(f.importrange||'')}" style="padding:3px 9px;font-size:12px">คัดลอก IMPORTRANGE (,)</button>
        <button type="button" class="ghost" data-shcopy="${E(f.importrange_semicolon||'')}" style="padding:3px 9px;font-size:12px">IMPORTRANGE (;)</button>
      </div>
      <code style="display:block;font-size:11.5px;word-break:break-all;margin-bottom:6px">${E(f.importrange||'')}</code>
      ${(f.columns||[]).map(c => `<div class="row" style="padding:3px 0"><span class="chip" style="min-width:34px;text-align:center">${E(c.letter)}</span><div class="t" style="flex:1;font-size:12px"><b>${E(c.header)}</b> <code style="word-break:break-all">${E(c.xlookup)}</code></div>
        <button type="button" class="ghost" data-shcopy="${E(c.xlookup)}" style="padding:2px 8px;font-size:11px">XLOOKUP</button>
        <button type="button" class="ghost" data-shcopy="${E(c.xlookup_importrange)}" style="padding:2px 8px;font-size:11px">+IMPORTRANGE</button></div>`).join('')}
    </div>` : '<div class="dim" style="font-size:12px">ส่งออกครบ 6 แท็บมาตรฐาน: ภาพรวม · เว็บไซต์ GA4 · โพสต์และยอดทัก · Facebook · YouTube · เป้าหมายบริษัท</div>'}
  </div>`;
}
function bindSheets(){
  const sc = APP.sheetCfg; if (!sc) return;
  const st = sc.settings;
  $('page').querySelectorAll('input[name="sh-mode"]').forEach(r => r.onchange = () => { st.mode = r.value; renderPage(); });
  if ($('sh-ds')) $('sh-ds').onchange = () => { st.dataset = $('sh-ds').value; st.columns = ((sc.catalog[st.dataset].cols || []).slice(0, 4)).map(c => c.key); st.tab = $('sh-tab').value; st.write = $('sh-write').value; renderPage(); };
  if ($('sh-write')) $('sh-write').onchange = () => { st.write = $('sh-write').value; st.tab = $('sh-tab').value; renderPage(); };
  $('page').querySelectorAll('[data-shcopy]').forEach(b => b.onclick = () => copyText(b.dataset.shcopy));
  if ($('sh-save')) $('sh-save').onclick = async () => {
    const body = {mode: st.mode, dataset: $('sh-ds').value, tab: $('sh-tab').value.trim(), write: $('sh-write').value,
      columns: [...$('page').querySelectorAll('[data-shcol]')].filter(x => x.checked).map(x => x.dataset.shcol)};
    if (!body.columns.length) return toast('เลือกอย่างน้อย 1 คอลัมน์', 'warn');
    const r = await api('/api/connectors/sheets-settings', {method:'POST', body});
    if (r && r.ok) { APP.sheetCfg = r; toast('บันทึกโหมด Sheets แล้ว ✓', 'ok'); renderPage(); } else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
  if ($('sh-create')) $('sh-create').onclick = async () => {
    const btn = $('sh-create');
    btn.disabled = true; btn.textContent = 'กำลังสร้างชีต…';
    const r = await api('/api/connectors/gsheets/create', {method:'POST', body:{sync_now:true}});
    btn.disabled = false; btn.innerHTML = svg('plus') + ' สร้างชีตใหม่ 1 คลิก';
    if (r && r.ok) {
      toast(r.message || 'สร้าง Google Sheet เรียบร้อย ✓', 'ok');
      await loadSettingsData(true);
    } else {
      toast((r && (r.error || r.message)) || 'สร้าง Google Sheet ไม่สำเร็จ', 'warn');
      if (r && r.needs_oauth) {
        const a = Array.isArray(prefs.wizSel) ? prefs.wizSel.slice() : [];
        if (!a.includes('google')) { a.push('google'); prefs.wizSel = a; savePrefs(); renderPage(); }
      }
    }
  };
  if ($('sh-freq')) $('sh-freq').onchange = async () => {
    const val = $('sh-freq').value;
    const r = await api('/api/workspace', {method:'POST', body:{gsheet_sync_freq: val}});
    if (r && r.ok) { if (APP.ws) APP.ws.gsheet_sync_freq = val; toast('บันทึกความถี่ซิงก์ Google Sheets แล้ว ✓', 'ok'); }
    else toast((r && r.error) || 'บันทึกไม่สำเร็จ', 'warn');
  };
  if ($('sh-test')) $('sh-test').onclick = async () => {
    const r = await api('/api/connectors/test', {method:'POST', body:{platform:'gsheets'}});
    toast((r && (r.message || r.error)) || 'ทดสอบแล้ว', r && r.ok ? 'ok' : 'warn');
  };
  if ($('sh-push')) $('sh-push').onclick = async () => {
    if (st.mode === 'custom' && $('sh-save')) $('sh-save').click();
    toast('กำลังส่งข้อมูลเข้า Google Sheets…', 'ok');
    const r = await api('/api/export/gsheets', {method:'POST', body:{preset:prefs.rangePreset, start:prefs.rangeStart, end:prefs.rangeEnd, compare:prefs.rangeCompare}});
    toast((r && (r.message || r.error)) || 'ส่งแล้ว', r && r.ok ? 'ok' : 'warn');
  };
}

// ---------- Public Base URL + HTTPS Tunnel ----------
function tunnelCard(){
  const t = APP.tunnel;
  if (!t) return `<div class="card" style="margin-bottom:14px"><div class="dim">Webhook: LINE <code>${E(baseUrl())}/api/webhook/line/${(APP.ws||{}).id||1}</code></div></div>`;
  const wsId = (APP.ws || {}).id || 1;
  const base = t.base || baseUrl();
  const https = /^https:\/\//.test(base);
  const urls = [['LINE Webhook', `${base}/api/webhook/line/${wsId}`], ['Facebook Webhook', `${base}/api/webhook/facebook/${wsId}`], ['ลิงก์ติดตามตัวอย่าง', `${base}/go/รหัสโพสต์`]];
  return `<div class="card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div><b>${svg('link')} Public URL &amp; HTTPS Tunnel (LINE / Facebook Webhook · ลิงก์ /go/)</b>
        <div class="dim" style="font-size:12px">ลำดับที่ใช้: Public Base URL ที่ตั้งเอง → URL ของ Tunnel → ที่อยู่ที่เปิดแอปอยู่</div></div>
      <span class="chip ${t.running?'ok':''}">${t.running?'● Tunnel เปิดอยู่':'Tunnel ปิดอยู่'}</span>
    </div>
    <div class="grid g2" style="gap:10px">
      <div><label class="dim">Public Base URL (NAS / โดเมนของลูกค้า)</label>
        <div style="display:flex;gap:6px"><input id="tn-base" value="${E(t.public_base_url||'')}" placeholder="https://pulse.yourdomain.com"><button type="button" class="ghost" id="tn-savebase" style="padding:4px 10px;font-size:12px">บันทึก</button></div></div>
      <div><label class="dim">Cloudflare Quick Tunnel (ฟรี ไม่ต้องมีโดเมน)</label>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          ${t.running ? `<button type="button" id="tn-stop" style="background:var(--bad);color:#fff;padding:4px 12px;font-size:12px">ปิด Tunnel</button>` : `<button type="button" id="tn-start" style="padding:4px 12px;font-size:12px" ${t.installed?'':'disabled'}>เปิด HTTPS Tunnel</button>`}
          ${t.running && t.tunnel_url ? `<code style="font-size:12px">${E(t.tunnel_url)}</code>` : ''}
        </div></div>
    </div>
    ${!t.installed ? `<div class="dim" style="margin-top:7px;color:var(--warn)">ยังไม่พบ cloudflared — ติดตั้งด้วย <code>${E(t.install_hint)}</code> แล้วเปิดแอปใหม่ <button type="button" class="ghost" data-shcopy="${E(t.install_hint)}" style="padding:1px 7px;font-size:11px">คัดลอกคำสั่ง</button></div>` : ''}
    ${!t.require_login ? `<div class="dim" style="margin-top:7px;color:var(--warn)">⚠ ต้องเปิด Login Gate (แท็บ แบรนด์ &amp; ความปลอดภัย) ก่อนเปิด Tunnel — มิฉะนั้นใครก็เปิดแดชบอร์ดผ่าน URL สาธารณะได้</div>` : ''}
    ${t.running ? `<div class="dim" style="margin-top:7px">URL ของ Quick Tunnel จะเปลี่ยนทุกครั้งที่เปิดใหม่ — ต้องนำ Webhook ใหม่ไปวางใน LINE/Facebook ทุกครั้ง (อยากได้ URL คงที่ให้ตั้ง Public Base URL ของโดเมนตัวเอง)</div>` : ''}
    <div style="margin-top:8px;display:grid;gap:5px">
      ${urls.map(([n,u]) => `<div class="row" style="padding:2px 0"><span class="chip" style="min-width:118px;text-align:center">${E(n)}</span><code style="flex:1;font-size:12px;word-break:break-all">${E(u)}</code><button type="button" class="ghost" data-shcopy="${E(u)}" style="padding:2px 9px;font-size:11.5px">คัดลอก</button></div>`).join('')}
      ${https ? '' : '<div class="dim" style="font-size:12px;color:var(--warn)">LINE/Facebook ต้องใช้ https:// สาธารณะ — เปิด Tunnel หรือตั้ง Public Base URL ก่อน</div>'}
    </div>
  </div>`;
}
function bindTunnel(){
  $('page').querySelectorAll('[data-shcopy]').forEach(b => { if (!b.onclick) b.onclick = () => copyText(b.dataset.shcopy); });
  const refresh = async () => {
    const t = await api('/api/tunnel'); if (t && t.ok) { APP.tunnel = t; APP.publicBase = t.base; }
    renderPage();
  };
  if ($('tn-savebase')) $('tn-savebase').onclick = async () => {
    const r = await api('/api/tunnel', {method:'POST', body:{action:'set_base', public_base_url:$('tn-base').value.trim()}});
    toast(r && r.ok ? 'บันทึก Public Base URL แล้ว ✓' : ((r && r.error) || 'บันทึกไม่สำเร็จ'), r && r.ok ? 'ok' : 'warn');
    refresh();
  };
  if ($('tn-start')) $('tn-start').onclick = async () => {
    $('tn-start').disabled = true; $('tn-start').textContent = 'กำลังเปิด…';
    const r = await api('/api/tunnel', {method:'POST', body:{action:'start'}});
    toast((r && (r.message || r.error)) || 'ดำเนินการแล้ว', r && r.ok ? 'ok' : 'warn');
    refresh();
  };
  if ($('tn-stop')) $('tn-stop').onclick = async () => {
    const r = await api('/api/tunnel', {method:'POST', body:{action:'stop'}});
    toast((r && r.message) || 'ปิดแล้ว', 'ok'); refresh();
  };
}

// Per-source sync result list (shown after "ซิงก์ทุกช่อง")
function syncResultsHtml(){
  const rs = APP.lastSync;
  if (!rs || !rs.length) return '';
  return `<div class="card" style="margin-bottom:14px"><b>ผลซิงก์ล่าสุดแยกแต่ละแหล่ง</b>
    <div style="display:grid;gap:4px;margin-top:6px">${rs.map(r => `<div class="row" style="padding:2px 0"><span class="chip ${r.ok?'ok':r.skipped?'':'warn'}" style="min-width:110px;text-align:center">${E(r.label || r.platform)}</span><span class="t" style="font-size:12.5px">${E(r.message)}</span></div>`).join('')}</div></div>`;
}

// ---------- Supabase webhook relay (permanent HTTPS URL for LINE / Facebook, works while the app is closed) ----------
function relayCard(){
  const cs = (APP.ws || {}).api_config_status || {};
  const rl = APP.relay || {};
  const urls = rl.urls || {};
  const ok = k => (cs[k] && cs[k].configured);
  return `<div class="card" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div><b>${svg('link')} Supabase Relay — URL Webhook ถาวร (ไม่ต้องเปิด Tunnel · รับแชทได้แม้ปิดแอป)</b>
        <div class="dim" style="font-size:12px">Supabase รับ LINE/Facebook ไว้ให้ แอปจะดึงเข้า CRM ทุก ~5 นาที และตอนกดซิงก์ทุกช่อง · ฟรีตามแพ็กเกจ Free ของ Supabase</div></div>
      <span class="chip ${rl.configured?'ok':''}">${rl.configured?'ตั้งค่าแล้ว':'ยังไม่ตั้งค่า'}</span>
    </div>
    <div class="grid g2" style="gap:9px">
      <div><label class="dim">Supabase Project URL</label><input id="rl-url" value="${E((cs.supabase_url && cs.supabase_url.preview) || '')}" placeholder="https://xxxx.supabase.co"></div>
      <div><div style="display:flex;justify-content:space-between"><label class="dim">service_role key (ห้ามแชร์)</label>${ok('supabase_service_key') ? '<span class="chip ok">ตั้งค่าแล้ว</span>' : '<span class="chip warn">ยังไม่ใส่คีย์</span>'}</div><input type="password" id="rl-key" placeholder="เว้นว่าง = ใช้ของเดิม"></div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
      <button type="button" id="rl-save" style="padding:4px 10px;font-size:12px">${svg('save')} บันทึก</button>
      <button type="button" class="ghost" id="rl-test" style="padding:4px 10px;font-size:12px">ทดสอบ Supabase</button>
      <button type="button" class="ghost" id="rl-pull" style="padding:4px 10px;font-size:12px">${svg('refresh')} ดึงข้อความตอนนี้</button>
    </div>
    ${urls.line ? `<div style="margin-top:8px;display:grid;gap:5px">${[['LINE Webhook', urls.line], ['Facebook Webhook', urls.facebook]].map(([n,u]) => `<div class="row" style="padding:2px 0"><span class="chip" style="min-width:118px;text-align:center">${n}</span><code style="flex:1;font-size:12px;word-break:break-all">${E(u)}</code><button type="button" class="ghost" data-shcopy="${E(u)}" style="padding:2px 9px;font-size:11.5px">คัดลอก</button></div>`).join('')}</div>` : ''}
    <details style="margin-top:8px"><summary class="dim" style="cursor:pointer;font-size:12.5px">วิธีตั้งค่า (ทำครั้งเดียว · รองรับ npx ไม่ต้องติดตั้ง CLI ถาวร)</summary>
      <ol class="dim" style="font-size:12.5px;line-height:1.8;padding-left:18px;margin:6px 0">
        <li>สมัคร <a href="https://supabase.com/dashboard" target="_blank" rel="noopener">supabase.com</a> แล้วสร้างโปรเจกต์ใหม่ (แพ็กเกจ Free)</li>
        <li>เปิด <b>SQL Editor</b> ใน Supabase Dashboard แล้วรันไฟล์ <code>supabase/schema.sql</code> ในโฟลเดอร์แอป</li>
        <li>เปิด Command Prompt (cmd) ในโฟลเดอร์แอปแล้วล็อกอินครั้งเดียว: <code>npx supabase login</code> <button type="button" class="ghost" data-shcopy="npx supabase login" style="padding:1px 7px;font-size:11px">คัดลอก</button></li>
        <li>ผูกโปรเจกต์แล้ว Deploy Edge Function: <code>npx supabase link --project-ref &lt;project-ref&gt;</code> และ <code>npx supabase functions deploy webhook-relay --no-verify-jwt</code> <button type="button" class="ghost" data-shcopy="npx supabase functions deploy webhook-relay --no-verify-jwt" style="padding:1px 7px;font-size:11px">คัดลอก</button></li>
        <li>ตั้งค่า Secrets: <code>npx supabase secrets set LINE_CHANNEL_SECRET=... FB_VERIFY_TOKEN=... FB_APP_SECRET=...</code> <button type="button" class="ghost" data-shcopy="npx supabase secrets set LINE_CHANNEL_SECRET= FB_VERIFY_TOKEN= FB_APP_SECRET=" style="padding:1px 7px;font-size:11px">คัดลอก</button></li>
        <li>นำ <b>Project URL</b> และ <b>service_role key</b> (Project Settings &gt; API) มาวางในช่องด้านบน แล้วกด <b>บันทึก</b> → <b>ทดสอบ Supabase</b></li>
        <li>นำ Webhook URL ที่แสดงด้านบนไปวางใน LINE Developers และ Facebook (URL ถาวรไม่เปลี่ยนแม้ปิดแอป)</li>
      </ol></details>
  </div>`;
}
function bindRelay(){
  $('page').querySelectorAll('[data-shcopy]').forEach(b => { if (!b.onclick) b.onclick = () => copyText(b.dataset.shcopy); });
  const reload = async () => { const r = await api('/api/connectors/relay'); if (r && r.ok) APP.relay = r; await loadSettingsData(true); };
  if ($('rl-save')) $('rl-save').onclick = async () => {
    const creds = {};
    if ($('rl-url').value.trim()) creds.supabase_url = $('rl-url').value.trim().replace(/\/+$/, '');
    if ($('rl-key').value.trim()) creds.supabase_service_key = $('rl-key').value.trim();
    if (!Object.keys(creds).length) return toast('ยังไม่ได้กรอกอะไร', 'warn');
    const r = await api('/api/workspace', {method:'POST', body:{api_credentials: creds}});
    toast(r && r.ok ? 'บันทึก Supabase แล้ว ✓' : ((r && r.error) || 'บันทึกไม่สำเร็จ'), r && r.ok ? 'ok' : 'warn');
    reload();
  };
  if ($('rl-test')) $('rl-test').onclick = async () => {
    const r = await api('/api/connectors/relay', {method:'POST', body:{action:'test'}});
    toast((r && (r.message || r.error)) || 'ทดสอบแล้ว', r && r.ok ? 'ok' : 'warn');
  };
  if ($('rl-pull')) $('rl-pull').onclick = async () => {
    const r = await api('/api/connectors/relay', {method:'POST', body:{action:'pull'}});
    toast((r && (r.message || r.error)) || 'ดึงแล้ว', r && r.ok ? 'ok' : 'warn');
    if (r && r.ok && r.processed) { resetWorkspaceCache(); }
  };
}
window.baseUrl = baseUrl;
window.mountImportDrop = mountImportDrop;
})();
