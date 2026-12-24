/* PulseMetrics Business Suite — Live Core Engine (24 Mail Themes + Living FX + Motion + Real API Store) */
(function(){
'use strict';

const ICONS = {
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  chats: '<path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  anchor: '<circle cx="12" cy="5" r="3"/><path d="M12 22V8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  settings: '<path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  'check-circle': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  trend: '<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
  'arrow-left': '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
};

const FX = window.PM_THEME_FX || null;
if (FX && FX.injectThemeCss) FX.injectThemeCss();

const THEMES_ALL = (FX && FX.THEMES) || [
  {id:'pink',name:'ชมพูสว่าง',sub:'ค่าเริ่มต้น',dark:false,anim:false,sw1:'#f6f7fb',sw2:'#FF6FAE'},
  {id:'dark',name:'โหมดมืด',sub:'Midnight Pink',dark:true,anim:false,sw1:'#181b28',sw2:'#ff5ca0'},
  {id:'cyber',name:'ดาร์กไซเบอร์',sub:'Dark Cyan',dark:true,anim:false,sw1:'#131a2a',sw2:'#22d3ee'},
  {id:'ocean',name:'ฟ้าโอเชียน',sub:'Ocean Blue',dark:false,anim:false,sw1:'#f2f7fd',sw2:'#2563eb'},
  {id:'purple',name:'ม่วงลาเวนเดอร์',sub:'Lavender',dark:false,anim:false,sw1:'#f6f4fd',sw2:'#7c3aed'},
  {id:'mint',name:'เขียวมินต์',sub:'Mint Fresh',dark:false,anim:false,sw1:'#f2faf7',sw2:'#0d9488'},
  {id:'warm',name:'ครีมอุ่น',sub:'Warm Cream',dark:false,anim:false,sw1:'#f6f0e4',sw2:'#c2552d'},
  {id:'clay',name:'กลาส & เคลย์',sub:'Glass Clay',dark:false,anim:false,sw1:'#eef2ff',sw2:'#4f7cff'},
  {id:'obsidian',name:'โอบซิเดียนมะนาว',sub:'Obsidian Lime',dark:true,anim:false,sw1:'#11140f',sw2:'#a3e635'},
  {id:'stone',name:'สโตน & ส้มอิฐ',sub:'Stone Bento',dark:false,anim:false,sw1:'#f7f5f2',sw2:'#d9521e'},
  {id:'mono',name:'โมโนโครม',sub:'Corbel Mono',dark:false,anim:false,sw1:'#f5f6f8',sw2:'#111111'},
  {id:'copper',name:'คอปเปอร์กลาส',sub:'Copper Glass',dark:false,anim:false,sw1:'#f4e6dc',sw2:'#e05a3a'},
  {id:'sage',name:'เซจพาสเทล',sub:'Lullo Pastel',dark:false,anim:false,sw1:'#d6e2d5',sw2:'#d96248'},
  {id:'aurora',name:'ออโรร่า',sub:'Aurora Flow',dark:true,anim:true,sw1:'#0b2d30',sw2:'#2dd4bf'},
  {id:'cosmic',name:'อวกาศดาวลอย',sub:'Cosmic Drift',dark:true,anim:true,sw1:'#140d2b',sw2:'#a855f7'},
  {id:'neongrid',name:'ไซเบอร์กริด',sub:'Neon Grid',dark:true,anim:true,sw1:'#140b24',sw2:'#f43f8e'},
  {id:'liquid',name:'ลิควิดพาสเทล',sub:'Liquid Mesh',dark:false,anim:true,sw1:'#fce7f3',sw2:'#ec4899'},
  {id:'sakura',name:'ซากุระร่วง',sub:'Sakura Breeze',dark:false,anim:true,sw1:'#fff0f6',sw2:'#f472b6'},
  {id:'rain',name:'ฝนตก Lo-Fi',sub:'Lo-Fi Rain',dark:true,anim:true,sw1:'#0b1426',sw2:'#60a5fa'},
  {id:'firefly',name:'หิ่งห้อย',sub:'Firefly Glow',dark:true,anim:true,sw1:'#07140d',sw2:'#facc15'},
  {id:'matrix',name:'เมทริกซ์โค้ด',sub:'Matrix Rain',dark:true,anim:true,sw1:'#040d06',sw2:'#22c55e'},
  {id:'ember',name:'สะเก็ดไฟลาวา',sub:'Ember Forge',dark:true,anim:true,sw1:'#180906',sw2:'#f97316'},
  {id:'deepsea',name:'ใต้ทะเลลึก',sub:'Deep Ocean',dark:true,anim:true,sw1:'#051926',sw2:'#38bdf8'},
];
// แผงธีมด่วนมีแค่ มืด/สว่าง — ธีมอื่นทั้งหมดเลือกได้ที่ ตั้งค่า › หน้าตาแอป
const THEMES = THEMES_ALL.map(t => t.id === 'dark' ? {...t, name:'โหมดมืด', sub:'Dark Blue', sw2:'#3b82f6'}
  : t.id === 'pink' ? {...t, name:'โหมดสว่าง', sub:'Light Blue', sw2:'#2563eb'} : t);
const FONTS = (FX && FX.FONTS) || [{id:'noto',name:'Noto Thai'},{id:'plex',name:'IBM Plex'},{id:'prompt',name:'Prompt'},{id:'sys',name:'ระบบเดิม'}];
const SIZES = (FX && FX.SIZES) || [{id:'sm',name:'กะทัดรัด'},{id:'md',name:'ปกติ'},{id:'lg',name:'ใหญ่'}];
const DENSITIES = (FX && FX.DENSITIES) || [{id:'compact',name:'กะทัดรัด'},{id:'normal',name:'ปกติ'},{id:'spacious',name:'โปร่งสบาย'}];

const $ = id => document.getElementById(id);
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt = n => Number(n || 0).toLocaleString('th-TH');
const svg = (k, cls='ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] || ICONS.info}</svg>`;

const PL = {
  yt:['YouTube','#FF0000'], youtube:['YouTube','#FF0000'],
  tt:['TikTok','#1fb8c0'], tiktok:['TikTok','#1fb8c0'],
  fb:['Facebook','#1877F2'], facebook:['Facebook','#1877F2'],
  ig:['Instagram','#E1306C'], instagram:['Instagram','#E1306C'],
  ga4:['Google GA4','#F9AB00'], google:['Google Ads / SEO','#2563EB'],
  sheets:['Google Sheets','#0F9D58'], gsheets:['Google Sheets','#0F9D58'], gs:['Google Sheets','#0F9D58'],
  web:['เว็บไซต์','#2563EB'], website:['เว็บไซต์','#2563EB'],
  gsc:['Search Console','#2563EB'],
  line:['LINE OA','#06C755'],
};
const PL_KEYS = ['yt','fb','ga4','gsc'];

let _igIconSeq = 0;
function plogo(p, sz=18){
  const s = Number(sz) || 18;
  const k = String(p || 'web').toLowerCase();
  let inner = '';
  if (k === 'yt' || k === 'youtube') {
    inner = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.2" fill="#FF0000"/><polygon points="10,8.6 16.4,12 10,15.4" fill="#fff"/></svg>`;
  } else if (k === 'tt' || k === 'tiktok') {
    inner = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#12121a" stroke="rgba(255,255,255,.18)" stroke-width="1"/><path d="M14.2 5.4c.5 1.7 1.8 2.9 3.5 3.1v2.3c-1.3-.1-2.5-.5-3.5-1.2v5.1a4.3 4.3 0 1 1-4.3-4.3c.3 0 .6 0 .9.1v2.4a1.9 1.9 0 1 0 1.2 1.8V5.4h2.2z" fill="#25F4EE" transform="translate(-0.6,-0.4)"/><path d="M14.2 5.4c.5 1.7 1.8 2.9 3.5 3.1v2.3c-1.3-.1-2.5-.5-3.5-1.2v5.1a4.3 4.3 0 1 1-4.3-4.3c.3 0 .6 0 .9.1v2.4a1.9 1.9 0 1 0 1.2 1.8V5.4h2.2z" fill="#FE2C55" transform="translate(0.6,0.4)"/><path d="M14.2 5.4c.5 1.7 1.8 2.9 3.5 3.1v2.3c-1.3-.1-2.5-.5-3.5-1.2v5.1a4.3 4.3 0 1 1-4.3-4.3c.3 0 .6 0 .9.1v2.4a1.9 1.9 0 1 0 1.2 1.8V5.4h2.2z" fill="#fff"/></svg>`;
  } else if (k === 'fb' || k === 'facebook') {
    inner = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#1877F2"/><path d="M15.4 12.9l.4-2.8h-2.7V8.3c0-.8.4-1.5 1.6-1.5h1.2V4.4s-1.1-.2-2.2-.2c-2.2 0-3.7 1.4-3.7 3.8v2.1H7.5v2.8H10v6.8c.5.1 1 .1 1.6.1s1.1 0 1.5-.1v-6.8h2.3z" fill="#fff"/></svg>`;
  } else if (k === 'ig' || k === 'instagram') {
    const gid = 'pm-ig-' + (++_igIconSeq);
    inner = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="${gid}" cx="22%" cy="95%" r="105%"><stop offset="0%" stop-color="#FEDA75"/><stop offset="25%" stop-color="#FA7E1E"/><stop offset="48%" stop-color="#D62976"/><stop offset="75%" stop-color="#962FBF"/><stop offset="100%" stop-color="#4F5BD5"/></radialGradient></defs><rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="url(#${gid})"/><rect x="6" y="6" width="12" height="12" rx="3.4" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.9" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="15.8" cy="8.2" r="1.1" fill="#fff"/></svg>`;
  } else if (k === 'ga4') {
    inner = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#FFF4E5" stroke="#F9AB00" stroke-width="1.1"/><rect x="15.2" y="5" width="3.8" height="14" rx="1.9" fill="#F9AB00"/><rect x="10.1" y="9.8" width="3.8" height="9.2" rx="1.9" fill="#E37400"/><circle cx="6.9" cy="17.1" r="2" fill="#E37400"/></svg>`;
  } else if (k === 'sheets' || k === 'gsheets' || k === 'gs') {
    inner = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#0F9D58"/><path d="M14 2v5h5z" fill="#87CEAC"/><rect x="7" y="10.5" width="10" height="7.5" rx=".8" fill="none" stroke="#fff" stroke-width="1.4"/><line x1="7" y1="14.2" x2="17" y2="14.2" stroke="#fff" stroke-width="1.3"/><line x1="11.2" y1="10.5" x2="11.2" y2="18" stroke="#fff" stroke-width="1.3"/></svg>`;
  } else if (k === 'line') {
    inner = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#06C755"/><path d="M12 6.3c-3.9 0-7 2.5-7 5.6 0 2.8 2.4 5.1 5.7 5.5.2.05.5.15.6.35l.1.8c0 .25.2.35.4.2 1.9-1.1 4.6-2.9 6-4.7 1-.9 1.2-1.8 1.2-2.1 0-3.1-3.1-5.6-7-5.6z" fill="#fff"/></svg>`;
  } else {
    inner = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#2563EB"/><circle cx="12" cy="12" r="6.8" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M5.2 12h13.6M12 5.2a9.8 9.8 0 0 1 2.7 6.8 9.8 9.8 0 0 1-2.7 6.8 9.8 9.8 0 0 1-2.7-6.8 9.8 9.8 0 0 1 2.7-6.8z" fill="none" stroke="#fff" stroke-width="1.4"/></svg>`;
  }
  const tip = (PL[k] && PL[k][0]) || k;
  return `<span class="plogo" title="${E(tip)}">${inner}</span>`;
}
const plStrip = (sz=16) => `<span class="pl-strip">${['ga4','gsc','fb','yt'].map(p => plogo(p, sz)).join('')}</span>`;
function expIcon(kind){
  if (kind === 'gs') return '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#0F9D58"/><path d="M14 2v5h5z" fill="#87CEAC"/><rect x="7" y="10.5" width="10" height="7.5" rx=".8" fill="none" stroke="#fff" stroke-width="1.4"/><line x1="7" y1="14.2" x2="17" y2="14.2" stroke="#fff" stroke-width="1.3"/><line x1="11.2" y1="10.5" x2="11.2" y2="18" stroke="#fff" stroke-width="1.3"/></svg>';
  if (kind === 'xl') return '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="20" rx="2.5" fill="#1D6F42"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/></svg>';
  return '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="20" rx="2.5" fill="#2563EB"/><path d="M7.5 9h9M7.5 13h9M7.5 17h6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>';
}

// Sidebar Menu Groups (Feedback 2 — Slide 28 Structure)
const GROUPS = [
  ['ภาพรวม & วิเคราะห์', [
    ['home', 'home', 'Overview', 'dashboard'],
    ['stats', 'chart', 'Analytics & Strategy', 'dashboard'],
  ]],
  ['คอนเทนต์ & เผยแพร่', [
    ['post', 'calendar', 'Content Calendar', 'posts'],
  ]],
  ['ลูกค้า & การตอบกลับ', [
    ['dm', 'send', 'Unified Inbox & CRM', 'leads'],
    ['inbox', 'chats', 'Comment Management', 'comments'],
  ]],
  ['ระบบ & ตั้งค่า', [
    ['settings', 'settings', 'Settings', 'settings'],
    ['guide', 'bulb', 'User Guide', 'dashboard'],
  ]],
];
const PINNED = ['home', 'stats', 'post', 'dm', 'inbox'];

// ---------- Prefs & Persisted UI State ----------
const PREFS_KEY = 'pulsemetrics_suite_prefs';
let prefs = {
  theme:'dark', font:'noto', size:'md', density:'normal', accent:'',
  mini:false, rail_pin:false, sub_open:true, focus:false, dock_mini:true, dc_mini:false, nav_pill:true, theme_ripple:true, card_land:false, fx_mouse:true,
  brandTitle:'PulseMetrics', sb_v1:1,
  rangePreset:'month', rangeCompare:'auto', rangeStart:'', rangeEnd:'', rangeCmpStart:'', rangeCmpEnd:'',
  homeRange:'day', homeCmp:'forward', homeStart:'', homeEnd:'', homeCmpStart:'', homeCmpEnd:'',
  postSub:'cal', postFold:false, calView:'month', stTab:'performance', stPf:'', mkPlat:'', mkSub:'captions',
  asPlat:'all', asPerfSub:'overview', asInsSub:'overview', asBrand:'', asProduct:'', asCampaign:'', asGran:'day',
  setSub:'hub', webSub:'overview', webMetric:'visitors',
  crmView:'kanban', homeSub:'overview', homeHide:{},
};
try {
  const prev = JSON.parse(localStorage.getItem(PREFS_KEY) || localStorage.getItem('pulsemetrics_lite_prefs') || '{}');
  if (['Mail × PulseMetrics', 'Mail Lite × PulseMetrics'].includes(prev.brandTitle)) prev.brandTitle = 'PulseMetrics';
  delete prev.mode;
  Object.assign(prefs, prev);
} catch(e){}
if (!THEMES.some(t => t.id === prefs.theme)) prefs.theme = 'dark';
prefs.theme_sys = false;
if (!prefs._sub_v2) { prefs.sub_open = true; prefs._sub_v2 = 1; }
prefs.nav_pill = prefs.nav_pill !== false;
prefs.theme_ripple = prefs.theme_ripple !== false;
if (!prefs._noflicker_v1) { prefs.card_land = false; prefs._noflicker_v1 = 1; }
prefs.card_land = prefs.card_land === true;
prefs.fx_mouse = prefs.fx_mouse !== false;
function savePrefs(){ try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch(e){} }

// ---------- Live Application State ----------
const APP = {
  me: null,
  workspaces: [],
  brand: {brand_name:'PulseMetrics', brand_tagline:'N2NSP / MarCom'},
  requireLogin: false,
  dash: null, dashKey: '',
  homeDash: null, homeDashKey: '',
  web: null, webKey: '', webQuery: '',
  ws: null, syncLogs: [], dataDir: '',
  posts: [], calendar: [], evergreen: [],
  leads: [], leadPosts: [], leadSummary: {total:0,new:0,open:0,unread:0,overdue:0,talking:0,won:0,won_thb:0,pipeline_thb:0},
  inboxSla: 120,
  leadQ: '', leadStage: '', leadCh: '',
  dmSelId: 0, dmNotes: {}, dmCh: '', dmQ: '',
  comments: [], quickReplies: [], commentIntent: '', commentSelId: 0,
  roi: null, roiKey: '',
  goals: [],
  competitors: [],
  ideas: [],
  statsReport: null,
  feedbacks: [], fbSummary: {total:0,new:0,reviewing:0,done:0,avg_rating:0}, fbStatus: '',
  adminSettings: null, license: null,
  users: [],
  backups: [],
  health: null, doctor: null,
  loading: {},
  loaded: {},
  syncing: '',
  chatLog: [{who:'assistant', text:'สวัสดีครับ! ผมคือผู้ช่วยวิเคราะห์ข้อมูลในเครื่อง (ฟรี 0 โทเคน) ของ PulseMetrics — พิมพ์ถามเช่น "สรุปยอด", "ลีดค้าง", "คีย์เวิร์ด", "ROAS" หรือ "พร้อมขาย" ได้เลยครับ'}],
};

function hasPerm(perm){
  if (!perm) return true;
  if (!APP.me || !Array.isArray(APP.me.perms)) return true;
  return APP.me.perms.includes(perm);
}

function getGroups(){
  return GROUPS.map(([g, arr]) => [g, arr.filter(it => hasPerm(it[3]))]).filter(([, arr]) => arr.length);
}
function getItemsMap(){
  const m = {};
  for (const [g, arr] of getGroups()) for (const [k, ic, title, perm] of arr) m[k] = {k, ic, title, perm, g: g || 'ทางลัดหลัก'};
  return m;
}

// ---------- API Helper ----------
async function api(url, opts){
  const cfg = Object.assign({headers:{}}, opts || {});
  if (cfg.body && typeof cfg.body === 'object' && !(cfg.body instanceof FormData)) {
    cfg.headers['Content-Type'] = 'application/json';
    cfg.body = JSON.stringify(cfg.body);
  }
  const r = await fetch(url, cfg);
  let data = null;
  try { data = await r.json(); } catch(e){ data = {ok:false, error:'ตอบกลับไม่ถูกต้อง (' + r.status + ')'}; }
  if (r.status === 401 && data && data.auth_required) {
    toast('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่', 'warn');
    setTimeout(() => location.reload(), 700);
  }
  return data;
}

function rangeQuery(){
  const p = new URLSearchParams({preset: prefs.rangePreset || 'month', compare: prefs.rangeCompare || 'auto'});
  if (prefs.rangePreset === 'custom' && prefs.rangeStart && prefs.rangeEnd) {
    p.set('start', prefs.rangeStart); p.set('end', prefs.rangeEnd);
  }
  if (prefs.rangeCompare === 'custom' && prefs.rangeCmpStart && prefs.rangeCmpEnd) {
    p.set('cmp_start', prefs.rangeCmpStart); p.set('cmp_end', prefs.rangeCmpEnd);
  }
  return p.toString();
}

function resetWorkspaceCache(){
  APP.dash = null; APP.dashKey = '';
  APP.homeDash = null; APP.homeDashKey = '';
  APP.web = null; APP.webKey = '';
  APP.ws = null; APP.syncLogs = [];
  APP.posts = []; APP.calendar = []; APP.evergreen = [];
  APP.leads = []; APP.comments = []; APP.quickReplies = [];
  APP.dmSelId = 0; APP.dmNotes = {};
  APP.roi = null; APP.roiKey = '';
  APP.goals = []; APP.competitors = []; APP.ideas = [];
  APP.statsReport = null;
  APP.loaded = {};
}

// ---------- Theme + Motion Engine (14 Mail Themes) ----------
function hexRgb(h){ return [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)]; }
function shadeHex(h, f){
  const [r,g,b] = hexRgb(h);
  const cl = v => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [cl(r*f), cl(g*f), cl(b*f)].map(x => x.toString(16).padStart(2,'0')).join('');
}
function applyCustomAc(ac, isDark){
  const st = document.documentElement.style;
  const ks = ['--ac','--on-ac','--ac-ink','--ac-soft','--ac-bd','--brand','--brand-grad'];
  if (!ac || !/^#[0-9a-f]{6}$/i.test(ac)) { ks.forEach(k => st.removeProperty(k)); return; }
  const [r,g,b] = hexRgb(ac);
  const lum = (0.299*r + 0.587*g + 0.114*b) / 255;
  st.setProperty('--ac', ac);
  st.setProperty('--on-ac', lum > 0.62 ? '#0a121c' : '#ffffff');
  st.setProperty('--ac-ink', isDark ? shadeHex(ac, 1.22) : shadeHex(ac, 0.82));
  st.setProperty('--ac-soft', `rgba(${r},${g},${b},${isDark ? .18 : .13})`);
  st.setProperty('--ac-bd', `rgba(${r},${g},${b},.44)`);
  if (!isDark) {
    st.setProperty('--brand', ac);
    st.setProperty('--brand-grad', `linear-gradient(135deg,${shadeHex(ac,1.16)} 0%,${shadeHex(ac,0.88)} 100%)`);
  } else {
    st.removeProperty('--brand');
    st.removeProperty('--brand-grad');
  }
}

let _activeThemeVT = null;
function withThemeRipple(ev, fn){
  if (_activeThemeVT && typeof _activeThemeVT.skipTransition === 'function') {
    try { _activeThemeVT.skipTransition(); } catch(e){}
    _activeThemeVT = null;
  }
  if (!prefs.theme_ripple || typeof document.startViewTransition !== 'function') { fn(); return; }
  const r = ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect ? ev.currentTarget.getBoundingClientRect() : null;
  const x = r ? (r.left + r.width / 2) : ((ev && ev.clientX) || (window.innerWidth / 2));
  const y = r ? (r.top + r.height / 2) : ((ev && ev.clientY) || (window.innerHeight / 2));
  const end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  try {
    const vt = document.startViewTransition(() => fn());
    _activeThemeVT = vt;
    vt.finished.finally(() => { if (_activeThemeVT === vt) _activeThemeVT = null; });
    vt.ready.then(() => {
      document.documentElement.animate(
        {clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`]},
        {duration: 240, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)'}
      );
    }).catch(() => {});
  } catch (e) { fn(); }
}

function pmSlidePill(pillEl, fromR, toR, radius, animate){
  if (!pillEl || !toR) return;
  if (pillEl._pillRaf) { cancelAnimationFrame(pillEl._pillRaf); pillEl._pillRaf = 0; }
  const rad = radius || 10;
  const setCP = r => {
    pillEl.style.clipPath = `inset(${Math.max(0,r.top).toFixed(1)}px ${Math.max(0,r.right).toFixed(1)}px ${Math.max(0,r.bottom).toFixed(1)}px ${Math.max(0,r.left).toFixed(1)}px round ${rad}px)`;
  };
  if (!animate || !fromR || typeof requestAnimationFrame !== 'function') { setCP(toR); return; }
  const leadKey = toR.top >= fromR.top ? 'bottom' : 'top';
  const trailKey = leadKey === 'bottom' ? 'top' : 'bottom';
  const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const lerp = (a,b,t) => a + (b - a) * t;
  const p3Out = t => 1 - Math.pow(1 - t, 3);
  const p3InOut = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
  const step = now => {
    const dt = now - t0;
    const pLead = Math.min(1, dt / 150), pTrail = Math.min(1, dt / 230);
    const eLead = p3Out(pLead), eTrail = p3InOut(pTrail);
    const cur = {top:0, right:0, bottom:0, left:0};
    for (const k of ['top','right','bottom','left']) {
      const e = k === leadKey ? eLead : (k === trailKey ? eTrail : eLead);
      cur[k] = lerp(fromR[k], toR[k], e);
    }
    setCP(cur);
    if (pTrail < 1) pillEl._pillRaf = requestAnimationFrame(step);
    else { pillEl._pillRaf = 0; setCP(toR); }
  };
  setCP(fromR);
  pillEl._pillRaf = requestAnimationFrame(step);
}

// Elastic pill (Verdelo dashboard style): one highlight that stretches from the old active row to the new one.
function pillRect(host, el){
  const wr = host.getBoundingClientRect(), er = el.getBoundingClientRect();
  if (!wr.width || !er.height) return null;
  const sc = host.scrollTop || 0, H = Math.max(host.scrollHeight || 0, wr.height);
  const top = er.top - wr.top + sc, left = Math.max(0, er.left - wr.left);
  // left/right are fixed px (not measured from the width) so the pill stays right while the rail widens or folds
  return {top, bottom: Math.max(0, H - top - er.height), left, right: left, H};
}
const _pillMem = {};
function pillSync(host, sel, key, animate, cls){
  if (!host) return;
  let pill = host.querySelector(':scope > .pm-pill');
  const act = host.querySelector(sel);
  const r = (prefs.nav_pill !== false && act) ? pillRect(host, act) : null;
  if (!r) { if (pill) pill.style.opacity = '0'; return; }
  if (!pill) { pill = document.createElement('div'); pill.className = 'pm-pill ' + (cls || ''); pill.setAttribute('aria-hidden', 'true'); if (cls === 'nav') pill.id = 'pmNavPill'; host.prepend(pill); }
  const mem = _pillMem[key] || null;
  const same = !!mem && Math.abs(mem.r.top - r.top) < 0.5 && Math.abs(mem.r.bottom - r.bottom) < 0.5 && Math.abs(mem.r.left - r.left) < 0.5 && Math.abs(mem.r.H - r.H) < 0.5;
  // same target as the last call (a click renders twice): keep a running stretch, and if the pill element was rebuilt
  // meanwhile, restart the stretch from where it began instead of snapping
  if (same && pill.style.opacity === '1') return;
  const from = mem ? (same && Date.now() - mem.t < 700 ? mem.from : mem.r) : null;
  pill.style.height = r.H + 'px'; pill.style.opacity = '1';
  pmSlidePill(pill, from, r, 10, !!(animate && from));
  if (!same) _pillMem[key] = {r, from, t: Date.now()};
}
function syncNavPill(animate){
  const host = $('nav-items');
  if (host) pillSync(host, 'a.on', 'nav', !!animate, 'nav');
}

function pmLandCards(){
  const host = $('page');
  if (!host || typeof host.animate !== 'function') return;
  if (!prefs.card_land) {
    host.animate(
      [{opacity: 0.72, transform: 'translateY(3px)'}, {opacity: 1, transform: 'translateY(0)'}],
      {duration: 130, easing: 'cubic-bezier(.22,1,.36,1)'}
    );
    return;
  }
  const cards = [...host.querySelectorAll('.card,.kpi,.tile,.hero')].slice(0, 8);
  cards.forEach((el, i) => {
    if (typeof el.animate === 'function') {
      el.animate(
        [{opacity: 0, transform: 'translateY(8px)'}, {opacity: 1, transform: 'translateY(0)'}],
        {duration: 200, delay: i * 16, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards'}
      );
    }
  });
}

const _mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function effThemeId(){ return prefs.theme_sys ? ((_mqDark && !_mqDark.matches) ? 'pink' : 'dark') : prefs.theme; }
if (_mqDark && _mqDark.addEventListener) _mqDark.addEventListener('change', () => { if (prefs.theme_sys) applyPrefs(); });
function applyPrefs(){
  const h = document.documentElement;
  const curObj = THEMES.find(t => t.id === effThemeId()) || THEMES[0];
  h.setAttribute('data-theme', curObj.id);
  h.setAttribute('data-dark', curObj.dark ? '1' : '0');
  h.setAttribute('data-anim', curObj.anim ? '1' : '0');
  h.setAttribute('data-fxmouse', prefs.fx_mouse !== false ? '1' : '0');
  h.setAttribute('data-font', prefs.font || 'noto');
  h.setAttribute('data-size', prefs.size || 'md');
  h.setAttribute('data-density', prefs.density || 'normal');
  h.setAttribute('data-dock', prefs.dock_mini !== false ? '1' : '0');
  h.setAttribute('data-pill', prefs.nav_pill !== false ? '1' : '0');
  h.setAttribute('data-ripple', prefs.theme_ripple !== false ? '1' : '0');
  h.setAttribute('data-land', prefs.card_land !== false ? '1' : '0');
  h.classList.toggle('nav-mini', !!prefs.mini);
  h.classList.toggle('nav-pinned', !!prefs.rail_pin && !h.classList.contains('fly-open'));  // the sub-menu panel keeps the rail at icons only
  h.classList.toggle('sub-closed', prefs.sub_open === false);
  const stg = $('subtog');
  if (stg) {
    const closed = prefs.sub_open === false;
    stg.title = closed ? 'เปิดแถบเมนูย่อย (Sub-sidebar)' : 'พับแถบเมนูย่อย (Sub-sidebar)';
    const lbl = stg.querySelector('.subtog-lbl');
    if (lbl) lbl.style.display = closed ? 'inline' : 'none';
  }
  if ($('nav')) $('nav').classList.toggle('is-pinned', !!prefs.rail_pin && !h.classList.contains('fly-open'));
  h.classList.toggle('focus-on', !!prefs.focus);
  applyCustomAc(prefs.accent, !!curObj.dark);
  if (FX && typeof FX.sync === 'function') FX.sync(curObj.id, !!curObj.anim, prefs.fx_mouse !== false);
  const dt = $('docktog');
  if (dt) {
    const dtip = prefs.dock_mini !== false ? 'ขยายแถบเครื่องมือมุมขวาบน' : 'พับแถบเครื่องมือมุมขวาบน';
    dt.title = dtip;
    dt.setAttribute('aria-label', dtip);
    dt.setAttribute('data-tip', dtip);
  }
  const fb = $('focbtn');
  if (fb) {
    const on = !!prefs.focus;
    fb.classList.toggle('on', on);
    fb.setAttribute('aria-pressed', on ? 'true' : 'false');
    fb.innerHTML = on
      ? `${svg('eye-off')}<span>ซ่อนแจ้งเตือน</span>`
      : `${svg('eye')}<span>แสดงแจ้งเตือน</span>`;
    const tip = on
      ? 'โหมดโฟกัส: เปิดอยู่ (ซ่อนป้ายแจ้งเตือนแล้ว) — คลิกเพื่อแสดงกลับ'
      : 'โหมดโฟกัส: ปิดอยู่ (กำลังแสดงป้ายแจ้งเตือน) — คลิกเพื่อซ่อน';
    fb.title = tip;
    fb.setAttribute('aria-label', tip);
    fb.setAttribute('data-tip', tip);
  }
  const bn = (APP.brand && APP.brand.brand_name) || prefs.brandTitle || 'PulseMetrics';
  const rawTag = String((APP.brand && APP.brand.brand_tagline) || '').trim();
  const bTag = (!rawTag || ['MKT & Lead Intelligence', 'Business Marketing & Lead Intelligence', 'Studio Emerald', 'Business Suite'].includes(rawTag)) ? 'N2NSP / MarCom' : rawTag;
  if ($('brand-name')) $('brand-name').textContent = bn;
  if ($('brand-sub')) $('brand-sub').textContent = bTag;
  document.title = bn + ' — ' + bTag;
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => syncNavPill(false));
    clearTimeout(applyPrefs._pillT);
    applyPrefs._pillT = setTimeout(() => syncNavPill(false), 220);
  }
  savePrefs();
}

// ---------- Helpers: Toasts, Clipboard, Modals, Charts ----------
function toast(msg, kind=''){
  const box = $('mailToasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'mtoast ' + kind;
  el.innerHTML = `<span class="tdot"></span><span>${E(msg)}</span>`;
  box.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; setTimeout(()=>el.remove(), 220); }, 3200);
}

async function copyTextSafe(txt){
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(txt); return true; } catch(e){}
  }
  const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
  try { return document.execCommand('copy'); } catch(e){ return false; } finally { ta.remove(); }
}

function openModal(html){
  $('quoteBody').innerHTML = html;
  $('quoteOv').classList.add('open');
}
function closeModal(){ $('quoteOv').classList.remove('open'); }

function deltaChip(val, suffix=' เทียบช่วงก่อน'){
  const n = Number(val || 0);
  const cls = n > 0 ? 'ok' : n < 0 ? 'bad' : '';
  const sign = n > 0 ? '+' : '';
  return `<span class="chip ${cls}">${sign}${n}%${E(suffix)}</span>`;
}

function multiLineChart(labels, series, unit=''){
  if (!labels || !labels.length) return '<div class="dim" style="padding:20px;text-align:center">ยังไม่มีข้อมูลกราฟในช่วงเวลานี้</div>';
  const W=640, H=210, padL=46, padR=14, padT=16, padB=28;
  const allV = series.flatMap(s => s.vals || []);
  const mx = Math.max(1, ...allV) * 1.12;
  const xAt = i => padL + (i * (W - padL - padR) / Math.max(1, labels.length - 1));
  const yAt = v => H - padB - (v / mx) * (H - padT - padB);
  const grid = [0, 0.25, 0.5, 0.75, 1].map(r => {
    const y = yAt(mx * r).toFixed(1), val = Math.round(mx * r);
    const lbl = val >= 1000000 ? (val/1000000).toFixed(1)+'M' : val >= 1000 ? (val/1000).toFixed(0)+'K' : val;
    return `<line x1="${padL}" x2="${W-padR}" y1="${y}" y2="${y}" stroke="var(--bd)" stroke-dasharray="${r?3:0}"/><text x="${padL-6}" y="${+y+4}" text-anchor="end" font-size="10" fill="var(--dim)">${lbl}</text>`;
  }).join('');
  const paths = series.map(s => {
    const vals = s.vals || [];
    if (!vals.length) return '';
    const d = vals.map((v,i) => `${i?'L':'M'}${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
    const dash = s.dash ? ' stroke-dasharray="5 4" opacity=".72"' : '';
    const step = vals.length > 24 ? Math.ceil(vals.length / 18) : 1;
    const uAttr = s.url ? ` data-open-url="${E(s.url)}" style="cursor:pointer"` : '';
    const tipSuffix = s.url ? ' · คลิกเปิด ↗' : '';
    const dots = vals.map((v,i) => (i % step === 0 || i === vals.length - 1)
      ? `<circle class="ch-bar" cx="${xAt(i).toFixed(1)}" cy="${yAt(v).toFixed(1)}" r="${s.dash?3:3.8}" fill="${s.color}" stroke="var(--surf)" stroke-width="1.5" data-tip="${E(s.name)} · ${E(labels[i]||'')}: ${fmt(v)}${E(unit)}${tipSuffix}"${uAttr}/>`
      : '').join('');
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.dash?2:2.5}" stroke-linecap="round" stroke-linejoin="round"${dash}/>${dots}`;
  }).join('');
  const xStep = Math.max(1, Math.floor(labels.length / 7));
  const xLbls = labels.map((l,i) => (i % xStep === 0 || i === labels.length - 1)
    ? `<text x="${xAt(i).toFixed(1)}" y="${H-8}" text-anchor="middle" font-size="10" fill="var(--dim)">${E(l)}</text>` : '').join('');
  const leg = `<div style="display:flex;gap:8px 14px;flex-wrap:wrap;align-items:center;margin-bottom:8px;font-size:12px">${series.map(s => {
    const dot = `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${s.color};flex:none${s.dash?';opacity:.7':''}"></span>`;
    return s.url
      ? `<a href="${E(s.url)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:5px;color:var(--tx2);text-decoration:none;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--surf3);border:1px solid var(--bd)" title="เปิด ${E(s.name)}">${dot}${E(s.name)} <span style="opacity:.7;font-size:11px">↗</span></a>`
      : `<span style="display:inline-flex;align-items:center;gap:5px;color:var(--dim)">${dot}${E(s.name)}</span>`;
  }).join('')}</div>`;
  return `${leg}<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-height:215px;height:auto;display:block;margin:0 auto">${grid}${paths}${xLbls}</svg>`;
}

function donutSvg(slices, unitLabel='รวม'){
  const total = slices.reduce((a,b) => a + Number(b.val || 0), 0) || 1;
  const R = 54, C = 2 * Math.PI * R;
  let off = 0;
  const segs = slices.map(s => {
    const v = Number(s.val || 0);
    const len = (v / total) * C;
    const el = `<circle class="ch-bar" cx="72" cy="72" r="${R}" fill="none" stroke="${s.color}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(C-len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 72 72)" data-tip="${E(s.name)}: ${fmt(v)} (${Math.round(100*v/total)}%)"/>`;
    off += len;
    return el;
  }).join('');
  const bigTxt = total >= 1000000 ? (total/1000000).toFixed(1)+'M' : total >= 10000 ? Math.round(total/1000)+'K' : total >= 1000 ? (total/1000).toFixed(1)+'K' : fmt(total);
  return `<svg viewBox="0 0 144 144" style="width:146px;height:146px;flex:none">${segs}<text x="72" y="69" text-anchor="middle" font-size="15" font-weight="800" fill="var(--tx)">${bigTxt}</text><text x="72" y="85" text-anchor="middle" font-size="10" fill="var(--dim)">${E(unitLabel)}</text></svg>`;
}

function wireChartTips(){
  const tip = $('chartTip');
  if (!tip || !$('page')) return;
  $('page').querySelectorAll('[data-tip]').forEach(el => {
    el.onmouseenter = e => { tip.textContent = el.dataset.tip; tip.style.display = 'block'; tip.style.left = (e.clientX + 12) + 'px'; tip.style.top = (e.clientY - 34) + 'px'; };
    el.onmousemove = e => { tip.style.left = Math.min(window.innerWidth - 240, e.clientX + 12) + 'px'; tip.style.top = Math.max(12, e.clientY - 34) + 'px'; };
    el.onmouseleave = () => { tip.style.display = 'none'; };
  });
  $('page').querySelectorAll('[data-open-url]').forEach(el => {
    el.onclick = () => { const u = el.dataset.openUrl; if (u) window.open(u, '_blank', 'noopener'); };
  });
}

function gradeTitle(t){
  const s = (t || '').trim();
  let score = 45;
  const tips = [];
  if (s.length >= 22 && s.length <= 68) { score += 18; tips.push(['ok','ความยาวกำลังดี อ่านจบไวบนมือถือ']); }
  else tips.push(['warn','ควรยาวประมาณ 25–65 ตัวอักษรเพื่อไม่ให้โดนตัด']);
  if (/[0-9]/.test(s)) { score += 12; tips.push(['ok','มีตัวเลขชัดเจน ช่วยดึงสายตาและเพิ่มคลิก']); }
  else tips.push(['warn','ลองใส่ตัวเลข (เช่น 3 วิธี, 5 ข้อ, +210%)']);
  if (/[?!]/.test(s) || /ทำไม|อย่างไร|วิธี|ห้าม|เคส|ฟรี|ขายขาด|เปรียบเทียบ/.test(s)) { score += 15; tips.push(['ok','มีคำกระตุ้นความสนใจ / ประโยชน์ชัด']); }
  else tips.push(['warn','เพิ่มคำถามหรือผลลัพธ์ที่ลูกค้าจะได้ใน 4 คำแรก']);
  if (s.length <= 100 && !/[<>]/.test(s)) score += 10;
  return {score: Math.min(100, score), tips};
}

// "ดึงจริงเมื่อ …" proof badges: last successful pull per source (sync_logs, UTC) shown on data pages
const PULL_SRC = {
  stats: [['YouTube API', ['youtube', 'youtube_oauth']], ['Facebook', ['facebook', 'browser_facebook']], ['Instagram', ['instagram', 'browser_instagram']], ['TikTok', ['browser_tiktok']]],
  home:  [['YouTube API', ['youtube', 'youtube_oauth']], ['Facebook', ['facebook', 'browser_facebook']], ['Instagram', ['instagram', 'browser_instagram']], ['TikTok', ['browser_tiktok']]],
  inbox: [['YouTube API', ['youtube']], ['Facebook', ['facebook', 'browser_comments_facebook']], ['Instagram', ['instagram', 'browser_comments_instagram']], ['TikTok', ['browser_comments_tiktok']]],
  dm:    [['TikTok', ['browser_dm_tiktok']], ['Instagram', ['browser_dm_instagram']], ['Facebook', ['browser_dm_facebook']], ['LINE OA', ['browser_dm_line', 'supabase_relay']]],
};
function agoTh(ms){
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 1) return 'เมื่อกี้'; if (m < 60) return m + ' นาทีที่แล้ว';
  const h = Math.floor(m / 60); if (h < 24) return h + ' ชม.ที่แล้ว';
  return Math.floor(h / 24) + ' วันที่แล้ว';
}
// all-time views across every platform; do not mix in period-bounded daily_metrics
function sumViews(posts){ return (posts||[]).reduce((a,p) => a + Number(p.views||0), 0); }

function pullBarHtml(tab){
  const defs = PULL_SRC[tab]; if (!defs) return '';
  if (!APP.ws || !APP.ws.last_ok) return '';              // web demo has no sync log: show nothing instead of fake "never pulled"
  const lo = APP.ws.last_ok;
  const chips = defs.map(([label, targets]) => {
    const ts = targets.map(t => lo[t]).filter(Boolean).sort().pop();
    const ms = ts ? Date.parse(String(ts).replace(' ', 'T') + 'Z') : NaN;
    if (!isFinite(ms)) return `<span class="chip" title="ยังไม่เคยดึงข้อมูลจากแหล่งนี้ในแอป (อาจนำเข้าจากไฟล์ CSV)">○ ${E(label)} · ยังไม่เคยดึง</span>`;
    const hhmm = new Date(ms).toLocaleTimeString('th-TH', {hour: '2-digit', minute: '2-digit'});
    const old = Date.now() - ms > 6 * 3600e3;
    return `<span class="chip ${old ? 'warn' : 'ok'}" title="ดึงสำเร็จล่าสุด ${E(new Date(ms).toLocaleString('th-TH'))}">● ${E(label)} · ${hhmm} (${agoTh(ms)})</span>`;
  }).join('');
  return `<div class="pm-pull-bar" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:16px 0 4px;padding-top:10px;border-top:1px solid var(--bd);opacity:.9"><span class="dim" style="font-size:12px">ดึงข้อมูลจริงล่าสุด:</span>${chips}</div>`;
}
function pageHead(title, sub, rightHtml=''){
  // the top header (#pg-head) already shows this page's title: skip the repeated h1, keep the longer description + actions
  const m = getItemsMap()[curTab], same = !!(m && m.title === title) || (curTab === 'settings' && title === 'ตั้งค่า & ระบบ');
  return `<div class="page-hd${same ? ' nt' : ''}"><div>${same ? '' : `<h1>${E(title)}</h1>`}<div class="sub">${E(sub)}</div></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${rightHtml}</div></div>`;
}

function rangeBarHtml(extraRight=''){
  const rng = (APP.dash && APP.dash.range) || (APP.web && APP.web.range) || {};
  return `<div class="card" style="margin-bottom:14px;padding:11px 14px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        ${[['day','7 วัน'],['month','30 วัน'],['year','1 ปี'],['custom','กำหนดเอง']].map(([k,l]) => `<button type="button" class="tab-btn ${prefs.rangePreset===k?'on':''}" data-rpre="${k}">${l}</button>`).join('')}
        ${prefs.rangePreset==='custom' ? `<input type="date" id="rng-s" value="${E(prefs.rangeStart || rng.start || '')}" style="width:140px;padding:5px 8px;font-size:12.5px"><input type="date" id="rng-e" value="${E(prefs.rangeEnd || rng.end || '')}" style="width:140px;padding:5px 8px;font-size:12.5px"><button type="button" id="rng-apply" style="padding:5px 11px;font-size:12.5px">ดูช่วงนี้</button>` : ''}
      </div>
      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
        <select id="rng-cmp" style="width:auto;padding:5px 10px;font-size:12.5px">
          <option value="auto" ${prefs.rangeCompare==='auto'?'selected':''}>เทียบอัตโนมัติ</option>
          <option value="wow" ${prefs.rangeCompare==='wow'?'selected':''}>WoW (เทียบสัปดาห์ก่อน)</option>
          <option value="mom" ${prefs.rangeCompare==='mom'?'selected':''}>MoM (เทียบเดือนก่อน)</option>
          <option value="yoy" ${prefs.rangeCompare==='yoy'?'selected':''}>YoY (เทียบปีก่อน)</option>
        </select>
        ${extraRight}
      </div>
    </div>
  </div>`;
}

function wireRangeBar(onReload){
  $('page').querySelectorAll('[data-rpre]').forEach(b => b.onclick = () => {
    prefs.rangePreset = b.dataset.rpre; savePrefs();
    if (prefs.rangePreset !== 'custom') onReload(true); else renderPage();
  });
  if ($('rng-apply')) $('rng-apply').onclick = () => {
    prefs.rangeStart = ($('rng-s') && $('rng-s').value) || '';
    prefs.rangeEnd = ($('rng-e') && $('rng-e').value) || '';
    savePrefs(); onReload(true);
  };
  if ($('rng-cmp')) $('rng-cmp').onchange = e => {
    prefs.rangeCompare = e.target.value; savePrefs(); onReload(true);
  };
}

// ---------- Navigation, Top Workspace Bar, Status Bar, Bell ----------
let curTab = 'home', recentTabs = ['home','post','stats','dm'], hist = [];
const NAV_NEVER = ['reports', 'guide', 'settings', 'about'], NAV_MAX = 9, NAV_USAGE = 'pulsemetrics_nav_usage';
function defaultTab(map){
  const m = map || getItemsMap();
  if (m.home) return 'home';
  if (m.reports) return 'reports';
  if (m.settings) return 'settings';
  return Object.keys(m)[0] || 'home';
}
function navDecay(last){ const d = (Date.now() - new Date(last || 0).getTime()) / 864e5; return isFinite(d) ? Math.pow(0.5, d / 14) : 1; }
function navUsage(){ try { return JSON.parse(localStorage.getItem(NAV_USAGE) || '{}'); } catch(e){ return {}; } }
function navRecord(k){
  try {
    const u = navUsage(), e = u[k] || {n:0};
    e.n = (e.n || 0) * navDecay(e.last) + 1; e.last = new Date().toISOString();
    u[k] = e; localStorage.setItem(NAV_USAGE, JSON.stringify(u));
  } catch(e){}
}
function navFavorites(map){
  const fav = PINNED.filter(k => map[k]), u = navUsage();
  const learned = Object.keys(u).filter(k => map[k] && !fav.includes(k) && !NAV_NEVER.includes(k))
    .map(k => [k, u[k].n * navDecay(u[k].last)]).filter(x => x[1] >= 3).sort((a,b) => b[1] - a[1]).map(x => x[0]);
  return fav.concat(learned.slice(0, Math.max(0, NAV_MAX - fav.length)));
}

const _CLOSED_WS = new Set(['resolved', 'no_reply', 'spam']);
const _VALID_WS = new Set(['new', 'pending', 'in_progress', 'waiting_customer', 'resolved', 'no_reply', 'spam']);
function _inferWs(item, isCmt=false){
  const ws = String((item && item.work_status) || '').trim().toLowerCase();
  if (_VALID_WS.has(ws)) return ws;
  if (isCmt) return (item && item.replied) ? 'resolved' : 'new';
  if (item && (item.resolved || item.chat_status === 'done' || item.stage === 'won' || item.stage === 'lost')) return 'resolved';
  if (item && Number(item.unread_count || 0) === 0 && String(item.message || '').trim().startsWith('คุณ:')) return 'waiting_customer';
  if (item && (item.stage === 'talking' || item.stage === 'quoted' || item.chat_status === 'active')) return 'in_progress';
  return 'new';
}
function _isOpenCmt(c){
  if (!c) return false;
  return !_CLOSED_WS.has(_inferWs(c, true));
}
function _isOpenDm(l){
  if (!l) return false;
  return !_CLOSED_WS.has(_inferWs(l, false));
}
function getInboxCounts(){
  // Single source of truth so sidebar badges, bell panel, Overview Action Center & Inbox/CRM dropdowns always agree.
  const leads = APP.leads || [];
  const cmts = APP.comments || [];
  const dmByWs = {new:0, pending:0, in_progress:0, waiting_customer:0, resolved:0, no_reply:0, spam:0};
  const cmByWs = {new:0, pending:0, in_progress:0, waiting_customer:0, resolved:0, no_reply:0, spam:0};
  let dmOpen = 0, dmUnread = 0, dmOverdue = 0, dmAction = 0;
  if (APP.loaded.leads && !APP.leadQ && !APP.leadStage && !APP.leadCh) {
    leads.forEach(l => {
      const ws = _inferWs(l, false);
      dmByWs[ws] = (dmByWs[ws] || 0) + 1;
      if (!_CLOSED_WS.has(ws)) {
        dmOpen++;
        if (ws !== 'waiting_customer') dmAction++;
        if (Number(l.unread_count || 0) > 0) dmUnread++;
      }
      if (l.sla_overdue && !_CLOSED_WS.has(ws) && ws !== 'waiting_customer') dmOverdue++;
    });
  } else {
    const ls = APP.leadSummary || {};
    dmOpen = Number(ls.open ?? ls.new ?? 0);
    dmUnread = Number(ls.unread ?? 0);
    dmOverdue = Number(ls.overdue ?? 0);
    dmAction = Number(ls.action_needed ?? dmOpen);
    if (ls.by_status) Object.assign(dmByWs, ls.by_status);
  }
  let cmOpen = 0, cmUnread = 0, cmOverdue = 0, cmAction = 0;
  if (APP.loaded.comments && !APP.commentIntent) {
    cmts.forEach(c => {
      const ws = _inferWs(c, true);
      cmByWs[ws] = (cmByWs[ws] || 0) + 1;
      if (!_CLOSED_WS.has(ws)) {
        cmOpen++;
        if (ws !== 'waiting_customer') cmAction++;
        if (!c.is_read) cmUnread++;
      }
      if (c.sla_overdue && !_CLOSED_WS.has(ws) && ws !== 'waiting_customer') cmOverdue++;
    });
  } else {
    const cs = APP.commentSummary || {};
    cmOpen = Number(cs.open ?? 0);
    cmUnread = Number(cs.unread ?? 0);
    cmOverdue = Number(cs.overdue ?? 0);
    cmAction = Number(cs.action_needed ?? cmOpen);
    if (cs.by_status) Object.assign(cmByWs, cs.by_status);
  }
  return {
    dm: {open: dmOpen, action: dmAction, unread: dmUnread, overdue: dmOverdue, total: leads.length || Number((APP.leadSummary && APP.leadSummary.total) || 0), byStatus: dmByWs},
    inbox: {open: cmOpen, action: cmAction, unread: cmUnread, overdue: cmOverdue, total: cmts.length || Number((APP.commentSummary && APP.commentSummary.total) || 0), byStatus: cmByWs},
  };
}
function _openDmCnt(){ return getInboxCounts().dm.open; }
function _openCmCnt(){ return getInboxCounts().inbox.open; }
function badgeOf(k){
  const cnt = getInboxCounts();
  if (k === 'dm' || k === 'crm') return cnt.dm.open ? String(cnt.dm.open) : '';
  if (k === 'inbox') return cnt.inbox.open ? String(cnt.inbox.open) : '';
  if (k === 'feedback') { const n = Number((APP.fbSummary && APP.fbSummary.new) || 0); return n ? String(n) : ''; }
  return '';
}

function getDataConnSummary(){
  const dcRaw = (APP.ws && APP.ws.data_status) || null;
  const lo = (APP.ws && APP.ws.last_ok) || {};
  const specs = [
    {k:'youtube', name:'YouTube', logo:'youtube', method:'API'},
    {k:'tiktok', name:'TikTok', logo:'tiktok', method:'เบราว์เซอร์'},
    {k:'facebook', name:'Facebook', logo:'facebook', method:'เบราว์เซอร์'},
    {k:'instagram', name:'Instagram', logo:'instagram', method:'API + เบราว์เซอร์'},
    {k:'ga4', name:'Google GA4', logo:'ga4', method:'Google API'},
    {k:'gsc', name:'Search Console', logo:'web', method:'Google API'},
  ];
  const parseUtc = iso => {
    const s = String(iso || '').trim();
    if (!s) return null;
    const d = new Date(s.includes('T') ? s : (s.replace(' ', 'T') + 'Z'));
    return isNaN(d.getTime()) ? null : d;
  };
  const items = specs.map(sp => {
    const ch = (dcRaw && dcRaw.channels && dcRaw.channels[sp.k]) || {};
    const lastOk = ch.last_ok || [lo['browser_' + sp.k], lo[sp.k]].filter(Boolean).sort().pop() || '';
    const okDate = parseUtc(lastOk);
    const ageH = okDate ? (Date.now() - okDate.getTime()) / 36e5 : Infinity;
    const bs = (APP.browserStatus && APP.browserStatus.platforms && APP.browserStatus.platforms[sp.k]) || null;
    let state = 'none', pill = 'ยังไม่เชื่อม', errMsg = '';
    if (bs && bs.expired) {
      state = 'err'; pill = 'Session หมดอายุ'; errMsg = 'ต้องล็อกอินเบราว์เซอร์ใหม่เพื่อดึงข้อมูลต่อ';
    } else if (ch.last_status === 'error' && ch.last_error) {
      state = 'err'; pill = 'ดึงไม่ได้'; errMsg = ch.last_error;
    } else if (['ga4','gsc'].includes(sp.k) && APP.connStatus && !APP.connStatus.google_oauth) {
      state = lastOk ? 'warn' : 'none'; pill = lastOk ? 'ต้องเชื่อม Google ใหม่' : 'ยังไม่เชื่อม';
      if (lastOk) errMsg = 'สิทธิ์ Google OAuth ขาดการเชื่อมต่อ';
    } else if (lastOk) {
      state = ageH > 48 ? 'warn' : 'ok';
      pill = ageH > 48 ? 'ข้อมูลเก่า' : 'เชื่อมต่อปกติ';
    } else if (ch.date_min) {
      state = 'warn'; pill = 'ข้อมูลนำเข้า';
    }
    return {...sp, state, pill, errMsg, lastOk, dmin: ch.date_min || '', dmax: ch.date_max || ''};
  });
  const okCnt = items.filter(x => x.state === 'ok').length;
  const errCnt = items.filter(x => x.state === 'err').length;
  const warnCnt = items.filter(x => x.state === 'warn').length;
  const ovLast = (dcRaw && dcRaw.overall_last_ok) || items.map(x => x.lastOk).filter(Boolean).sort().pop() || '';
  return {items, okCnt, errCnt, warnCnt, total: items.length, ovLast, ovMin: (dcRaw && dcRaw.overall_min) || '', ovMax: (dcRaw && dcRaw.overall_max) || ''};
}

function renderHeaderDataConn(){
  const btn = $('dc-hdr-btn'), txt = $('dc-hdr-txt');
  if (!btn || !txt) return;
  const dc = getDataConnSummary();
  const cls = dc.errCnt ? 'err' : (dc.warnCnt && !dc.okCnt ? 'warn' : dc.okCnt ? 'ok' : '');
  btn.classList.remove('ok', 'warn', 'err');
  if (cls) btn.classList.add(cls);
  let fullTxt = '';
  if (!APP.ws && !APP.connStatus) fullTxt = 'กำลังตรวจการเชื่อมต่อ…';
  else if (dc.errCnt) fullTxt = `การเชื่อมต่อ: พบปัญหา ${dc.errCnt} ช่อง`;
  else if (dc.okCnt) fullTxt = `เชื่อมต่อแล้ว ${dc.okCnt}/${dc.total} ช่อง`;
  else fullTxt = `รอเชื่อมต่อข้อมูล (${dc.total} ช่อง)`;
  txt.textContent = fullTxt;
  btn.title = `${fullTxt} — คลิกดูรายละเอียด`;
}

function renderDcPanel(){
  const host = $('dcpanel'); if (!host) return;
  const dc = getDataConnSummary();
  const fmtDt = iso => {
    const s = String(iso || '').trim(); if (!s) return 'ยังไม่เคยซิงก์';
    const d = new Date(s.includes('T') ? s : (s.replace(' ', 'T') + 'Z'));
    if (isNaN(d.getTime())) return s;
    const yy = String((d.getFullYear() + 543) % 100).padStart(2, '0');
    return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${yy} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')} น.`;
  };
  host.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
      <div><b style="font-size:14.5px">สถานะการเชื่อมต่อข้อมูล (Data Connection)</b><div class="dim" style="font-size:11.5px">ซิงก์ล่าสุด: ${E(fmtDt(dc.ovLast))}</div></div>
      <span class="chip ${dc.errCnt?'bad':dc.okCnt?'ok':'warn'}">${dc.errCnt?`พบปัญหา ${dc.errCnt}`:`ปกติ ${dc.okCnt}/${dc.total}`}</span>
    </div>
    ${dc.items.map(it => `<div class="dc-pop-it ${it.state==='err'?'err':''}">
      <div style="min-width:0;flex:1">
        <div style="display:flex;align-items:center;gap:6px;font-weight:700">${plogo(it.logo, 15)} <span>${E(it.name)}</span> <span class="dim" style="font-size:10.5px;font-weight:500">(${E(it.method)})</span></div>
        <div class="dim" style="font-size:11px;margin-top:2px">ซิงก์: ${E(fmtDt(it.lastOk))}${it.dmin && it.dmax ? ` · ช่วง ${E(it.dmin)} – ${E(it.dmax)}` : ''}</div>
        ${it.errMsg ? `<div style="color:var(--bad);font-size:11px;font-weight:600;margin-top:2px">⚠ ${E(it.errMsg)}</div>` : ''}
      </div>
      <span class="chip ${it.state==='ok'?'ok':it.state==='err'?'bad':it.state==='warn'?'warn':''}" style="font-size:10.5px;white-space:nowrap">${E(it.pill)}</span>
    </div>`).join('')}
    <div style="display:flex;gap:7px;justify-content:flex-end;margin-top:8px">
      <button type="button" class="ghost" id="dc-go-set" style="padding:5px 10px;font-size:12px">${svg('settings')} ตั้งค่าเชื่อมต่อ</button>
      <button type="button" id="dc-sync-all" style="padding:5px 11px;font-size:12px">${svg('refresh')} ซิงก์ทุกช่อง</button>
    </div>`;
  if ($('dc-go-set')) $('dc-go-set').onclick = () => { closePops(); prefs.setSub = 'connectors'; savePrefs(); nav('settings'); };
  if ($('dc-sync-all')) $('dc-sync-all').onclick = () => { closePops(); if (window.PM_SHARED && window.PM_SHARED.syncConnector) window.PM_SHARED.syncConnector('all'); };
}

function renderWsBar(){
  const bar = $('wsBar');
  if (bar) bar.innerHTML = '';
}

let _navOpen = {};
const NAV_GRP = 'pulsemetrics_nav_groups';
function navGrpState(){ try { return JSON.parse(localStorage.getItem(NAV_GRP) || '{}') || {}; } catch(e){ return {}; } }
const PAGE_SUB = {
  home:'สรุป KPI และงานที่ต้องดำเนินการ',
  stats:'ข้อมูลจริง การเปรียบเทียบผล วิเคราะห์สาเหตุ วางกลยุทธ์ และ Forecast',
  post:'วางแผน อนุมัติ และเผยแพร่คอนเทนต์ทุกแพลตฟอร์ม',
  dm:'จัดการแชท ลูกค้า และ Lead (Unified Inbox & CRM)',
  inbox:'จัดการคอมเมนต์แยกจากแชท (Comment Management)',
  settings:'ตั้งค่าการเชื่อมต่อ แบรนด์ ทีมงาน และสถานะระบบ',
  guide:'คู่มือการใช้งานและทางลัด',
};
const CHEV_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

// The current page's sub-menu is a docked column beside the rail (narrow screens keep the inline list in the drawer)
let _flyKey = '';
function renderFly(){
  let el = $('subfly');
  const mod = getSubNavModel(curTab), map = getItemsMap();
  const show = !!(window.innerWidth > 900 && mod && mod.sections && mod.sections.length && map[curTab]);
  const hh = document.documentElement;
  hh.classList.toggle('fly-open', show);
  const pin = (!!prefs.rail_pin && !show) || hh.classList.contains('nav-hover');
  hh.classList.toggle('nav-pinned', pin);
  if ($('nav')) $('nav').classList.toggle('is-pinned', pin);
  if (!el) {
    if (!show) return;
    el = document.createElement('div'); el.id = 'subfly'; document.body.appendChild(el);
    el.onclick = e => { const b = e.target.closest('[data-flyact]'); if (b) { handleSubAction(b.dataset.flyact); renderFly(); } };
  }
  if (!show) { el.classList.remove('on'); return; }
  const items = mod.sections.flatMap(sec => sec.items);
  const key = curTab + '|' + items.map(x => x.id).join();
  if (key !== _flyKey) {
    _flyKey = key;
    el.innerHTML = `<div class="fly-hd">${E(mod.title)}</div>` + items.map(sub =>
      `<button type="button" class="fly-it" data-flyact="${E(sub.id)}">${svg(sub.ic)}<span class="ell">${E(sub.label)}</span></button>`).join('');
  }
  const onId = new Set(items.filter(x => x.on).map(x => x.id));
  el.querySelectorAll('[data-flyact]').forEach(b => b.classList.toggle('on', onId.has(b.dataset.flyact)));
  el.classList.add('on');
}

// Hovering the icon-only rail opens it (over the page, no layout shift); leaving or clicking an item folds it back cleanly
(function(){
  const navEl = $('nav'); if (!navEl) return;
  let t = 0, clickWaitLeave = false;
  const hh = document.documentElement;
  window.__cancelNavHover = (fromClick = false) => {
    if (t) { clearTimeout(t); t = 0; }
    if (fromClick) clickWaitLeave = true;
    hh.classList.remove('nav-hover');
    const pin = !!prefs.rail_pin && !hh.classList.contains('fly-open');
    hh.classList.toggle('nav-pinned', pin);
    navEl.classList.toggle('is-pinned', pin);
    setTimeout(() => syncNavPill(false), 160);
  };
  const arm = e => {
    if (clickWaitLeave || window.innerWidth <= 920 || navEl.offsetWidth > 100 || t) return;
    const ft = navEl.querySelector('.sb-foot');   // the refresh button area never opens the rail
    if (ft && e && e.clientY >= ft.getBoundingClientRect().top) return;
    t = setTimeout(() => { t = 0; if (clickWaitLeave || (prefs.rail_pin && !hh.classList.contains('fly-open'))) return; hh.classList.add('nav-hover', 'nav-pinned'); navEl.classList.add('is-pinned'); setTimeout(() => syncNavPill(false), 220); }, 120);
  };
  navEl.addEventListener('mouseenter', e => { clickWaitLeave = false; arm(e); });
  navEl.addEventListener('mousemove', e => { if (!clickWaitLeave && Date.now() > (window.__navLock || 0)) arm(e); });
  navEl.addEventListener('mouseleave', () => {
    clickWaitLeave = false;
    clearTimeout(t); t = 0;
    if (!hh.classList.contains('nav-hover')) return;
    hh.classList.remove('nav-hover');
    const pin = !!prefs.rail_pin && !hh.classList.contains('fly-open');
    hh.classList.toggle('nav-pinned', pin); navEl.classList.toggle('is-pinned', pin);
    setTimeout(() => syncNavPill(false), 220);
  });
})();

let _navStructKey = '';
let _deferNavPill = false;
function renderNavItems(){
  const host = $('nav-items');
  if (!host) return;
  const groups = getGroups(), map = getItemsMap();
  const gst = navGrpState();
  const wu = String(((APP.dash && APP.dash.workspace) || APP.ws || {}).website_url || '');
  const isDesk = window.innerWidth > 900;
  const structKey = isDesk
    ? JSON.stringify([groups.map(([gn, its]) => [gn || 'ทางลัดหลัก', gst[gn || 'ทางลัดหลัก'] !== undefined ? !!gst[gn || 'ทางลัดหลัก'] : true, its.map(x => x[0])]), /^https?:\/\//i.test(wu) ? wu : ''])
    : '';
  // On desktop, update active class and badges in-place when structure is unchanged so #pmNavPill and icons never flicker.
  if (isDesk && structKey === _navStructKey && host.querySelector('a[data-nav]')) {
    host.querySelectorAll('a[data-nav]').forEach(a => {
      const k = a.dataset.nav;
      a.classList.toggle('on', k === curTab);
      const bd = badgeOf(k);
      let elBd = a.querySelector('.nbadge');
      if (bd) {
        if (!elBd) {
          elBd = document.createElement('span');
          elBd.className = 'nbadge';
          a.appendChild(elBd);
        }
        if (elBd.textContent !== bd) elBd.textContent = bd;
      } else if (elBd) {
        elBd.remove();
      }
    });
    if (!_deferNavPill) syncNavPill(true);
    renderFly();
    return;
  }
  const prevScroll = host.scrollTop;
  const itemHtml = k => {
    const it = map[k]; if (!it) return '';
    const bd = badgeOf(k);
    const mod = getSubNavModel(k);
    const hasSub = !!(mod && mod.sections && mod.sections.length) && window.innerWidth <= 900;
    const isOpen = hasSub && (_navOpen[k] !== undefined ? !!_navOpen[k] : k === curTab);
    let out = `<a class="${k===curTab?'on':''}" data-nav="${k}" title="${E(it.title)}">${svg(it.ic)}<span class="sb-lbl">${E(it.title)}</span>${bd?`<span class="nbadge">${bd}</span>`:''}${hasSub?`<span class="sb-chev ${isOpen?'open':''}" data-chev="${k}" title="${isOpen?'พับเมนูย่อย':'เปิดเมนูย่อย'}">${CHEV_SVG}</span>`:''}</a>`;
    if (isOpen) {
      out += `<div class="sb-subwrap">${mod.sections.map(sec =>
        (mod.sections.length > 1 || sec.label ? `<div class="sb-subgrp">${E(sec.label)}</div>` : '') +
        sec.items.map(sub => `<button type="button" class="sb-subit ${k===curTab && sub.on ? 'on' : ''}" data-subtab="${k}" data-subact="${E(sub.id)}">${svg(sub.ic)}<span class="ell">${E(sub.label)}</span>${sub.bd?`<span class="sbd">${E(sub.bd)}</span>`:''}</button>`).join('')
      ).join('')}</div>`;
    }
    return out;
  };
  let html = '';
  groups.forEach(([gname, items], gi) => {
    const gKey = gname || 'ทางลัดหลัก';
    const open = gst[gKey] !== undefined ? !!gst[gKey] : true;
    if (gi > 0) html += `<div class="sb-sep ${open?'':'sb-sep-shut'}"></div>`;
    html += `<div class="sb-grp ${gi>0?'fold':''} ${open?'':'shut'}"><div class="sb-glabel" ${gi>0?`data-grp="${E(gKey)}" data-open="${open?1:0}"`:''}>${E(gKey)}${gi>0?'<span class="sb-gch">›</span>':''}</div><div class="sb-gbody">${items.map(x => itemHtml(x[0])).join('')}</div></div>`;
  });
  // external link to the workspace's own website (opens a new tab, no in-app page)
  if (/^https?:\/\//i.test(wu)) html += `<div class="sb-sep"></div><a href="${E(wu)}" target="_blank" rel="noopener" title="เปิดเว็บหลัก ${E(wu)}">${svg('globe')}<span class="sb-lbl">เปิดเว็บหลัก ↗</span></a>`;
  host.innerHTML = html;
  _navStructKey = structKey;
  host.scrollTop = prevScroll;
  syncNavPill(true);
  renderFly();
  host.querySelectorAll('[data-grp]').forEach(l => l.onclick = () => {
    const st = navGrpState(); st[l.dataset.grp] = l.dataset.open !== '1';
    try { localStorage.setItem(NAV_GRP, JSON.stringify(st)); } catch(e){}
    renderNavItems();
  });
  host.querySelectorAll('[data-chev]').forEach(ch => ch.onclick = e => {
    e.preventDefault();
    e.stopPropagation();
    const k = ch.dataset.chev;
    const cur = _navOpen[k] !== undefined ? !!_navOpen[k] : k === curTab;
    _navOpen[k] = !cur;
    renderNavItems();
  });
  host.querySelectorAll('[data-nav]').forEach(a => a.onclick = () => {
    const k = a.dataset.nav;
    if (typeof window.__cancelNavHover === 'function') window.__cancelNavHover(true);
    else document.documentElement.classList.remove('nav-hover');
    window.__navLock = Date.now() + 450;
    if (k === 'settings') {
      if (k === curTab && (prefs.setSub || 'hub') === 'hub') return;
      prefs.setSub = 'hub'; savePrefs();
      if (k === curTab) { _navOpen[k] = true; renderNav(); renderPage(); return; }
    }
    if (k === curTab) {
      if (window.innerWidth > 900) return;
      const mod = getSubNavModel(k);
      if (mod && mod.sections && mod.sections.length) {
        const cur = _navOpen[k] !== undefined ? !!_navOpen[k] : true;
        _navOpen[k] = !cur;
        renderNavItems();
      }
      return;
    }
    _navOpen = { [k]: true };
    nav(k);
  });
  host.querySelectorAll('[data-subact]').forEach(b => b.onclick = () => {
    const subtab = b.dataset.subtab, subact = b.dataset.subact;
    if ($('nav')) $('nav').classList.remove('open');
    if (subtab && subtab !== curTab) {
      _navOpen = { [subtab]: true };
      nav(subtab, true);
      setTimeout(() => handleSubAction(subact), 10);
    } else {
      handleSubAction(subact);
    }
  });
}

function renderNav(){
  renderProfBtn();
  renderHeaderDataConn();
  const map = getItemsMap();
  renderNavItems();
  renderWsTabs(map);
  renderWsBar();
  renderBell(map);
  renderStatusBar();
}

function getSubNavModel(tabKey = curTab){
  const one = (title, items) => ({title, sub:'', sections:[{label:'', items}]});
  if (tabKey === 'stats') {
    const t = prefs.stTab === 'insights' ? 'insights' : 'performance';
    return one('Analytics & Strategy', [
      {id:'stats:performance', ic:'chart', label:'Performance', on:t === 'performance'},
      {id:'stats:insights', ic:'sparkles', label:'Insights & Strategy', on:t === 'insights'},
    ]);
  }
  return null;
}

function renderSubNav(){
  if (window.innerWidth <= 900) renderNavItems();
  else renderFly();
}

function handleSubAction(act){
  const [ns, val] = act.split(':');
  if (ns === 'nav') { nav(val); return; }
  if (ns === 'set') { if ((prefs.setSub || 'hub') === val) return; prefs.setSub = val; savePrefs(); renderPage(); return; }
  if (ns === 'stats') { if (prefs.stTab === val) return; prefs.stTab = val; savePrefs(); renderPage(); return; }
  if (ns === 'stpf') { if (prefs.stPf === val) return; prefs.stPf = val; savePrefs(); renderPage(); return; }
  if (ns === 'mk') { if (prefs.mkView === 'tool' && prefs.mkSub === val) return; prefs.mkView = 'tool'; prefs.mkSub = val; savePrefs(); renderPage(); if (typeof window.scrollTo === 'function') window.scrollTo(0, 0); return; }
  if (ns === 'mkp') { if (prefs.mkView === 'platform' && prefs.mkPlat === val) return; prefs.mkView = 'platform'; prefs.mkPlat = val; savePrefs(); renderPage(); if (typeof window.scrollTo === 'function') window.scrollTo(0, 0); return; }
  if (ns === 'post') {
    if (val === 'form' || val === 'cal') {
      if (prefs.postSub === val && (val !== 'form' || !prefs.postFold)) return;
      prefs.postSub = val;
      if (val === 'form') prefs.postFold = false;
      savePrefs();
      renderPage();
      if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
    } else if (val === 'week' || val === 'month') {
      prefs.postSub = 'cal'; prefs.calView = val; savePrefs(); renderPage();
      const c = $('cal-sec'); if (c) c.scrollIntoView({behavior:'smooth'});
    } else if (val === 'batch') {
      prefs.postSub = 'form'; prefs.postFold = false; savePrefs(); renderPage();
      if ($('bt-tog')) $('bt-tog').click();
    }
    return;
  }
  if (ns === 'goal') {
    if (val === 'edit' && $('ypp-edit-btn')) $('ypp-edit-btn').click();
    else if (val === 'sync' && ($('goal-sync-btn') || $('goal-sync-yt'))) ($('goal-sync-btn') || $('goal-sync-yt')).click();
    else { prefs.goalPf = ''; savePrefs(); renderPage(); window.scrollTo({top:0, behavior:'smooth'}); }
    return;
  }
  if (window.PM_SUB_HANDLER) window.PM_SUB_HANDLER(ns, val);
}

let _headHtml = '';
function renderWsTabs(map){
  const hd = $('pg-head');
  if (!hd) return;
  const next = (curTab === 'stats' || !map[curTab])
    ? ''
    : `<h1>${E(map[curTab].title)}</h1>${PAGE_SUB[curTab] ? `<div class="pg-sub">${E(PAGE_SUB[curTab])}</div>` : ''}`;
  hd.style.display = next ? '' : 'none';
  if (next !== _headHtml) { _headHtml = next; hd.innerHTML = next; }
}

function nav(tab, pushHist=true){
  if (tab === 'marketing') { prefs.stTab = 'insights'; savePrefs(); tab = 'stats'; }
  else if (tab === 'reports') { prefs.stTab = 'performance'; savePrefs(); tab = 'stats'; }
  else if (tab === 'goal') { prefs.stTab = 'performance'; prefs.asPerfSub = 'kpi'; savePrefs(); tab = 'stats'; }
  if (tab === 'stats' && !['performance', 'insights'].includes(prefs.stTab)) { prefs.stTab = 'performance'; savePrefs(); }
  const map = getItemsMap();
  if (!map[tab]) tab = defaultTab(map);
  const changed = curTab !== tab;
  if (pushHist && curTab && changed) hist.push(curTab);
  if (changed) { navRecord(tab); _navOpen = { [tab]: true }; }
  curTab = tab;
  try { location.hash = '#' + tab; } catch(e){}
  $('nav').classList.remove('open');
  closePops();
  if (changed && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  _deferNavPill = true;
  renderNav();
  _deferNavPill = false;
  renderPage();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      syncNavPill(true);
      if (changed) pmLandCards();
    });
  } else {
    syncNavPill(true);
    if (changed) pmLandCards();
  }
}

function renderBell(map, forcePanel=false){
  const items = [];
  const cnt = getInboxCounts();
  const nl = cnt.dm.open, ic = cnt.inbox.open;
  const slaDm = cnt.dm.overdue, slaCm = cnt.inbox.overdue;
  const nf = Number((APP.fbSummary && APP.fbSummary.new) || 0);
  const cal = APP.calendar || [];
  const revCal = cal.filter(x => !x.virtual && String(x.workflow_status || x.status || '').toLowerCase() === 'in_review').length;
  const failCal = cal.filter(x => !x.virtual && String(x.workflow_status || x.status || '').toLowerCase() === 'failed').length;
  const dc = getDataConnSummary();
  const dmKey = map.dm ? 'dm' : (map.crm ? 'crm' : '');
  if (slaDm && dmKey) items.push([dmKey,'bad',`แชทเกิน SLA ยังไม่ได้ตอบ ${slaDm} ราย`]);
  if (slaCm && map.inbox) items.push(['inbox','bad',`คอมเมนต์เกิน SLA ยังไม่ได้ตอบ ${slaCm} รายการ`]);
  if (failCal && map.post) items.push(['post','bad',`คอนเทนต์เผยแพร่ไม่สำเร็จ (Failed) ${failCal} รายการ`]);
  if (revCal && map.post) items.push(['post','warn',`คอนเทนต์รอตรวจสอบ (In Review) ${revCal} รายการ`]);
  if (dc.errCnt && map.settings) items.push(['settings','bad',`การเชื่อมต่อข้อมูลพบปัญหา ${dc.errCnt} ช่อง`]);
  if (nl && dmKey) items.push([dmKey,'warn',`แชทงานค้าง (Open) ${nl} ราย · ยังไม่อ่าน ${cnt.dm.unread}`]);
  if (ic && map.inbox) items.push(['inbox','ac',`คอมเมนต์งานค้าง (Open) ${ic} รายการ · ยังไม่อ่าน ${cnt.inbox.unread}`]);
  if (nf && map.feedback) items.push(['feedback','ac',`ฟีดแบคลูกค้าใหม่ ${nf} รายการ`]);
  $('bell-n').textContent = items.length;
  $('bell-n').style.display = items.length ? '' : 'none';
  if (!forcePanel && $('bellpanel') && !$('bellpanel').classList.contains('open')) return;
  $('bellpanel').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>การแจ้งเตือน</b><span class="chip">${items.length} หมวด</span></div>` +
    (items.map(([k,cl,txt]) => `<div class="row" style="cursor:pointer" data-nav="${k}"><span class="chip ${cl}">${E((map[k]||{title:k}).title)}</span><span class="t" style="font-size:13px">${E(txt)}</span></div>`).join('') || '<div class="dim">ไม่มีรายการแจ้งเตือนค้าง</div>');
  $('bellpanel').querySelectorAll('[data-nav]').forEach(r => r.onclick = () => nav(r.dataset.nav));
}

// ---------- Panels: Theme (Dark / Light only) + Look controls (live in Settings) ----------
function lookHtml(){
  const curObj = THEMES.find(t => t.id === effThemeId()) || THEMES[0];
  const dots = ['','#e8458b','#c2552d','#f59e0b','#2563eb','#7c3aed','#10b981'];
  const seg = (id, label, on) => `<button type="button" class="th-seg ${on?'on':''}" id="${id}">${label}: ${on?'เปิด':'ปิด'}</button>`;
  const thBtn = t => `<button type="button" class="th-opt ${prefs.theme===t.id?'on':''}" data-th="${t.id}"><span class="thsw ${t.anim?'anim':''}" style="background:linear-gradient(135deg,${t.sw1} 50%,${t.sw2} 50%)"></span><span class="thnm">${E(t.name)}<small>${E(t.sub)}</small></span></button>`;
  const statTh = THEMES.filter(t => !t.anim), animTh = THEMES.filter(t => t.anim);
  return `<div class="th-sec" style="margin-top:2px">ธีมสี (${statTh.length})</div><div class="th-grid">${statTh.map(thBtn).join('')}</div>`
    + `<div class="th-sec">ธีมอนิเมชั่น (${animTh.length})</div><div class="th-grid">${animTh.map(thBtn).join('')}</div>`
    + `<div class="th-sec">สีธีมกำหนดเอง (Custom Accent)</div>`
    + `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">`
    + dots.map(c => `<button type="button" class="th-dot ${prefs.accent===c?'on':''}" data-ac="${c}" title="${c||'ค่าเริ่มต้นธีม'}" style="background:${c||'conic-gradient(#ff6fae,#3b82f6,#10b981,#ff6fae)'}"></button>`).join('')
    + `<input type="color" id="th-col" value="${E(prefs.accent || curObj.sw2)}" title="เลือกสีอิสระ" style="width:28px;height:24px;padding:1px;border-radius:6px;cursor:pointer"></div>`
    + `<div class="th-sec">ฟอนต์ภาษาไทย</div>`
    + `<div class="th-segs f2">${FONTS.map(f => `<button type="button" class="th-seg ${prefs.font===f.id?'on':''}" data-fn="${f.id}">${E(f.name)}</button>`).join('')}</div>`
    + `<div class="th-sec">ขนาดตัวอักษร</div>`
    + `<div class="th-segs">${SIZES.map(s => `<button type="button" class="th-seg ${prefs.size===s.id?'on':''}" data-sz="${s.id}">${E(s.name)}</button>`).join('')}</div>`
    + `<div class="th-sec">ความหนาแน่นหน้าจอ (UI Density)</div>`
    + `<div class="th-segs">${DENSITIES.map(d => `<button type="button" class="th-seg ${(prefs.density||'normal')===d.id?'on':''}" data-dn="${d.id}">${E(d.name)}</button>`).join('')}</div>`
    + `<div class="th-sec">การเคลื่อนไหว</div>`
    + `<div class="th-segs f2">${seg('th-mouse','เมาส์โต้ตอบ (ธีมอนิเมชั่น)',prefs.fx_mouse!==false)}${seg('th-pill','เมนูยืด-หด',prefs.nav_pill)}${seg('th-rip','ธีมวงกลม',prefs.theme_ripple)}${seg('th-land','การ์ดลอยเข้า',prefs.card_land)}</div>`
    + `<div style="margin-top:12px"><button type="button" class="ghost" id="th-rst" style="padding:4px 10px;font-size:12px">รีเซ็ตการตั้งค่าหน้าตา</button></div>`;
}
function bindLook(root, after){
  const q = sel => root.querySelectorAll(sel), one = id => root.querySelector('#' + id);
  q('[data-th]').forEach(b => b.onclick = e => { e.stopPropagation(); withThemeRipple(e, () => { prefs.theme = b.dataset.th; prefs.accent = ''; applyPrefs(); after(); }); });
  if (one('th-mouse')) one('th-mouse').onclick = e => { e.stopPropagation(); prefs.fx_mouse = !(prefs.fx_mouse !== false); applyPrefs(); after(); };
  q('[data-fn]').forEach(b => b.onclick = e => { e.stopPropagation(); prefs.font = b.dataset.fn; applyPrefs(); after(); });
  q('[data-sz]').forEach(b => b.onclick = e => { e.stopPropagation(); prefs.size = b.dataset.sz; applyPrefs(); after(); });
  q('[data-dn]').forEach(b => b.onclick = e => { e.stopPropagation(); prefs.density = b.dataset.dn; applyPrefs(); after(); });
  q('[data-ac]').forEach(b => b.onclick = e => { e.stopPropagation(); prefs.accent = b.dataset.ac; applyPrefs(); after(); });
  if (one('th-col')) { one('th-col').onclick = e => e.stopPropagation(); one('th-col').oninput = e => { prefs.accent = e.target.value.toLowerCase(); applyPrefs(); }; }
  if (one('th-pill')) one('th-pill').onclick = e => { e.stopPropagation(); prefs.nav_pill = !prefs.nav_pill; applyPrefs(); after(); };
  if (one('th-rip')) one('th-rip').onclick = e => { e.stopPropagation(); prefs.theme_ripple = !prefs.theme_ripple; applyPrefs(); after(); };
  if (one('th-land')) one('th-land').onclick = e => { e.stopPropagation(); prefs.card_land = !prefs.card_land; applyPrefs(); after(); };
  if (one('th-rst')) one('th-rst').onclick = e => {
    e.stopPropagation();
    withThemeRipple(e, () => { prefs.theme='dark'; prefs.theme_sys=false; prefs.font='noto'; prefs.size='md'; prefs.density='normal'; prefs.accent=''; prefs.rail_pin=false; prefs.sub_open=true; prefs.nav_pill=true; prefs.theme_ripple=true; prefs.card_land=false; prefs.fx_mouse=true; applyPrefs(); after(); });
  };
}

function renderThemePanel(){
  const curObj = THEMES.find(t => t.id === effThemeId()) || THEMES[0];
  const mode = prefs.theme === 'pink' ? 'pink' : (prefs.theme === 'dark' ? 'dark' : 'custom');
  const radio = (id, label) => `<button type="button" class="th-radio ${mode===id?'on':''}" data-mode="${id}" role="radio" aria-checked="${mode===id}" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:0;padding:7px 4px;color:var(--tx);font-size:13.5px;cursor:pointer"><span style="width:14px;height:14px;display:inline-flex;align-items:center;justify-content:center">${mode===id?'<span style="width:9px;height:9px;border-radius:50%;background:var(--tx)"></span>':''}</span>${label}</button>`;
  $('thpanel').innerHTML = `
    <div class="dim" style="font-size:13px;margin-bottom:4px">ธีม (Theme)</div>
    ${radio('dark','มืด (Dark)')}${radio('pink','สว่าง (Light)')}
    ${mode==='custom'?`<div class="dim" style="font-size:11.5px;margin:4px 0">ตอนนี้ใช้ธีม: ${E(curObj.name)} (เลือกที่ตั้งค่า)</div>`:''}
    <div class="th-f" style="margin-top:6px">
      <button type="button" class="th-q" id="th-mini">${prefs.rail_pin?'ย่อแถบซ้าย':'ขยายแถบซ้าย'}</button>
    </div>
    <div class="dim" style="font-size:11px;margin-top:8px">ธีมอื่น สีกำหนดเอง ฟอนต์ ขนาด → <a href="#" id="th-more">ตั้งค่า › หน้าตาแอป</a></div>`;
  $('thpanel').querySelectorAll('[data-mode]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    withThemeRipple(e, () => {
      if (b.dataset.mode === 'system') prefs.theme_sys = true;
      else { prefs.theme_sys = false; prefs.theme = b.dataset.mode; }
      prefs.accent = ''; applyPrefs(); renderThemePanel();
    });
  });
  $('th-mini').onclick = e => { e.stopPropagation(); prefs.rail_pin = !prefs.rail_pin; applyPrefs(); renderThemePanel(); };
  $('th-more').onclick = e => { e.preventDefault(); e.stopPropagation(); prefs.setSub = 'look'; savePrefs(); closePops(); nav('settings'); };
}

async function renderIdeas(reload=false){
  if (reload || !APP.ideas.length) {
    const r = await api('/api/ideas');
    if (r && r.ok) APP.ideas = r.ideas || [];
  }
  $('ideapanel').innerHTML = `
    <b>สมุดจดไอเดียคอนเทนต์ (บันทึกลงฐานข้อมูลจริง)</b>
    <div style="display:flex;gap:6px;margin:8px 0">
      <input id="idea-in" placeholder="เพิ่มไอเดียคอนเทนต์ใหม่...">
      <button type="button" id="idea-add">เพิ่ม</button>
    </div>
    <div style="max-height:260px;overflow-y:auto">
      ${APP.ideas.map(x => `<div class="row">
        <span class="t" style="font-size:12.5px"><b>${E(x.title)}</b><div class="dim">${E(x.platform||'facebook')} · ${E(x.status||'idea')}</div></span>
        ${x.status!=='planned'?`<button type="button" class="ghost" data-ical="${x.id}" style="padding:2px 7px;font-size:11px" title="ส่งเข้าปฏิทิน">+ปฏิทิน</button>`:'<span class="chip ok">ลงคิวแล้ว</span>'}
        <button type="button" class="ghost" data-idel="${x.id}" style="padding:2px 7px;font-size:11px">ลบ</button>
      </div>`).join('') || '<div class="dim">ยังไม่มีไอเดียที่จดไว้</div>'}
    </div>`;
  if ($('idea-add')) $('idea-add').onclick = async () => {
    const v = ($('idea-in').value || '').trim(); if (!v) return;
    const r = await api('/api/ideas', {method:'POST', body:{title:v, platform:'facebook'}});
    if (r && r.ok) { toast('บันทึกไอเดียแล้ว ✓', 'ok'); renderIdeas(true); }
  };
  $('ideapanel').querySelectorAll('[data-ical]').forEach(b => b.onclick = async () => {
    const r = await api('/api/ideas', {method:'POST', body:{action:'to_calendar', id:+b.dataset.ical}});
    if (r && r.ok) { toast('ส่งเข้าปฏิทินพร้อมลิงก์ ' + (r.tracking_url||'') + ' แล้ว ✓', 'ok'); renderIdeas(true); }
  });
  $('ideapanel').querySelectorAll('[data-idel]').forEach(b => b.onclick = async () => {
    const r = await api('/api/ideas', {method:'POST', body:{action:'delete', id:+b.dataset.idel}});
    if (r && r.ok) renderIdeas(true);
  });
}

function renderCopilot(){
  $('copLog').innerHTML = APP.chatLog.map(m => `<div class="msg ${m.who==='user'?'me':''}" style="white-space:pre-wrap">${E(m.text)}</div>`).join('');
  $('copLog').scrollTop = $('copLog').scrollHeight;
}
function sendCopilot(txt){
  const q = (txt ?? $('copIn').value).trim(); if (!q) return;
  APP.chatLog.push({who:'user', text:q});
  if ($('copIn')) $('copIn').value = '';
  const low = q.toLowerCase();
  const cur = (APP.dash && APP.dash.current) || {};
  const ls = APP.leadSummary || {};
  let ans = '';
  if (low.includes('ลีด') || low.includes('crm') || low.includes('ลูกค้า')) {
    ans = `สรุป CRM ปัจจุบัน:\n• ลีดทั้งหมด ${fmt(ls.total)} ราย (ทักใหม่ ${fmt(ls.new)} · กำลังคุย/เสนอราคา ${fmt(ls.talking)} · ปิดการขาย ${fmt(ls.won)})\n• มูลค่าในมือ (Pipeline): ${fmt(ls.pipeline_thb)} บาท\n• ยอดปิดการขายแล้ว: ${fmt(ls.won_thb)} บาท\nแนะนำเปิดหน้า "CRM & ใบเสนอราคา" เพื่ออัปเดตสถานะหรือออกใบเสนอราคา VAT 7% ครับ`;
  } else if (low.includes('เว็บ') || low.includes('ga') || low.includes('คีย์เวิร์ด') || low.includes('seo')) {
    const topKw = (APP.web && APP.web.keywords && APP.web.keywords[0]) || null;
    ans = `สรุปเว็บเพจ & Google GA4:\n• ผู้เข้าชมเว็บ: ${fmt(cur.visitors)} คน · เปิดดูหน้าเว็บ: ${fmt(cur.pageviews)} ครั้ง\n• Google Search Console: เสิร์ชเจอ ${fmt(cur.gsc_impressions)} ครั้ง · คลิก ${fmt(cur.gsc_clicks)} ครั้ง` +
      (topKw ? `\n• คีย์เวิร์ดเด่นสุด: "${topKw.keyword}" (${fmt(topKw.impressions)} ครั้ง · อันดับ #${topKw.avg_position})` : '');
  } else if (low.includes('roas') || low.includes('แอด') || low.includes('โฆษณา')) {
    const rs = (APP.roi && APP.roi.summary) || null;
    ans = rs ? `สรุปแคมเปญยิงแอด & ROAS:\n• งบแอดรวม: ${fmt(rs.spend_thb)} บาท · ลีด ${fmt(rs.leads_cnt)} ราย (CPL ${fmt(rs.cpl)} บาท)\n• รายได้: ${fmt(rs.revenue_thb)} บาท · ROAS ${rs.roas}x (ROI ${rs.roi_pct}%)`
             : 'เปิดหน้า "ยิงแอด & ROAS" เพื่อโหลดและบันทึกงบโฆษณาจริงของบริษัทได้เลยครับ';
  } else {
    const tips = (APP.dash && APP.dash.advisor) || [];
    ans = `สรุปภาพรวม (ฟรี 0 โทเคน):\n• ผู้เข้าชมเว็บ ${fmt(cur.visitors)} คน · ลูกค้าทักรวม ${fmt(cur.total_leads)} คน · ปิดยอด ${fmt(cur.won_revenue)} บาท\n` +
      (tips[0] ? `• คำแนะนำเด่นตอนนี้ (${tips[0].label}): ${tips[0].title}\n→ ${tips[0].action}` : '• กดเลือกเมนูด้านซ้ายเพื่อจัดการข้อมูลจริงและซิงก์ API ได้เลยครับ');
  }
  APP.chatLog.push({who:'assistant', text:ans});
  renderCopilot();
}

let _cmdTimer = null;
function openCmd(){
  $('cmdov').classList.add('open'); $('cmdin').value = ''; renderCmd(''); setTimeout(() => $('cmdin').focus(), 20);
}
function renderCmd(q, remote){
  const low = q.trim().toLowerCase(), map = getItemsMap();
  const base = [
    ...Object.values(map).map(it => ({kind:it.g, label:it.title, q:it.k, fn:()=>nav(it.k)})),
    {kind:'คำสั่ง', label:'ย่อ/ขยาย แถบเครื่องมือมุมขวาบน', q:'dock', fn:()=>{ prefs.dock_mini=!(prefs.dock_mini!==false); applyPrefs(); }},
    {kind:'คำสั่ง', label:'เปิด/ปิด แอนิเมชันเมนูยืด-หด (Elastic Pill)', q:'pill slide motion', fn:()=>{ prefs.nav_pill=!prefs.nav_pill; applyPrefs(); }},
    {kind:'คำสั่ง', label:'เปิด/ปิด เอฟเฟกต์เมาส์โต้ตอบ (Mouse FX)', q:'mouse fx animation อนิเมชั่น', fn:()=>{ prefs.fx_mouse=!(prefs.fx_mouse!==false); applyPrefs(); toast(prefs.fx_mouse?'เปิดเอฟเฟกต์เมาส์โต้ตอบแล้ว':'ปิดเอฟเฟกต์เมาส์โต้ตอบแล้ว','ok'); }},
    ...THEMES.map(t => ({kind:t.anim?'ธีมอนิเมชั่น':'ธีม', label:'ธีม: ' + t.name + ' (' + t.sub + ')', q:'theme ธีม ' + (t.anim?'anim อนิเมชั่น ':'') + t.id + ' ' + t.sub, fn:()=>{ prefs.theme_sys=false; prefs.theme=t.id; prefs.accent=''; applyPrefs(); toast('เปลี่ยนเป็นธีม ' + t.name + ' แล้ว', 'ok'); }})),
  ].filter(x => !low || (x.label + ' ' + x.kind + ' ' + (x.q||'')).toLowerCase().includes(low));

  const extra = [];
  if (remote) {
    if (map.dm) (remote.leads || []).forEach(l => extra.push({kind:'แชท & ติดต่องาน', label:`${l.customer_name} (${l.channel})`, fn:()=>{ APP.dmSelId = l.id; nav('dm'); }}));
    if (map.post) (remote.posts || []).forEach(p => extra.push({kind:'โพสต์', label:`[${p.platform}] ${p.title} (${p.leads_count} ทัก)`, fn:()=>nav('post')}));
    if (map.website) (remote.keywords || []).forEach(k => extra.push({kind:'GSC คีย์เวิร์ด', label:`${k.keyword} (#${k.avg_position})`, fn:()=>{ prefs.webSub='gsc'; APP.webQuery=k.keyword; savePrefs(); nav('website'); }}));
    if (map.roi) (remote.campaigns || []).forEach(c => extra.push({kind:'แคมเปญแอด', label:`${c.campaign_name} (${c.platform})`, fn:()=>nav('roi')}));
  }
  const list = [...extra, ...base].slice(0, 28);
  $('cmdlist').innerHTML = list.map((x,i) => `<button type="button" class="cmd-it ${i===0?'sel':''}" data-ci="${i}"><span class="ck">${E(x.kind)}</span><span class="cl">${E(x.label)}</span></button>`).join('') || '<div class="dim" style="padding:12px">ไม่พบรายการที่ค้นหา</div>';
  $('cmdlist').querySelectorAll('[data-ci]').forEach(b => b.onclick = () => { $('cmdov').classList.remove('open'); list[+b.dataset.ci].fn(); });
}

let pomoSec = 25*60, pomoOn = false, pomoT = null;
function renderStatusBar(){
  if (!$('mailStatusBar')) return;
  const mm = String(Math.floor(pomoSec/60)).padStart(2,'0'), ss = String(pomoSec%60).padStart(2,'0');
  const curWs = APP.workspaces.find(w => w.id === ((APP.me && APP.me.workspace_id) || 1)) || {};
  const licStatus = (APP.license && APP.license.status === 'verified') ? 'ลิขสิทธิ์แท้ ✓' : 'โหมดทดลอง';
  const map = getItemsMap();
  const quickBtns = [
    map.dm ? `<button type="button" class="sb-it" data-nav="dm">แชท &amp; CRM งานค้าง ${_openDmCnt()}</button>` : '',
    map.inbox ? `<button type="button" class="sb-it" data-nav="inbox">คอมเมนต์งานค้าง ${APP.comments.filter(_isOpenCmt).length}</button>` : '',
    map.reports ? `<button type="button" class="sb-it" data-nav="reports">รายงาน &amp; ส่งออก</button>` : '',
  ].filter(Boolean).join('');
  $('mailStatusBar').innerHTML = `
    <span class="sb-it"><span class="sb-dot"></span>${E(curWs.name || 'PulseMetrics')} · ${licStatus}</span>
    ${quickBtns ? '<span class="sb-sep"></span>' + quickBtns : ''}
    <span class="sb-sp"></span>
    <button type="button" class="sb-pomo ${pomoOn?'run':''}" id="sb-pomo">${svg('clock')} ${mm}:${ss}</button>`;
  $('mailStatusBar').querySelectorAll('[data-nav]').forEach(b => b.onclick = () => nav(b.dataset.nav));
  if ($('sb-pomo')) $('sb-pomo').onclick = () => {
    pomoOn = !pomoOn; clearInterval(pomoT);
    if (pomoOn) pomoT = setInterval(() => { pomoSec = Math.max(0, pomoSec-1); renderStatusBar(); }, 1000);
    renderStatusBar();
  };
}

const ROLE_TH = {executive:'ผู้บริหาร', marketing:'ฝ่ายการตลาด', chat_admin:'แอดมินแชท'};
function renderProfBtn(){
  const b = $('profbtn'); if (!b) return;
  const nm = String((APP.me && (APP.me.name || APP.me.email)) || '').trim();
  b.textContent = nm ? Array.from(nm)[0].toUpperCase() : '?';
  b.title = nm ? 'โปรไฟล์ของ ' + nm : 'โปรไฟล์ของฉัน';
}
function renderProfile(){
  const me = APP.me || {}, ws = (APP.workspaces || []).find(w => w.id === me.workspace_id);
  const curTh = THEMES.find(t => t.id === effThemeId()) || THEMES[0];
  const isDark = !!curTh.dark;
  const thTip = isDark
    ? 'ตอนนี้ใช้โหมดมืดอยู่ — คลิก 1 ครั้งเพื่อสลับเป็นโหมดสว่าง (หรือกด Alt+T)'
    : 'ตอนนี้ใช้โหมดสว่างอยู่ — คลิก 1 ครั้งเพื่อสลับเป็นโหมดมืด (หรือกด Alt+T)';
  const focOn = !!prefs.focus;
  const focTip = focOn
    ? 'โหมดโฟกัสเปิดอยู่ (ซ่อนจุดแจ้งเตือนบนแถบเมนูซ้ายแล้ว) — คลิกเพื่อกลับมาแสดงป้ายแจ้งเตือน'
    : 'โหมดโฟกัสปิดอยู่ (กำลังแสดงป้ายแจ้งเตือนบนแถบเมนูซ้าย) — คลิกเพื่อซ่อนป้ายแจ้งเตือน';
  $('profpanel').innerHTML = `<div class="pf-hd"><b>${E(me.name || '—')}</b><small>${E(me.email || '')}</small>
      <div class="pf-chips"><span class="chip ac">${E(ROLE_TH[me.role] || me.role || '')}</span>${ws ? `<span class="chip">${E(ws.name)}</span>` : ''}</div></div>
    <button type="button" class="pf-it" id="pf-me">${svg('users')} ข้อมูลของฉัน</button>
    <button type="button" class="pf-it" id="pf-th" title="${E(thTip)}" aria-pressed="${isDark?'true':'false'}">
      <span style="display:inline-flex;align-items:center;gap:10px">${svg(isDark ? 'moon' : 'sun')} <span>ธีมมืด / สว่าง (Alt+T)</span></span>
      <span class="chip ${isDark?'ac':'warn'}" style="margin-left:auto;font-size:11px;padding:2px 8px${isDark?'':';background:#fef3c7;color:#b45309'}">${isDark ? 'โหมดมืด' : 'โหมดสว่าง'}</span>
    </button>
    <button type="button" class="pf-it" id="pf-focus" title="${E(focTip)}" aria-pressed="${focOn?'true':'false'}">
      <span style="display:inline-flex;align-items:center;gap:10px">${svg(focOn ? 'eye-off' : 'eye')} <span>ป้ายแจ้งเตือน (Focus Mode)</span></span>
      <span class="chip ${focOn?'warn':'ok'}" style="margin-left:auto;font-size:11px;padding:2px 8px">${focOn ? 'ซ่อนอยู่' : 'แสดงอยู่'}</span>
    </button>
    ${(APP.requireLogin || window.lockPulsePrivate) ? `<button type="button" class="pf-it out" id="pf-out">${svg('logout')} ออกจากระบบ</button>` : ''}`;
  $('pf-th').onclick = e => {
    e.stopPropagation();
    if (_activeThemeVT && typeof _activeThemeVT.skipTransition === 'function') {
      try { _activeThemeVT.skipTransition(); } catch(_){}
      _activeThemeVT = null;
    }
    const curObj = THEMES.find(t => t.id === effThemeId()) || THEMES[0];
    const nextLight = !!curObj.dark;
    prefs.theme_sys = false;
    prefs.theme = nextLight ? 'pink' : 'dark';
    prefs.accent = '';
    applyPrefs();
    renderProfile();
    const box = $('mailToasts');
    if (box) box.querySelectorAll('.mtoast[data-th-toast="1"]').forEach(t => t.remove());
    toast(nextLight ? 'สลับเป็นโหมดสว่างแล้ว' : 'สลับเป็นโหมดมืดแล้ว', 'ok');
    if (box && box.lastElementChild) box.lastElementChild.setAttribute('data-th-toast', '1');
  };
  $('pf-focus').onclick = e => {
    e.stopPropagation();
    prefs.focus = !prefs.focus;
    applyPrefs();
    renderProfile();
    toast(prefs.focus ? 'ซ่อนป้ายแจ้งเตือนบนเมนูซ้ายแล้ว (Eye Off)' : 'กลับมาแสดงป้ายแจ้งเตือนบนเมนูซ้ายแล้ว (Eye)', 'ok');
  };
  $('pf-me').onclick = () => {
    closePops();
    openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:16px">ข้อมูลของฉัน</b><button type="button" class="ghost" id="pf-x" style="padding:3px 10px">ปิด</button></div>
      <div style="display:grid;grid-template-columns:110px 1fr;gap:8px 12px;margin:14px 0;font-size:13.5px">
        <span class="dim">ชื่อ</span><b>${E(me.name || '—')}</b>
        <span class="dim">อีเมล</span><b style="word-break:break-all">${E(me.email || '—')}</b>
        <span class="dim">สิทธิ์</span><b>${E(ROLE_TH[me.role] || me.role || '—')}</b>
        <span class="dim">เวิร์กสเปซ</span><b>${E(ws ? ws.name : '—')}</b></div>
      <button type="button" class="ghost" id="pf-pw">เปลี่ยนรหัสผ่าน / ตั้งค่าบัญชี →</button>`);
    $('pf-x').onclick = closeModal;
    $('pf-pw').onclick = () => { closeModal(); prefs.setSub = 'brand'; savePrefs(); nav('settings'); };
  };
  if ($('pf-out')) $('pf-out').onclick = async () => { if (window.lockPulsePrivate) return window.lockPulsePrivate(); await api('/api/auth/logout', {method:'POST'}); location.reload(); };
}
function closePops(){ ['dcpanel','thpanel','ideapanel','bellpanel','profpanel'].forEach(id => $(id) && $(id).classList.remove('open')); }
function togglePop(id, fn){
  const el = $(id); if (!el) return;
  const was = el.classList.contains('open');
  closePops();
  if (!was) { if (fn) fn(); el.classList.add('open'); }
}

function renderPage(){
  const R = window.PM_RENDERERS || {};
  const W = window.PM_WIRE || {};
  if (curTab !== 'home') APP._homeIn = false;
  if (curTab !== 'marketing') APP._deepIn = false;  // so the home animations replay next time the page is opened
  $('page').innerHTML = (R[curTab] || R[defaultTab()] || R.home || (() => '<div class="card">กำลังโหลด…</div>'))();
  $('page').querySelectorAll('[data-nav]').forEach(el => el.onclick = () => nav(el.dataset.nav));
  if (W[curTab]) W[curTab]();
  renderSubNav();
  wireChartTips();
}

// Export globals for suite_pages.js
window.PM = {
  ICONS, THEMES, FONTS, SIZES, DENSITIES, PL, PL_KEYS,
  $, E, fmt, svg, plogo, plStrip, expIcon,
  prefs, savePrefs, applyPrefs, APP, hasPerm, api, rangeQuery, resetWorkspaceCache,
  toast, copyTextSafe, openModal, closeModal, deltaChip, multiLineChart, donutSvg, gradeTitle,
  pageHead, rangeBarHtml, wireRangeBar,
  nav, renderNav, renderPage, renderWsBar, renderThemePanel, lookHtml, bindLook, pullBarHtml, sumViews, togglePop, closePops,
  getInboxCounts, getDataConnSummary, renderHeaderDataConn,
  openIdeas: () => togglePop('ideapanel', () => renderIdeas(true)),
  getCurTab: () => curTab,
};

// ---------- Shell Event Listeners ----------
const toggleLeftNav = () => {
  if (window.innerWidth <= 920) { $('nav').classList.toggle('open'); return; }
  document.documentElement.classList.remove('nav-hover');
  prefs.rail_pin = !prefs.rail_pin;
  applyPrefs();
  toast(prefs.rail_pin ? 'ขยายแถบเมนูซ้ายแล้ว' : 'ย่อแถบเมนูซ้ายเป็นไอคอนแล้ว', 'ok');
};
if ($('sb-logo-btn')) $('sb-logo-btn').onclick = toggleLeftNav;
if ($('subtog')) $('subtog').onclick = () => { prefs.sub_open = !(prefs.sub_open !== false); applyPrefs(); };
$('mtog').onclick = toggleLeftNav;
$('btn-refresh').onclick = () => {
  toast('กำลังรีเฟรชหน้าแอปและข้อมูลล่าสุด…', 'ok');
  try {
    const u = new URL(location.href);
    u.searchParams.set('_r', String(Date.now()));
    location.replace(u.toString());
  } catch (e) {
    location.reload();
  }
};
if ($('docktog')) $('docktog').onclick = e => { e.stopPropagation(); prefs.dock_mini = !(prefs.dock_mini !== false); applyPrefs(); };
if ($('copbtn')) $('copbtn').onclick = () => { closePops(); $('copDrawer').classList.add('open'); $('drawerBg').classList.add('open'); renderCopilot(); };
if ($('cmdbtn')) $('cmdbtn').onclick = openCmd;
if ($('ideabtn')) $('ideabtn').onclick = () => togglePop('ideapanel', () => renderIdeas(true));
if ($('thbtn')) $('thbtn').onclick = () => togglePop('thpanel', renderThemePanel);
if ($('focbtn')) $('focbtn').onclick = () => {
  prefs.focus = !prefs.focus;
  applyPrefs();
  toast(prefs.focus ? 'เปิดโหมดโฟกัส: ซ่อนป้ายแจ้งเตือนแล้ว' : 'ปิดโหมดโฟกัส: แสดงป้ายแจ้งเตือนแล้ว', 'ok');
};
if ($('dc-hdr-btn')) $('dc-hdr-btn').onclick = () => togglePop('dcpanel', renderDcPanel);
if ($('bellbtn')) $('bellbtn').onclick = () => togglePop('bellpanel', () => renderBell(getItemsMap(), true));
if ($('profbtn')) $('profbtn').onclick = () => togglePop('profpanel', renderProfile);
$('drawerBg').onclick = () => { $('copDrawer').classList.remove('open'); $('drawerBg').classList.remove('open'); };
$('copCls').onclick = () => { $('copDrawer').classList.remove('open'); $('drawerBg').classList.remove('open'); };
$('copSend').onclick = () => sendCopilot();
$('copIn').onkeydown = e => { if (e.key === 'Enter') sendCopilot(); };
$('cmdov').onclick = e => { if (e.target === $('cmdov')) $('cmdov').classList.remove('open'); };
$('cmdclose').onclick = () => $('cmdov').classList.remove('open');
$('cmdin').oninput = e => {
  const val = e.target.value;
  renderCmd(val);
  clearTimeout(_cmdTimer);
  if (val.trim().length >= 2) {
    _cmdTimer = setTimeout(async () => {
      const r = await api('/api/search?q=' + encodeURIComponent(val.trim()));
      if ($('cmdov').classList.contains('open') && $('cmdin').value === val) renderCmd(val, r && r.ok ? r : null);
    }, 200);
  }
};
$('quoteOv').onclick = e => { if (e.target === $('quoteOv')) closeModal(); };
document.addEventListener('click', e => {
  if (!e.target.closest('#utildock') && !e.target.closest('.pop-panel') && !e.target.closest('#set-th')) closePops();
});
document.addEventListener('keydown', e => {
  if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r')) {
    e.preventDefault();
    location.reload();
  }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); }
  else if (e.altKey && e.key.toLowerCase() === 't') {
    e.preventDefault();
    if (_activeThemeVT && typeof _activeThemeVT.skipTransition === 'function') {
      try { _activeThemeVT.skipTransition(); } catch(_){}
      _activeThemeVT = null;
    }
    const curObj = THEMES.find(t => t.id === effThemeId()) || THEMES[0];
    const nextLight = !!curObj.dark;
    prefs.theme_sys = false;
    prefs.theme = nextLight ? 'pink' : 'dark';
    prefs.accent = '';
    applyPrefs();
    if ($('profpanel') && $('profpanel').classList.contains('open')) renderProfile();
  }
  else if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); togglePop('ideapanel', () => renderIdeas(true)); }
  else if (e.key === 'Escape') { closePops(); $('copDrawer').classList.remove('open'); $('drawerBg').classList.remove('open'); $('cmdov').classList.remove('open'); closeModal(); }
});
if (window.addEventListener) window.addEventListener('resize', () => syncNavPill(false));

// ---------- Mouse-Hover Spotlight & 3D Micro-Tilt Engine ----------
(function initHoverFx(){
  if (typeof document === 'undefined' || !document.addEventListener) return;
  const HOVER_SEL = '.card,.m-tile,.m-hero,.hero,.mb-card,.rp-sim,.rp-pcard,.rp-act,.pipe-col,.dg-box,.m-hm,.mb-it,.dmc,.cm,.kb-card,.cal-cell,.gpath,.gp-it,.sp-row,.pop-panel,.modal-box';
  const TILT_SEL = '.m-tile,.rp-pcard,.pipe-col,.dg-box,.m-hm,.mb-it,.kb-card,.cal-cell,.kpi';
  let activeEl = null, pendingEv = null, rafId = 0;

  function clearActive(){
    if (!activeEl) return;
    activeEl.classList.remove('pm-hov');
    activeEl.style.removeProperty('--rx');
    activeEl.style.removeProperty('--ry');
    activeEl = null;
  }

  function applyMove(){
    rafId = 0;
    const e = pendingEv;
    pendingEv = null;
    if (!e || prefs.fx_mouse === false || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      clearActive();
      return;
    }
    const target = e.target && e.target.closest ? e.target.closest(HOVER_SEL) : null;
    if (target !== activeEl) {
      clearActive();
      activeEl = target;
      if (activeEl) activeEl.classList.add('pm-hov');
    }
    if (!activeEl) return;
    const r = activeEl.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    activeEl.style.setProperty('--mx', x.toFixed(1) + 'px');
    activeEl.style.setProperty('--my', y.toFixed(1) + 'px');
    if (activeEl.matches && activeEl.matches(TILT_SEL)) {
      const nx = (x / r.width) - 0.5;
      const ny = (y / r.height) - 0.5;
      const rx = (-ny * 4.2).toFixed(2);
      const ry = (nx * 4.2).toFixed(2);
      activeEl.style.setProperty('--rx', rx + 'deg');
      activeEl.style.setProperty('--ry', ry + 'deg');
    }
  }

  document.addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    pendingEv = e;
    if (!rafId && typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(applyMove);
  }, {passive: true});
  document.addEventListener('pointerleave', clearActive, {passive: true});
  window.addEventListener('blur', clearActive, {passive: true});
  window.addEventListener('scroll', clearActive, {passive: true, capture: true});
})();

// ---------- Boot ----------
window.PM_BOOT = async function(){
  applyPrefs();
  try {
    const me = await api('/api/auth/me');
    if (me && me.ok) {
      APP.me = me.user;
      APP.workspaces = me.workspaces || [];
      APP.requireLogin = !!me.require_login;
      if (me.public_base) APP.publicBase = me.public_base;
      if (me.brand) APP.brand = Object.assign(APP.brand, me.brand);
      applyPrefs();
    }
    // Prefetch lightweight badges & header Data Connection status in parallel (non-blocking)
    Promise.all([
      hasPerm('leads') ? api('/api/leads').then(r => { if (r && r.ok) { APP.leads = r.leads || []; APP.leadPosts = r.posts || []; APP.leadSummary = r.summary || APP.leadSummary; if (r.sla_minutes) APP.inboxSla = Number(r.sla_minutes); if (typeof r.courtesy_guard === 'boolean') APP.courtesyGuard = r.courtesy_guard; APP.loaded.leads = true; } }).catch(()=>{}) : null,
      hasPerm('comments') ? api('/api/comments').then(r => { if (r && r.ok) { APP.comments = r.comments || []; APP.commentSummary = r.summary || APP.commentSummary; if (r.sla_minutes) APP.inboxSla = Number(r.sla_minutes); APP.loaded.comments = true; } }).catch(()=>{}) : null,
      hasPerm('calendar') ? api('/api/calendar').then(r => { if (r && r.ok) { APP.calendar = r.items || []; APP.calMeta = r.meta || null; APP.calCounts = r.workflow_counts || null; APP.calByBrand = r.by_brand || {}; } }).catch(()=>{}) : null,
      hasPerm('settings') ? api('/api/workspace').then(r => { if (r && r.ok) { APP.ws = r.workspace; APP.syncLogs = r.sync_logs || []; APP.dataDir = r.data_dir || ''; } }).catch(()=>{}) : null,
      hasPerm('settings') ? api('/api/connectors/status').then(r => { if (r && r.ok) APP.connStatus = r.status || {}; }).catch(()=>{}) : null,
      hasPerm('settings') ? api('/api/connectors/browser/status').then(r => { if (r && r.ok) APP.browserStatus = r; }).catch(()=>{}) : null,
      hasPerm('feedback') ? api('/api/feedback/summary').then(r => { if (r && r.ok) APP.fbSummary.new = r.new_count || 0; }).catch(()=>{}) : null,
      hasPerm('settings') ? api('/api/admin/settings').then(r => { if (r && r.ok) { APP.adminSettings = r.settings; APP.license = r.license; } }).catch(()=>{}) : null,
    ]).then(() => { renderNav(); if (['home','dm','inbox','post'].includes(curTab)) renderPage(); }).catch(()=>{});
  } catch(e){}
  const startTab = (location.hash || '').replace(/^#/, '') || defaultTab();
  nav(startTab, false);
};
})();
