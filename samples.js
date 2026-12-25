/* ==========================================================================
   ViewHTML — Built-in Interactive Demo HTML Templates
   ========================================================================== */

window.VIEWHTML_SAMPLES = {
  dashboard: {
    name: 'sales-dashboard.html',
    html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>لوحة مبيعات الربع الرابع</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, sans-serif;
      background: #0F172A;
      color: #F8FAFC;
      padding: 24px;
      min-height: 100vh;
    }
    .wrap { max-width: 980px; margin: 0 auto; }
    header {
      display: flex; justify-content: space-between; align-items: center;
      flex-wrap: wrap; gap: 12px; margin-bottom: 24px;
    }
    h1 { font-size: 1.55rem; font-weight: 800; }
    .sub { color: #94A3B8; font-size: 0.9rem; margin-top: 4px; }
    .filters { display: flex; gap: 8px; }
    .chip {
      border: 1px solid #334155; background: #1E293B; color: #CBD5E1;
      padding: 7px 14px; border-radius: 999px; cursor: pointer; font-weight: 600; font-size: 0.85rem;
      transition: all 0.18s ease;
    }
    .chip.active { background: #6366F1; border-color: #6366F1; color: #fff; }
    .kpis {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 14px; margin-bottom: 22px;
    }
    .card {
      background: #1E293B; border: 1px solid #334155; border-radius: 16px; padding: 18px;
    }
    .kpi-label { font-size: 0.82rem; color: #94A3B8; margin-bottom: 8px; }
    .kpi-value { font-size: 1.65rem; font-weight: 800; letter-spacing: -0.02em; }
    .kpi-delta { display: inline-block; margin-top: 8px; font-size: 0.78rem; padding: 3px 9px; border-radius: 999px; background: rgba(16,185,129,0.16); color: #34D399; font-weight: 700; }
    .chart-box { padding: 22px; }
    .chart-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
    .bars {
      display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px;
      align-items: end; height: 220px; padding-top: 12px;
    }
    .bar-col { display: flex; flex-direction: column; align-items: center; gap: 8px; height: 100%; justify-content: flex-end; }
    .bar {
      width: 100%; max-width: 56px; border-radius: 10px 10px 4px 4px;
      background: linear-gradient(180deg, #818CF8 0%, #4F46E5 100%);
      transition: height 0.5s cubic-bezier(0.22,1,0.36,1), filter 0.2s;
      cursor: pointer; position: relative;
    }
    .bar:hover { filter: brightness(1.18); }
    .bar-val { font-size: 0.75rem; color: #CBD5E1; font-weight: 700; }
    .bar-label { font-size: 0.8rem; color: #94A3B8; }
    .note { margin-top: 18px; font-size: 0.82rem; color: #64748B; text-align: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>لوحة الأداء والمبيعات</h1>
        <p class="sub">مثال تفاعلي يثبت تشغيل JavaScript والرسوميات كاملة على الآيفون والماك</p>
      </div>
      <div class="filters" id="filters">
        <button class="chip active" data-range="month">شهري</button>
        <button class="chip" data-range="quarter">ربع سنوي</button>
        <button class="chip" data-range="year">سنوي</button>
      </div>
    </header>

    <div class="kpis">
      <div class="card"><div class="kpi-label">إجمالي الإيرادات</div><div class="kpi-value" id="kRev">184,500 ج.م</div><span class="kpi-delta" id="dRev">+18.4%</span></div>
      <div class="card"><div class="kpi-label">الطلبات المكتملة</div><div class="kpi-value" id="kOrd">1,284</div><span class="kpi-delta" id="dOrd">+11.2%</span></div>
      <div class="card"><div class="kpi-label">معدل التحويل</div><div class="kpi-value" id="kCnv">4.6%</div><span class="kpi-delta" id="dCnv">+0.9%</span></div>
      <div class="card"><div class="kpi-label">رضا العملاء</div><div class="kpi-value">4.9 / 5</div><span class="kpi-delta">ممتاز</span></div>
    </div>

    <div class="card chart-box">
      <div class="chart-head">
        <strong>نمو المبيعات</strong>
        <span class="sub" id="chartHint">اضغط على أي عمود لعرض التفاصيل</span>
      </div>
      <div class="bars" id="bars"></div>
    </div>
    <p class="note">تم فتح هذا الملف بنجاح داخل ViewHTML — جرّب تغيير الأزرار بالأعلى!</p>
  </div>

  <script>
    const DATA = {
      month: { rev: '184,500 ج.م', ord: '1,284', cnv: '4.6%', bars: [['يوليو',42],['أغسطس',58],['سبتمبر',51],['أكتوبر',76],['نوفمبر',89],['ديسمبر',100]] },
      quarter: { rev: '542,900 ج.م', ord: '3,910', cnv: '5.1%', bars: [['Q1',62],['Q2',70],['Q3',66],['Q4',98],['الأهداف',85],['المتوقع',92]] },
      year: { rev: '2,180,000 ج.م', ord: '15,420', cnv: '4.8%', bars: [['2021',34],['2022',48],['2023',61],['2024',74],['2025',88],['2026',100]] }
    };
    const barsEl = document.getElementById('bars');
    function render(key) {
      const d = DATA[key];
      document.getElementById('kRev').textContent = d.rev;
      document.getElementById('kOrd').textContent = d.ord;
      document.getElementById('kCnv').textContent = d.cnv;
      barsEl.innerHTML = d.bars.map(([label, val]) =>
        '<div class="bar-col">' +
          '<span class="bar-val">' + val + '%</span>' +
          '<div class="bar" style="height:' + (val * 1.45) + 'px" onclick="document.getElementById(\\'chartHint\\').textContent=\\'الفترة: ' + label + ' — الأداء ' + val + '%\\'"></div>' +
          '<span class="bar-label">' + label + '</span>' +
        '</div>'
      ).join('');
      console.log('Dashboard switched to:', key);
    }
    document.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        render(btn.dataset.range);
      });
    });
    render('month');
  </script>
</body>
</html>`
  },

  invitation: {
    name: 'event-invite.html',
    html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>دعوة خاصة لحفل الإطلاق</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, sans-serif;
      min-height: 100vh;
      display: flex; align-items: center; justify-content: center;
      padding: 20px;
      background: linear-gradient(135deg, #064E3B 0%, #0F172A 55%, #1E1B4B 100%);
      color: #F8FAFC;
    }
    .card {
      width: 100%; max-width: 440px; text-align: center;
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.18);
      backdrop-filter: blur(18px);
      border-radius: 28px; padding: 34px 24px;
      box-shadow: 0 30px 60px rgba(0,0,0,0.45);
    }
    .badge {
      display: inline-block; padding: 5px 14px; border-radius: 999px;
      background: rgba(16,185,129,0.2); color: #6EE7B7; font-size: 0.8rem; font-weight: 700;
      margin-bottom: 18px; border: 1px solid rgba(110,231,183,0.3);
    }
    h1 { font-size: 1.7rem; line-height: 1.3; margin-bottom: 10px; }
    p.lead { color: #CBD5E1; font-size: 0.94rem; line-height: 1.65; margin-bottom: 24px; }
    .countdown {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 26px;
    }
    .cd-box {
      background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 14px; padding: 12px 6px;
    }
    .cd-num { font-size: 1.35rem; font-weight: 800; font-variant-numeric: tabular-nums; }
    .cd-lbl { font-size: 0.72rem; color: #94A3B8; margin-top: 2px; }
    .meta {
      display: flex; flex-direction: column; gap: 8px;
      padding: 14px; border-radius: 16px; background: rgba(255,255,255,0.06);
      margin-bottom: 22px; font-size: 0.9rem; color: #E2E8F0;
    }
    button {
      width: 100%; border: none; padding: 14px; border-radius: 14px;
      background: linear-gradient(90deg, #10B981, #059669);
      color: #fff; font-size: 1rem; font-weight: 700; cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.2s ease;
    }
    button:active { transform: scale(0.97); }
    .confirmed {
      margin-top: 14px; color: #6EE7B7; font-weight: 700; font-size: 0.92rem; min-height: 22px;
    }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">دعوة خاصة • VIP</span>
    <h1>حفل إطلاق النسخة الجديدة 2027</h1>
    <p class="lead">يسعدنا تشريفكم في أمسية مليئة بالإلهام والتواصل وعرض أبرز التحديثات القادمة.</p>

    <div class="countdown">
      <div class="cd-box"><div class="cd-num" id="d">14</div><div class="cd-lbl">يوم</div></div>
      <div class="cd-box"><div class="cd-num" id="h">08</div><div class="cd-lbl">ساعة</div></div>
      <div class="cd-box"><div class="cd-num" id="m">42</div><div class="cd-lbl">دقيقة</div></div>
      <div class="cd-box"><div class="cd-num" id="s">00</div><div class="cd-lbl">ثانية</div></div>
    </div>

    <div class="meta">
      <div>📅 الخميس — الساعة 7:30 مساءً</div>
      <div>📍 قاعة المؤتمرات الرئيسية — التجمع الخامس</div>
    </div>

    <button id="rsvpBtn">تأكيد الحضور الآن</button>
    <div class="confirmed" id="msg"></div>
  </div>
  <script>
    const target = Date.now() + 14 * 86400000 + 8 * 3600000 + 42 * 60000;
    function tick() {
      const diff = Math.max(0, target - Date.now());
      document.getElementById('d').textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
      document.getElementById('h').textContent = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0');
      document.getElementById('m').textContent = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      document.getElementById('s').textContent = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
    }
    tick(); setInterval(tick, 1000);
    document.getElementById('rsvpBtn').addEventListener('click', function () {
      this.textContent = 'تم تأكيد حضورك ✓';
      this.style.background = '#334155';
      document.getElementById('msg').textContent = 'أهلاً بك! ننتظرك بكل سرور 🎉';
    });
  </script>
</body>
</html>`
  },

  resume: {
    name: 'cv-omar-hassan.html',
    html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>سيرة ذاتية — عمر حسن</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, sans-serif;
      background: #F1F5F9; color: #0F172A; padding: 28px 16px; line-height: 1.65;
    }
    .sheet {
      max-width: 780px; margin: 0 auto; background: #FFFFFF;
      border-radius: 16px; padding: 40px; box-shadow: 0 20px 50px rgba(15,23,42,0.08);
    }
    .top {
      display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px;
      padding-bottom: 22px; border-bottom: 2px solid #E2E8F0; margin-bottom: 24px;
    }
    h1 { font-size: 1.9rem; font-weight: 800; color: #0F172A; }
    .role { color: #4F46E5; font-weight: 700; font-size: 1rem; margin-top: 2px; }
    .contact { font-size: 0.88rem; color: #475569; text-align: left; direction: ltr; }
    h2 {
      font-size: 1rem; color: #4F46E5; margin: 22px 0 10px;
      border-inline-start: 3px solid #4F46E5; padding-inline-start: 10px;
    }
    .job { margin-bottom: 16px; }
    .job-head { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; font-weight: 700; }
    .job-date { color: #64748B; font-size: 0.85rem; font-weight: 600; }
    p, li { font-size: 0.92rem; color: #334155; }
    ul { padding-inline-start: 20px; margin-top: 6px; }
    .skills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    .tag {
      background: #EEF2FF; color: #3730A3; padding: 5px 12px;
      border-radius: 999px; font-size: 0.82rem; font-weight: 700;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { box-shadow: none; padding: 20px; }
    }
  </style>
</head>
<body>
  <article class="sheet">
    <div class="top">
      <div>
        <h1>عمر حسن</h1>
        <div class="role">مصمم منتجات رقمية ومطوّر واجهات أمامية</div>
      </div>
      <div class="contact">
        omar.hassan@example.com<br />
        +20 100 000 0000<br />
        Cairo, Egypt
      </div>
    </div>

    <h2>نبذة مختصرة</h2>
    <p>خبرة أكثر من 6 سنوات في تصميم وبناء تطبيقات الويب السريعة والمتجاوبة مع تركيز قوي على تجربة المستخدم على أجهزة iOS و macOS.</p>

    <h2>الخبرات العملية</h2>
    <div class="job">
      <div class="job-head">
        <span>قائد فريق الواجهات — شركة مدارات للتقنية</span>
        <span class="job-date">2023 – الآن</span>
      </div>
      <ul>
        <li>رفع سرعة تحميل التطبيق بنسبة 42% عبر تحسين الأصول والكود.</li>
        <li>بناء نظام تصميم موحد (Design System) يخدم 5 منتجات رقمية.</li>
      </ul>
    </div>
    <div class="job">
      <div class="job-head">
        <span>مطوّر Frontend — استوديو أفق الرقمي</span>
        <span class="job-date">2020 – 2023</span>
      </div>
      <ul>
        <li>تطوير أكثر من 25 موقعاً تفاعلياً متوافقاً بالكامل مع الجوال و Safari.</li>
      </ul>
    </div>

    <h2>المهارات التقنية</h2>
    <div class="skills">
      <span class="tag">HTML5 &amp; CSS3</span>
      <span class="tag">JavaScript / TypeScript</span>
      <span class="tag">React &amp; Next.js</span>
      <span class="tag">UI / UX Design</span>
      <span class="tag">Figma</span>
      <span class="tag">Web Performance</span>
    </div>
  </article>
</body>
</html>`
  }
};
