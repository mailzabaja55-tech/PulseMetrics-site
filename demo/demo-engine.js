/* PulseMetrics v3.1.0 — Full Browser Interactive Demo Engine (Zero Backend Required)
 * Intercepts /api/* fetch calls + /report + /quote/{id} + /api/leads/export.csv
 * so visitors on GitHub Pages experience the EXACT Desktop App 100% interactively!
 */
(function () {
  window.PM_DEMO = true;
  const IS_PRIV = !!window.PM_PRIVATE_MODE;
  const STORE_KEY = IS_PRIV ? 'pm_private_v33' : 'pm_live_demo_v33';
  const today = new Date();
  const fmtD = d => d.toISOString().slice(0, 10);
  const addD = (n) => { const x = new Date(today.getTime() + n * 86400000); return fmtD(x); };
  const nowStr = () => new Date().toISOString().slice(0, 16).replace('T', ' ');

  const ROLE_PERMS = {
    executive: ['dashboard', 'leads', 'comments', 'feedback', 'website', 'posts', 'roi', 'strategy', 'goals', 'calendar', 'exports', 'sync', 'settings', 'users', 'branding', 'nas_admin'],
    marketing: ['dashboard', 'leads', 'comments', 'feedback', 'website', 'posts', 'roi', 'strategy', 'goals', 'calendar', 'exports', 'sync', 'settings'],
    chat_admin: ['dashboard', 'leads', 'comments', 'feedback', 'posts'],
  };

  function seedState() {
    const series30 = [], prev30 = [];
    for (let i = 29; i >= 0; i--) {
      const dt = addD(-i), pdt = addD(-i - 30);
      const wave = 0.88 + 0.24 * Math.sin(i * 0.7) + (29 - i) * 0.008;
      const vis = Math.round(760 * wave);
      series30.push({ label: dt.slice(5), dt, visitors: vis, gsc_imp: vis * 9, fb_views: Math.round(vis * 2.8), ig_views: Math.round(vis * 2.2), tt_views: Math.round(vis * 3.1), yt_views: Math.round(vis * 1.9), leads: Math.max(4, Math.round(vis * 0.015)) });
      const pvis = Math.round(620 * (0.9 + 0.2 * Math.cos(i * 0.65)));
      prev30.push({ label: pdt.slice(5), dt: pdt, visitors: pvis, gsc_imp: pvis * 8, fb_views: Math.round(pvis * 2.4), ig_views: Math.round(pvis * 1.9), tt_views: Math.round(pvis * 2.6), yt_views: Math.round(pvis * 1.6), leads: Math.max(3, Math.round(pvis * 0.013)) });
    }
    return {
      user_id: 1,
      workspace_id: 1,
      nextId: 500,
      settings: {
        brand_name: 'PulseMetrics',
        brand_tagline: 'N2NSP / MarCom',
        brand_logo_text: 'PM',
        brand_accent: '#2563eb',
        contact_email: (window.PM_SITE_CONFIG && window.PM_SITE_CONFIG.email) || 'mailzabaja55@gmail.com',
        contact_phone: (window.PM_SITE_CONFIG && window.PM_SITE_CONFIG.phone) || '086-356-9712',
        contact_line: (window.PM_SITE_CONFIG && window.PM_SITE_CONFIG.lineId) || '',
        contact_fb: (window.PM_SITE_CONFIG && window.PM_SITE_CONFIG.fbName) || '',
        company_tax_id: '0105569000123 (ตัวอย่าง)',
        company_address: 'กรุงเทพมหานคร ประเทศไทย (ข้อมูลตัวอย่าง)',
        require_login: '0',
        license_key: 'PM3-DEMO-SAMPLE-2026',
        license_edition: 'Full Edition (Interactive Demo)',
        license_holder: 'บริษัท ตัวอย่าง จำกัด (Demo)',
        alert_desktop_notify: '1',
        alert_discord_webhook: '',
        alert_telegram_bot_token: '',
        alert_telegram_chat_id: '',
        alert_line_token: '',
        alert_line_target_id: '',
        alert_on_new_lead: '1',
        alert_on_feedback: '1',
        alert_weekly_digest: '1',
      },
      workspaces: [
        { id: 1, slug: 'demo-company', name: 'บริษัท สยามดิจิทัล จำกัด (ตัวอย่าง B2B)', website_url: '../', ga4_property_id: 'properties/428190512', gsc_site_url: 'https://demo.example.co.th/', fb_page_id: '10293847561029', fb_page_name: 'Siam Digital B2B', yt_channel_id: 'UCsiamDigital', yt_channel_name: 'Siam Digital Channel', line_oa_id: '@siamdigital_demo', gsheet_id: '', gsheet_sync_freq: 'daily', demo_mode: 1 },
        { id: 2, slug: 'demo-enterprise', name: 'Demo Enterprise Co., Ltd. (บริษัทลูกค้าตัวอย่าง)', website_url: '../', ga4_property_id: 'properties/519204811', gsc_site_url: 'https://demo-enterprise.co.th/', fb_page_id: '882910482910', fb_page_name: 'Demo Enterprise TH', yt_channel_id: 'UCdemoEnt', yt_channel_name: 'Demo Enterprise', line_oa_id: '@demo_ent', gsheet_id: '', gsheet_sync_freq: 'manual', demo_mode: 1 },
      ],
      users: [
        { id: 1, email: 'admin@pulsemetrics.local', name: 'Executive Admin', role: 'executive', default_workspace_id: 1, created_at: addD(-30) },
        { id: 2, email: 'mkt@pulsemetrics.local', name: 'Marketing Lead', role: 'marketing', default_workspace_id: 1, created_at: addD(-25) },
        { id: 3, email: 'sales@pulsemetrics.local', name: 'Sales & Chat Admin', role: 'chat_admin', default_workspace_id: 1, created_at: addD(-20) },
      ],
      series30, prev30,
      channels: [
        { channel: 'Google Search', users: 8940, sessions: 10820, leads: 118, share_pct: 36.2, conv_pct: 1.32 },
        { channel: 'Facebook', users: 7180, sessions: 8620, leads: 109, share_pct: 29.1, conv_pct: 1.52 },
        { channel: 'YouTube', users: 3690, sessions: 4410, leads: 52, share_pct: 14.9, conv_pct: 1.41 },
        { channel: 'TikTok', users: 2140, sessions: 2580, leads: 31, share_pct: 8.7, conv_pct: 1.45 },
        { channel: 'Direct', users: 1620, sessions: 1940, leads: 18, share_pct: 6.6, conv_pct: 1.11 },
        { channel: 'LINE OA', users: 1110, sessions: 1320, leads: 24, share_pct: 4.5, conv_pct: 2.16 },
      ],
      pages: [
        { path: '/', title: 'หน้าแรก PulseMetrics — แดชบอร์ดการตลาดองค์กรลิขสิทธิ์ขายขาด', pageviews: 11420, users: 8120, bounce_rate: 36.4, gsc_impressions: 62400, gsc_clicks: 3820, gsc_ctr: 6.12, gsc_position: 3.8, cta_clicks: 284 },
        { path: '/features', title: 'จุดเด่นระบบ GA4 + Search Console + FB + YT + TikTok', pageviews: 7210, users: 5290, bounce_rate: 40.2, gsc_impressions: 44800, gsc_clicks: 2410, gsc_ctr: 5.38, gsc_position: 4.9, cta_clicks: 168 },
        { path: '/license', title: 'ลิขสิทธิ์ขายขาด One-Time License สำหรับองค์กร', pageviews: 5640, users: 4180, bounce_rate: 29.5, gsc_impressions: 32900, gsc_clicks: 2180, gsc_ctr: 6.63, gsc_position: 3.1, cta_clicks: 392 },
        { path: '/blog/ga4-lead-guide', title: 'คู่มือวัดยอดลูกค้าทักจาก Facebook & Google GA4', pageviews: 4190, users: 3120, bounce_rate: 58.6, gsc_impressions: 41200, gsc_clicks: 890, gsc_ctr: 2.16, gsc_position: 8.4, cta_clicks: 74 },
        { path: '/nas', title: 'ติดตั้ง PulseMetrics บน NAS องค์กรทุกรุ่น + Desktop App', pageviews: 3180, users: 2410, bounce_rate: 34.1, gsc_impressions: 24100, gsc_clicks: 1290, gsc_ctr: 5.35, gsc_position: 5.7, cta_clicks: 112 },
        { path: '/contact', title: 'ขอใบเสนอราคา / นัดเดโมระบบ PulseMetrics', pageviews: 2490, users: 1980, bounce_rate: 22.8, gsc_impressions: 12800, gsc_clicks: 940, gsc_ctr: 7.34, gsc_position: 2.4, cta_clicks: 318 },
      ],
      keywords: [
        { keyword: 'วัดยอดลูกค้าทักจาก facebook ga4', landing_page: '/blog/ga4-lead-guide', impressions: 21500, clicks: 290, ctr: 1.35, avg_position: 8.7 },
        { keyword: 'ระบบวิเคราะห์การตลาดองค์กร', landing_page: '/features', impressions: 18400, clicks: 410, ctr: 2.23, avg_position: 6.2 },
        { keyword: 'ทำ marketing dashboard บริษัท', landing_page: '/', impressions: 14200, clicks: 980, ctr: 6.9, avg_position: 3.1 },
        { keyword: 'เชื่อมต่อ google search console dashboard', landing_page: '/features', impressions: 12900, clicks: 220, ctr: 1.71, avg_position: 9.4 },
        { keyword: 'ติดตั้ง dashboard บน nas synology', landing_page: '/nas', impressions: 11200, clicks: 530, ctr: 4.73, avg_position: 4.9 },
        { keyword: 'แดชบอร์ดการตลาด ลิขสิทธิ์ขายขาด', landing_page: '/license', impressions: 9600, clicks: 780, ctr: 8.13, avg_position: 2.8 },
      ],
      posts: [
        { id: 1, workspace_id: 1, platform: 'facebook', content_format: 'carousel', brand: 'Avision', product: 'AD345G', pillar: 'Product Demo', objective: 'Lead Generation', audience: 'ฝ่ายจัดซื้อองค์กร', campaign: 'Q4 Scanner B2B', title: 'เทียบสเปก Avision AD345G vs รุ่นเดิม: สแกนสองหน้าความเร็วสูงพร้อม OCR ไทย (+210% ทักขอใบเสนอราคา)', source_url: 'https://www.facebook.com/', published_at: addD(-5) + ' 11:20', tracking_code: 'fb-avision-210', category: 'เคสลูกค้า B2B', reach: 24800, views: 19600, likes: 625, comments_count: 51, shares: 118, web_clicks: 740, leads_count: 34, revenue_thb: 410000 },
        { id: 2, workspace_id: 1, platform: 'facebook', content_format: 'single_image', brand: 'ABBYY', product: 'FineReader / Document AI', pillar: 'Education', objective: 'Lead Generation', audience: 'ฝ่ายบัญชี/IT', campaign: 'Q4 Document AI', title: 'เปิดตัวโซลูชัน ABBYY Document AI แปลงเอกสารบัญชี-ใบกำกับภาษีไทยอัตโนมัติ ลดเวลาคีย์ 85%', source_url: 'https://www.facebook.com/', published_at: addD(-2) + ' 10:15', tracking_code: 'fb-abbyy-q4', category: 'เปิดตัวโซลูชัน', reach: 18400, views: 14200, likes: 412, comments_count: 38, shares: 64, web_clicks: 520, leads_count: 29, revenue_thb: 320000 },
        { id: 3, workspace_id: 1, platform: 'website', content_format: 'link_post', brand: 'CZUR', product: 'ET24 Pro', pillar: 'Product Spec', objective: 'Conversion', audience: 'ห้องสมุด/กฎหมาย', campaign: 'Q4 SEO & AEO', title: 'หน้าเปรียบเทียบเครื่องสแกนหนังสือ CZUR ET24 Pro — ปรับหน้าโค้งอัตโนมัติ ไม่ต้องแกะสันเล่ม', source_url: '../#license', published_at: addD(-7) + ' 09:00', tracking_code: 'web-czur-spec', category: 'หน้าสินค้า', reach: 9800, views: 8400, likes: 0, comments_count: 0, shares: 0, web_clicks: 8400, leads_count: 24, revenue_thb: 290000 },
        { id: 4, workspace_id: 1, platform: 'tiktok', content_format: 'reels', brand: 'CZUR', product: 'Aura / ET24', pillar: 'Demo 30s', objective: 'Awareness', audience: 'องค์กร/SME', campaign: 'Q4 Short Video', title: 'คลิป 30 วิ: สแกนหนังสือหนา 300 หน้าให้เป็นไฟล์ Word ภาษาไทยใน 5 นาทีด้วย CZUR!', source_url: 'https://www.tiktok.com/', published_at: addD(-3) + ' 18:30', tracking_code: 'tt-czur-30s', category: 'คลิปสั้นสาธิต', reach: 42000, views: 38500, likes: 1420, comments_count: 64, shares: 190, web_clicks: 530, leads_count: 19, revenue_thb: 145000 },
        { id: 5, workspace_id: 1, platform: 'youtube', content_format: 'video', brand: 'Contex', product: 'IQ Quattro X A0', pillar: 'Deep Review', objective: 'Lead Generation', audience: 'วิศวกรรม/สถาปัตย์', campaign: 'Q4 Wide Format', title: 'รีวิวเต็ม Contex สแกนเนอร์หน้ากว้าง A0–A1 + Microtek & SOL 3D สำหรับงานแบบแปลนวิศวกรรม', source_url: 'https://www.youtube.com/', published_at: addD(-4) + ' 15:00', tracking_code: 'yt-contex-full', category: 'รีวิวเชิงลึก', reach: 14500, views: 11800, likes: 480, comments_count: 42, shares: 39, web_clicks: 410, leads_count: 18, revenue_thb: 240000 },
        { id: 6, workspace_id: 1, platform: 'instagram', content_format: 'album', brand: 'SOL 3D', product: 'SOL Pro 3D Scanner', pillar: 'Case Study', objective: 'Awareness', audience: 'ฝ่ายออกแบบ/R&D', campaign: 'Q4 3D Scan', title: 'อัลบั้มผลงานสแกนชิ้นงานอุตสาหกรรมด้วย SOL 3D + Microtek ความละเอียดสูง พร้อมลิงก์ขอ Demo', source_url: 'https://www.instagram.com/', published_at: addD(-6) + ' 17:10', tracking_code: 'ig-sol3d-case', category: 'เคสลูกค้า B2B', reach: 26500, views: 21800, likes: 890, comments_count: 38, shares: 95, web_clicks: 410, leads_count: 14, revenue_thb: 130000 },
      ],
      leads: [
        { id: 101, workspace_id: 1, customer_name: 'คุณวรัญญา (Velvet Skin)', contact: 'FB Inbox', channel: 'facebook', source_platform: 'facebook', post_id: 2, tracking_code: 'fb-q4-promo', landing_page: '/license', message: 'ขอใบเสนอราคารุ่น Business Pro + เชื่อม Google Sheets KPI รายเดือนค่ะ', stage: 'new', deal_value: 65000, assignee: '', next_followup: '', created_at: addD(-1) + ' 09:20', updated_at: addD(-1) + ' 09:20' },
        { id: 102, workspace_id: 1, customer_name: 'คุณธนกฤต (บจก. สยามเทค)', contact: '081-234-5678', channel: 'facebook', source_platform: 'facebook', post_id: 2, tracking_code: 'fb-q4-promo', landing_page: '/license', message: 'เห็นโพสต์โปร Q4 ครับ อยากนัดเดโม MKT Dashboard เชื่อม GA4 + FB + YT ครับ', stage: 'quoted', deal_value: 120000, assignee: 'Sales & Chat Admin', next_followup: addD(2), created_at: addD(-2) + ' 11:05', updated_at: addD(-1) + ' 14:30' },
        { id: 103, workspace_id: 1, customer_name: 'คุณพิมพ์ชนก (Lumina Agency)', contact: '@pimchanok', channel: 'line', source_platform: 'facebook', post_id: 1, tracking_code: 'fb-case-210', landing_page: '/features', message: 'อ่านเคสลูกค้าเพิ่มยอดทัก +210% แล้วสนใจมาก อยากใช้ให้ลูกค้า 5 แบรนด์ค่ะ', stage: 'won', deal_value: 180000, assignee: 'Executive Admin', next_followup: '', created_at: addD(-3) + ' 15:40', updated_at: addD(-2) + ' 16:00' },
        { id: 104, workspace_id: 1, customer_name: 'คุณสมชาย (K-Logistics)', contact: 'somchai@klog.co.th', channel: 'website', source_platform: 'youtube', post_id: 5, tracking_code: 'yt-demo-full', landing_page: '/contact', message: 'ดูคลิปเดโมจาก YouTube แล้วกดลิงก์เข้าเว็บครับ อยากติดตั้งบน Synology NAS', stage: 'talking', deal_value: 95000, assignee: 'Sales & Chat Admin', next_followup: addD(1), created_at: addD(-3) + ' 10:15', updated_at: addD(-2) + ' 11:00' },
        { id: 105, workspace_id: 1, customer_name: 'คุณกิตติพงษ์ (BuildPro)', contact: '089-555-0192', channel: 'website', source_platform: 'google', post_id: 3, tracking_code: 'web-pricing', landing_page: '/license', message: 'เสิร์ช Google เจอหน้าลิขสิทธิ์ขายขาดครับ ต้องการวัดผลเว็บ + เพจเฟส + ช่องยูทูป', stage: 'won', deal_value: 145000, assignee: 'Executive Admin', next_followup: '', created_at: addD(-4) + ' 13:22', updated_at: addD(-3) + ' 17:10' },
        { id: 106, workspace_id: 1, customer_name: 'คุณนภัสสร (Urban Home)', contact: '@napassorn_uh', channel: 'tiktok', source_platform: 'tiktok', post_id: 4, tracking_code: 'tt-demo-30s', landing_page: '/features', message: 'เห็นคลิป TikTok 30 วิค่ะ อยากให้ช่วยวางระบบติด UTM ทุกโพสต์', stage: 'talking', deal_value: 85000, assignee: 'Marketing Lead', next_followup: addD(3), created_at: addD(-5) + ' 19:00', updated_at: addD(-4) + ' 10:00' },
      ],
      leadNotes: {
        102: [{ id: 1, author_name: 'Sales & Chat Admin', note: 'ส่งใบเสนอราคา Business Pro และสาธิตหน้าแดชบอร์ดเรียบร้อยแล้ว รอผู้บริหารอนุมัติ', created_at: addD(-1) + ' 14:30' }],
        103: [{ id: 2, author_name: 'Executive Admin', note: 'ยืนยันสั่งซื้อรุ่น Agency White-Label และส่งมอบติดตั้งบน NAS เสร็จสมบูรณ์ ✓', created_at: addD(-2) + ' 16:00' }],
      },
      comments: [
        { id: 201, post_id: 2, platform: 'facebook', author: 'คุณธนกฤต ว.', content: 'สนใจแพ็กเกจองค์กรครับ รองรับติดตั้งบน NAS บริษัทไหมครับ ขอรายละเอียดหน่อย', intent: 'buying', source_url: 'https://www.facebook.com/', created_at: addD(-1) + ' 11:20', replied: 0, reply_text: '', converted_lead_id: null },
        { id: 202, post_id: 1, platform: 'facebook', author: 'คุณพิมพ์ชนก ส.', content: 'อยากได้ระบบวัดยอดทักรายโพสต์แบบนี้เลยครับ ขอเรทราคาขายขาดหน่อย', intent: 'buying', source_url: 'https://www.facebook.com/', created_at: addD(-2) + ' 14:05', replied: 0, reply_text: '', converted_lead_id: null },
        { id: 203, post_id: 5, platform: 'youtube', author: 'Somchai Tech', content: 'เชื่อม GA4 กับ Google Sheets อัตโนมัติได้ไหมครับ ทีมผมใช้อยู่', intent: 'question', source_url: 'https://www.youtube.com/', created_at: addD(-3) + ' 16:40', replied: 0, reply_text: '', converted_lead_id: null },
        { id: 204, post_id: 4, platform: 'tiktok', author: 'Boss K. Marketing', content: 'ชอบมากครับ มีแอป Desktop บน Windows ด้วยไหมครับ', intent: 'buying', source_url: 'https://www.tiktok.com/', created_at: addD(-2) + ' 20:10', replied: 0, reply_text: '', converted_lead_id: null },
      ],
      quickReplies: [
        { id: 1, label: 'ส่งข้อมูลราคา/ขายขาด', text: 'ขอบคุณที่สนใจครับ! PulseMetrics เป็นลิขสิทธิ์ขายขาดไม่มีค่ารายเดือน ส่งรายละเอียดรุ่น Standard / Business Pro ให้ทางแชทแล้วครับ', category: 'price' },
        { id: 2, label: 'รองรับ NAS & Desktop', text: 'รองรับทั้งแอป Windows Desktop และติดตั้งบน NAS ทุกรุ่น (Synology/QNAP/Docker/SMB) ข้อมูลอยู่กับบริษัท 100% ครับ', category: 'nas' },
        { id: 3, label: 'นัดเดโม 15 นาที', text: 'ยินดีนัดสาธิตระบบจริง (15 นาที) ให้ทีมบริหารและทีมการตลาดดูพร้อมกันครับ สะดวกวันไหนแจ้งได้เลยครับ', category: 'demo' },
        { id: 4, label: 'ซิงก์ GA4 & Sheets', text: 'เชื่อมต่อ GA4, Search Console, FB, YT และส่งออก Google Sheets 6 แท็บได้อัตโนมัติครับ', category: 'feature' },
      ],
      feedbacks: [
        { id: 301, source: 'site_web', sender_name: 'ตัวอย่างฟีดแบคจากเพื่อน', category: 'ux', rating: 5, page_ref: 'demo:dashboard', message: 'แดชบอร์ดสวยและอ่านง่ายมากครับ ชอบกราฟ Hover Tooltip กับปุ่มลากวาง CRM Kanban!', status: 'new', reply_note: '', created_at: addD(-1) + ' 18:00' },
      ],
      campaigns: [
        { id: 401, dt: addD(-3), platform: 'facebook', campaign_name: 'FB Lead Gen — โปรลิขสิทธิ์ขายขาด Q4', tracking_code: 'fb-q4-promo', spend_thb: 24500, impressions: 92000, clicks: 1840, leads_cnt: 34, revenue_thb: 320000, notes: 'CPL ต่ำสุดในกลุ่ม B2B' },
        { id: 402, dt: addD(-6), platform: 'google', campaign_name: 'Google Search — คีย์เวิร์ด Marketing Dashboard', tracking_code: 'web-pricing', spend_thb: 18000, impressions: 38000, clicks: 1120, leads_cnt: 24, revenue_thb: 290000, notes: 'Intent ซื้อสูง ปิดง่าย' },
        { id: 403, dt: addD(-8), platform: 'tiktok', campaign_name: 'TikTok Spark Ads — คลิปรีวิวแดชบอร์ด 30 วิ', tracking_code: 'tt-demo-30s', spend_thb: 12000, impressions: 145000, clicks: 2300, leads_cnt: 19, revenue_thb: 145000, notes: 'Reach สูง ดึงคนเข้าเว็บดี' },
        { id: 404, dt: addD(-11), platform: 'instagram', campaign_name: 'IG Reels — เคสลูกค้าเพิ่มยอดทัก +210%', tracking_code: 'ig-case-reel', spend_thb: 9500, impressions: 64000, clicks: 980, leads_cnt: 14, revenue_thb: 130000, notes: 'เจ้าของแบรนด์ DM เยอะ' },
        { id: 405, dt: addD(-14), platform: 'youtube', campaign_name: 'YouTube Discovery — เดโมระบบบน NAS เต็ม', tracking_code: 'yt-demo-full', spend_thb: 11000, impressions: 48000, clicks: 890, leads_cnt: 18, revenue_thb: 240000, notes: 'ดีลใหญ่ กลุ่มองค์กร' },
      ],
      competitors: [
        { id: 1, brand_name: 'B2B Growth Lab', platform: 'tiktok', title: '3 สัญญาณที่บอกว่ายิงแอดแล้วเงินรั่ว แต่เซลส์ไม่รู้!', source_url: 'https://www.tiktok.com/', views: 94000, engagements: 6800, baseline_views: 22000, notes: 'Hook 3 วิแรกแรงมาก เหมาะทำคลิปสั้นต่อยอด' },
        { id: 2, brand_name: 'AgencyAlpha TH', platform: 'facebook', title: 'เทียบชัดๆ: วางระบบ GA4 + Dashboard ให้ผู้บริหารดูใน 1 หน้า (เคสยอดขายโต 3 เท่า)', source_url: 'https://www.facebook.com/', views: 48500, engagements: 3120, baseline_views: 14000, notes: 'เปิดด้วยตัวเลขผลลัพธ์ + แจกตารางตัวอย่างท้ายโพสต์' },
        { id: 3, brand_name: 'MarTech Pro', platform: 'youtube', title: 'สอนอ่าน Google Search Console หาคีย์เวิร์ดทำเงินใน 10 นาที', source_url: 'https://www.youtube.com/', views: 36200, engagements: 2140, baseline_views: 12500, notes: 'ปกสีตัดกันชัด คำโปรยสั้น 4 คำ' },
        { id: 4, brand_name: 'DataCraft Studio', platform: 'instagram', title: 'Carousel: เช็กลิสต์ตั้ง KPI การตลาด B2B ไตรมาส 4', source_url: 'https://www.instagram.com/', views: 18400, engagements: 1290, baseline_views: 11000, notes: 'สไลด์อ่านง่าย คนกดเซฟสูง' },
      ],
      goals: [
        { id: 1, period_label: fmtD(today).slice(0, 7), period_type: 'month', start_date: fmtD(today).slice(0, 8) + '01', end_date: addD(10), target_visitors: 25000, target_leads: 350, target_conv_pct: 22.0, target_revenue: 850000 },
        { id: 2, period_label: 'Q4-2026', period_type: 'quarter', start_date: '2026-10-01', end_date: '2026-12-31', target_visitors: 75000, target_leads: 980, target_conv_pct: 24.0, target_revenue: 2400000 },
      ],
      calendar: [
        { id: 1, plan_date: addD(1), plan_time: '10:30', platform: 'facebook', title: 'Carousel เทียบสเปก Avision AD345G vs รุ่นเดิมสำหรับฝ่ายจัดซื้อ', brand: 'Avision', product: 'AD345G', pillar: 'Product Comparison', objective: 'Lead Generation', audience: 'ฝ่ายจัดซื้อองค์กร', campaign: 'Q4 Scanner B2B', tracking_code: 'fb-avision-cmp', target_url: '../', status: 'in_review', assignee: 'Marketing Lead', due_date: addD(1), notes: 'รอผู้บริหารอนุมัติก่อนตั้งเวลา' },
        { id: 2, plan_date: addD(2), plan_time: '14:00', platform: 'youtube', title: 'Demo 5 นาที: ABBYY OCR ภาษาไทยดึงข้อมูลใบกำกับภาษีเข้า Excel', brand: 'ABBYY', product: 'Document AI', pillar: 'Product Demo', objective: 'Lead Generation', audience: 'ฝ่ายบัญชี/IT', campaign: 'Q4 Document AI', tracking_code: 'yt-abbyy-demo', target_url: '../', status: 'approved', assignee: 'MarCom Team', due_date: addD(2), approved_by: 'Executive Admin', approved_at: fmtD(today) + ' 09:30', notes: 'อนุมัติแล้ว พร้อมตั้งเวลาเผยแพร่' },
        { id: 3, plan_date: addD(4), plan_time: '18:00', platform: 'tiktok', title: 'คลิป 30 วิ: สแกนหนังสือเข้าเล่มด้วย CZUR ET24 Pro ไม่ต้องแกะสัน', brand: 'CZUR', product: 'ET24 Pro', pillar: 'Short Demo', objective: 'Awareness', audience: 'ห้องสมุด/องค์กร', campaign: 'Q4 Short Video', tracking_code: 'tt-czur-book', target_url: '../', status: 'draft', assignee: 'MarCom Team', due_date: addD(3), notes: 'กำลังตัดต่อคลิปสั้น' },
      ],
      kbItems: [
        { id: 1, title: 'Avision — เครื่องสแกนเอกสารความเร็วสูง (Document Scanner)', category: 'product', keywords: 'avision, สแกนเนอร์, scanner, ad345, เครื่องสแกน, สแกนเอกสาร, adf, ความเร็วสูง', answer_template: 'เครื่องสแกนเอกสารความเร็วสูง Avision รองรับการสแกนสองหน้าอัตโนมัติ (Duplex ADF) เหมาะกับงานเอกสารองค์กร ฝ่ายบัญชี และหน่วยงานรัฐครับ แจ้งปริมาณเอกสารต่อวันเพื่อให้ทีมแนะนำรุ่นที่คุ้มค่าที่สุดได้เลยครับ', requires_verify: 0, verify_topics: '', updated_by: 'ระบบเริ่มต้น N2NSP', updated_at: nowStr() },
        { id: 2, title: 'CZUR — เครื่องสแกนหนังสือ & เอกสารเข้าเล่ม (Overhead Scanner)', category: 'product', keywords: 'czur, สแกนหนังสือ, book scanner, overhead, et24, ปรับหน้าโค้ง', answer_template: 'เครื่องสแกนหนังสือ CZUR สแกนเอกสารเข้าเล่มหรือหนังสือหนาได้โดยไม่ต้องแกะสัน พร้อมปรับหน้าโค้งอัตโนมัติและ OCR รองรับภาษาไทยครับ', requires_verify: 0, verify_topics: '', updated_by: 'ระบบเริ่มต้น N2NSP', updated_at: nowStr() },
        { id: 3, title: 'ABBYY — ซอฟต์แวร์ OCR ภาษาไทย & Document AI', category: 'product', keywords: 'abbyy, ocr, finereader, document ai, pdf, word, ภาษาไทย, ใบแจ้งหนี้', answer_template: 'โซลูชัน ABBYY ช่วยแปลงเอกสารสแกนและ PDF เป็น Word/Excel พร้อมสกัดข้อมูลอัตโนมัติจากใบแจ้งหนี้/ใบกำกับภาษี รองรับภาษาไทยแม่นยำครับ', requires_verify: 0, verify_topics: '', updated_by: 'ระบบเริ่มต้น N2NSP', updated_at: nowStr() },
        { id: 4, title: 'Microtek · Contex · SOL 3D — สแกนเนอร์เฉพาะทาง & 3D Scanner', category: 'product', keywords: 'microtek, contex, sol 3d, 3d scanner, a0, a1, แบบแปลน, หน้ากว้าง', answer_template: 'เรามีครบทั้ง Microtek (Flatbed), Contex (สแกนเนอร์หน้ากว้าง A0–A1 สำหรับแบบแปลน) และ SOL 3D (เครื่องสแกนวัตถุ 3 มิติ) ครับ', requires_verify: 0, verify_topics: '', updated_by: 'ระบบเริ่มต้น N2NSP', updated_at: nowStr() },
        { id: 5, title: 'ราคาแพ็กเกจ & ขอใบเสนอราคา (B2B / องค์กร)', category: 'pricing', keywords: 'ราคา, ใบเสนอราคา, กี่บาท, เท่าไหร่, ส่วนลด, แพ็กเกจ, งบ, จัดซื้อ', answer_template: 'สำหรับการเสนอราคาอย่างเป็นทางการ ทางทีมขายจะจัดทำใบเสนอราคาตามรุ่นและจำนวนเครื่องครับ [กรุณาตรวจสอบราคาและส่วนลดล่าสุดก่อนส่ง] รบกวนแจ้งชื่อบริษัท รุ่นที่สนใจ และอีเมลครับ', requires_verify: 1, verify_topics: 'pricing,terms', updated_by: 'ระบบเริ่มต้น N2NSP', updated_at: nowStr() },
        { id: 6, title: 'การติดตั้ง ไดรเวอร์ เชื่อมต่อระบบ & ปัญหาทางเทคนิค', category: 'technical', keywords: 'เทคนิค, ไดรเวอร์, driver, api, ติดตั้ง, error, ซ่อม, สแกนไม่ได้, nas', answer_template: 'ทีม Technical ยินดีช่วยตรวจสอบเรื่องการติดตั้งไดรเวอร์และการเชื่อมต่อระบบครับ [กรุณาให้ทีม Technical ตรวจสอบสเปก/อาการผิดปกติก่อนยืนยัน] รบกวนแจ้งรุ่นเครื่องและอาการที่พบครับ', requires_verify: 1, verify_topics: 'technical', updated_by: 'ระบบเริ่มต้น N2NSP', updated_at: nowStr() },
      ],
      customKpis: [
        { id: 1, title: 'Qualified Lead จาก Avision & ABBYY', metric: 'qualified_leads', target_value: 45, unit: 'ราย', period_type: 'month', period_label: fmtD(today).slice(0, 7), platform: 'all', brand: 'Avision', product: 'AD345G', campaign: 'Q4 Scanner B2B', approved_by: 'Executive Admin', approved_at: fmtD(today) + ' 09:00', source: 'manual' },
        { id: 2, title: 'เข้าชมหน้าสินค้า OCR & Scanner (GA4)', metric: 'product_page_views', target_value: 28000, unit: 'ครั้ง', period_type: 'month', period_label: fmtD(today).slice(0, 7), platform: 'website', brand: 'ABBYY', product: 'Document AI', campaign: 'Q4 SEO & AEO', approved_by: 'Executive Admin', approved_at: fmtD(today) + ' 09:05', source: 'manual' },
      ],
      aeoCitations: [
        { id: 1, ai_engine: 'Perplexity', brand: 'Avision', query_text: 'เครื่องสแกนเอกสารความเร็วสูงสำหรับองค์กรในไทย ยี่ห้อไหนดี', cited_url: 'https://n2nsp.co.th/products/avision-ad345g', mentioned: 1, notes: 'อ้างอิงตารางสเปกและ FAQ หน้าสินค้า', checked_at: fmtD(today) },
        { id: 2, ai_engine: 'ChatGPT', brand: 'ABBYY', query_text: 'ซอฟต์แวร์ OCR ภาษาไทย แปลงใบกำกับภาษีเข้า Excel', cited_url: 'https://n2nsp.co.th/products/abbyy-document-ai', mentioned: 1, notes: 'ติดคำแนะนำอันดับต้นพร้อมสรุปจุดเด่น', checked_at: addD(-2) },
      ],
      convEvents: { cta_click: 142, line_click: 68, email_click: 29, phone_click: 44, form_submit: 38 },
      reportNotes: {},
      inboxSla: 120,
      aiModel: 'claude-sonnet-5-5',
      ideas: [
        { id: 1, title: 'ทำคลิปสั้น 30 วิ เทียบก่อน-หลังติดลิงก์ /go/ วัดยอดลูกค้าทักรายโพสต์', platform: 'tiktok', tags: 'ไวรัล, Lead Tracking', notes: 'ต่อยอดจาก Outlier คู่แข่ง', status: 'idea' },
        { id: 2, title: 'โพสต์แจก Template ตารางตั้งงบแอด & คำนวณ ROAS/CPL สำหรับผู้บริหาร', platform: 'facebook', tags: 'แจกไฟล์, ROAS', notes: 'ใส่ CTA ทักแชทรับไฟล์', status: 'idea' },
      ],
      backups: [
        { filename: 'pulsemetrics_auto_' + fmtD(today).replace(/-/g, '') + '_080000.db', size_kb: 412.5, created_at: fmtD(today) + ' 08:00:00' },
      ],
      syncLogs: [
        { target: 'backup', status: 'ok', summary: 'สำรองฐานข้อมูลอัตโนมัติ (auto) เสร็จสมบูรณ์', created_at: fmtD(today) + ' 08:00' },
        { target: 'excel', status: 'ok', summary: 'ส่งออกรายงาน 6 แท็บสำเร็จ', created_at: addD(-1) + ' 17:15' },
      ],
    };
  }

  let DB;
  try {
    const saved = localStorage.getItem(STORE_KEY);
    DB = saved ? JSON.parse(saved) : seedState();
    if (!DB || !DB.workspaces || !DB.posts) DB = seedState();
  } catch (e) { DB = seedState(); }
  if (window.PM_REAL && window.PM_REAL.posts && (IS_PRIV || DB.real_applied !== window.PM_REAL.generated)) {
    DB.posts = window.PM_REAL.posts;
    if (IS_PRIV) {
      if (Array.isArray(window.PM_REAL.leads)) DB.leads = window.PM_REAL.leads;
      if (Array.isArray(window.PM_REAL.comments)) DB.comments = window.PM_REAL.comments;
      if (Array.isArray(window.PM_REAL.goals)) DB.goals = window.PM_REAL.goals;
      if (Array.isArray(window.PM_REAL.calendar)) DB.calendar = window.PM_REAL.calendar;
      if (Array.isArray(window.PM_REAL.ideas)) DB.ideas = window.PM_REAL.ideas;
      if (Array.isArray(window.PM_REAL.quickReplies)) DB.quickReplies = window.PM_REAL.quickReplies;
      if (Array.isArray(window.PM_REAL.campaigns)) DB.campaigns = window.PM_REAL.campaigns;
      if (Array.isArray(window.PM_REAL.competitors)) DB.competitors = window.PM_REAL.competitors;
      if (Array.isArray(window.PM_REAL.kb_items) && window.PM_REAL.kb_items.length) DB.kbItems = window.PM_REAL.kb_items;
      if (DB.workspaces && DB.workspaces[0]) {
        DB.workspaces[0].name = 'PulseMetrics Official';
        DB.workspaces[0].demo_mode = 0;
      }
    }
    DB.real_applied = window.PM_REAL.generated;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } catch (e) {}
  }
  // Ensure new Section 1-8 collections always exist on migrated localStorage states
  if (!Array.isArray(DB.kbItems) || !DB.kbItems.length) DB.kbItems = seedState().kbItems;
  if (!Array.isArray(DB.customKpis)) DB.customKpis = seedState().customKpis;
  if (!Array.isArray(DB.aeoCitations)) DB.aeoCitations = seedState().aeoCitations;
  if (!DB.convEvents) DB.convEvents = seedState().convEvents;
  if (!DB.reportNotes) DB.reportNotes = {};
  if (!DB.inboxSla) DB.inboxSla = 120;
  if (!DB.aiModel) DB.aiModel = 'claude-sonnet-5-5';
  if (typeof DB.courtesyGuard !== 'boolean') DB.courtesyGuard = true;
  if (!Array.isArray(DB.skills)) {
    DB.skills = [
      { id: 'marcom_strategist', file: 'marcom_strategist.md', name: 'MarCom B2B Strategist', desc: 'วิเคราะห์ 6 แบรนด์ + Funnel + AEO + แผนเพิ่ม Qualified Leads', content: '# MarCom B2B Strategist Skill\n- วิเคราะห์จากตัวเลขจริง 100% (Facts vs Assumptions)\n- โฟกัส 6 แบรนด์หลัก N2NSP (Avision, CZUR, ABBYY, Microtek, Contex, SOL 3D)\n- ห้ามใช้คำว่า "วิวกลาง" หรือ "ค่ามัธยฐาน" ให้ใช้ "ยอดวิวปกติ" เสมอ' },
      { id: 'content_growth_coach', file: 'content_growth_coach.md', name: 'Content Growth Coach', desc: 'เจาะคอนเทนต์ปัง/ดรอป + เสนอหัวข้อ 6D + ปรับ CTA', content: '# Content Growth Coach Skill\n- เจาะรูปแบบคอนเทนต์ 6 รูปแบบ (Reels, Video, Single Image, Album, Carousel, Link Post)\n- เสนอหัวข้อและ CTA เพื่อดันยอดทักจากโพสต์' },
      { id: 'executive_board_brief', file: 'executive_board_brief.md', name: 'Executive Board Brief', desc: 'สรุปผู้บริหาร 1 หน้า + ประเด็นตัดสินใจ + จัดสรรงบ', content: '# Executive Board Brief Skill\n- สรุปภาพรวมรายได้, Qualified Leads, ROAS และคำแนะนำสำหรับผู้บริหารภายใน 1 หน้า' },
    ];
  }
  function demoThumbSvg(p, slideIdx = 0) {
    const pal = {
      facebook: ['#1d4ed8', '#1e40af', 'FB'],
      instagram: ['#db2777', '#7c3aed', 'IG'],
      tiktok: ['#0f172a', '#0891b2', 'TT'],
      youtube: ['#dc2626', '#991b1b', 'YT'],
      website: ['#ea580c', '#c2410c', 'WEB'],
    };
    const [c1, c2, lb] = pal[String(p.platform || 'facebook').toLowerCase()] || pal.facebook;
    const fmt = String(p.content_format || 'video');
    const tag = fmt === 'album' ? 'ALBUM' : fmt === 'carousel' ? 'SLIDE' : fmt === 'single_image' ? 'POST' : fmt === 'reels' ? 'REELS' : fmt === 'link_post' ? 'LINK' : 'VIDEO';
    const sub = slideIdx > 0 ? `${tag} #${slideIdx + 1}` : tag;
    const br = String(p.brand || lb).slice(0, 12).replace(/[<>&"']/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="320" height="320" rx="22" fill="url(#g)"/><circle cx="268" cy="52" r="76" fill="#fff" fill-opacity=".09"/><circle cx="48" cy="272" r="90" fill="#000" fill-opacity=".14"/><rect x="24" y="24" width="84" height="30" rx="15" fill="#000" fill-opacity=".34"/><text x="66" y="44" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="14" font-weight="700">${lb}</text><text x="160" y="164" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="34" font-weight="800">${br}</text><text x="160" y="204" text-anchor="middle" fill="#fff" fill-opacity=".86" font-family="sans-serif" font-size="18" font-weight="600">${sub}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function enrichDemoPostMedia(p) {
    const fmt = p.content_format || (p.platform === 'tiktok' ? 'reels' : p.platform === 'youtube' ? 'video' : p.platform === 'website' ? 'link_post' : 'single_image');
    const out = { ...p, content_format: fmt };
    let media = Array.isArray(out.media_urls) ? out.media_urls.filter(Boolean) : [];
    if (!media.length && out.media_urls_json) {
      try { const arr = JSON.parse(out.media_urls_json); if (Array.isArray(arr)) media = arr.filter(Boolean); } catch (e) {}
    }
    let thumb = String(out.thumbnail_url || '').trim();
    if (!thumb && media.length) thumb = media[0];
    if (!thumb && String(out.platform || '').toLowerCase() === 'youtube') {
      const m = String(out.external_id || out.source_url || '').match(/(?:v=|shorts\/|youtu\.be\/|^)([A-Za-z0-9_-]{11})(?:[?&#/]|$)/);
      if (m && !/^demo/i.test(m[1])) thumb = `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`;
    }
    if (!thumb && !IS_PRIV) {
      thumb = demoThumbSvg(out, 0);
      media = (fmt === 'album' || fmt === 'carousel') ? [thumb, demoThumbSvg(out, 1), demoThumbSvg(out, 2)] : [thumb];
    } else if (thumb && !media.length) {
      media = [thumb];
    }
    out.thumbnail_url = thumb;
    out.media_urls = media;
    return out;
  }
  const saveDB = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } catch (e) {} };
  window.resetPulseDemo = () => { DB = seedState(); saveDB(); location.reload(); };

  const curUser = () => {
    const u = DB.users.find(x => x.id === DB.user_id) || DB.users[0];
    return { user_id: u.id, email: u.email, name: u.name, role: u.role, workspace_id: DB.workspace_id, perms: ROLE_PERMS[u.role] || ROLE_PERMS.executive };
  };
  const curWs = () => DB.workspaces.find(w => w.id === DB.workspace_id) || DB.workspaces[0];

  function calcDashboard(qs) {
    const rawPreset = qs.get('preset') || 'month';
    const preset = rawPreset === '7d' ? 'week' : rawPreset === '30d' ? 'month' : rawPreset;
    const cmp = qs.get('compare') || 'auto';
    const daysMap = { day: 1, week: 7, '7d': 7, '14d': 14, month: 30, '30d': 30, '90d': 90, year: 365 };
    const winDays = daysMap[rawPreset] || 30;
    const scale = (DB.workspace_id === 2 ? 0.58 : 1.0) * (winDays <= 7 ? 0.26 : winDays === 14 ? 0.50 : winDays === 90 ? 2.85 : preset === 'year' ? 11.4 : 1.0);
    const mult = arr => arr.map(p => ({ ...p, visitors: Math.round(p.visitors * scale / (preset === 'year' ? 11.4 : 1)), gsc_imp: Math.round(p.gsc_imp * scale / (preset === 'year' ? 11.4 : 1)), fb_views: Math.round(p.fb_views * scale / (preset === 'year' ? 11.4 : 1)), ig_views: Math.round((p.ig_views || p.fb_views * 0.78) * scale / (preset === 'year' ? 11.4 : 1)), tt_views: Math.round((p.tt_views || p.fb_views * 1.08) * scale / (preset === 'year' ? 11.4 : 1)), yt_views: Math.round(p.yt_views * scale / (preset === 'year' ? 11.4 : 1)), leads: Math.max(1, Math.round(p.leads * scale / (preset === 'year' ? 11.4 : 1))) }));
    const sliceN = winDays <= 7 ? 7 : winDays === 14 ? 14 : 30;
    const sCur = mult(DB.series30.slice(-sliceN));
    const sPrv = mult(DB.prev30.slice(-sliceN));
    const wonLeads = DB.leads.filter(l => l.stage === 'won');
    const wonRev = wonLeads.reduce((a, b) => a + Number(b.deal_value || 0), 0);
    const cur = {
      visitors: Math.round(24680 * scale), sessions: Math.round(30120 * scale), pageviews: Math.round(68400 * scale), bounce_rate: 37.8,
      gsc_impressions: Math.round(218200 * scale), gsc_clicks: Math.round(11530 * scale), gsc_ctr: 5.28, gsc_position: 5.1,
      fb_views: Math.round(78400 * scale), fb_engagements: Math.round(5240 * scale), fb_leads: Math.round(158 * scale),
      ig_views: Math.round(61200 * scale), ig_engagements: Math.round(4180 * scale), ig_leads: Math.round(64 * scale),
      tt_views: Math.round(84500 * scale), tt_engagements: Math.round(6120 * scale), tt_leads: Math.round(52 * scale),
      yt_views: Math.round(46900 * scale), yt_engagements: Math.round(2890 * scale), yt_leads: Math.round(74 * scale),
      web_leads: Math.round(112 * scale), total_leads: Math.round(344 * scale),
      won_deals: wonLeads.length, won_revenue: wonRev,
    };
    const prevObj = {
      ...cur,
      visitors: Math.round(cur.visitors * 0.84), fb_views: Math.round(cur.fb_views * 0.79),
      ig_views: Math.round(cur.ig_views * 0.82), tt_views: Math.round(cur.tt_views * 0.86),
      yt_views: Math.round(cur.yt_views * 0.87), fb_engagements: Math.round(cur.fb_engagements * 0.85),
      total_leads: Math.round(cur.total_leads * 0.78),
    };
    const deltas = { visitors: 19.2, pageviews: 21.4, gsc_impressions: 24.6, gsc_clicks: 18.8, fb_views: 26.5, fb_engagements: 17.6, yt_views: 15.4, total_leads: 28.4 };
    const halfD = Math.max(1, winDays);
    const cmpLbl = cmp === 'split' ? `${halfD} วันย้อนหลัง vs ${halfD} วันข้างหน้า` : cmp === 'custom' ? 'Custom 2 ช่วงอิสระ' : cmp === 'yoy' || preset === 'year' ? 'YoY (เทียบปีก่อน)' : cmp === 'wow' || winDays <= 7 ? 'WoW (เทียบสัปดาห์ก่อน)' : 'MoM (เทียบเดือนก่อน)';
    const newCnt = DB.leads.filter(l => l.stage === 'new').length;
    const unCmt = DB.comments.filter(c => !c.replied).length;
    const buyCmt = DB.comments.filter(c => !c.replied && c.intent === 'buying').length;
    const posts = DB.posts.map(p => enrichDemoPostMedia({ ...p, duration_s: p.duration_s ?? [22, 38, 55, 95, 140, 210][p.id % 6], effective_leads: Math.max(p.leads_count, DB.leads.filter(l => l.post_id === p.id).length), lead_rate_pct: Number((100 * p.leads_count / Math.max(1, p.web_clicks || p.views)).toFixed(2)) })).sort((a, b) => b.effective_leads - a.effective_leads);
    const FMT_DEFS = [
      ['reels', 'Reels / คลิปสั้น'], ['video', 'Video / วิดีโอยาว'], ['single_image', 'Single Image'],
      ['album', 'Album'], ['carousel', 'Carousel'], ['link_post', 'Link Post'],
    ];
    const fBks = {};
    FMT_DEFS.forEach(([k, label]) => { fBks[k] = { key: k, label, posts: 0, views: 0, reach: 0, likes: 0, comments: 0, shares: 0, engagements: 0, fb_posts: 0, fb_engagements: 0, web_clicks: 0, leads: 0, _vs: [] }; });
    const fbTot = { posts: 0, views: 0, reach: 0, likes: 0, comments: 0, shares: 0, engagements: 0, er_pct: 0 };
    posts.forEach(p => {
      const b = fBks[p.content_format] || fBks.video;
      const v = Number(p.views || 0), rc = Number(p.reach || 0), lk = Number(p.likes || 0), cm = Number(p.comments_count || 0), sh = Number(p.shares || 0), eng = lk + cm + sh;
      b.posts++; b.views += v; b.reach += rc; b.likes += lk; b.comments += cm; b.shares += sh; b.engagements += eng; b.web_clicks += Number(p.web_clicks || 0); b.leads += Number(p.effective_leads || 0);
      if (v || rc) b._vs.push(v || rc);
      if (p.platform === 'facebook') { b.fb_posts++; b.fb_engagements += eng; fbTot.posts++; fbTot.views += v; fbTot.reach += rc; fbTot.likes += lk; fbTot.comments += cm; fbTot.shares += sh; fbTot.engagements += eng; }
    });
    const medInt = arr => { const s = [...arr].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
    const cpFormats = FMT_DEFS.map(([k]) => {
      const b = fBks[k], den = b.reach > 0 ? b.reach : b.views;
      return { ...b, normal_views: medInt(b._vs), er_reach_pct: den > 0 ? Number((100 * b.engagements / den).toFixed(2)) : 0, ctr_pct: den > 0 ? Number((100 * b.web_clicks / den).toFixed(2)) : 0 };
    });
    fbTot.er_pct = (fbTot.reach || fbTot.views) > 0 ? Number((100 * fbTot.engagements / (fbTot.reach || fbTot.views)).toFixed(2)) : 0;
    const metricDefs = [
      { metric: 'Facebook Engagement', formula: 'Likes/Reactions + Comments + Shares', note: 'วัดการมีส่วนร่วมรวมทุกโพสต์บน Facebook Page' },
      { metric: 'Engagement Rate (by Reach)', formula: '(Engagement ÷ Reach) × 100%', note: 'สัดส่วนคนที่เห็นโพสต์แล้วมีส่วนร่วม' },
      { metric: 'Engagement Rate (by Views)', formula: '(Engagement ÷ Views) × 100%', note: 'สัดส่วนผู้ชมวิดีโอที่มีส่วนร่วม (Reels / Video)' },
      { metric: 'ยอดวิวปกติ', formula: 'ค่ากลาง (50th percentile) ของยอดวิวในกลุ่ม', note: 'สะท้อนผลงานจริงโดยไม่โดนโพสต์ไวรัล 1 ชิ้นดึงเพี้ยน' },
      { metric: 'CTR (Link Post)', formula: '(Web Clicks ÷ Reach หรือ Views) × 100%', note: 'อัตราการคลิกลิงก์เข้าเว็บไซต์' },
      { metric: 'Delta % (เทียบ 2 ช่วง)', formula: '((Period A − Period B) ÷ Period B) × 100%', note: 'รองรับ WoW, MoM, YoY และ Custom 2 ช่วงอิสระ' },
    ];
    const dStart = qs.get('start') || addD(preset === 'year' ? -364 : -(winDays - 1));
    const dEnd = qs.get('end') || fmtD(today);
    const pStart = qs.get('compare_start') || addD(-(winDays * 2 - 1));
    const pEnd = qs.get('compare_end') || addD(-winDays);
    return {
      ok: true, workspace: curWs(),
      range: { start: dStart, end: dEnd, prev_start: pStart, prev_end: pEnd, days: winDays, preset: rawPreset, compare: cmp, compare_label: cmpLbl },
      current: cur, previous: prevObj, deltas,
      series: { current: sCur, previous: sPrv },
      content_performance: { total_posts: posts.length, range_filtered: false, formats: cpFormats, facebook_engagement: fbTot, metric_definitions: metricDefs },
      channels: DB.channels,
      top_posts: posts,
      advisor: [
        { platform: 'gsc', label: 'Google Search Console', priority: 'high', title: 'คีย์เวิร์ด "วัดยอดลูกค้าทักจาก facebook ga4" เจอบ่อย 21,500 ครั้ง แต่คลิกแค่ 1.35%', action: 'หน้า /blog/ga4-lead-guide อยู่อันดับ #8.7 — ปรับ Title/Meta ให้มีจุดขายหรือราคาจะดันคลิกเพิ่มได้ ~2–3 เท่า', metric: '21,500 Impressions · อันดับ #8.7' },
        { platform: 'ga4', label: 'Google Analytics (GA4)', priority: 'high', title: 'หน้า /blog/ga4-lead-guide คนเข้าดู 4,190 ครั้ง แต่ Bounce Rate สูง 58.6%', action: 'เพิ่มปุ่มทักแชท/ขอใบเสนอราคาแบบลอยด้านบน เพื่อเปลี่ยนคนอ่านบทความเป็นลูกค้าทัก', metric: 'อันดับ 1: Google Search (36.2%)' },
        { platform: 'facebook', label: 'Facebook Page', priority: 'med', title: 'โพสต์แนว "เคสลูกค้า" ทำยอดทักสูงสุด (34 คนทัก)', action: 'ต่อยอดเป็นซีรีส์ 3 ตอน พร้อมติดลิงก์ /go/fb-case-210 และปุ่มส่งข้อความทุกโพสต์', metric: '34 ทัก · ฿410,000' },
        { platform: 'youtube', label: 'YouTube', priority: 'med', title: 'คลิป "รีวิวระบบ PulseMetrics…" พาเข้าเว็บ 410 ครั้ง → ทัก 18 คน', action: 'ปักหมุดคอมเมนต์แรกพร้อมลิงก์ /go/ และตัด Shorts/TikTok 30 วิเชื่อมกลับหน้า /license', metric: '11,800 วิว · 18 ทัก' },
      ],
      health: {
        total: 84, grade: 'A',
        dimensions: [
          { key: 'traffic', label: 'การเติบโตผู้เข้าเว็บ', score: 18, max: 20, note: '+19.2% เทียบช่วงก่อน' },
          { key: 'seo', label: 'พลังค้นหา SEO (GSC)', score: 16, max: 20, note: 'CTR 5.28% · อันดับ #5.1' },
          { key: 'leads', label: 'อัตราเปลี่ยนเป็นคนทัก', score: 17, max: 20, note: '1.39% ของคนเข้าเว็บ' },
          { key: 'sla', label: 'ความไวตอบลูกค้า (SLA)', score: Math.max(8, 20 - newCnt * 3), max: 20, note: `ทักใหม่รอตอบ: ${newCnt} ราย` },
          { key: 'roas', label: 'ความคุ้มค่าแอด (ROAS)', score: 18, max: 20, note: '15.0x ROAS' },
        ],
      },
      morning_brief: [
        { priority: newCnt > 0 ? 'urgent' : 'ok', icon: 'chats', title: newCnt > 0 ? `ตอบลูกค้าทักใหม่ที่รออยู่ ${newCnt} ราย` : 'ตอบลูกค้าทักใหม่ครบทุกแชทแล้ว ✓', detail: 'ลองสลับเป็นโหมด Kanban ลากวาง หรือกดออกใบเสนอราคา PDF ได้ทันที', tab: 'leads', btn: 'เปิด CRM แชท →' },
        { priority: buyCmt > 0 ? 'high' : 'ok', icon: 'flame', title: unCmt > 0 ? `ปิดคอมเมนต์สนใจซื้อ ${buyCmt} ข้อความ (ค้างตอบรวม ${unCmt})` : 'ตอบคอมเมนต์ลูกค้าครบแล้ว ✓', detail: 'ลองกดปุ่มคำตอบด่วน 1 คลิก หรือกดคีย์ J/K/R/L เพื่อตอบรัวเร็ว', tab: 'comments', btn: 'เปิดกล่องคอมเมนต์ →' },
        { priority: 'med', icon: 'calendar', title: `เตรียมลงคอนเทนต์ตามแผนอีก ${DB.calendar.filter(x => x.status !== 'published').length} ชิ้น`, detail: 'ลองเปิด Packaging Lab เช็กคะแนนชื่อไทย 0–100 และ Safe-Zone 4 แพลตฟอร์ม', tab: 'calendar', btn: 'เปิดปฏิทินคอนเทนต์ →' },
      ],
    };
  }

  // Real-data snapshot of the owner's own app (docs/demo/real-snapshot.js): numbers, series, top posts, health come from the real DB; chat/comment/lead demo rows stay fake.
  function withRealData(d, qs) {
    const R = window.PM_REAL, preset = qs.get('preset') || 'month', cmp = qs.get('compare') || 'auto';
    if (!R || DB.workspace_id !== 1) return d;
    const key = cmp === 'split' && R.dashboard[`${preset}_split`] ? `${preset}_split` : preset;
    const r = R.dashboard[key] || R.dashboard[preset] || R.dashboard.month;
    const keep = d.morning_brief;
    const out = JSON.parse(JSON.stringify(r));
    out.workspace = d.workspace; out.morning_brief = keep; out.real_snapshot = R.generated;
    return out;
  }

  function jsonResp(obj, status = 200) {
    return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  }

  // Intercept window.fetch for /api/*
  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, opts) {
    const urlStr = typeof input === 'string' ? input : (input && input.url) || '';
    if (!urlStr.startsWith('/api/')) return origFetch(input, opts);

    const u = new URL(urlStr, location.origin);
    const path = u.pathname;
    const method = ((opts && opts.method) || 'GET').toUpperCase();
    let body = {};
    if (opts && opts.body) {
      if (typeof opts.body === 'string') {
        try { body = JSON.parse(opts.body); } catch (e) {}
      } else if (typeof FormData !== 'undefined' && opts.body instanceof FormData) {
        opts.body.forEach((v, k) => { body[k] = v; });
      }
    }

    if (path === '/api/auth/me') {
      return jsonResp({ ok: true, user: curUser(), workspaces: DB.workspaces, users: DB.users, require_login: false, brand: DB.settings });
    }
    if (path === '/api/auth/login') {
      const usr = DB.users.find(x => x.email.toLowerCase() === String(body.email || '').toLowerCase()) || DB.users[0];
      DB.user_id = usr.id; saveDB();
      return jsonResp({ ok: true, user: curUser() });
    }
    if (path === '/api/auth/logout') return jsonResp({ ok: true });
    if (path === '/api/auth/change-password') return jsonResp({ ok: true, message: 'โหมด Demo ออนไลน์ — เปลี่ยนรหัสผ่านจำลองเรียบร้อย ✓' });
    if (path === '/api/workspace/clear-demo') return jsonResp({ ok: true, message: 'โหมด Demo ออนไลน์ — ในเวอร์ชันติดตั้งจริงจะล้างข้อมูลตัวอย่างและสลับเป็น Live Mode ทันที ✓' });
    if (path === '/api/system/restore') return jsonResp({ ok: true, message: 'โหมด Demo ออนไลน์ — จำลองการกู้คืนฐานข้อมูลเรียบร้อย ✓' });
    if (path === '/api/auth/switch-workspace') {
      DB.workspace_id = Number(body.workspace_id) || 1; saveDB();
      return jsonResp({ ok: true, workspace_id: DB.workspace_id });
    }
    if (path === '/api/dashboard') return jsonResp(withRealData(calcDashboard(u.searchParams), u.searchParams));
    if (path === '/api/website') {
      if (window.PM_REAL && DB.workspace_id === 1 && window.PM_REAL.website_analytics) {
        const wa = JSON.parse(JSON.stringify(window.PM_REAL.website_analytics));
        if (DB.aeoCitations && DB.aeoCitations.length && (!wa.aeo || !wa.aeo.citations || !wa.aeo.citations.length)) {
          wa.aeo = wa.aeo || {};
          wa.aeo.citations = DB.aeoCitations;
        }
        return jsonResp(wa);
      }
      const ov = calcDashboard(u.searchParams);
      const ev = DB.convEvents || {};
      const inq = DB.leads.length, ql = DB.leads.filter(l => ['talking', 'quoted', 'won'].includes(l.stage)).length;
      const pages = DB.pages.map(p => ({
        ...p,
        page_type: p.path.includes('/license') || p.path.includes('/features') || p.path.includes('/nas') ? 'Product Page' : 'Landing Page',
        seo_tip: p.gsc_position > 5 ? 'ดันอันดับเข้า Top 3 ด้วยตารางสเปก + Schema FAQPage' : 'เพิ่มปุ่มขอใบเสนอราคา & ลิงก์ LINE OA ชัดเจน',
      }));
      const keywords = DB.keywords.map(k => ({
        ...k,
        is_quick_win: k.avg_position >= 4 && k.avg_position <= 20,
        is_aeo_query: /วิธี|เทียบ|ระบบ|วัดยอด/.test(k.keyword),
        opportunity_tip: k.avg_position >= 4 && k.avg_position <= 20 ? 'Quick-Win: ดันเข้า Top 3 ด้วยตารางสเปก + FAQ' : 'รักษาอันดับ Top 3 + เพิ่มปุ่ม CTA',
      }));
      const chs = DB.channels.map(ch => ({ ...ch, is_ai_referral: /chatgpt|perplexity|ai/i.test(ch.channel) })).concat([
        { channel: 'ChatGPT / Perplexity (AI Search)', users: 42, sessions: 48, leads: 6, share_pct: 0.2, conv_pct: 14.3, is_ai_referral: true },
      ]);
      const cits = DB.aeoCitations || [];
      const ment = cits.filter(x => x.mentioned).length;
      return jsonResp({
        ok: true, range: ov.range, current: ov.current, deltas: ov.deltas,
        connection: { ga4_connected: true, gsc_connected: true, ga4_property_id: curWs().ga4_property_id || '', gsc_site_url: curWs().gsc_site_url || '' },
        pages, keywords, channels: chs,
        aeo: {
          readiness_score: 78, ai_referrals_total: 42, kb_faq_count: (DB.kbItems || []).length,
          ai_referrals_by_engine: [{ engine: 'ChatGPT', visits: 24 }, { engine: 'Perplexity', visits: 12 }, { engine: 'Copilot / Gemini', visits: 6 }],
          citations: cits, citation_rate_pct: cits.length ? Math.round(100 * ment / cits.length) : null,
        },
        conversion_events: [
          { key: 'cta_click', label: 'คลิก CTA', count: Number(ev.cta_click || 0), verified: Number(ev.cta_click || 0) > 0, source: 'Website Tracker' },
          { key: 'line_click', label: 'คลิก LINE', count: Number(ev.line_click || 0), verified: Number(ev.line_click || 0) > 0, source: 'Website Tracker' },
          { key: 'email_click', label: 'คลิก Email', count: Number(ev.email_click || 0), verified: Number(ev.email_click || 0) > 0, source: 'Website Tracker' },
          { key: 'phone_click', label: 'โทรศัพท์ (Tel)', count: Number(ev.phone_click || 0), verified: Number(ev.phone_click || 0) > 0, source: 'Website Tracker' },
          { key: 'form_submit', label: 'ส่งแบบฟอร์ม', count: Number(ev.form_submit || 0), verified: Number(ev.form_submit || 0) > 0, source: 'Website Tracker' },
          { key: 'inquiry', label: 'Inquiry', count: inq, verified: inq > 0, source: 'CRM / Inbox' },
          { key: 'qualified_lead', label: 'Qualified Lead', count: ql, verified: ql > 0, source: 'CRM Pipeline' },
        ],
        recent_events: [{ event_type: 'pageview', path: '/demo/', tracking_code: 'fb-avision-210', created_at: nowStr() }],
      });
    }
    if (path === '/api/website/aeo-citation') {
      if (body.action === 'delete') DB.aeoCitations = (DB.aeoCitations || []).filter(x => x.id !== Number(body.id));
      else (DB.aeoCitations = DB.aeoCitations || []).unshift({ id: ++DB.nextId, ai_engine: body.ai_engine || 'Perplexity', brand: body.brand || 'Avision', query_text: body.query_text || '', cited_url: body.cited_url || '', mentioned: body.mentioned !== undefined ? Number(body.mentioned) : 1, notes: body.notes || '', checked_at: fmtD(today) });
      saveDB(); return jsonResp({ ok: true });
    }
    if (path === '/api/website/test-event') {
      const et = String(body.event_type || 'cta_click');
      DB.convEvents = DB.convEvents || {};
      DB.convEvents[et] = Number(DB.convEvents[et] || 0) + 1;
      saveDB(); return jsonResp({ ok: true, event_type: et, count: DB.convEvents[et] });
    }
    if (path === '/api/posts/format') {
      const p = DB.posts.find(x => Number(x.id) === Number(body.id));
      if (p && body.content_format) { p.content_format = body.content_format; saveDB(); }
      return jsonResp({ ok: true });
    }
    if (path === '/api/posts/fetch-thumbnails' || path === '/api/posts/fetch-thumbnails/status') {
      const cov = {};
      ['youtube', 'tiktok', 'instagram', 'facebook'].forEach(pl => {
        const list = DB.posts.filter(p => String(p.platform || '').toLowerCase() === pl).map(enrichDemoPostMedia);
        cov[pl] = { total: list.length, has_thumb: list.filter(p => !!p.thumbnail_url).length };
      });
      const job = { running: false, step: 4, total_steps: 4, current_platform: '', message: 'ดึงรูปพรีวิวครบทุกแพลตฟอร์มแล้ว ✓ (โหมดออนไลน์)', updated: 0, by_platform: { youtube: 0, tiktok: 0, instagram: 0, facebook: 0 }, coverage: cov, started_at: nowStr().slice(11), finished_at: nowStr().slice(11) };
      return jsonResp({ ok: true, started: path.endsWith('fetch-thumbnails'), job, updated: 0, coverage: cov });
    }
    if (path === '/api/skills') {
      return jsonResp({ ok: true, skills: DB.skills, selected_skill: 'marcom_strategist', selected_model: DB.aiModel || 'claude-sonnet-5-5', has_api_key: false, api_key_masked: '' });
    }
    const mSkill = path.match(/^\/api\/skills\/([^/]+)$/);
    if (mSkill && method === 'POST') {
      const sid = decodeURIComponent(mSkill[1]);
      const sk = (DB.skills || []).find(s => s.id === sid);
      if (sk && typeof body.content === 'string') { sk.content = body.content; saveDB(); }
      return jsonResp({ ok: true, message: 'บันทึกไฟล์ Claude Skill (จำลองบนเว็บ) เรียบร้อย ✓' });
    }
    if (path === '/api/analytics/anthropic-key') {
      return jsonResp({ ok: true, message: 'โหมดออนไลน์ — ในแอปติดตั้งบนเครื่องสามารถใส่ Anthropic API Key จริงเพื่อเรียก Claude Skill ได้ทันที ✓' });
    }
    if (path === '/api/stats/report') {
      const sid = String(body.skill_id || 'marcom_strategist');
      const sk = (DB.skills || []).find(s => s.id === sid) || DB.skills[0];
      const ov = calcDashboard(u.searchParams);
      const cur = ov.current || {};
      const wb = {
        facebook: { views: Math.round((cur.fb_views || 78400) / 4), clips: DB.posts.filter(p => p.platform === 'facebook').length },
        instagram: { views: Math.round((cur.ig_views || 61200) / 4), clips: DB.posts.filter(p => p.platform === 'instagram').length },
        tiktok: { views: Math.round((cur.tt_views || 84500) / 4), clips: DB.posts.filter(p => p.platform === 'tiktok').length },
        youtube: { views: Math.round((cur.yt_views || 46900) / 4), clips: DB.posts.filter(p => p.platform === 'youtube').length },
      };
      return jsonResp({
        ok: true, engine: 'local_0token', skill_id: sk.id, skill_name: sk.name, model_used: 'Local 0-Token Engine',
        generated_at: nowStr(), summary: 'สรุปกลยุทธ์จากข้อมูลจริงในเวิร์กสเปซ: โพสต์เทียบสเปก B2B และวิดีโอสาธิตการใช้งานสร้างสัดส่วนลูกค้าสอบถามสูงสุด แนะนำเพิ่มความถี่คอนเทนต์เปรียบเทียบรุ่นและปักหมุด CTA ขอใบเสนอราคาทุกช่องทาง',
        key_points: [
          'Facebook + Website สร้างสัดส่วน Qualified Leads สูงสุดในรอบ 30 วัน',
          'คอนเทนต์รูปแบบ Carousel และ Video Demo มียอดวิวปกติสูงกว่าค่าเฉลี่ยช่อง',
          'การเพิ่มตารางสเปกและ FAQ 6 แบรนด์ช่วยเพิ่มโอกาสถูก AI Search (AEO) อ้างอิงตรง',
        ],
        weekly_base: wb,
        actions: [
          { id: 'act_1', title: 'ทำโพสต์ Carousel เทียบสเปก 6 แบรนด์ + ตาราง ROI สำหรับฝ่ายจัดซื้อ', platforms: ['facebook', 'instagram'], metric: 'views', lift_pct: 22, impact: 'สูง', effort: 'กลาง', reason: 'อิงยอดวิวปกติและยอดลูกค้าทักจากโพสต์เปรียบเทียบรุ่น' },
          { id: 'act_2', title: 'ตัดคลิปสั้น Demo การสแกนเร็ว + OCR ภาษาไทย ความยาว 30–45 วินาที', platforms: ['tiktok', 'youtube', 'instagram'], metric: 'views', lift_pct: 18, impact: 'สูง', effort: 'ต่ำ', reason: 'ขยายการเข้าถึงกลุ่มผู้ซื้อองค์กรและดึงเข้าหน้า Landing Page' },
          { id: 'act_3', title: 'เพิ่มแถบ CTA ขอใบเสนอราคา + นัด Demo ในหน้าบทความ SEO ยอดนิยม', platforms: ['facebook', 'youtube'], metric: 'leads', lift_pct: 15, impact: 'กลาง', effort: 'ต่ำ', reason: 'ช่วยเปลี่ยนผู้เข้าชมเว็บเป็นลูกค้าทักแชทเพิ่มขึ้น' },
        ],
      });
    }
    if (path === '/api/inbox/courtesy-guard') {
      DB.courtesyGuard = body.enabled !== false;
      saveDB();
      return jsonResp({ ok: true, enabled: DB.courtesyGuard, message: DB.courtesyGuard ? 'เปิดเกราะกันสติกเกอร์/คำขอบคุณแล้ว ✓' : 'ปิดเกราะกันสติกเกอร์/คำขอบคุณแล้ว' });
    }
    if (path === '/api/analytics/intelligence') {
      if (window.PM_REAL && DB.workspace_id === 1 && window.PM_REAL.ai_intelligence) {
        const ai = JSON.parse(JSON.stringify(window.PM_REAL.ai_intelligence));
        if (ai.ai_model) ai.ai_model.selected = DB.aiModel || ai.ai_model.selected || 'claude-sonnet-5-5';
        return jsonResp(ai);
      }
      const goal = u.searchParams.get('goal') || 'lead_gen';
      const horizon = Number(u.searchParams.get('horizon') || 30);
      const ov = calcDashboard(u.searchParams);
      const scaleH = horizon / 30;
      const models = [
        { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', api_supported: true, recommended: true, input_usd_mtok: 2, output_usd_mtok: 10, context_window: '1M tokens', est_monthly_thb: '~250–600 บ./เดือน', best_for: 'วิเคราะห์กลยุทธ์ B2B, Insight+AEO และร่างรายงานผู้บริหาร' },
        { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', api_supported: true, recommended: false, input_usd_mtok: 0.8, output_usd_mtok: 4, context_window: '200K tokens', est_monthly_thb: '~80–200 บ./เดือน', best_for: 'จำแนกแชท/คอมเมนต์ปริมาณมากและแท็กข้อมูล' },
        { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', api_supported: true, recommended: false, input_usd_mtok: 15, output_usd_mtok: 75, context_window: '1M tokens', est_monthly_thb: '~1,200–2,800 บ./เดือน', best_for: 'วางแผนกลยุทธ์รายปีและวิเคราะห์คู่แข่งเชิงลึก' },
        { id: 'local_0token', name: 'Local Intelligence Engine', api_supported: true, recommended: false, input_usd_mtok: 0, output_usd_mtok: 0, context_window: 'SQLite ในเครื่อง', est_monthly_thb: '0 บ./เดือน', best_for: 'สรุปข้อมูลจริงและคำแนะนำมาตรฐานในเครื่องทันที (ฟรี 0 โทเคน)' },
      ];
      return jsonResp({
        ok: true, goal, horizon_days: horizon, range: ov.range,
        ai_model: { selected: DB.aiModel || 'claude-sonnet-5-5', recommended: 'claude-sonnet-5-5', models, note: 'ตรวจสอบชื่อโมเดล claude-sonnet-5-5 ตาม Anthropic Claude API แล้ว (เว็บเดโมทำงานฟรี 0 โทเคน)' },
        channel_strategy: {
          industry_context: 'ตลาด B2B Scanner, OCR & Document AI (Avision, CZUR, ABBYY, Microtek, Contex, SOL 3D)',
          channels: [
            { key: 'facebook', label: 'Facebook Page', tier: 'focus', tier_cls: 'ok', tier_label: 'เน้นหลัก (Focus)', score: 86, fact_summary: '2 โพสต์ · วิวปกติ 16,900 · Leads/ถามซื้อ 63 ราย', recommended_action: 'เน้น Carousel เทียบสเปก Avision/ABBYY + CTA ขอใบเสนอราคาติด UTM' },
            { key: 'website', label: 'Website / SEO / AEO', tier: 'focus', tier_cls: 'ok', tier_label: 'เน้นหลัก (Focus)', score: 82, fact_summary: 'ผู้เข้าเว็บ GA4 24,680 คน · GSC 218,200 impressions · Leads 24 ราย', recommended_action: 'ทำหน้าเทียบสเปก 6 แบรนด์ + Schema FAQPage ดันทั้ง SEO และ AI Search (AEO)' },
            { key: 'youtube', label: 'YouTube', tier: 'develop', tier_cls: 'ac', tier_label: 'พัฒนา (Develop)', score: 74, fact_summary: '1 วิดีโอยาว · 11,800 วิว · Leads 18 ราย', recommended_action: 'ผลิตวิดีโอ Demo 3–5 นาทีโชว์ความเร็วสแกน + OCR ภาษาไทย' },
            { key: 'instagram', label: 'Instagram', tier: 'maintain', tier_cls: '', tier_label: 'รักษาระดับ (Maintain)', score: 62, fact_summary: '1 อัลบั้ม · 21,800 วิว · Leads 14 ราย', recommended_action: 'รีโพสต์ Carousel สรุปสเปกจาก Facebook เพื่อประหยัดเวลาผลิต' },
            { key: 'tiktok', label: 'TikTok', tier: 'experiment', tier_cls: 'warn', tier_label: 'ทดลอง (Experiment)', score: 58, fact_summary: '1 คลิปสั้น · 38,500 วิว · Leads 19 ราย', recommended_action: 'ทำคลิปสั้น 30 วิโชว์สแกนหนังสือ CZUR/Avision ดึง Awareness องค์กร' },
          ],
        },
        insights: [
          { group: 'opportunity', group_cls: 'ok', group_label: 'โอกาส (Opportunity)', is_aeo: false, title: 'คอนเทนต์ Carousel เทียบสเปก B2B สร้าง Qualified Lead สูงสุด', facts: ['โพสต์เทียบสเปก Avision & ABBYY สร้างลูกค้าทัก 63 ราย'], assumptions: ['ผู้ซื้อ B2B เปรียบเทียบสเปกก่อนขอใบเสนอราคา'], finding: 'โพสต์เทียบสเปก Avision AD345G และ ABBYY Document AI สร้างลูกค้าทักรวม 63 ราย (ER 3.2%)', drivers: 'ผู้ซื้อ B2B ต้องการตัวเลขเทียบความเร็วและรองรับ OCR ภาษาไทยก่อนขอใบเสนอราคา', evidence: 'ตาราง posts + leads (ข้อมูลช่วง 30 วันล่าสุด)', recommendation: 'ผลิต Carousel เทียบสเปก 6 แบรนด์ N2NSP เดือนละ 4 ชิ้นพร้อมลิงก์ UTM', kpi: 'Qualified Lead เพิ่ม ≥ 25% · ER ≥ 3.5%', source: 'PulseMetrics Demo SQLite', period: `${ov.range.start} – ${ov.range.end}`, limitations: 'ข้อมูลตัวอย่าง B2B — เมื่อเชื่อมบัญชีจริงจะอัปเดตตามยอดปิดดีล CRM' },
          { group: 'action', group_cls: 'ac', group_label: 'ควรดำเนินการ (Action Now)', is_aeo: true, title: 'ปั้นหน้าสินค้า + คลัง FAQ 6 แบรนด์ให้ ChatGPT / Perplexity อ้างอิงตรง', facts: [`คลัง FAQ กลาง ${(DB.kbItems || []).length} รายการ · AEO Citations ${(DB.aeoCitations || []).length} เคส`], assumptions: ['AI Search ดึงตารางสเปก + Schema FAQPage ไปอ้างอิง'], finding: `มีคลัง FAQ กลาง ${(DB.kbItems || []).length} รายการ และบันทึกผลตรวจ AEO ${(DB.aeoCitations || []).length} เคส`, drivers: 'ผู้ซื้อองค์กรถาม AI Search โดยตรงก่อนเลือกแบรนด์สแกนเนอร์/OCR', evidence: 'ตาราง gsc_keywords + kb_items + aeo_citations', recommendation: 'เพิ่มตารางสเปก + คำตอบย่อหน้าแรก 40–60 คำ + Schema FAQPage บนหน้าสินค้า Avision, CZUR, ABBYY', kpi: 'AI Referral Traffic ≥ 25% และเพิ่มอัตราถูกอ้างอิง AEO', source: 'GSC + Knowledge Base + AEO Tracker', period: `${ov.range.start} – ${ov.range.end}`, limitations: 'ต้องเชื่อม GA4/GSC Production เพื่อวัด AI Referral จริงรายเดือน' },
          { group: 'watchlist', group_cls: 'warn', group_label: 'เฝ้าระวัง (Watchlist)', is_aeo: false, title: 'หน้าบทความ SEO มี Bounce Rate สูง 58.6% แม้ติดอันดับต้น', facts: ['หน้า /blog/ga4-lead-guide Bounce Rate 58.6%'], assumptions: ['การเพิ่ม CTA ลอยกลางบทความช่วยเพิ่ม Lead ได้'], finding: 'หน้า /blog/ga4-lead-guide มีผู้เข้าชม 4,190 ครั้งแต่คลิก CTA น้อยกว่าหน้าสินค้า', drivers: 'ขาดปุ่มขอใบเสนอราคาและลิงก์ LINE OA กลางบทความ', evidence: 'ตาราง web_pages (GA4)', recommendation: 'เพิ่มแถบ CTA ขอใบเสนอราคา + นัด Demo ลอยด้านล่างหน้าบทความ', kpi: 'ลด Bounce Rate ต่ำกว่า 45% และเพิ่มคลิก CTA +40%', source: 'Google Analytics 4', period: `${ov.range.start} – ${ov.range.end}`, limitations: 'ต้องติด Tracking Snippet 7 จุดบนเว็บจริงเพื่อตรวจสอบ Event' },
        ],
        forecasts: [
          { key: 'views', label: 'ยอดวิว & การมองเห็นรวม', sufficient: true, history_days: 30, scenarios: { conservative: { value: Math.round(240000 * scaleH), delta_pct: -8 }, base: { value: Math.round(271000 * scaleH), delta_pct: 14 }, optimistic: { value: Math.round(315000 * scaleH), delta_pct: 28 } }, assumption: 'อิงค่าเฉลี่ย 30 วันย้อนหลัง ปรับตามแนวโน้มเติบโต +14%', limitation: 'ข้อมูลตัวอย่าง B2B (30 วัน)' },
          { key: 'leads', label: 'แชท / ลูกค้าสอบถาม (Leads)', sufficient: true, history_days: 30, scenarios: { conservative: { value: Math.round(310 * scaleH), delta_pct: -5 }, base: { value: Math.round(365 * scaleH), delta_pct: 12 }, optimistic: { value: Math.round(420 * scaleH), delta_pct: 26 } }, assumption: 'อิงอัตราเปลี่ยนเป็น Lead 1.4% และความถี่โพสต์ปัจจุบัน', limitation: 'ขึ้นอยู่กับความสม่ำเสมอของคอนเทนต์และงบโฆษณา' },
          { key: 'visitors', label: 'ผู้เข้าชมเว็บไซต์ (GA4)', sufficient: true, history_days: 30, scenarios: { conservative: { value: Math.round(23000 * scaleH), delta_pct: -6 }, base: { value: Math.round(26800 * scaleH), delta_pct: 15 }, optimistic: { value: Math.round(31200 * scaleH), delta_pct: 29 } }, assumption: 'อิงแนวโน้ม GA4 +19.2% MoM', limitation: 'ต้องเชื่อม GA4 Production เพื่อคำนวณตามฤดูกาลจริง' },
          { key: 'sales_crm', label: 'ยอดปิดการขายจริง (CRM Won)', sufficient: false, history_days: 6, min_days: 14, reason: 'พบข้อมูลปิดการขายย้อนหลังเพียง 6 วัน (เกณฑ์ขั้นต่ำ ≥ 14 วัน) — ระบบแสดง N/A เพื่อไม่สร้างข้อสรุปที่ไม่มีหลักฐาน' },
        ],
      });
    }
    if (path === '/api/analytics/ai-model') {
      const mid = String(body.model_id || 'claude-sonnet-5-5');
      if (body.action === 'select') { DB.aiModel = mid; saveDB(); return jsonResp({ ok: true, selected: mid, message: `เลือกโมเดล ${mid} เรียบร้อย ✓` }); }
      return jsonResp({ ok: true, model_id: mid, api_supported: true, message: `ตรวจสอบชื่อโมเดล '${mid}' แล้ว: รองรับบน Anthropic Claude API (เว็บเดโมทำงานฟรี 0 โทเคน) ✓` });
    }
    if (path === '/api/analytics/funnel-kpi') {
      if (window.PM_REAL && DB.workspace_id === 1 && window.PM_REAL.funnel_kpi) {
        const fk = JSON.parse(JSON.stringify(window.PM_REAL.funnel_kpi));
        if (DB.customKpis && DB.customKpis.length && (!fk.kpis || !fk.kpis.length)) fk.kpis = DB.customKpis.map(k => ({ ...k, actual_value: 26, progress_pct: Math.round(100 * 26 / Math.max(1, k.target_value)), on_track: 26 >= k.target_value * 0.8 }));
        return jsonResp(fk);
      }
      const ov = calcDashboard(u.searchParams);
      const totV = DB.posts.reduce((a, p) => a + Number(p.views || 0), 0);
      const totEng = DB.posts.reduce((a, p) => a + Number(p.likes || 0) + Number(p.comments_count || 0) + Number(p.shares || 0), 0);
      const vis = ov.current.visitors, inq = DB.leads.length + 28, ql = DB.leads.filter(l => ['talking', 'quoted', 'won'].includes(l.stage)).length + 18, won = DB.leads.filter(l => l.stage === 'won').length;
      const actualFor = m => ({ views: totV, engagements: totEng, product_page_views: vis, inquiries: inq, qualified_leads: ql, sales_deals: won, revenue_thb: ov.current.won_revenue }[m] || 0);
      const kpis = (DB.customKpis || []).map(k => {
        const act = actualFor(k.metric), pct = k.target_value > 0 ? Number((100 * act / k.target_value).toFixed(1)) : 0;
        return { ...k, actual_value: act, progress_pct: pct, on_track: pct >= 80 };
      });
      return jsonResp({
        ok: true, range: ov.range,
        meta: { brands: ['Avision', 'CZUR', 'ABBYY', 'Microtek', 'Contex', 'SOL 3D'] },
        funnel: [
          { step: 1, label: '1. เห็นคอนเทนต์', value: totV, unit: 'วิว', rate_from_prev: null, source: 'FB/IG/TT/YT' },
          { step: 2, label: '2. Engagement', value: totEng, unit: 'ครั้ง', rate_from_prev: Number((100 * totEng / Math.max(1, totV)).toFixed(2)), source: 'Likes+Cmt+Share' },
          { step: 3, label: '3. เข้าหน้าสินค้า', value: vis, unit: 'ครั้ง', rate_from_prev: Number((100 * vis / Math.max(1, totV)).toFixed(2)), source: 'GA4 / UTM' },
          { step: 4, label: '4. สอบถาม (Inquiry)', value: inq, unit: 'ราย', rate_from_prev: Number((100 * inq / Math.max(1, vis)).toFixed(2)), source: 'Unified Inbox' },
          { step: 5, label: '5. Qualified Lead', value: ql, unit: 'ราย', rate_from_prev: Number((100 * ql / Math.max(1, inq)).toFixed(1)), source: 'CRM / Handover' },
          { step: 6, label: '6. ปิดการขาย (Sales)', value: won, unit: 'ดีล', rate_from_prev: Number((100 * won / Math.max(1, ql)).toFixed(1)), source: 'CRM Won' },
        ],
        kpis,
        ai_recommendations: [
          { metric: 'qualified_leads', label: 'Qualified Lead รายเดือน', sufficient: false, history_days: 30, min_days: 90, baseline: null, suggested_target: null, unit: 'ราย', formula: 'Baseline 3–6 เดือน × (1 + Growth Assumption)', reason: 'พบข้อมูลย้อนหลัง 30 วัน (เกณฑ์ขั้นต่ำ ≥ 90 วัน / 3–6 เดือน) — แสดง N/A ไม่ใช้ Benchmark ที่ไม่มีหลักฐาน', source: 'PulseMetrics Data Sufficiency Guard' },
          { metric: 'product_page_views', label: 'ผู้เข้าชมหน้าสินค้า (GA4)', sufficient: false, history_days: 30, min_days: 90, baseline: null, suggested_target: null, unit: 'ครั้ง', formula: 'ค่าเฉลี่ยรายเดือน 3–6 เดือน × 1.15', reason: 'ต้องเก็บข้อมูล GA4 ต่อเนื่องอย่างน้อย 90 วันก่อนสร้างเป้าหมายอัตโนมัติ (แสดง N/A)', source: 'Google Analytics 4' },
        ],
      });
    }
    if (path === '/api/kpis') {
      if (body.action === 'delete') DB.customKpis = (DB.customKpis || []).filter(x => x.id !== Number(body.id));
      else if (body.action === 'approve') { const k = (DB.customKpis || []).find(x => x.id === Number(body.id)); if (k) { k.approved_by = curUser().name; k.approved_at = nowStr(); } }
      else { (DB.customKpis = DB.customKpis || []).unshift({ id: ++DB.nextId, title: body.title || 'Custom KPI', metric: body.metric || 'qualified_leads', target_value: Number(body.target_value) || 30, unit: body.unit || 'ราย', period_type: body.period_type || 'month', period_label: body.period_label || fmtD(today).slice(0, 7), platform: body.platform || 'all', brand: body.brand || '', product: body.product || '', campaign: body.campaign || '', approved_by: body.approve_now ? curUser().name : '', approved_at: body.approve_now ? nowStr() : '', source: body.source || 'manual' }); }
      saveDB(); return jsonResp({ ok: true });
    }
    if (path === '/api/kb') {
      if (method === 'POST') {
        if (body.id) {
          const it = (DB.kbItems || []).find(x => x.id === Number(body.id));
          if (it) Object.assign(it, body, { updated_by: curUser().name, updated_at: nowStr() });
        } else {
          (DB.kbItems = DB.kbItems || []).unshift({ id: ++DB.nextId, title: body.title || 'ข้อมูลสินค้าใหม่', category: body.category || 'product', keywords: body.keywords || '', answer_template: body.answer_template || '', requires_verify: body.requires_verify ? 1 : 0, verify_topics: body.verify_topics || '', updated_by: curUser().name, updated_at: nowStr() });
        }
        saveDB(); return jsonResp({ ok: true });
      }
      return jsonResp({ ok: true, items: DB.kbItems || [] });
    }
    const mKbDel = path.match(/^\/api\/kb\/(\d+)$/);
    if (mKbDel && method === 'DELETE') {
      DB.kbItems = (DB.kbItems || []).filter(x => x.id !== Number(mKbDel[1]));
      saveDB(); return jsonResp({ ok: true });
    }
    if (path === '/api/inbox/sla') {
      if (body.sla_minutes) { DB.inboxSla = Number(body.sla_minutes); saveDB(); }
      return jsonResp({ ok: true, sla_minutes: DB.inboxSla || 120 });
    }
    if (path === '/api/inbox/verify-log') return jsonResp({ ok: true });
    if (path === '/api/inbox/ai-draft') {
      const msg = String(body.message || '').toLowerCase();
      const cat = String(body.inquiry_category || '');
      const items = DB.kbItems || [];
      let best = items[0] || null, bestScore = 0;
      items.forEach(it => {
        const kws = String(it.keywords || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
        const sc = kws.reduce((a, w) => a + (msg.includes(w) ? 2 : 0), 0) + (cat === 'quotation' && it.category === 'pricing' ? 3 : 0) + (cat === 'technical_support' && it.category === 'technical' ? 3 : 0);
        if (sc > bestScore) { bestScore = sc; best = it; }
      });
      const sensitive = /ราคา|ใบเสนอราคา|กี่บาท|เงื่อนไข|สัญญา|ประกัน|เทคนิค|ไดรเวอร์|api|error|nas/.test(msg) || cat === 'quotation' || cat === 'technical_support' || (best && Number(best.requires_verify) === 1);
      const topics = [];
      if (/ราคา|ใบเสนอราคา|กี่บาท/.test(msg) || cat === 'quotation' || (best && String(best.verify_topics || '').includes('pricing'))) topics.push('ราคา/ส่วนลด');
      if (/เงื่อนไข|สัญญา|ประกัน|vat/.test(msg) || (best && String(best.verify_topics || '').includes('terms'))) topics.push('เงื่อนไขการขาย');
      if (/เทคนิค|ไดรเวอร์|api|error|nas/.test(msg) || cat === 'technical_support' || (best && String(best.verify_topics || '').includes('technical'))) topics.push('ปัญหาทางเทคนิค');
      if (sensitive && !topics.length) topics.push('ราคา/เงื่อนไข');
      return jsonResp({
        ok: true,
        draft: best ? best.answer_template : 'ขอบคุณที่ติดต่อเข้ามาครับ ทางทีมงานได้รับข้อมูลแล้วและจะรีบตรวจสอบรายละเอียดให้ครับ',
        matched: best ? [{ id: best.id, title: best.title, category: best.category }] : [],
        requires_verify: sensitive,
        verify_labels: topics,
        warning: sensitive ? `พบหัวข้อสำคัญ (${topics.join(', ')}) — กรุณาตรวจสอบข้อมูลจริงและติ๊กยืนยันก่อนกดส่ง` : '',
      });
    }
    if (path === '/api/reports/monthly') {
      const mo = u.searchParams.get('month') || fmtD(today).slice(0, 7);
      const base = (window.PM_REAL && DB.workspace_id === 1 && window.PM_REAL.monthly_report) ? JSON.parse(JSON.stringify(window.PM_REAL.monthly_report)) : null;
      const savedN = (DB.reportNotes || {})[mo];
      if (base) {
        base.period_label = mo;
        if (savedN && base.sections && base.sections['9_next_month_action_plan']) {
          Object.assign(base.sections['9_next_month_action_plan'], savedN, { note_meta: { saved: true, updated_by: curUser().name, updated_at: savedN.updated_at || nowStr() } });
        }
        return jsonResp(base);
      }
      const ov = calcDashboard(u.searchParams);
      const defPlan = [
        { task: 'ผลิตคลิป Demo เทียบสแกนเนอร์ + OCR ไทย 4 ชิ้น พร้อมลิงก์ UTM', brand_channel: 'Avision / ABBYY · FB+YT', owner: 'ทีม MarCom', deadline: 'สัปดาห์ที่ 1–2', kpi: 'Qualified Lead ≥ 25 ราย' },
        { task: 'ปรับหน้าสินค้าใส่ตารางสเปก + Schema FAQPage รองรับ AEO', brand_channel: '6 แบรนด์ N2NSP · Website', owner: 'MarCom + IT', deadline: 'ภายในวันที่ 15', kpi: 'Impressions +25% · 7 Events ✓' },
      ];
      return jsonResp({
        ok: true, view: u.searchParams.get('view') || 'executive', period_label: mo,
        range: ov.range, ci: { primary: '#F19026', white: '#FFFFFF', gray: '#374151', bg: '#F3F4F6' },
        sections: {
          '9_next_month_action_plan': {
            missed_kpi_reasons: (savedN && savedN.missed_kpi_reasons) || 'เป้าหมายรายเดือนเดินหน้าตามแผน 86–91% — เร่งปิดดีลใน Pipeline ช่วงปลายเดือน',
            decisions_needed: (savedN && savedN.decisions_needed) || '1) อนุมัติทดสอบ Claude Sonnet 5.5 (~250–600 บ./เดือน)\n2) อนุมัติจัดสรรคอนเทนต์หลัก 60% ให้ช่องทาง Focus',
            cross_team_requests: (savedN && savedN.cross_team_requests) || '• ฝ่าย IT/Web: ติดตั้ง Tracking Snippet 7 จุดบนเว็บจริง\n• ฝ่าย Sales/Technical: อัปเดตสถานะดีล CRM และตรวจสอบราคา/สเปกในคลัง KB',
            action_plan: (savedN && savedN.action_plan && savedN.action_plan.length) ? savedN.action_plan : defPlan,
            note_meta: savedN ? { saved: true, updated_by: curUser().name, updated_at: savedN.updated_at } : { saved: false },
          },
        },
      });
    }
    if (path === '/api/reports/notes') {
      const mo = body.period_label || fmtD(today).slice(0, 7);
      DB.reportNotes = DB.reportNotes || {};
      DB.reportNotes[mo] = {
        missed_kpi_reasons: body.missed_kpi_reasons || '',
        decisions_needed: body.decisions_needed || '',
        cross_team_requests: body.cross_team_requests || '',
        action_plan: Array.isArray(body.action_plan) ? body.action_plan : [],
        updated_at: nowStr(),
      };
      saveDB(); return jsonResp({ ok: true, period_label: mo });
    }
    if (path === '/api/posts') {
      if (method === 'POST') {
        const id = ++DB.nextId, code = (body.tracking_code || (String(body.platform || 'fb').slice(0, 2) + '-' + id)).toLowerCase();
        DB.posts.unshift({ id, workspace_id: DB.workspace_id, platform: body.platform || 'facebook', title: body.title || 'โพสต์ใหม่', source_url: body.source_url || '../', published_at: nowStr(), tracking_code: code, category: body.category || 'แคมเปญ', reach: 0, views: 0, likes: 0, comments_count: 0, shares: 0, web_clicks: 0, leads_count: 0, revenue_thb: 0 });
        saveDB();
        return jsonResp({ ok: true, id, tracking_code: code, tracking_url: '/go/' + code });
      }
      const posts = DB.posts.map(p => enrichDemoPostMedia({ ...p, duration_s: p.duration_s ?? [22, 38, 55, 95, 140, 210][p.id % 6], effective_leads: Math.max(p.leads_count, DB.leads.filter(l => l.post_id === p.id).length), lead_rate_pct: Number((100 * p.leads_count / Math.max(1, p.web_clicks || p.views || 1)).toFixed(2)) }));
      return jsonResp({ ok: true, posts });
    }
    const mPost = path.match(/^\/api\/posts\/(\d+)$/);
    if (mPost) {
      const pid = Number(mPost[1]);
      const p = DB.posts.find(x => x.id === pid);
      if (!p) return jsonResp({ ok: false, error: 'ไม่พบโพสต์นี้' }, 404);
      return jsonResp({ ok: true, post: p, comments: DB.comments.filter(c => c.post_id === pid), leads: DB.leads.filter(l => l.post_id === pid) });
    }
    if (path === '/api/leads') {
      if (method === 'POST') {
        if (body.action === 'update') {
          const l = DB.leads.find(x => x.id === Number(body.id));
          if (l) {
            if (body.stage) l.stage = body.stage;
            if (body.deal_value !== undefined) l.deal_value = Number(body.deal_value) || 0;
            if (body.post_id !== undefined) l.post_id = body.post_id ? Number(body.post_id) : null;
            if (body.assignee !== undefined) l.assignee = body.assignee;
            if (body.next_followup !== undefined) l.next_followup = body.next_followup;
            l.updated_at = nowStr(); saveDB();
          }
          return jsonResp({ ok: true });
        }
        if (body.action === 'meta') {  // chat housekeeping: 7-status Unified Inbox, Read/Unread, SLA, Handover
          const l = DB.leads.find(x => x.id === Number(body.id));
          if (!l) return jsonResp({ ok: false, error: 'ไม่พบรายการลูกค้า' }, 404);
          if (body.tags !== undefined) l.tags = String(body.tags).split(',').map(t => t.trim()).filter(Boolean).join(',');
          if (body.assignee !== undefined) l.assignee = String(body.assignee).slice(0, 80);
          if (body.next_followup !== undefined) l.next_followup = String(body.next_followup).slice(0, 20);
          if (body.note !== undefined) l.note = String(body.note).trim().slice(0, 80);
          if (body.pinned !== undefined) l.pinned = body.pinned ? 1 : 0;
          if (body.work_status !== undefined) { l.work_status = body.work_status; l.resolved = ['resolved', 'no_reply', 'spam'].includes(body.work_status) ? 1 : 0; }
          if (body.is_read !== undefined) l.unread_count = body.is_read ? 0 : Math.max(1, Number(l.unread_count || 0));
          if (body.lead_category !== undefined) l.lead_category = body.lead_category;
          if (body.handover_team !== undefined) { l.handover_team = body.handover_team; if (body.handover_team && !l.handover_at) l.handover_at = nowStr(); }
          if (body.handover_status !== undefined) l.handover_status = body.handover_status;
          if (body.resolved !== undefined) { l.resolved = body.resolved ? 1 : 0; l.chat_status = l.resolved ? 'done' : (l.chat_status === 'done' ? '' : (l.chat_status || '')); if (l.resolved && !body.work_status) l.work_status = 'resolved'; }
          if (body.chat_status !== undefined) { l.chat_status = ['active', 'done'].includes(body.chat_status) ? body.chat_status : ''; l.resolved = l.chat_status === 'done' ? 1 : 0; }
          saveDB();
          return jsonResp({ ok: true, tags: l.tags || '', assignee: l.assignee || '', next_followup: l.next_followup || '', resolved: l.resolved || 0, note: l.note || '', pinned: l.pinned || 0, chat_status: l.chat_status || '', work_status: l.work_status || 'new', is_read: l.unread_count > 0 ? 0 : 1, lead_category: l.lead_category || '', handover_team: l.handover_team || '', handover_status: l.handover_status || '' });
        }
        const id = ++DB.nextId;
        DB.leads.unshift({ id, workspace_id: DB.workspace_id, customer_name: body.customer_name || 'ลูกค้าใหม่', contact: body.contact || '', channel: body.channel || 'facebook', source_platform: body.channel || 'facebook', post_id: body.post_id ? Number(body.post_id) : null, tracking_code: '', landing_page: '/demo', message: body.message || '', stage: 'new', deal_value: Number(body.deal_value) || 0, assignee: body.assignee || curUser().name, next_followup: body.next_followup || '', created_at: nowStr(), updated_at: nowStr() });
        saveDB(); return jsonResp({ ok: true, id });
      }
      const q = (u.searchParams.get('q') || '').toLowerCase(), sf = u.searchParams.get('stage') || '', cf = u.searchParams.get('channel') || '';
      const _closedSt = new Set(['resolved', 'no_reply', 'spam']);
      const enrichLead = l => {
        const p = DB.posts.find(x => x.id === l.post_id);
        const ws = l.work_status || (l.resolved || l.stage === 'won' || l.stage === 'lost' ? 'resolved' : (l.stage === 'talking' || l.stage === 'quoted' ? 'in_progress' : 'new'));
        const isClosed = _closedSt.has(ws) || !!l.resolved;
        const isRead = l.unread_count !== undefined ? (Number(l.unread_count) > 0 ? 0 : 1) : (isClosed || ws !== 'new' ? 1 : 0);
        return { ...l, work_status: ws, is_closed: isClosed, is_read: isRead, post_title: p ? p.title : '', post_url: p ? p.source_url : '', notes_count: (DB.leadNotes[l.id] || []).length, sla_overdue: !isClosed && ws === 'new' };
      };
      const allEnriched = DB.leads.map(enrichLead);
      let rows = allEnriched;
      if (sf) rows = rows.filter(r => r.stage === sf);
      if (cf) rows = rows.filter(r => r.channel === cf);
      if (q) rows = rows.filter(r => `${r.customer_name} ${r.contact} ${r.message} ${r.assignee}`.toLowerCase().includes(q));
      const bySt = {};
      allEnriched.forEach(r => { bySt[r.work_status] = (bySt[r.work_status] || 0) + 1; });
      const openCnt = allEnriched.filter(r => !r.is_closed).length;
      const unreadCnt = allEnriched.filter(r => !r.is_closed && !r.is_read).length;
      const overdueCnt = allEnriched.filter(r => r.sla_overdue).length;
      const waitCnt = Number(bySt.waiting_customer || 0);
      const summary = {
        total: DB.leads.length, filtered: rows.length,
        open: openCnt, unread: unreadCnt, overdue: overdueCnt, waiting_customer: waitCnt,
        action_needed: Math.max(0, openCnt - waitCnt),
        by_status: bySt,
        new: DB.leads.filter(r => r.stage === 'new').length,
        talking: DB.leads.filter(r => r.stage === 'talking' || r.stage === 'quoted').length,
        won: DB.leads.filter(r => r.stage === 'won').length,
        won_thb: DB.leads.filter(r => r.stage === 'won').reduce((a, b) => a + Number(b.deal_value || 0), 0),
        pipeline_thb: DB.leads.filter(r => r.stage !== 'won' && r.stage !== 'lost').reduce((a, b) => a + Number(b.deal_value || 0), 0),
      };
      return jsonResp({ ok: true, leads: rows, posts: DB.posts.map(enrichDemoPostMedia), summary, sla_minutes: DB.inboxSla || 120, courtesy_guard: DB.courtesyGuard !== false });
    }
    const mLn = path.match(/^\/api\/leads\/(\d+)\/notes$/);
    if (mLn) {
      const lid = Number(mLn[1]), l = DB.leads.find(x => x.id === lid);
      if (!l) return jsonResp({ ok: false, error: 'ไม่พบลูกค้า' }, 404);
      if (method === 'POST') {
        DB.leadNotes[lid] = DB.leadNotes[lid] || [];
        DB.leadNotes[lid].unshift({ id: ++DB.nextId, author_name: curUser().name, note: body.note || '', created_at: nowStr() });
        if (body.assignee !== undefined) l.assignee = body.assignee;
        if (body.next_followup !== undefined) l.next_followup = body.next_followup;
        saveDB(); return jsonResp({ ok: true });
      }
      return jsonResp({ ok: true, lead: l, notes: DB.leadNotes[lid] || [] });
    }
    if (path === '/api/comments') {
      if (method === 'POST') {
        const cm = DB.comments.find(x => x.id === Number(body.id));
        if (cm) {
          if (body.action === 'meta') {
            if (body.work_status !== undefined) { cm.work_status = body.work_status; cm.replied = ['resolved', 'no_reply', 'spam'].includes(body.work_status) ? 1 : 0; }
            if (body.is_read !== undefined) cm.is_read = body.is_read ? 1 : 0;
            if (body.assignee !== undefined) cm.assignee = body.assignee;
            if (body.lead_category !== undefined) cm.lead_category = body.lead_category;
            if (body.handover_team !== undefined) { cm.handover_team = body.handover_team; if (body.handover_team && !cm.handover_at) cm.handover_at = nowStr(); }
            if (body.handover_status !== undefined) cm.handover_status = body.handover_status;
          } else {
            cm.replied = 1; cm.reply_text = body.reply_text || ''; cm.work_status = 'resolved'; cm.replied_at = nowStr();
          }
          saveDB();
        }
        return jsonResp({ ok: true });
      }
      const intF = u.searchParams.get('intent') || '';
      const allC = DB.comments.map(c => {
        const p = DB.posts.find(x => x.id === c.post_id);
        const ws = c.work_status || (c.replied ? 'resolved' : 'new');
        const isClosed = ['resolved', 'no_reply', 'spam'].includes(ws);
        const isRead = c.is_read !== undefined ? c.is_read : (c.replied ? 1 : 0);
        return { ...c, work_status: ws, is_closed: isClosed, is_read: isRead, sla_overdue: !isClosed && ws === 'new', post_title: p ? p.title : '', post_code: p ? p.tracking_code : '' };
      });
      const rows = allC.filter(c => !intF || c.intent === intF);
      const cBySt = {};
      allC.forEach(c => { cBySt[c.work_status] = (cBySt[c.work_status] || 0) + 1; });
      const cOpen = allC.filter(c => !c.is_closed).length;
      const cWait = Number(cBySt.waiting_customer || 0);
      const cSummary = {
        total: allC.length, open: cOpen,
        unread: allC.filter(c => !c.is_closed && !c.is_read).length,
        overdue: allC.filter(c => c.sla_overdue).length,
        waiting_customer: cWait,
        action_needed: Math.max(0, cOpen - cWait),
        by_status: cBySt,
      };
      return jsonResp({ ok: true, comments: rows, summary: cSummary, sla_minutes: DB.inboxSla || 120 });
    }
    if (path === '/api/comments/convert-lead') {
      const cm = DB.comments.find(x => x.id === Number(body.comment_id));
      if (!cm) return jsonResp({ ok: false, error: 'ไม่พบคอมเมนต์' }, 404);
      if (!cm.converted_lead_id) {
        const id = ++DB.nextId;
        DB.leads.unshift({ id, workspace_id: DB.workspace_id, customer_name: cm.author, contact: cm.platform.toUpperCase() + ' Comment', channel: cm.platform === 'youtube' ? 'website' : cm.platform, source_platform: cm.platform, post_id: cm.post_id, tracking_code: '', landing_page: cm.source_url, message: '[จากคอมเมนต์] ' + cm.content, stage: 'new', deal_value: 0, assignee: curUser().name, next_followup: '', created_at: nowStr(), updated_at: nowStr() });
        cm.converted_lead_id = id; saveDB();
      }
      return jsonResp({ ok: true, lead_id: cm.converted_lead_id, message: `แปลงคอมเมนต์ของ ${cm.author} เป็น Lead ใน CRM แล้ว ✓` });
    }
    if (path === '/api/quick-replies') {
      if (method === 'POST') {
        if (body.action === 'delete') DB.quickReplies = DB.quickReplies.filter(x => x.id !== Number(body.id));
        else DB.quickReplies.push({ id: ++DB.nextId, label: body.label || 'คำตอบ', text: body.text || '', category: body.category || 'sales' });
        saveDB(); return jsonResp({ ok: true });
      }
      return jsonResp({ ok: true, replies: DB.quickReplies });
    }
    if (path === '/api/feedback') {
      if (method === 'POST') {
        if (body.action === 'delete') { DB.feedbacks = DB.feedbacks.filter(x => x.id !== Number(body.id)); saveDB(); return jsonResp({ ok: true }); }
        if (body.action === 'update') {
          const f = DB.feedbacks.find(x => x.id === Number(body.id));
          if (f) { if (body.status) f.status = body.status; if (body.reply_note !== undefined) f.reply_note = body.reply_note; saveDB(); }
          return jsonResp({ ok: true });
        }
        const id = ++DB.nextId;
        DB.feedbacks.unshift({ id, source: body.source || 'app', sender_name: body.sender_name || 'เพื่อน (Demo)', category: body.category || 'ux', rating: Number(body.rating) || 5, page_ref: body.page_ref || 'demo', message: body.message || '', status: 'new', reply_note: '', created_at: nowStr() });
        saveDB();
        // Optional forward to real apiBase if configured
        const cfg = window.PM_SITE_CONFIG || {};
        if (cfg.apiBase) { origFetch(cfg.apiBase.replace(/\/+$/, '') + '/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {}); }
        return jsonResp({ ok: true, id, message: 'บันทึกฟีดแบคเข้ากล่องใน Demo แล้ว ✓ (ขอบคุณที่ช่วยทดสอบครับ!)' });
      }
      const sf = u.searchParams.get('status') || '', cf = u.searchParams.get('category') || '';
      const rows = DB.feedbacks.filter(x => (!sf || x.status === sf) && (!cf || x.category === cf));
      const avg = DB.feedbacks.length ? Number((DB.feedbacks.reduce((a, b) => a + Number(b.rating || 5), 0) / DB.feedbacks.length).toFixed(1)) : 0;
      return jsonResp({ ok: true, feedbacks: rows, summary: { total: DB.feedbacks.length, new: DB.feedbacks.filter(x => x.status === 'new').length, reviewing: DB.feedbacks.filter(x => x.status === 'reviewing').length, done: DB.feedbacks.filter(x => x.status === 'done').length, avg_rating: avg, latest_id: DB.feedbacks[0] ? DB.feedbacks[0].id : 0 } });
    }
    if (path === '/api/feedback/summary') {
      return jsonResp({ ok: true, new_count: DB.feedbacks.filter(x => x.status === 'new').length, latest: DB.feedbacks[0] || null });
    }
    if (path === '/api/feedback/sync') return jsonResp({ ok: true, imported: 0, message: 'โหมด Live Demo ออนไลน์ — ฟีดแบคทั้งหมดแสดงในกล่องนี้ทันทีครับ ✓' });
    if (path === '/api/roi') {
      if (method === 'POST') {
        if (body.action === 'delete') DB.campaigns = DB.campaigns.filter(x => x.id !== Number(body.id));
        else DB.campaigns.unshift({ id: ++DB.nextId, dt: body.dt || fmtD(today), platform: body.platform || 'facebook', campaign_name: body.campaign_name || 'แคมเปญใหม่', tracking_code: body.tracking_code || '', spend_thb: Number(body.spend_thb) || 0, impressions: Number(body.impressions) || 0, clicks: Number(body.clicks) || 0, leads_cnt: Number(body.leads_cnt) || 0, revenue_thb: Number(body.revenue_thb) || 0, notes: body.notes || '' });
        saveDB(); return jsonResp({ ok: true });
      }
      const camps = DB.campaigns.map(c => ({ ...c, cpl: c.leads_cnt ? Math.round(c.spend_thb / c.leads_cnt) : 0, roas: c.spend_thb ? Number((c.revenue_thb / c.spend_thb).toFixed(2)) : 0, ctr: c.impressions ? Number((100 * c.clicks / c.impressions).toFixed(2)) : 0 }));
      const sp = camps.reduce((a, b) => a + b.spend_thb, 0), rv = camps.reduce((a, b) => a + b.revenue_thb, 0), ld = camps.reduce((a, b) => a + b.leads_cnt, 0), ck = camps.reduce((a, b) => a + b.clicks, 0);
      const won = DB.leads.filter(l => l.stage === 'won').length || 1;
      const byP = {};
      camps.forEach(c => { const b = byP[c.platform] || (byP[c.platform] = { platform: c.platform, spend_thb: 0, leads_cnt: 0, revenue_thb: 0 }); b.spend_thb += c.spend_thb; b.leads_cnt += c.leads_cnt; b.revenue_thb += c.revenue_thb; });
      const platforms = Object.values(byP).map(b => ({ ...b, cpl: b.leads_cnt ? Math.round(b.spend_thb / b.leads_cnt) : 0, roas: b.spend_thb ? Number((b.revenue_thb / b.spend_thb).toFixed(2)) : 0 })).sort((a, b) => b.revenue_thb - a.revenue_thb);
      return jsonResp({ ok: true, summary: { spend_thb: sp, clicks: ck, leads_cnt: ld, won_deals: won, revenue_thb: rv, cpl: ld ? Math.round(sp / ld) : 0, cac: Math.round(sp / won), roas: sp ? Number((rv / sp).toFixed(2)) : 0, roi_pct: sp ? Number((100 * (rv - sp) / sp).toFixed(1)) : 0 }, platforms, campaigns: camps });
    }
    if (path === '/api/competitors') {
      if (method === 'POST') {
        if (body.action === 'delete') DB.competitors = DB.competitors.filter(x => x.id !== Number(body.id));
        else DB.competitors.unshift({ id: ++DB.nextId, brand_name: body.brand_name || 'คู่แข่ง', platform: body.platform || 'facebook', title: body.title || '', source_url: body.source_url || '', views: Number(body.views) || 0, engagements: 0, baseline_views: Number(body.baseline_views) || 5000, notes: body.notes || '' });
        saveDB(); return jsonResp({ ok: true });
      }
      const rows = DB.competitors.map(c => { const x = Number((c.views / Math.max(1, c.baseline_views)).toFixed(2)); return { ...c, outlier_x: x, is_outlier: x >= 2.2 }; }).sort((a, b) => b.outlier_x - a.outlier_x);
      return jsonResp({ ok: true, competitors: rows, outliers_count: rows.filter(x => x.is_outlier).length });
    }
    if (path === '/api/goals') {
      if (method === 'POST') {
        if (body.action === 'delete_goal') {
          DB.goals = DB.goals.filter(x => x.id !== Number(body.id));
        } else {
          DB.goals.unshift({ id: ++DB.nextId, ...body });
        }
        saveDB();
      }
      const totalPostViews = DB.posts.reduce((a, p) => a + Number(p.views || 0), 0);
      const goals = DB.goals.map(g => {
        const aVis = Math.round(g.target_visitors * 0.86), aLd = Math.round(g.target_leads * 0.91), aRev = Math.round(g.target_revenue * 0.82);
        return { ...g, elapsed_days: 22, total_days: 30, actual: { visitors: aVis, post_views: totalPostViews || aVis, leads: aLd, conv_pct: 21.5, revenue: aRev }, forecast: { visitors: Math.round(aVis * 1.32), leads: Math.round(aLd * 1.32), revenue: Math.round(aRev * 1.32) }, pct: { visitors: 86, leads: 91, conv_pct: 95, revenue: 82 }, on_track: true };
      });
      return jsonResp({ ok: true, goals });
    }
    if (path === '/api/calendar') {
      const calMeta = {
        brands: ['Avision', 'CZUR', 'ABBYY', 'Microtek', 'Contex', 'SOL 3D'],
        pillars: ['Product Demo', 'Product Comparison', 'Education / How-to', 'Case Study', 'Promotion / Offer', 'AEO / FAQ'],
        objectives: ['Lead Generation', 'Awareness', 'Consideration', 'Conversion'],
        audiences: ['ฝ่ายจัดซื้อองค์กร', 'ฝ่าย IT / SI', 'ฝ่ายบัญชี / กฎหมาย', 'หน่วยงานรัฐ / ห้องสมุด', 'SME / ผู้ประกอบการ'],
        api_limits: [
          { platform: 'facebook', label: 'Facebook Page', limit: 'รองรับตั้งเวลาผ่าน Graph API (10 นาที – 75 วันล่วงหน้า)' },
          { platform: 'instagram', label: 'Instagram', limit: 'ตั้งเวลาผ่าน Meta Content Publishing API (บัญชี Business เท่านั้น)' },
          { platform: 'youtube', label: 'YouTube', limit: 'รองรับตั้งเวลาผ่าน YouTube Data API v3 (ตั้ง publishAt อัตโนมัติ)' },
          { platform: 'tiktok', label: 'TikTok', limit: 'TikTok API รองรับส่งเข้า Draft/Inbox ก่อนยืนยันเผยแพร่บนแอป' },
          { platform: 'website', label: 'Website CMS', limit: 'เผยแพร่และตั้งเวลาบทความ/หน้าสินค้าพร้อมติด UTM อัตโนมัติ' },
        ],
      };
      if (method === 'POST') {
        const act = body.action || 'create';
        if (act === 'delete') {
          const delId = Number(body.id);
          if (delId < 0) {
            DB.hiddenPostIds = DB.hiddenPostIds || [];
            if (!DB.hiddenPostIds.includes(-delId)) DB.hiddenPostIds.push(-delId);
          } else {
            DB.calendar = DB.calendar.filter(x => x.id !== delId);
          }
        }
        else if (act === 'delete_day') DB.calendar = DB.calendar.filter(x => String(x.plan_date || '').slice(0, 10) !== String(body.plan_date || '').slice(0, 10));
        else if (act === 'approve') {
          const it = DB.calendar.find(x => x.id === Number(body.id));
          if (it) { it.status = 'approved'; it.approved_by = curUser().name; it.approved_at = nowStr(); (it.history = it.history || []).unshift({ at: nowStr(), by: curUser().name, action: 'อนุมัติคอนเทนต์ (Approved)' }); }
        } else if (act === 'fail') {
          const it = DB.calendar.find(x => x.id === Number(body.id));
          if (it) { it.status = 'failed'; it.fail_reason = body.fail_reason || 'เกินข้อจำกัด API'; (it.history = it.history || []).unshift({ at: nowStr(), by: curUser().name, action: 'เผยแพร่ล้มเหลว: ' + it.fail_reason }); }
        } else if (act === 'retry') {
          const it = DB.calendar.find(x => x.id === Number(body.id));
          if (it) { it.status = 'approved'; it.fail_reason = ''; (it.history = it.history || []).unshift({ at: nowStr(), by: curUser().name, action: 'กู้คืนคิวพร้อมตั้งเวลาใหม่' }); }
        } else if (act === 'status') {
          const it = DB.calendar.find(x => x.id === Number(body.id));
          if (it) {
            if (['scheduled', 'published'].includes(body.status) && !['approved', 'scheduled', 'published'].includes(it.status)) {
              return jsonResp({ ok: false, error: 'ต้องผ่านการอนุมัติ (Approved) จากทีมก่อนตั้งเวลาหรือเผยแพร่จริง' }, 400);
            }
            it.status = body.status;
            (it.history = it.history || []).unshift({ at: nowStr(), by: curUser().name, action: 'เปลี่ยนสถานะเป็น ' + body.status });
          }
        } else if (act === 'update') {
          const it = DB.calendar.find(x => x.id === Number(body.id));
          if (it) { Object.assign(it, body); (it.history = it.history || []).unshift({ at: nowStr(), by: curUser().name, action: 'แก้ไขรายละเอียด/แท็ก 6 มิติ' }); }
        } else if (act === 'move') {
          const it = DB.calendar.find(x => x.id === Number(body.id));
          if (it) { it.plan_date = body.plan_date; if (body.plan_time) it.plan_time = body.plan_time; if (body.title) it.title = body.title; }
        } else {
          const code = body.tracking_code || ('pm-' + (++DB.nextId));
          DB.calendar.unshift({ id: ++DB.nextId, plan_date: body.plan_date || addD(1), plan_time: body.plan_time || '10:30', platform: body.platform || 'facebook', title: body.title || 'คอนเทนต์ใหม่', brand: body.brand || '', product: body.product || '', content_pillar: body.content_pillar || body.pillar || '', pillar: body.pillar || body.content_pillar || '', objective: body.objective || '', target_audience: body.target_audience || body.audience || '', audience: body.audience || body.target_audience || '', campaign: body.campaign || 'แคมเปญ', assignee: body.assignee || curUser().name, due_date: body.due_date || body.plan_date || addD(1), tracking_code: code, target_url: body.target_url || '../', status: body.status || 'draft', notes: body.notes || '', history: [{ at: nowStr(), by: curUser().name, action: 'สร้างแผนคอนเทนต์ใหม่' }] });
          saveDB(); return jsonResp({ ok: true, tracking_url: '/go/' + code });
        }
        saveDB(); return jsonResp({ ok: true });
      }
      // Merge DB.calendar + all DB.posts (mirroring app.py _calendar_with_posts) so every published/scheduled post appears on the calendar
      const normKey = t => String(t || '').toLowerCase().replace(/[^a-z0-9\u0E00-\u0E7F]+/g, '');
      const dayDiff = (a, b) => {
        const ta = Date.parse(String(a || '').slice(0, 10)), tb = Date.parse(String(b || '').slice(0, 10));
        return (isNaN(ta) || isNaN(tb)) ? 99 : Math.abs(Math.round((ta - tb) / 86400000));
      };
      const hiddenSet = new Set(DB.hiddenPostIds || []);
      const nowCmp = nowStr();
      const calOut = (DB.calendar || []).map(x => ({ ...x }));
      const byPlat = {};
      calOut.forEach(it => {
        const pl = String(it.platform || '').toLowerCase();
        (byPlat[pl] = byPlat[pl] || []).push(it);
      });
      (DB.posts || []).forEach(p => {
        const pid = Number(p.id || 0);
        if (pid > 0 && hiddenSet.has(pid)) return;
        const plat = String(p.platform || '').toLowerCase();
        const pa = String(p.published_at || '').trim();
        if (!plat || pa.length < 10) return;
        const rawTitle = String(p.title || '').trim();
        const key = normKey(rawTitle);
        let hit = null;
        if (key) {
          for (const it of (byPlat[plat] || [])) {
            const k2 = normKey(it.title);
            if (k2 && dayDiff(pa, it.plan_date) <= 1 && (k2 === key || (Math.min(k2.length, key.length) >= 8 && k2.slice(0, 16) === key.slice(0, 16)))) {
              hit = it; break;
            }
          }
        }
        if (hit) return;
        const past = pa.slice(0, 16).replace('T', ' ') <= nowCmp;
        calOut.push({
          id: -pid, workspace_id: DB.workspace_id, plan_date: pa.slice(0, 10),
          plan_time: (pa.length >= 16 ? pa.slice(11, 16) : '') || '00:00',
          platform: plat, title: rawTitle || '(ไม่มีชื่อโพสต์)',
          brand: p.brand || '', product: p.product || '', content_pillar: p.content_pillar || p.pillar || '',
          objective: p.objective || '', target_audience: p.target_audience || p.audience || '', campaign: p.campaign || '',
          tracking_code: p.tracking_code || '', target_url: p.source_url || '',
          status: past ? 'published' : 'scheduled', notes: '', virtual: true,
          source_url: p.source_url || '', views: Number(p.views || 0),
        });
      });
      calOut.sort((a, b) => String(a.plan_date || '').localeCompare(String(b.plan_date || '')) || String(a.plan_time || '').localeCompare(String(b.plan_time || '')));
      return jsonResp({ ok: true, items: calOut, meta: calMeta });
    }
    if (path === '/api/evergreen') {
      return jsonResp({ ok: true, posts: DB.posts.map(p => ({ ...p, age_days: 38, repost_tip: 'รีโพสต์ซ้ำได้เลย (>30 วัน)' })) });
    }
    if (path === '/api/ideas') {
      if (method === 'POST') {
        if (body.action === 'delete') DB.ideas = DB.ideas.filter(x => x.id !== Number(body.id));
        else if (body.action === 'to_calendar') {
          const it = DB.ideas.find(x => x.id === Number(body.id));
          if (it) { it.status = 'planned'; const pdate = addD(2), code = 'id-' + (++DB.nextId); DB.calendar.push({ id: ++DB.nextId, plan_date: pdate, plan_time: '10:30', platform: it.platform, title: it.title, campaign: it.tags || 'Idea Pad', tracking_code: code, target_url: '../', status: 'planned', notes: it.notes }); saveDB(); return jsonResp({ ok: true, plan_date: pdate, tracking_url: '/go/' + code }); }
        } else { DB.ideas.unshift({ id: ++DB.nextId, title: body.title || '', platform: body.platform || 'facebook', tags: body.tags || '', notes: body.notes || '', status: 'idea' }); }
        saveDB(); return jsonResp({ ok: true });
      }
      return jsonResp({ ok: true, ideas: DB.ideas });
    }
    if (path === '/api/search') {
      const q = (u.searchParams.get('q') || '').toLowerCase();
      return jsonResp({
        ok: true, query: q,
        leads: DB.leads.filter(l => `${l.customer_name} ${l.message}`.toLowerCase().includes(q)).slice(0, 6),
        posts: DB.posts.filter(p => `${p.title} ${p.tracking_code}`.toLowerCase().includes(q)).slice(0, 6),
        keywords: DB.keywords.filter(k => k.keyword.toLowerCase().includes(q)).slice(0, 6),
        campaigns: DB.campaigns.filter(c => c.campaign_name.toLowerCase().includes(q)).slice(0, 6),
      });
    }
    if (path === '/api/workspace') {
      if (method === 'POST') {
        if (body.action === 'create_workspace') {
          const id = ++DB.nextId; DB.workspaces.push({ id, slug: 'ws-' + id, name: body.name || 'บริษัทใหม่', website_url: body.website_url || '', demo_mode: 1, gsheet_sync_freq: 'manual' }); saveDB(); return jsonResp({ ok: true, workspace_id: id });
        }
        Object.assign(curWs(), body); saveDB(); return jsonResp({ ok: true });
      }
      const ds = (window.PM_REAL && DB.workspace_id === 1 && window.PM_REAL.data_status) ? window.PM_REAL.data_status : (() => {
        const isoNow = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const minD = DB.daily && DB.daily.length ? DB.daily[0].date : fmtD(new Date(today - 365 * 86400000));
        const maxD = DB.daily && DB.daily.length ? DB.daily[DB.daily.length - 1].date : fmtD(today);
        const mkCh = (label, mode, status, err = '') => ({
          label, mode, connected: true,
          last_ok: isoNow, last_at: isoNow, last_status: status, last_error: err,
          date_min: minD, date_max: maxD,
        });
        return {
          overall_min: minD, overall_max: maxD, overall_last_ok: isoNow,
          channels: {
            youtube: mkCh('YouTube', 'API', 'ok'),
            tiktok: mkCh('TikTok', 'เบราว์เซอร์', 'ok'),
            facebook: mkCh('Facebook', 'เบราว์เซอร์', 'ok'),
            instagram: mkCh('Instagram', 'API + เบราว์เซอร์', 'ok'),
            ga4: mkCh('Google GA4', 'Google API', 'ok'),
            gsc: mkCh('Search Console', 'Google API', 'ok'),
          },
        };
      })();
      return jsonResp({ ok: true, workspace: { ...curWs(), data_status: ds, sync_freq: curWs().sync_freq || { youtube: '1h', tiktok: '3h', facebook: '3h', instagram: '3h', line: '3h' }, api_config_status: { google_service_account_json: { configured: false, preview: '' }, fb_page_token: { configured: false, preview: '' }, yt_api_key: { configured: false, preview: '' }, line_channel_secret: { configured: false, preview: '' }, fb_verify_token: { configured: false, preview: '' } } }, sync_logs: DB.syncLogs, data_dir: 'Browser Interactive Demo (localStorage)' });
    }
    if (path === '/api/users') {
      if (method === 'POST') {
        if (body.action === 'create') DB.users.push({ id: ++DB.nextId, name: body.name, email: body.email, role: body.role || 'marketing', created_at: fmtD(today) });
        else if (body.action === 'update') { const usr = DB.users.find(x => x.id === Number(body.id)); if (usr && body.role) usr.role = body.role; }
        else if (body.action === 'delete') DB.users = DB.users.filter(x => x.id !== Number(body.id));
        saveDB(); return jsonResp({ ok: true });
      }
      return jsonResp({ ok: true, users: DB.users });
    }
    if (path === '/api/admin/settings') {
      if (method === 'POST') { Object.assign(DB.settings, body); saveDB(); }
      return jsonResp({ ok: true, settings: DB.settings, license: { valid: true, status: 'verified', message: 'Interactive Web Demo (เวอร์ชันสมบูรณ์ v3.2.0)' } });
    }
    if (path === '/api/admin/license/verify') return jsonResp({ ok: true, license: { valid: true, message: 'โหมด Demo ออนไลน์ — เวอร์ชันจริงรองรับตรวจสอบ Signed Key ออฟไลน์ ✓' } });
    if (path === '/api/system/health') return jsonResp({ ok: true, version: '3.2.0 (Web Demo)', data_dir: 'Browser Demo Mode', db_size_kb: 412.5, journal_mode: 'WAL', smb_mode: false, disk_free_gb: 248.4, disk_total_gb: 500, backup_count: DB.backups.length, scheduler: { running: true, ticks: 12 }, counts: { posts: DB.posts.length, leads: DB.leads.length } });
    if (path === '/api/system/doctor' || path === '/api/system/doctor/fix') {
      return jsonResp({ ok: true, score: 100, passed: 7, total: 7, message: 'ซ่อมและตรวจสุขภาพระบบครบ 7/7 จุดแล้ว ✓', checks: [
        { label: 'ความสมบูรณ์ฐานข้อมูล SQLite', ok: true, detail: 'PRAGMA integrity_check: OK' },
        { label: 'ความสะอาด Session ล็อกอิน', ok: true, detail: 'ไม่มี Session ตกค้าง' },
        { label: 'บัญชีผู้บริหาร (Executive RBAC)', ok: true, detail: `${DB.workspaces.length} Workspaces · 1 บัญชี Executive` },
        { label: 'พื้นที่ว่างดิสก์ / NAS', ok: true, detail: 'ว่าง 248.4 / 500 GB' },
        { label: 'จุดสำรองฐานข้อมูล (SQLite Backup)', ok: true, detail: `มี ${DB.backups.length} ไฟล์ล่าสุด` },
        { label: 'โหมดจัดเก็บฐานข้อมูล (WAL / SMB)', ok: true, detail: 'โหมด WAL พร้อมใช้งาน' },
        { label: 'สถานะลิขสิทธิ์ขายขาด (License)', ok: true, detail: 'Interactive Demo v3.2.0 ✓' },
      ] });
    }
    if (path === '/api/system/storage' || path === '/api/system/retention' || path === '/api/system/storage/cleanup') {
      const retCfg = () => ({
        uploads_days: Number(DB.settings.retention_uploads_days ?? 60),
        exports_days: Number(DB.settings.retention_exports_days ?? 30),
        logs_days: Number(DB.settings.retention_logs_days ?? 90),
        backups_keep: Number(DB.settings.retention_backups_keep ?? 20),
      });
      if (path === '/api/system/retention' && method === 'POST') {
        for (const k of ['retention_uploads_days', 'retention_exports_days', 'retention_logs_days', 'retention_backups_keep']) {
          if (body[k] !== undefined) DB.settings[k] = String(Number(body[k]));
        }
        saveDB();
      }
      const cleaned = !!DB._demoStorageCleaned;
      const realSto = (window.PM_REAL && DB.workspace_id === 1 && window.PM_REAL.storage) ? JSON.parse(JSON.stringify(window.PM_REAL.storage)) : null;
      const ret = retCfg();
      const buildSto = () => {
        if (realSto && !cleaned) { realSto.retention = ret; return realSto; }
        const upMb = cleaned ? 42.5 : (realSto ? realSto.uploads.mb : 186.4);
        const upFiles = cleaned ? 5 : (realSto ? realSto.uploads.files : 24);
        const dbMb = realSto ? realSto.db.mb : 2.18;
        const cmMb = realSto ? realSto.chat_media.mb : 24.6;
        const bkMb = cleaned ? 18.2 : (realSto ? realSto.backups_exports.mb : 36.8);
        const tot = Math.max(0.01, +(dbMb + upMb + cmMb + bkMb).toFixed(2));
        const pct = v => +(100 * v / tot).toFixed(1);
        return {
          total_mb: tot,
          db: { mb: dbMb, kb: +(dbMb * 1024).toFixed(1), pct: pct(dbMb), journal_mode: 'WAL', freelist_kb: cleaned ? 0 : 128, counts: (realSto && realSto.db.counts) || { daily_metrics: (DB.series30 || []).length * 4, posts: (DB.posts || []).length, leads: (DB.leads || []).length, comments: (DB.comments || []).length, sync_logs: (DB.syncLogs || []).length, kb_items: (DB.kbItems || []).length, custom_kpis: (DB.customKpis || []).length, aeo_citations: (DB.aeoCitations || []).length, monthly_report_notes: Object.keys(DB.reportNotes || {}).length } },
          uploads: { mb: upMb, files: upFiles, pct: pct(upMb) },
          chat_media: realSto ? { ...realSto.chat_media, pct: pct(cmMb) } : { mb: cmMb, files: 192, dm_media_mb: 22.8, dm_media_files: 124, dm_avatars_mb: 1.8, dm_avatars_files: 68, pct: pct(cmMb) },
          backups_exports: { mb: bkMb, backups_mb: +(bkMb * 0.96).toFixed(2), backups_files: cleaned ? Math.min(ret.backups_keep, DB.backups.length) : Math.max(DB.backups.length, 24), exports_mb: +(bkMb * 0.04).toFixed(2), exports_files: cleaned ? 0 : 4, pct: pct(bkMb) },
          disk_free_gb: realSto ? realSto.disk_free_gb : 248.4,
          disk_total_gb: realSto ? realSto.disk_total_gb : 500,
          separated_storage: true,
          retention: ret,
        };
      };
      const buildScan = () => {
        if (cleaned) return { ok: true, dry_run: true, retention: ret, reclaim_mb: 0, candidates: { uploads_files: 0, uploads_mb: 0, exports_files: 0, exports_mb: 0, backups_files: 0, backups_mb: 0, sync_logs_rows: 0 }, deleted: { uploads: 0, exports: 0, backups: 0, sync_logs: 0, vacuumed: false } };
        if (window.PM_REAL && DB.workspace_id === 1 && window.PM_REAL.storage_scan) return { ...window.PM_REAL.storage_scan, retention: ret };
        const upF = ret.uploads_days > 0 ? 19 : 0, upM = ret.uploads_days > 0 ? 143.9 : 0;
        const exF = ret.exports_days > 0 ? 4 : 0, exM = ret.exports_days > 0 ? 1.5 : 0;
        const bkF = ret.backups_keep < 24 ? (24 - ret.backups_keep) : 0, bkM = +(bkF * 1.4).toFixed(2);
        const lgR = ret.logs_days > 0 ? 186 : 0;
        return { ok: true, dry_run: true, retention: ret, reclaim_mb: +(upM + exM + bkM).toFixed(2), candidates: { uploads_files: upF, uploads_mb: upM, exports_files: exF, exports_mb: exM, backups_files: bkF, backups_mb: bkM, sync_logs_rows: lgR }, deleted: { uploads: 0, exports: 0, backups: 0, sync_logs: 0, vacuumed: false } };
      };
      if (path === '/api/system/storage/cleanup' && method === 'POST') {
        const dry = body.dry_run !== false;
        const prev = buildScan();
        if (!dry) {
          DB._demoStorageCleaned = true;
          saveDB();
          const c = prev.candidates || {};
          return jsonResp({ ok: true, dry_run: false, reclaim_mb: prev.reclaim_mb, candidates: c, deleted: { uploads: c.uploads_files || 0, exports: c.exports_files || 0, backups: c.backups_files || 0, sync_logs: c.sync_logs_rows || 0, vacuumed: !!body.vacuum }, storage: buildSto(), scan: buildScan(), backups: DB.backups });
        }
        return jsonResp({ ...prev, storage: buildSto() });
      }
      return jsonResp({ ok: true, storage: buildSto(), scan: buildScan(), message: 'บันทึกนโยบายระยะเวลาเก็บข้อมูลแล้ว ✓' });
    }
    if (path === '/api/system/backups') {
      if (method === 'POST') { const bk = { filename: 'pulsemetrics_demo_' + fmtD(today).replace(/-/g, '') + '.db', size_kb: 415.2, created_at: nowStr() }; DB.backups.unshift(bk); saveDB(); return jsonResp({ ok: true, backup: bk }); }
      return jsonResp({ ok: true, backups: DB.backups });
    }
    if (path === '/api/connectors/browser/dm-send') {
      const lid = Number(body.lead_id || 0), txt = String(body.text || '').trim();
      const l = DB.leads.find(x => Number(x.id) === lid);
      if (l) {
        const hasImg = body.image && typeof body.image === 'object';
        const showTxt = (hasImg ? '[แนบรูป] ' : '') + (txt || '[รูปภาพ]');
        let msgs = [];
        try { msgs = JSON.parse(l.thread_msgs_json || '[]'); if (!Array.isArray(msgs)) msgs = []; } catch (e) { msgs = []; }
        msgs.push({ me: true, who: 'คุณ', text: showTxt, ts: Date.now() });
        l.thread_msgs_json = JSON.stringify(msgs);
        l.message = 'คุณ: ' + showTxt;
        if (l.stage === 'new') l.stage = 'talking';
        l.unread_count = 0;
        l.updated_at = nowStr(); saveDB();
      }
      return jsonResp({ ok: true, message: 'โหมด Demo ออนไลน์ — จำลองการส่งข้อความเรียบร้อย ✓ (เวอร์ชันติดตั้งจริงจะส่งออกแพลตฟอร์มจริง)' });
    }
    if (path === '/api/connectors/browser/comment-reply') {
      const cid = Number(body.comment_id || 0), txt = String(body.text || '').trim();
      const cm = DB.comments.find(x => x.id === cid);
      if (cm) { cm.replied = 1; cm.reply_text = txt; saveDB(); }
      return jsonResp({ ok: true, message: 'โหมด Demo ออนไลน์ — จำลองการตอบคอมเมนต์เรียบร้อย ✓ (เวอร์ชันติดตั้งจริงจะส่งใต้คอมเมนต์จริง)' });
    }
    if (path === '/api/publish/capabilities') {
      return jsonResp({
        ok: true,
        capabilities: {
          facebook: 'meta_api',
          instagram: 'meta_api',
          youtube: 'youtube_api',
          tiktok: 'tiktok_api',
          line: 'line_api',
          facebook_api: true,
          instagram_api: true,
          tiktok_api: true,
          line_api: true,
          fb_page_id: curWs().fb_page_id || '10293847561029',
          fb_page_name: curWs().fb_page_name || 'N2NSP Official Page',
          ig_account_id: '17841403006597638',
        },
      });
    }
    if (path === '/api/publish/meta-post' && method === 'POST') {
      const isSched = body.mode === 'schedule' && !!body.plan_date;
      const pdate = (body.plan_date || fmtD(today)).slice(0, 10);
      const ptime = (body.plan_time || '19:00').slice(0, 5);
      DB.calendar.unshift({
        id: ++DB.nextId, plan_date: pdate, plan_time: ptime, platform: 'facebook',
        title: String(body.title || body.message || 'Facebook Post').slice(0, 150),
        campaign: '', tracking_code: 'fb-' + DB.nextId, target_url: body.link || '../',
        status: isSched ? 'scheduled' : 'published', notes: 'เผยแพร่ผ่าน Meta Graph API (Demo)',
      });
      saveDB();
      return jsonResp({
        ok: true, via: 'meta_api', post_id: 'demo_meta_' + DB.nextId,
        url: 'https://www.facebook.com/', scheduled: isSched,
        message: isSched ? `ตั้งเวลาโพสต์ Facebook ผ่าน Meta API (${pdate} ${ptime}) เรียบร้อย ✓ (โหมด Demo)` : 'โพสต์ขึ้น Facebook Page ผ่าน Meta API เรียบร้อย ✓ (โหมด Demo)',
      });
    }
    if (path === '/api/connectors/status') return jsonResp({ ok: true, status: { google: true, google_oauth: true, ga4: true, gsc: true } });
    if (path === '/api/connectors/browser/status') {
      return jsonResp({ ok: true, playwright_ready: true, platforms: { tiktok: { logged_in: true }, facebook: { logged_in: true }, instagram: { logged_in: true }, line: { logged_in: true } } });
    }
    if (path === '/api/connectors/gsheets/create') {
      return jsonResp({ ok: true, message: 'โหมด Demo ออนไลน์ — ในเวอร์ชันติดตั้งจริงจะสร้าง Google Sheet ใหม่และซิงก์ครบ 6 แท็บให้อัตโนมัติ ✓' });
    }
    if (path === '/api/connectors/browser/dm' || path === '/api/connectors/browser/dm-history' || path === '/api/connectors/browser/comments' || path === '/api/connectors/browser/sync' || path === '/api/connectors/browser/login') {
      return jsonResp({ ok: true, found: 0, added: 0, message: 'โหมด Demo ออนไลน์ — ในเวอร์ชันติดตั้งบน Windows จะดึงแชทและคอมเมนต์จริงจากเบราว์เซอร์ได้ทันที ✓' });
    }
    if (path === '/api/alerts/test' || path === '/api/alerts/digest') {
      return jsonResp({ ok: true, sent_count: 1, configured_count: 1, message: 'โหมด Demo ออนไลน์ — ในเวอร์ชันติดตั้งจริงจะเด้งแจ้งเตือนมุมจอคอม Windows/Mac ทันที ✓' });
    }
    if (path === '/api/connectors/test' || path === '/api/connectors/sync') {
      return jsonResp({ ok: true, synced_ok: 4, skipped: 0, message: 'โหมด Demo ออนไลน์ — ในเวอร์ชันติดตั้งบน Windows/NAS จะเชื่อมต่อ API จริงและแจ้งเตือนได้ทันที ✓' });
    }
    if (path === '/api/export/gsheets') return jsonResp({ ok: true, mode: 'demo', message: 'ในเวอร์ชันติดตั้งจริงจะซิงก์ครบ 6 แท็บขึ้น Google Sheets อัตโนมัติ (ลองกดดูรายงาน PDF หรือการ์ดสรุป PNG ได้เลยครับ ✓)' });
    return jsonResp({ ok: true });
  };

  // Intercept /report, /quote/{id}, /api/export/excel, /api/leads/export.csv so they work with ZERO 404s on GitHub Pages!
  function openPrintableHtml(htmlStr) {
    const w = window.open('', '_blank');
    if (w) { w.document.open(); w.document.write(htmlStr); w.document.close(); }
  }
  function downloadCsvLeads() {
    const hdr = ['ID', 'ชื่อลูกค้า', 'ติดต่อ', 'ช่องทาง', 'สถานะ', 'มูลค่า (บาท)', 'ผู้ดูแล', 'ข้อความ'];
    const lines = [hdr.join(','), ...DB.leads.map(l => [l.id, `"${(l.customer_name || '').replace(/"/g, '""')}"`, `"${(l.contact || '').replace(/"/g, '""')}"`, l.channel, l.stage, l.deal_value, `"${(l.assignee || '').replace(/"/g, '""')}"`, `"${(l.message || '').replace(/"/g, '""')}"`].join(','))];
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'PulseMetrics_Demo_Leads.csv'; a.click();
  }
  function renderDemoReport(hrefStr = '/report?view=executive') {
    const u = new URL(hrefStr, location.origin);
    let view = u.searchParams.get('view') === 'detailed' ? 'detailed' : 'executive';
    const mo = u.searchParams.get('month') || fmtD(today).slice(0, 7);
    const realRep = (window.PM_REAL && DB.workspace_id === 1 && window.PM_REAL.monthly_report) ? window.PM_REAL.monthly_report : null;
    const ov = withRealData(calcDashboard(new URLSearchParams('preset=month&compare=mom')), new URLSearchParams('preset=month'));
    const c = ov.current || {}, b = DB.settings || {};
    const savedN = (DB.reportNotes || {})[mo] || (realRep && realRep.sections && realRep.sections['9_next_month_action_plan']) || {};
    const fmtN = n => Number(n || 0).toLocaleString('en-US');
    const escH = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
    const cp = ov.content_performance || {};
    const fmts = cp.formats || [];
    const s9Plan = (savedN.action_plan && savedN.action_plan.length) ? savedN.action_plan : [
      { task: 'ผลิตคลิป Demo เทียบสแกนเนอร์ + OCR ไทย 4 ชิ้น พร้อมลิงก์ UTM', brand_channel: 'Avision / ABBYY · FB+YT', owner: 'ทีม MarCom', deadline: 'สัปดาห์ที่ 1–2', kpi: 'Qualified Lead ≥ 25 ราย' },
      { task: 'ปรับหน้าสินค้าใส่ตารางสเปก + Schema FAQPage รองรับ AEO', brand_channel: '6 แบรนด์ N2NSP · Website', owner: 'MarCom + IT', deadline: 'ภายในวันที่ 15', kpi: 'Impressions +25% · 7 Events ✓' },
    ];
    const buildHtml = (vMode) => {
      const isDet = vMode === 'detailed';
      const reachTot = Number(c.fb_views || 0) + Number(c.yt_views || 0) + Number(c.ig_views || 0) + Number(c.tt_views || 0);
      return `<div id="pm-demo-rep-ov" style="position:fixed;inset:0;z-index:9999;background:#e5e7eb;overflow:auto;color:#1f2937;font-family:'Noto Sans Thai','Segoe UI',sans-serif">
        <div class="no-p" style="position:sticky;top:0;z-index:20;background:#1f2937;color:#fff;padding:10px 18px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <button type="button" id="pm-rep-close" style="background:#374151;color:#fff;border:1px solid #4b5563;padding:6px 12px;border-radius:8px;font-weight:700;cursor:pointer">← กลับแดชบอร์ด</button>
            <b style="color:#fdba74">${escH(b.brand_name || 'PulseMetrics')}</b>
            <button type="button" data-repv="executive" style="background:${!isDet ? '#F19026' : '#374151'};color:#fff;border:0;padding:6px 12px;border-radius:8px;font-weight:700;cursor:pointer">👔 Executive Report (ผู้บริหาร)</button>
            <button type="button" data-repv="detailed" style="background:${isDet ? '#F19026' : '#374151'};color:#fff;border:0;padding:6px 12px;border-radius:8px;font-weight:700;cursor:pointer">🛠 Detailed Report (ทีม MarCom)</button>
          </div>
          <button type="button" onclick="window.print()" style="background:#fff;color:#111827;border:0;padding:6px 14px;border-radius:8px;font-weight:800;cursor:pointer">🖨️ พิมพ์ / บันทึก PDF (A4)</button>
        </div>
        <div style="max-width:1020px;margin:20px auto 36px;background:#fff;border-radius:16px;box-shadow:0 14px 40px rgba(15,23,42,.12);overflow:hidden">
          <div style="background:linear-gradient(135deg,#F19026 0%,#d97706 100%);color:#fff;padding:22px 28px;display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap">
            <div>
              <div style="font-size:11px;font-weight:800;letter-spacing:.08em;opacity:.9">N2NSP MARCOM INTELLIGENCE · ${isDet ? 'DETAILED MARCOM REPORT' : 'EXECUTIVE SUMMARY REPORT'}</div>
              <h1 style="margin:4px 0;font-size:22px;color:#fff">รายงานผลการตลาดรายเดือนเพื่อการตัดสินใจ (${escH(mo)})</h1>
              <div style="font-size:12.5px;opacity:.95">${escH(ov.workspace ? ov.workspace.name : 'PulseMetrics')} · ออกแบบด้วย Corporate Identity (CI) สีส้ม #F19026 · ขาว · เทา</div>
            </div>
            <div style="text-align:right;font-size:12px">
              <div><b>มุมมอง:</b> ${isDet ? 'Detailed Report (ทีม MarCom)' : 'Executive Report (ผู้บริหาร)'}</div>
              <div><b>ช่วงข้อมูล:</b> ${escH(ov.range.start)} ถึง ${escH(ov.range.end)}</div>
            </div>
          </div>
          <div style="padding:20px 28px;display:grid;gap:18px">
            <section><h2 style="margin:0 0 10px;font-size:15px;color:#111827;border-left:4px solid #F19026;padding-left:10px">1. Executive Summary — ภาพรวมผลการดำเนินงาน</h2>
              <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px">
                <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px"><small style="color:#6b7280">ยอดการมองเห็นรวม</small><div style="font-size:20px;font-weight:800">${fmtN(reachTot)}</div></div>
                <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px"><small style="color:#6b7280">ผู้เข้าชมเว็บไซต์ (GA4)</small><div style="font-size:20px;font-weight:800">${fmtN(c.visitors)} คน</div></div>
                <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px"><small style="color:#6b7280">ลูกค้าสอบถามรวม (Leads)</small><div style="font-size:20px;font-weight:800">${fmtN(c.total_leads)} ราย</div></div>
                <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:10px 12px"><small style="color:#9a3412">ปิดการขายจริง (CRM Won)</small><div style="font-size:20px;font-weight:800;color:#c2410c">฿${fmtN(c.won_revenue)}</div></div>
              </div>
            </section>
            <section><h2 style="margin:0 0 8px;font-size:15px;color:#111827;border-left:4px solid #F19026;padding-left:10px">2. KPI Achievement &amp; 3. Channel Performance (5 ช่องทาง B2B)</h2>
              <div style="font-size:12.5px;color:#374151;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:10px 12px">
                <b>ลำดับช่องทาง B2B (Scanner · OCR · Document AI):</b> 1) Facebook Page (Focus) · 2) Website/SEO/AEO (Focus) · 3) YouTube (Develop) · 4) Instagram (Maintain) · 5) TikTok (Experiment)
              </div>
            </section>
            <section><h2 style="margin:0 0 8px;font-size:15px;color:#111827;border-left:4px solid #F19026;padding-left:10px">4. Website, SEO, AEO &amp; 5. Content Performance (6 รูปแบบ)</h2>
              <table style="width:100%;border-collapse:collapse;font-size:12px">
                <thead><tr style="background:#374151;color:#fff"><th style="padding:7px 9px;text-align:left">รูปแบบคอนเทนต์</th><th style="padding:7px 9px;text-align:right">จำนวนโพสต์</th><th style="padding:7px 9px;text-align:right">วิว / Reach</th><th style="padding:7px 9px;text-align:right">ยอดวิวปกติ</th><th style="padding:7px 9px;text-align:right">ER %</th></tr></thead>
                <tbody>${fmts.map(f => `<tr style="border-bottom:1px solid #e5e7eb"><td style="padding:6px 9px"><b>${escH(f.label)}</b></td><td style="padding:6px 9px;text-align:right">${fmtN(f.posts)}</td><td style="padding:6px 9px;text-align:right">${fmtN(f.views || f.reach)}</td><td style="padding:6px 9px;text-align:right">${fmtN(f.normal_views)}</td><td style="padding:6px 9px;text-align:right"><b>${f.er_reach_pct}%</b></td></tr>`).join('')}</tbody>
              </table>
            </section>
            <section><h2 style="margin:0 0 8px;font-size:15px;color:#111827;border-left:4px solid #F19026;padding-left:10px">6. Audience · 7. AI Insights &amp; AEO · 8. Forecast &amp; Risks (Claude Sonnet 5.5)</h2>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:12px">
                <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px"><b>💡 AI Insight + AEO:</b> โฟกัสคอนเทนต์เทียบสเปก 6 แบรนด์ N2NSP (Avision, CZUR, ABBYY, Microtek, Contex, SOL 3D) พร้อม Schema FAQPage ให้ AI Search อ้างอิงตรง</div>
                <div style="background:#fffbeb;border:1px dashed #f59e0b;border-radius:10px;padding:10px 12px"><b>📈 Forecast Guard:</b> คาดการณ์แนวโน้ม 30 วันจากข้อมูลจริง และล็อกแสดง <b>N/A</b> ทันทีในมิติที่มีข้อมูลย้อนหลังน้อยกว่าเกณฑ์ขั้นต่ำ</div>
              </div>
            </section>
            <section><h2 style="margin:0 0 8px;font-size:15px;color:#111827;border-left:4px solid #F19026;padding-left:10px">9. Next Month Action Plan — Review &amp; Next Steps</h2>
              <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-bottom:10px;font-size:12px">
                <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:9px;padding:9px 11px"><b style="color:#c2410c">เหตุผล KPI ไม่บรรลุ</b><div style="margin-top:4px;white-space:pre-wrap">${escH(savedN.missed_kpi_reasons || 'อัปเดตเหตุผลและผลลัพธ์ได้ในหน้า รายงาน & ส่งออก')}</div></div>
                <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:9px;padding:9px 11px"><b style="color:#c2410c">ข้อเสนอที่ต้องตัดสินใจ</b><div style="margin-top:4px;white-space:pre-wrap">${escH(savedN.decisions_needed || '1) อนุมัติทดสอบ Claude Sonnet 5.5\n2) จัดสรรคอนเทนต์หลัก 60% ให้ช่อง Focus')}</div></div>
                <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:9px;padding:9px 11px"><b style="color:#c2410c">ทรัพยากรจากฝ่ายอื่น</b><div style="margin-top:4px;white-space:pre-wrap">${escH(savedN.cross_team_requests || '• IT/Web: ติดโค้ด Tracking 7 จุด\n• Sales: อัปเดตสถานะ CRM & คลัง FAQ')}</div></div>
              </div>
              <table style="width:100%;border-collapse:collapse;font-size:12px">
                <thead><tr style="background:#374151;color:#fff"><th style="padding:7px 9px;text-align:left">แผนงานเดือนถัดไป</th><th style="padding:7px 9px;text-align:left">แบรนด์ / ช่องทาง</th><th style="padding:7px 9px;text-align:left">ผู้รับผิดชอบ</th><th style="padding:7px 9px;text-align:left">กำหนดเวลา</th><th style="padding:7px 9px;text-align:left">KPI เป้าหมาย</th></tr></thead>
                <tbody>${s9Plan.map(a => `<tr style="border-bottom:1px solid #e5e7eb"><td style="padding:6px 9px"><b>${escH(a.task)}</b></td><td style="padding:6px 9px">${escH(a.brand_channel)}</td><td style="padding:6px 9px">${escH(a.owner)}</td><td style="padding:6px 9px">${escH(a.deadline)}</td><td style="padding:6px 9px">${escH(a.kpi)}</td></tr>`).join('')}</tbody>
              </table>
            </section>
          </div>
          <div style="border-top:1px solid #e5e7eb;padding:11px 28px;background:#f9fafb;display:flex;justify-content:space-between;font-size:11.5px;color:#6b7280">
            <span>${escH(b.brand_name || 'PulseMetrics')} · N2NSP MarCom Intelligence Monthly Report (${escH(mo)})</span>
            <span>CI #F19026 · White · Gray · พร้อมพิมพ์ PDF A4</span>
          </div>
        </div>
      </div>`;
    };
    const mount = (vMode) => {
      const old = document.getElementById('pm-demo-rep-ov');
      if (old) old.remove();
      document.body.insertAdjacentHTML('beforeend', buildHtml(vMode));
      const ovEl = document.getElementById('pm-demo-rep-ov');
      if (!ovEl) return;
      ovEl.querySelector('#pm-rep-close').onclick = () => ovEl.remove();
      ovEl.querySelectorAll('[data-repv]').forEach(btn => btn.onclick = () => mount(btn.dataset.repv));
    };
    mount(view);
  }
  function renderDemoQuote(lid) {
    const l = DB.leads.find(x => x.id === Number(lid)) || DB.leads[0];
    const amt = Number(l.deal_value || 65000), vat = amt * 0.07, grand = amt + vat, b = DB.settings;
    openPrintableHtml(`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>ใบเสนอราคา QT-${l.id}</title><style>body{font-family:"Noto Sans Thai","Segoe UI",sans-serif;background:#e2e8f0;margin:0;padding:20px;color:#0f172a}.s{max-width:800px;margin:0 auto;background:#fff;padding:32px 36px;border-radius:16px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{padding:10px;border-bottom:1px solid #cbd5e1;text-align:left}th{background:#0f172a;color:#fff}.r{text-align:right}.btn{background:#2563eb;color:#fff;border:0;padding:9px 16px;border-radius:9px;font-weight:700;cursor:pointer}@media print{body{background:#fff;padding:0}.no-p{display:none}}</style></head><body><div class="s"><div style="display:flex;justify-content:space-between;border-bottom:2px solid #0f172a;padding-bottom:14px"><div><b style="font-size:20px">${b.license_holder}</b><div style="color:#475569;font-size:13px">${b.company_address} · เลขผู้เสียภาษี ${b.company_tax_id}</div></div><div style="text-align:right"><h1 style="margin:0;color:#2563eb">ใบเสนอราคา</h1><div>เลขที่ QT-2026-${l.id} · วันที่ ${fmtD(today)}</div><button class="btn no-p" style="margin-top:8px" onclick="window.print()">🖨️ พิมพ์ / บันทึก PDF</button></div></div><p><b>เสนอให้แก่:</b> ${l.customer_name} (${l.contact})</p><table><tr><th>รายการ</th><th class="r">จำนวน</th><th class="r">ราคา (บาท)</th></tr><tr><td contenteditable="true"><b>ชุดระบบ ${b.brand_name} (ลิขสิทธิ์ขายขาด One-Time License)</b><div style="font-size:12.5px;color:#475569">${l.message}</div></td><td class="r">1 ชุด</td><td class="r">฿${amt.toLocaleString()}</td></tr></table><div style="width:280px;margin-left:auto"><div style="display:flex;justify-content:space-between;padding:5px 0"><span>รวมเป็นเงิน</span><b>฿${amt.toLocaleString()}</b></div><div style="display:flex;justify-content:space-between;padding:5px 0"><span>VAT 7%</span><b>฿${vat.toLocaleString()}</b></div><div style="display:flex;justify-content:space-between;padding:8px 0;border-top:2px solid #0f172a;font-size:17px;font-weight:800;color:#2563eb"><span>ยอดสุทธิ</span><span>฿${grand.toLocaleString()}</span></div></div></div></body></html>`);
  }

  const origOpen = window.open.bind(window);
  window.open = function (url, target, feats) {
    const s = String(url || '');
    if (s.startsWith('/report')) { renderDemoReport(s); return null; }
    if (s.startsWith('/api/export/excel')) { downloadCsvLeads(); return null; }
    const mq = s.match(/^\/quote\/(\d+)/);
    if (mq) { renderDemoQuote(mq[1]); return null; }
    return origOpen(url, target, feats);
  };

  document.addEventListener('click', (ev) => {
    const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return;
    const h = a.getAttribute('href') || '';
    if (h.startsWith('/quote/')) { ev.preventDefault(); renderDemoQuote(h.split('/')[2]); }
    else if (h.startsWith('/report')) { ev.preventDefault(); renderDemoReport(h); }
    else if (h.startsWith('/api/export/excel') || h === '/api/leads/export.csv') { ev.preventDefault(); downloadCsvLeads(); }
    else if (h.startsWith('/go/')) { ev.preventDefault(); if (window.PM && window.PM.toast) window.PM.toast('ลิงก์ติดตาม ' + h + ' (เวอร์ชันติดตั้งจริงจะ Redirect พร้อมเก็บ UTM เข้าโพสต์นี้อัตโนมัติ)', 'ok'); }
    else if (h === '/site') { ev.preventDefault(); location.href = '../'; }
  });
})();
