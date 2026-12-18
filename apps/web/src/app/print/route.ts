import hafezFortunes from '../../../../../config/hafez-fortunes.json' with { type: 'json' };
import hosting from '../../../../../config/hosting.json' with { type: 'json' };

export const dynamic = 'force-static';

function escapeInlineJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export async function GET() {
  const payload = {
    siteUrl: hosting.siteUrl.replace(/\/$/, ''),
    frontTemplateUrl: '/images/print/hafez-card-front.png',
    backArtworkUrl: '/images/print/hafez-card-back.png',
    fortunes: hafezFortunes.fortunes.map((f) => ({
      ghazal: f.ghazal,
      poem: f.poem,
      poem4: f.poem4,
      interpretation: f.interpretation,
      interpretationEN: f.interpretationEN,
      score: f.score,
    })),
  };

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>استودیو چاپ فال حافظ · یلدا</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Lalezar&family=Lateef:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&family=Vazirmatn:wght@300;400;500;600;700&display=swap"
    rel="stylesheet"
  />
  <style id="dynamic-page-style">
    @page {
      size: 11in 8.5in;
      margin: 0;
    }
  </style>
  <style>
    @font-face {
      font-family: 'IranNastaliqLocal';
      src: url('/fonts/IranNastaliq.ttf') format('truetype');
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'DimaShekastehLocal';
      src: url('/fonts/DimaShekasteh.ttf') format('truetype');
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'ShekastehLocal';
      src: url('/fonts/Shekasteh.ttf') format('truetype');
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      --ui-bg: #161c1a;
      --ui-panel: #1e2724;
      --ui-card: #25302c;
      --ui-border: rgba(255, 245, 224, 0.12);
      --ui-text: #f4efe4;
      --ui-muted: #aeb8b1;
      --ui-gold: #d4ae62;
      --ui-accent: #2e6648;
      --sidebar-w: 360px;
    }
    html, body {
      margin: 0;
      padding: 0;
      font-family: 'Vazirmatn', system-ui, sans-serif;
      background: var(--ui-bg);
      color: var(--ui-text);
      min-height: 100vh;
    }

    /* Studio Layout (Screen Only) */
    .studio {
      display: grid;
      grid-template-columns: var(--sidebar-w) minmax(0, 1fr);
      min-height: 100vh;
    }
    .sidebar {
      position: sticky;
      top: 0;
      height: 100vh;
      overflow-y: auto;
      background: var(--ui-panel);
      border-inline-end: 1px solid var(--ui-border);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      z-index: 10;
    }
    .sidebar-header {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--ui-border);
    }
    .sidebar-header h1 {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      color: var(--ui-gold);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .sidebar-header p {
      margin: 0;
      font-size: 12px;
      color: var(--ui-muted);
      line-height: 1.7;
    }
    .primary-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .btn {
      appearance: none;
      border: 1px solid var(--ui-border);
      background: var(--ui-card);
      color: var(--ui-text);
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 600;
      padding: 9px 12px;
      border-radius: 10px;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s, transform 0.1s;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .btn:hover { background: #2f3d38; border-color: rgba(212, 174, 98, 0.45); }
    .btn:active { transform: scale(0.98); }
    .btn-primary {
      grid-column: 1 / -1;
      background: linear-gradient(135deg, #2d6245, #214933);
      border-color: rgba(212, 174, 98, 0.4);
      color: #fff8ea;
      font-size: 13.5px;
      padding: 11px 14px;
    }
    .btn-primary:hover { background: linear-gradient(135deg, #377553, #27583d); }

    .sidebar > * {
      flex-shrink: 0;
    }
    details.ctrl-group {
      background: var(--ui-card);
      border: 1px solid var(--ui-border);
      border-radius: 12px;
      overflow: hidden;
    }
    details.ctrl-group summary {
      padding: 10px 13px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      user-select: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--ui-text);
      list-style: none;
    }
    details.ctrl-group summary::-webkit-details-marker { display: none; }
    details.ctrl-group summary::after {
      content: '▾';
      color: var(--ui-gold);
      transition: transform 0.15s;
    }
    details.ctrl-group:not([open]) summary::after { transform: rotate(90deg); }
    .ctrl-body {
      padding: 10px 13px 13px;
      border-top: 1px solid var(--ui-border);
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .field-row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .field-row-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .field label {
      font-size: 11px;
      color: var(--ui-muted);
      display: flex;
      justify-content: space-between;
    }
    .field input[type="number"],
    .field input[type="text"],
    .field select {
      width: 100%;
      background: #171e1c;
      border: 1px solid var(--ui-border);
      color: var(--ui-text);
      border-radius: 7px;
      padding: 6px 8px;
      font-family: inherit;
      font-size: 12px;
      direction: ltr;
      text-align: left;
    }
    .field select { direction: rtl; text-align: right; }
    .field input[type="color"] {
      width: 100%;
      height: 31px;
      padding: 2px;
      background: #171e1c;
      border: 1px solid var(--ui-border);
      border-radius: 7px;
      cursor: pointer;
    }
    .field input[type="range"] { width: 100%; accent-color: var(--ui-gold); }
    .check-field {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      color: var(--ui-text);
      cursor: pointer;
    }
    .check-field input { accent-color: var(--ui-gold); width: 15px; height: 15px; }

    /* Workspace Preview */
    .workspace {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 9;
      background: rgba(22, 28, 26, 0.92);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--ui-border);
      padding: 10px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .topbar-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .badge {
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(212, 174, 98, 0.14);
      border: 1px solid rgba(212, 174, 98, 0.3);
      color: var(--ui-gold);
    }
    .topbar select, .topbar input[type="range"] {
      background: var(--ui-card);
      color: var(--ui-text);
      border: 1px solid var(--ui-border);
      border-radius: 8px;
      padding: 5px 9px;
      font-family: inherit;
      font-size: 12px;
    }
    .pages-stage {
      padding: 28px 24px 60px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 28px;
      overflow-x: auto;
    }
    .page-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .page-caption {
      font-size: 12px;
      color: var(--ui-muted);
    }
    .page-frame {
      direction: ltr;
      transform-origin: top left;
      box-shadow: 0 22px 60px rgba(0, 0, 0, 0.45);
      border-radius: 4px;
      overflow: hidden;
    }
    /* Screen-only paper simulator (never printed!) */
    .pages-stage[data-paper="transparent"] .page-frame {
      background-image:
        linear-gradient(45deg, #d7d4cb 25%, transparent 25%),
        linear-gradient(-45deg, #d7d4cb 25%, transparent 25%),
        linear-gradient(45deg, transparent 75%, #d7d4cb 75%),
        linear-gradient(-45deg, transparent 75%, #d7d4cb 75%);
      background-size: 20px 20px;
      background-position: 0 0, 0 10px, 10px -10px, -10px 0;
      background-color: #ece9e0;
    }
    .pages-stage[data-paper="cream"] .page-frame { background: #f3ead6; }
    .pages-stage[data-paper="kraft"] .page-frame { background: #dfc9a6; }
    .pages-stage[data-paper="white"] .page-frame { background: #ffffff; }

    /* Actual Printable Sheet (Always Transparent!) */
    .print-page {
      position: relative;
      background: transparent;
      overflow: hidden;
      direction: ltr;
      user-select: none;
    }
    .sheet-inner {
      position: absolute;
      top: 0;
      left: 0;
      transform-origin: top left;
      background: transparent;
    }
    .template-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: fill;
      pointer-events: none;
      display: block;
    }
    .card-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    .slot-el {
      position: absolute;
      direction: rtl;
      background: transparent;
      margin: 0;
      padding: 0;
      white-space: pre-line;
      word-break: break-word;
    }
    .slot-poem {
      display: flex;
      flex-direction: column;
    }
    .slot-poem-line {
      display: block;
      width: 100%;
    }
    .slot-qr {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
    }
    .slot-qr svg {
      width: 100%;
      height: 100%;
      display: block;
      shape-rendering: crispEdges;
    }
    .back-motif {
      position: absolute;
      object-fit: contain;
      pointer-events: none;
      display: block;
    }
    .back-cut-line {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 0;
      border-left: 1px dashed rgba(155, 130, 95, 0.45);
      pointer-events: none;
    }
    .debug-guides .slot-el,
    .debug-guides .slot-qr {
      outline: 1.5px dashed rgba(210, 40, 40, 0.75);
      background: rgba(255, 220, 120, 0.12);
    }

    .mobile-only { display: none; }
    .drawer-backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.55);
      backdrop-filter: blur(2px);
      z-index: 25;
    }
    .drawer-backdrop.is-open { display: block; }
    .drawer-close {
      appearance: none;
      border: 1px solid var(--ui-border);
      background: var(--ui-card);
      color: var(--ui-text);
      width: 34px;
      height: 34px;
      border-radius: 9px;
      font-size: 16px;
      cursor: pointer;
      display: none;
      align-items: center;
      justify-content: center;
    }

    /* Mobile & Tablet Responsive Studio (Desktop & Print untouched) */
    @media (max-width: 900px) {
      .studio {
        grid-template-columns: 1fr;
      }
      .mobile-only {
        display: inline-flex;
      }
      .drawer-close {
        display: inline-flex;
      }
      .sidebar {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        width: min(360px, 90vw);
        height: 100dvh;
        z-index: 30;
        transform: translateX(105%);
        transition: transform 0.24s ease;
        box-shadow: -12px 0 40px rgba(0, 0, 0, 0.5);
      }
      .sidebar.is-open {
        transform: translateX(0);
      }
      .topbar {
        padding: 10px 12px;
        gap: 8px;
      }
      .topbar-group {
        width: 100%;
        justify-content: space-between;
        gap: 8px;
      }
      .topbar select {
        flex: 1 1 auto;
        min-width: 0;
        font-size: 13px;
        padding: 7px 8px;
      }
      .pages-stage {
        padding: 16px 12px 44px;
        gap: 20px;
      }
      .field input[type="number"],
      .field input[type="text"],
      .field select {
        font-size: 16px;
        padding: 8px 9px;
      }
    }

    /* PRINT RULES: Zero backgrounds, zero margins, zero UI, exact page breaks */
    @media print {
      html, body {
        direction: ltr !important;
        margin: 0 !important;
        padding: 0 !important;
        width: auto !important;
        height: auto !important;
        background: transparent !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .sidebar, .topbar, .page-caption, .drawer-backdrop {
        display: none !important;
      }
      .studio, .workspace, .pages-stage {
        display: block !important;
        direction: ltr !important;
        padding: 0 !important;
        margin: 0 !important;
        gap: 0 !important;
        overflow: visible !important;
        background: transparent !important;
      }
      .page-wrapper {
        display: block !important;
        direction: ltr !important;
        margin: 0 !important;
        padding: 0 !important;
        break-after: page !important;
        page-break-after: always !important;
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
      .page-wrapper:last-child {
        break-after: auto !important;
        page-break-after: auto !important;
      }
      .page-wrapper.is-hidden-print {
        display: none !important;
      }
      .page-frame {
        direction: ltr !important;
        transform: none !important;
        width: auto !important;
        height: auto !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        background: transparent !important;
        background-image: none !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
      }
      .print-page {
        direction: ltr !important;
        background: transparent !important;
        transform: none !important;
        margin: 0 !important;
        page-break-inside: avoid !important;
      }
      .debug-guides .slot-el,
      .debug-guides .slot-qr {
        outline: none !important;
        background: transparent !important;
      }
    }
  </style>
</head>
<body>
  <div class="drawer-backdrop" id="drawerBackdrop" aria-hidden="true"></div>
  <div class="studio">
    <aside class="sidebar" id="sidebar" aria-label="تنظیمات چاپ">
      <div class="sidebar-header">
        <h1>
          <span>استودیو چاپ فال حافظ</span>
          <span style="display:inline-flex;align-items:center;gap:6px">
            <span class="badge" id="statsBadge">...</span>
            <button class="drawer-close" id="closeDrawerBtn" type="button" aria-label="بستن تنظیمات">✕</button>
          </span>
        </h1>
        <p>
          پس‌زمینهٔ صفحات در چاپ کاملاً <strong>شفاف</strong> است (مناسب کاغذ رنگی). تمام مختصات روی بوم مرجع ۲۰۰۰×۱۵۰۰ پیکسل و قابل تنظیم با دقت ۱ پیکسل هستند.
        </p>
      </div>

      <div class="primary-actions">
        <button class="btn btn-primary" id="printBtn" type="button">چاپ / ذخیره PDF همه صفحات</button>
        <button class="btn" id="resetBtn" type="button">بازنشانی پیش‌فرض</button>
        <button class="btn" id="exportCfgBtn" type="button">کپی تنظیمات</button>
      </div>

      <details class="ctrl-group" open>
        <summary>ابعاد صفحه و کالیبراسیون چاپ</summary>
        <div class="ctrl-body">
          <div class="field">
            <label>اندازهٔ آمادهٔ صفحه</label>
            <select id="pagePreset">
              <option value="letter">Letter افقی (1056 × 816 px · 11×8.5 in)</option>
              <option value="a4">A4 افقی (1123 × 794 px · 297×210 mm)</option>
              <option value="native">نسبت دقیق قالب 4:3 (1200 × 900 px)</option>
              <option value="custom">سفارشی (پیکسل دلخواه)</option>
            </select>
          </div>
          <div class="field-row">
            <div class="field">
              <label>عرض صفحه (px)</label>
              <input type="number" id="pageWidth" min="300" max="4000" step="1" />
            </div>
            <div class="field">
              <label>ارتفاع صفحه (px)</label>
              <input type="number" id="pageHeight" min="300" max="4000" step="1" />
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>جابه‌جایی کل X (px)</label>
              <input type="number" id="offsetX" min="-300" max="300" step="1" />
            </div>
            <div class="field">
              <label>جابه‌جایی کل Y (px)</label>
              <input type="number" id="offsetY" min="-300" max="300" step="1" />
            </div>
          </div>
          <div class="field-row-3">
            <div class="field">
              <label>مرکز کارت ۱ (X)</label>
              <input type="number" id="col1X" min="0" max="2000" step="1" />
            </div>
            <div class="field">
              <label>مرکز کارت ۲ (X)</label>
              <input type="number" id="col2X" min="0" max="2000" step="1" />
            </div>
            <div class="field">
              <label>مرکز کارت ۳ (X)</label>
              <input type="number" id="col3X" min="0" max="2000" step="1" />
            </div>
          </div>
          <label class="check-field">
            <input type="checkbox" id="showTemplate" />
            نمایش تصویر قالب تزئینی PNG
          </label>
          <label class="check-field">
            <input type="checkbox" id="showGuides" />
            نمایش کادر راهنمای تراز (فقط در پیش‌نمایش)
          </label>
        </div>
      </details>

      <details class="ctrl-group" open>
        <summary>متن شعر (غزل)</summary>
        <div class="ctrl-body">
          <div class="field">
            <label>تعداد مصراع</label>
            <select id="poemMode">
              <option value="4">۴ مصراع (دو بیت اول — روی هر ۴ خط)</option>
              <option value="2">۲ مصراع اصلی (وسط‌چین روی خطوط ۲ و ۳)</option>
            </select>
          </div>
          <div class="field">
            <label>فونت شعر</label>
            <select id="poemFont">
              <option value="'IranNastaliqLocal', serif">ایران نستعلیق (IranNastaliq)</option>
              <option value="'DimaShekastehLocal', serif">دیما شکسته (Dima Shekasteh)</option>
              <option value="'ShekastehLocal', serif">شکسته نستعلیق (Shekasteh)</option>
              <option value="'Lateef', serif">Lateef (شاعرانه)</option>
              <option value="'Amiri', serif">Amiri (نسخ کلاسیک)</option>
              <option value="'Noto Naskh Arabic', serif">Noto Naskh (نسخ کتابی)</option>
              <option value="'Vazirmatn', sans-serif">Vazirmatn (وزیرمتن)</option>
              <option value="'Lalezar', sans-serif">Lalezar (لاله‌زار)</option>
            </select>
          </div>
          <div class="field-row-3">
            <div class="field">
              <label>موقعیت Y</label>
              <input type="number" id="poemY" min="0" max="1500" step="1" />
            </div>
            <div class="field">
              <label>انحراف X</label>
              <input type="number" id="poemX" min="-300" max="300" step="1" />
            </div>
            <div class="field">
              <label>عرض کادر</label>
              <input type="number" id="poemW" min="150" max="600" step="1" />
            </div>
          </div>
          <div class="field-row-3">
            <div class="field">
              <label>سایز فونت</label>
              <input type="number" id="poemSize" min="10" max="90" step="1" />
            </div>
            <div class="field">
              <label>فاصله خطوط</label>
              <input type="number" id="poemLH" min="20" max="140" step="1" />
            </div>
            <div class="field">
              <label>رنگ</label>
              <input type="color" id="poemColor" />
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>تراز متن</label>
              <select id="poemAlign">
                <option value="center">وسط</option>
                <option value="right">راست</option>
                <option value="left">چپ</option>
              </select>
            </div>
            <div class="field">
              <label>ضخامت</label>
              <select id="poemWeight">
                <option value="400">معمولی (400)</option>
                <option value="600">نیمه‌بولد (600)</option>
                <option value="700">بولد (700)</option>
              </select>
            </div>
          </div>
        </div>
      </details>

      <details class="ctrl-group" open>
        <summary>تعبیر فال شما</summary>
        <div class="ctrl-body">
          <div class="field">
            <label>فونت تعبیر</label>
            <select id="interpFont">
              <option value="'Vazirmatn', sans-serif">Vazirmatn (وزیرمتن)</option>
              <option value="'IranNastaliqLocal', serif">ایران نستعلیق (IranNastaliq)</option>
              <option value="'DimaShekastehLocal', serif">دیما شکسته (Dima Shekasteh)</option>
              <option value="'ShekastehLocal', serif">شکسته نستعلیق (Shekasteh)</option>
              <option value="'Noto Naskh Arabic', serif">Noto Naskh (نسخ کتابی)</option>
              <option value="'Amiri', serif">Amiri (نسخ کلاسیک)</option>
              <option value="'Lateef', serif">Lateef (شاعرانه)</option>
            </select>
          </div>
          <div class="field-row-3">
            <div class="field">
              <label>موقعیت Y</label>
              <input type="number" id="interpY" min="0" max="1500" step="1" />
            </div>
            <div class="field">
              <label>انحراف X</label>
              <input type="number" id="interpX" min="-300" max="300" step="1" />
            </div>
            <div class="field">
              <label>عرض کادر</label>
              <input type="number" id="interpW" min="150" max="600" step="1" />
            </div>
          </div>
          <div class="field-row-3">
            <div class="field">
              <label>سایز فونت</label>
              <input type="number" id="interpSize" min="10" max="60" step="1" />
            </div>
            <div class="field">
              <label>فاصله خطوط</label>
              <input type="number" id="interpLH" min="20" max="120" step="1" />
            </div>
            <div class="field">
              <label>رنگ</label>
              <input type="color" id="interpColor" />
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>تراز متن</label>
              <select id="interpAlign">
                <option value="justify">تراز دوطرفه (Justify)</option>
                <option value="center">وسط</option>
                <option value="right">راست</option>
                <option value="left">چپ</option>
              </select>
            </div>
            <div class="field">
              <label>ضخامت</label>
              <select id="interpWeight">
                <option value="400">معمولی (400)</option>
                <option value="500">متوسط (500)</option>
                <option value="600">نیمه‌بولد (600)</option>
                <option value="700">بولد (700)</option>
              </select>
            </div>
          </div>
        </div>
      </details>

      <details class="ctrl-group">
        <summary>تعبیر انگلیسی (English)</summary>
        <div class="ctrl-body">
          <label class="check-field">
            <input type="checkbox" id="enShow" />
            نمایش تعبیر انگلیسی روی کارت
          </label>
          <div class="field">
            <label>فونت انگلیسی</label>
            <select id="enFont">
              <option value="Georgia, 'Times New Roman', serif">Georgia (کلاسیک سریف)</option>
              <option value="'Vazirmatn', system-ui, sans-serif">Vazirmatn / Sans</option>
              <option value="'Amiri', Georgia, serif">Amiri Serif</option>
              <option value="system-ui, -apple-system, sans-serif">System Sans</option>
            </select>
          </div>
          <div class="field-row-3">
            <div class="field">
              <label>موقعیت Y</label>
              <input type="number" id="enY" min="0" max="1500" step="1" />
            </div>
            <div class="field">
              <label>انحراف X</label>
              <input type="number" id="enX" min="-300" max="300" step="1" />
            </div>
            <div class="field">
              <label>عرض کادر</label>
              <input type="number" id="enW" min="150" max="600" step="1" />
            </div>
          </div>
          <div class="field-row-3">
            <div class="field">
              <label>سایز فونت</label>
              <input type="number" id="enSize" min="8" max="48" step="1" />
            </div>
            <div class="field">
              <label>فاصله خطوط</label>
              <input type="number" id="enLH" min="12" max="90" step="1" />
            </div>
            <div class="field">
              <label>رنگ</label>
              <input type="color" id="enColor" />
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>تراز متن</label>
              <select id="enAlign">
                <option value="center">وسط (Center)</option>
                <option value="left">چپ (Left)</option>
                <option value="justify">دوطرفه (Justify)</option>
                <option value="right">راست (Right)</option>
              </select>
            </div>
            <div class="field">
              <label>ضخامت</label>
              <select id="enWeight">
                <option value="400">معمولی (400)</option>
                <option value="500">متوسط (500)</option>
                <option value="600">نیمه‌بولد (600)</option>
                <option value="700">بولد (700)</option>
              </select>
            </div>
          </div>
        </div>
      </details>

      <details class="ctrl-group">
        <summary>شماره غزل</summary>
        <div class="ctrl-body">
          <label class="check-field">
            <input type="checkbox" id="numShow" />
            نمایش شماره غزل
          </label>
          <div class="field-row-3">
            <div class="field">
              <label>موقعیت Y</label>
              <input type="number" id="numY" min="0" max="1500" step="1" />
            </div>
            <div class="field">
              <label>انحراف X</label>
              <input type="number" id="numX" min="-300" max="300" step="1" />
            </div>
            <div class="field">
              <label>سایز فونت</label>
              <input type="number" id="numSize" min="10" max="60" step="1" />
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>فونت</label>
              <select id="numFont">
                <option value="'Vazirmatn', sans-serif">Vazirmatn</option>
                <option value="'IranNastaliqLocal', serif">ایران نستعلیق</option>
                <option value="'DimaShekastehLocal', serif">دیما شکسته</option>
                <option value="'ShekastehLocal', serif">شکسته نستعلیق</option>
                <option value="'Lateef', serif">Lateef</option>
                <option value="'Amiri', serif">Amiri</option>
                <option value="'Lalezar', sans-serif">Lalezar</option>
              </select>
            </div>
            <div class="field">
              <label>رنگ</label>
              <input type="color" id="numColor" />
            </div>
          </div>
        </div>
      </details>

      <details class="ctrl-group">
        <summary>پشت کارت (۳ عدد یلداتون مبارک)</summary>
        <div class="ctrl-body">
          <div class="field-row-3">
            <div class="field">
              <label>اندازه طرح (px)</label>
              <input type="number" id="backSize" min="150" max="900" step="1" />
            </div>
            <div class="field">
              <label>موقعیت Y</label>
              <input type="number" id="backY" min="0" max="1500" step="1" />
            </div>
            <div class="field">
              <label>انحراف X</label>
              <input type="number" id="backX" min="-300" max="300" step="1" />
            </div>
          </div>
          <label class="check-field">
            <input type="checkbox" id="backCutLines" />
            نمایش خطوط برش عمودی روی صفحهٔ پشت
          </label>
          <div class="field-row">
            <div class="field">
              <label>متن زیر «یلداتون مبارک»</label>
              <input type="text" id="backYearText" style="direction:rtl;text-align:right" />
            </div>
            <div class="field">
              <label>فونت سال</label>
              <select id="backYearFont">
                <option value="'IranNastaliqLocal', serif">ایران نستعلیق (IranNastaliq)</option>
                <option value="'ShekastehLocal', serif">شکسته نستعلیق (Shekasteh)</option>
                <option value="'DimaShekastehLocal', serif">دیما شکسته (Dima Shekasteh)</option>
                <option value="'Lateef', serif">Lateef</option>
                <option value="'Amiri', serif">Amiri</option>
                <option value="'Vazirmatn', sans-serif">Vazirmatn</option>
              </select>
            </div>
          </div>
          <div class="field-row-3">
            <div class="field">
              <label>موقعیت Y سال</label>
              <input type="number" id="backYearY" min="0" max="1500" step="1" />
            </div>
            <div class="field">
              <label>سایز سال</label>
              <input type="number" id="backYearSize" min="12" max="120" step="1" />
            </div>
            <div class="field">
              <label>رنگ سال</label>
              <input type="color" id="backYearColor" />
            </div>
          </div>
        </div>
      </details>

      <details class="ctrl-group">
        <summary>کد QR (لینک به صفحه غزل)</summary>
        <div class="ctrl-body">
          <label class="check-field">
            <input type="checkbox" id="qrShow" />
            نمایش کد QR هر غزل
          </label>
          <div class="field-row-3">
            <div class="field">
              <label>موقعیت Y</label>
              <input type="number" id="qrY" min="0" max="1500" step="1" />
            </div>
            <div class="field">
              <label>انحراف X</label>
              <input type="number" id="qrX" min="-300" max="300" step="1" />
            </div>
            <div class="field">
              <label>اندازه (px)</label>
              <input type="number" id="qrSize" min="40" max="240" step="1" />
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>رنگ کد QR</label>
              <input type="color" id="qrColor" />
            </div>
            <div class="field">
              <label>دامنهٔ مقصد</label>
              <input type="text" id="qrBaseUrl" />
            </div>
          </div>
        </div>
      </details>
    </aside>

    <main class="workspace">
      <div class="topbar">
        <div class="topbar-group">
          <button class="btn mobile-only" id="openDrawerBtn" type="button">⚙ تنظیمات</button>
          <button class="btn btn-primary mobile-only" id="mobilePrintBtn" type="button" style="grid-column:auto;padding:8px 12px;font-size:12.5px">چاپ / PDF</button>
          <select id="paperSim" aria-label="شبیه‌سازی رنگ کاغذ">
            <option value="cream">کاغذ کرم / نخودی</option>
            <option value="kraft">کاغذ کرافت</option>
            <option value="transparent">شفاف (شطرنجی)</option>
            <option value="white">سفید</option>
          </select>
          <select id="pageFilter" aria-label="فیلتر صفحه">
            <option value="all">همه صفحات (رو + ۱ صفحه پشت)</option>
            <option value="back">فقط صفحهٔ پشت کارت (۳ عدد کنار هم)</option>
            <option value="fronts">فقط صفحات روی کارت</option>
          </select>
        </div>
        <div class="topbar-group">
          <label style="font-size:12px;color:var(--ui-muted)">زوم: <strong id="zoomLabel">75%</strong></label>
          <input type="range" id="zoomRange" min="20" max="120" value="75" step="1" style="flex:1;max-width:160px" />
          <button class="btn" id="fitZoomBtn" type="button" style="padding:5px 10px;font-size:11.5px">متناسب</button>
        </div>
      </div>

      <div class="pages-stage" id="pagesStage" data-paper="cream"></div>
    </main>
  </div>

  <script>
    const DATA = ${escapeInlineJson(payload)};
    const BASE_W = 2000;
    const BASE_H = 1500;
    const STORAGE_KEY = 'yalda-hafez-print-studio-v4';

    const PRESETS = {
      letter: { pageWidth: 1056, pageHeight: 816 },
      a4: { pageWidth: 1123, pageHeight: 794 },
      native: { pageWidth: 1200, pageHeight: 900 },
    };

    const DEFAULTS = {
      pagePreset: 'letter',
      pageWidth: 1056,
      pageHeight: 816,
      offsetX: 0,
      offsetY: 0,
      col1X: 333,
      col2X: 1000,
      col3X: 1666,
      showTemplate: true,
      showGuides: false,
      poemMode: '4',
      poemFont: "'ShekastehLocal', serif",
      poemY: 423,
      poemX: 0,
      poemW: 486,
      poemSize: 43,
      poemLH: 79,
      poemColor: '#3a2414',
      poemAlign: 'center',
      poemWeight: '400',
      interpFont: "'Vazirmatn', sans-serif",
      interpY: 932,
      interpX: 0,
      interpW: 472,
      interpSize: 21,
      interpLH: 67,
      interpColor: '#3a2414',
      interpAlign: 'justify',
      interpWeight: '600',
      enShow: true,
      enFont: "Georgia, 'Times New Roman', serif",
      enY: 1133,
      enX: 0,
      enW: 472,
      enSize: 15,
      enLH: 24,
      enColor: '#5a3d22',
      enAlign: 'justify',
      enWeight: '400',
      numShow: true,
      numY: 366,
      numX: -28,
      numSize: 18,
      numFont: "'Vazirmatn', sans-serif",
      numColor: '#6d4723',
      qrShow: true,
      qrY: 1288,
      qrX: 0,
      qrSize: 122,
      qrColor: '#3a2414',
      qrBaseUrl: DATA.siteUrl,
      backSize: 620,
      backY: 750,
      backX: 0,
      backCutLines: false,
      backYearText: '۲۵۸۵',
      backYearFont: "'IranNastaliqLocal', serif",
      backYearY: 1004,
      backYearSize: 52,
      backYearColor: '#b51525',
    };

    function loadConfig() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return { ...DEFAULTS };
        return { ...DEFAULTS, ...JSON.parse(raw) };
      } catch {
        return { ...DEFAULTS };
      }
    }
    let cfg = loadConfig();
    function saveConfig() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch {}
    }

    function toFaDigits(n) {
      return String(n).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
    }

    /* Compact, standard QR Code SVG Generator (Byte mode, ECC Level L, Versions 1..6) */
    const QR = (() => {
      const EXP = new Uint8Array(512);
      const LOG = new Uint8Array(256);
      for (let i = 0, x = 1; i < 255; i++) {
        EXP[i] = x;
        LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11d;
      }
      for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

      function gfMul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
      function rsGenPoly(deg) {
        let poly = [1];
        for (let i = 0; i < deg; i++) {
          const next = new Array(poly.length + 1).fill(0);
          for (let j = 0; j < poly.length; j++) {
            next[j] ^= poly[j];
            next[j + 1] ^= gfMul(poly[j], EXP[i]);
          }
          poly = next;
        }
        return poly;
      }
      function rsRemainder(data, ecLen) {
        const gen = rsGenPoly(ecLen);
        const res = new Uint8Array(data.length + ecLen);
        res.set(data);
        for (let i = 0; i < data.length; i++) {
          const factor = res[i];
          if (factor !== 0) {
            for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], factor);
          }
        }
        return res.slice(data.length);
      }

      // Version info for ECC Level L (1 block for v1..v5, 2 blocks for v6)
      const VERSIONS = [
        null,
        { size: 21, dataBytes: 19, ecPerBlock: 7, blocks: 1, align: [] },
        { size: 25, dataBytes: 34, ecPerBlock: 10, blocks: 1, align: [6, 18] },
        { size: 29, dataBytes: 55, ecPerBlock: 15, blocks: 1, align: [6, 22] },
        { size: 33, dataBytes: 80, ecPerBlock: 20, blocks: 1, align: [6, 26] },
        { size: 37, dataBytes: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
        { size: 41, dataBytes: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] },
      ];

      function makeMatrix(text) {
        const bytes = new TextEncoder().encode(text);
        let ver = 1;
        while (ver < VERSIONS.length && bytes.length + 2 > VERSIONS[ver].dataBytes) ver++;
        const v = VERSIONS[Math.min(ver, VERSIONS.length - 1)];
        const N = v.size;

        // Encode Byte mode bit stream
        const bits = [];
        const pushBits = (val, len) => {
          for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
        };
        pushBits(0b0100, 4);
        pushBits(bytes.length, 8);
        for (const b of bytes) pushBits(b, 8);
        const totalDataBits = v.dataBytes * 8;
        pushBits(0, Math.min(4, totalDataBits - bits.length));
        while (bits.length % 8 !== 0) bits.push(0);
        const pad = [0xec, 0x11];
        for (let i = 0; bits.length < totalDataBits; i++) pushBits(pad[i % 2], 8);

        const dataCW = new Uint8Array(v.dataBytes);
        for (let i = 0; i < v.dataBytes; i++) {
          let b = 0;
          for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
          dataCW[i] = b;
        }

        // Split into blocks & interleave
        const blockLen = v.dataBytes / v.blocks;
        const dBlocks = [];
        const eBlocks = [];
        for (let b = 0; b < v.blocks; b++) {
          const slice = dataCW.slice(b * blockLen, (b + 1) * blockLen);
          dBlocks.push(slice);
          eBlocks.push(rsRemainder(slice, v.ecPerBlock));
        }
        const codewords = [];
        for (let i = 0; i < blockLen; i++) for (let b = 0; b < v.blocks; b++) codewords.push(dBlocks[b][i]);
        for (let i = 0; i < v.ecPerBlock; i++) for (let b = 0; b < v.blocks; b++) codewords.push(eBlocks[b][i]);

        const mod = Array.from({ length: N }, () => new Int8Array(N).fill(-1));
        const isFunc = Array.from({ length: N }, () => new Uint8Array(N));
        const setFunc = (r, c, val) => {
          if (r < 0 || c < 0 || r >= N || c >= N) return;
          mod[r][c] = val ? 1 : 0;
          isFunc[r][c] = 1;
        };

        // Finder patterns + separators
        const placeFinder = (r0, c0) => {
          for (let r = -1; r <= 7; r++) {
            for (let c = -1; c <= 7; c++) {
              const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
              const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
              const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
              setFunc(r0 + r, c0 + c, inOuter && (onBorder || inCore));
            }
          }
        };
        placeFinder(0, 0);
        placeFinder(0, N - 7);
        placeFinder(N - 7, 0);

        // Alignment patterns
        for (const r of v.align) {
          for (const c of v.align) {
            if (isFunc[r][c]) continue;
            for (let dr = -2; dr <= 2; dr++) {
              for (let dc = -2; dc <= 2; dc++) {
                setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
              }
            }
          }
        }

        // Timing patterns
        for (let i = 8; i < N - 8; i++) {
          setFunc(6, i, i % 2 === 0);
          setFunc(i, 6, i % 2 === 0);
        }

        // Reserve format info + dark module
        for (let i = 0; i < 9; i++) {
          if (i !== 6) { setFunc(8, i, 0); setFunc(i, 8, 0); }
        }
        for (let i = 0; i < 8; i++) {
          setFunc(8, N - 1 - i, 0);
          setFunc(N - 1 - i, 8, 0);
        }
        setFunc(N - 8, 8, 1);

        // Place data bits (mask 0: (r + c) % 2 === 0)
        const MASK = 0;
        let bitIdx = 0;
        const totalBits = codewords.length * 8;
        for (let col = N - 1; col >= 1; col -= 2) {
          if (col === 6) col--;
          const up = ((N - 1 - col) >> 1) % 2 === 0;
          for (let step = 0; step < N; step++) {
            const r = up ? N - 1 - step : step;
            for (let dc = 0; dc < 2; dc++) {
              const c = col - dc;
              if (isFunc[r][c]) continue;
              let bit = 0;
              if (bitIdx < totalBits) {
                bit = (codewords[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
                bitIdx++;
              }
              if ((r + c) % 2 === 0) bit ^= 1;
              mod[r][c] = bit;
            }
          }
        }

        // Format info for ECC Level L (01) + Mask 0 (000) => 5-bit data = 0b01000
        let fmt = (0b01 << 3) | MASK;
        let rem = fmt;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        const fmtBits = ((fmt << 10) | rem) ^ 0x5412;
        for (let i = 0; i <= 5; i++) setFunc(8, i, (fmtBits >>> (14 - i)) & 1);
        setFunc(8, 7, (fmtBits >>> 8) & 1);
        setFunc(8, 8, (fmtBits >>> 7) & 1);
        setFunc(7, 8, (fmtBits >>> 6) & 1);
        for (let i = 0; i <= 5; i++) setFunc(5 - i, 8, (fmtBits >>> (5 - i)) & 1);
        for (let i = 0; i < 7; i++) setFunc(N - 1 - i, 8, (fmtBits >>> (14 - i)) & 1);
        for (let i = 0; i < 8; i++) setFunc(8, N - 8 + i, (fmtBits >>> (7 - i)) & 1);

        return mod;
      }

      const cache = new Map();
      function toSvg(text, color) {
        let mod = cache.get(text);
        if (!mod) {
          mod = makeMatrix(text);
          cache.set(text, mod);
        }
        const N = mod.length;
        const quiet = 1;
        const total = N + quiet * 2;
        let d = '';
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            if (mod[r][c] === 1) {
              d += 'M' + (c + quiet) + ',' + (r + quiet) + 'h1v1h-1z';
            }
          }
        }
        return '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ' + total + ' ' + total + '" aria-hidden="true"><path fill="' + color + '" d="' + d + '"/></svg>';
      }
      return { toSvg };
    })();

    // Chunk fortunes into groups of 3 (each group = 1 landscape print page)
    const PAGES = [];
    for (let i = 0; i < DATA.fortunes.length; i += 3) {
      PAGES.push(DATA.fortunes.slice(i, i + 3));
    }

    const stage = document.getElementById('pagesStage');
    const pageFilter = document.getElementById('pageFilter');
    const zoomRange = document.getElementById('zoomRange');
    const zoomLabel = document.getElementById('zoomLabel');
    const paperSim = document.getElementById('paperSim');
    const dynamicPageStyle = document.getElementById('dynamic-page-style');
    document.getElementById('statsBadge').textContent =
      toFaDigits(DATA.fortunes.length) + ' غزل · ' + toFaDigits(PAGES.length) + ' رو + ۱ پشت';

    PAGES.forEach((group, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      const nums = group.map((g) => toFaDigits(g.ghazal)).join('، ');
      opt.textContent = 'صفحه ' + toFaDigits(idx + 1) + ' (غزل ' + nums + ')';
      pageFilter.appendChild(opt);
    });

    function syncInputsFromConfig() {
      for (const key of Object.keys(DEFAULTS)) {
        const el = document.getElementById(key);
        if (!el) continue;
        if (el.type === 'checkbox') el.checked = Boolean(cfg[key]);
        else el.value = String(cfg[key]);
      }
    }

    function updatePageRule() {
      const wIn = (cfg.pageWidth / 96).toFixed(4);
      const hIn = (cfg.pageHeight / 96).toFixed(4);
      dynamicPageStyle.textContent =
        '@page { size: ' + wIn + 'in ' + hIn + 'in; margin: 0; }';
    }

    function renderAll() {
      updatePageRule();
      const zoom = Number(zoomRange.value) / 100;
      const selectedPage = pageFilter.value;
      const scaleX = cfg.pageWidth / BASE_W;
      const scaleY = cfg.pageHeight / BASE_H;
      const colCenters = [cfg.col1X, cfg.col2X, cfg.col3X];

      stage.classList.toggle('debug-guides', Boolean(cfg.showGuides));
      stage.innerHTML = '';

      PAGES.forEach((group, pageIdx) => {
        const visibleOnScreen =
          selectedPage === 'all' ||
          selectedPage === 'fronts' ||
          selectedPage === String(pageIdx);
        if (!visibleOnScreen) return;
        const wrapper = document.createElement('div');
        wrapper.className = 'page-wrapper';

        const caption = document.createElement('div');
        caption.className = 'page-caption';
        caption.textContent =
          'صفحه ' +
          toFaDigits(pageIdx + 1) +
          ' از ' +
          toFaDigits(PAGES.length) +
          ' (روی کارت) — غزل‌های ' +
          group.map((g) => toFaDigits(g.ghazal)).join(' · ');
        wrapper.appendChild(caption);

        const frame = document.createElement('div');
        frame.className = 'page-frame';
        frame.style.width = cfg.pageWidth * zoom + 'px';
        frame.style.height = cfg.pageHeight * zoom + 'px';

        const page = document.createElement('div');
        page.className = 'print-page';
        page.style.width = cfg.pageWidth + 'px';
        page.style.height = cfg.pageHeight + 'px';
        page.style.transform = 'scale(' + zoom + ')';
        page.style.transformOrigin = 'top left';

        const inner = document.createElement('div');
        inner.className = 'sheet-inner';
        inner.style.width = cfg.pageWidth + 'px';
        inner.style.height = cfg.pageHeight + 'px';
        inner.style.left = cfg.offsetX + 'px';
        inner.style.top = cfg.offsetY + 'px';

        if (cfg.showTemplate) {
          const img = document.createElement('img');
          img.className = 'template-bg';
          img.src = DATA.frontTemplateUrl;
          img.alt = '';
          inner.appendChild(img);
        }

        const layer = document.createElement('div');
        layer.className = 'card-layer';

        // Cards ordered right-to-left (index 0 -> col3 right card, 1 -> col2 middle, 2 -> col1 left)
        const rtlCols = [colCenters[2], colCenters[1], colCenters[0]];
        const sx = (v) => (v * scaleX).toFixed(2) + 'px';
        const sy = (v) => (v * scaleY).toFixed(2) + 'px';
        const sf = (v) => (v * Math.min(scaleX, scaleY)).toFixed(2) + 'px';

        group.forEach((item, slotIdx) => {
          const cx = rtlCols[slotIdx];

          // 1. Ghazal Number
          if (cfg.numShow) {
            const numEl = document.createElement('div');
            numEl.className = 'slot-el';
            numEl.textContent = toFaDigits(item.ghazal);
            numEl.style.left = sx(cx + cfg.numX - 60);
            numEl.style.top = sy(cfg.numY);
            numEl.style.width = sx(120);
            numEl.style.textAlign = 'center';
            numEl.style.fontFamily = cfg.numFont;
            numEl.style.fontSize = sf(cfg.numSize);
            numEl.style.fontWeight = '700';
            numEl.style.color = cfg.numColor;
            layer.appendChild(numEl);
          }

          // 2. Poem (2 lines or 4 lines)
          const poemEl = document.createElement('div');
          poemEl.className = 'slot-el slot-poem';
          const poemLines =
            cfg.poemMode === '4' && Array.isArray(item.poem4) && item.poem4.length >= 4
              ? item.poem4.slice(0, 4)
              : item.poem.slice(0, 2);
          const extraTop = cfg.poemMode === '2' ? cfg.poemLH : 0;
          poemEl.style.left = sx(cx + cfg.poemX - cfg.poemW / 2);
          poemEl.style.top = sy(cfg.poemY + extraTop);
          poemEl.style.width = sx(cfg.poemW);
          poemEl.style.fontFamily = cfg.poemFont;
          poemEl.style.fontSize = sf(cfg.poemSize);
          poemEl.style.lineHeight = sy(cfg.poemLH);
          poemEl.style.color = cfg.poemColor;
          poemEl.style.textAlign = cfg.poemAlign;
          poemEl.style.fontWeight = cfg.poemWeight;
          poemLines.forEach((line) => {
            const span = document.createElement('span');
            span.className = 'slot-poem-line';
            span.textContent = line;
            poemEl.appendChild(span);
          });
          layer.appendChild(poemEl);

          // 3. Interpretation
          const interpEl = document.createElement('div');
          interpEl.className = 'slot-el';
          interpEl.textContent = item.interpretation;
          interpEl.style.left = sx(cx + cfg.interpX - cfg.interpW / 2);
          interpEl.style.top = sy(cfg.interpY);
          interpEl.style.width = sx(cfg.interpW);
          interpEl.style.fontFamily = cfg.interpFont;
          interpEl.style.fontSize = sf(cfg.interpSize);
          interpEl.style.lineHeight = sy(cfg.interpLH);
          interpEl.style.color = cfg.interpColor;
          interpEl.style.textAlign = cfg.interpAlign;
          interpEl.style.fontWeight = cfg.interpWeight;
          layer.appendChild(interpEl);

          // 3.5 English Interpretation (LTR)
          if (cfg.enShow && item.interpretationEN) {
            const enEl = document.createElement('div');
            enEl.className = 'slot-el';
            enEl.dir = 'ltr';
            enEl.lang = 'en';
            enEl.textContent = item.interpretationEN;
            enEl.style.direction = 'ltr';
            enEl.style.left = sx(cx + cfg.enX - cfg.enW / 2);
            enEl.style.top = sy(cfg.enY);
            enEl.style.width = sx(cfg.enW);
            enEl.style.fontFamily = cfg.enFont;
            enEl.style.fontSize = sf(cfg.enSize);
            enEl.style.lineHeight = sy(cfg.enLH);
            enEl.style.color = cfg.enColor;
            enEl.style.textAlign = cfg.enAlign;
            enEl.style.fontWeight = cfg.enWeight;
            layer.appendChild(enEl);
          }

          // 4. QR Code pointing to /ghazal/<number>
          if (cfg.qrShow) {
            const qrEl = document.createElement('div');
            qrEl.className = 'slot-qr';
            const qrDim = cfg.qrSize * Math.min(scaleX, scaleY);
            qrEl.style.left = (cx * scaleX + cfg.qrX * scaleX - qrDim / 2).toFixed(2) + 'px';
            qrEl.style.top = sy(cfg.qrY);
            qrEl.style.width = qrDim.toFixed(2) + 'px';
            qrEl.style.height = qrDim.toFixed(2) + 'px';
            const base = (cfg.qrBaseUrl || DATA.siteUrl).replace(/\\/+$/, '');
            qrEl.innerHTML = QR.toSvg(base + '/ghazal/' + item.ghazal, cfg.qrColor);
            layer.appendChild(qrEl);
          }
        });

        inner.appendChild(layer);
        page.appendChild(inner);
        frame.appendChild(page);
        wrapper.appendChild(frame);
        stage.appendChild(wrapper);
      });

      // Dedicated Back Side Page (3x Yalda Pomegranate side-by-side aligned with the 3 front cards)
      const showBack = selectedPage === 'all' || selectedPage === 'back';
      if (!showBack) return;
      const backWrapper = document.createElement('div');
      backWrapper.className = 'page-wrapper';

      const backCaption = document.createElement('div');
      backCaption.className = 'page-caption';
      backCaption.textContent = 'صفحهٔ پشت کارت (۳ عدد کنار هم — هم‌تراز با ۳ کارت رو)';
      backWrapper.appendChild(backCaption);

      const backFrame = document.createElement('div');
      backFrame.className = 'page-frame';
      backFrame.style.width = cfg.pageWidth * zoom + 'px';
      backFrame.style.height = cfg.pageHeight * zoom + 'px';

      const backPage = document.createElement('div');
      backPage.className = 'print-page';
      backPage.style.width = cfg.pageWidth + 'px';
      backPage.style.height = cfg.pageHeight + 'px';
      backPage.style.transform = 'scale(' + zoom + ')';
      backPage.style.transformOrigin = 'top left';

      const backInner = document.createElement('div');
      backInner.className = 'sheet-inner';
      backInner.style.width = cfg.pageWidth + 'px';
      backInner.style.height = cfg.pageHeight + 'px';
      backInner.style.left = cfg.offsetX + 'px';
      backInner.style.top = cfg.offsetY + 'px';

      if (cfg.backCutLines) {
        [1 / 3, 2 / 3].forEach((ratio) => {
          const line = document.createElement('div');
          line.className = 'back-cut-line';
          line.style.left = (cfg.pageWidth * ratio).toFixed(2) + 'px';
          backInner.appendChild(line);
        });
      }

      const motifDim = cfg.backSize * Math.min(scaleX, scaleY);
      const sxBack = (v) => (v * scaleX).toFixed(2) + 'px';
      const syBack = (v) => (v * scaleY).toFixed(2) + 'px';
      const sfBack = (v) => (v * Math.min(scaleX, scaleY)).toFixed(2) + 'px';
      colCenters.forEach((cx) => {
        const img = document.createElement('img');
        img.className = 'back-motif';
        img.src = DATA.backArtworkUrl;
        img.alt = '';
        img.style.width = motifDim.toFixed(2) + 'px';
        img.style.height = motifDim.toFixed(2) + 'px';
        img.style.left = ((cx + cfg.backX) * scaleX - motifDim / 2).toFixed(2) + 'px';
        img.style.top = (cfg.backY * scaleY - motifDim / 2).toFixed(2) + 'px';
        backInner.appendChild(img);

        if (cfg.backYearText && String(cfg.backYearText).trim()) {
          const yearEl = document.createElement('div');
          yearEl.className = 'slot-el';
          yearEl.textContent = String(cfg.backYearText).trim();
          yearEl.style.left = sxBack(cx + cfg.backX - 160);
          yearEl.style.top = syBack(cfg.backYearY);
          yearEl.style.width = sxBack(320);
          yearEl.style.textAlign = 'center';
          yearEl.style.fontFamily = cfg.backYearFont;
          yearEl.style.fontSize = sfBack(cfg.backYearSize);
          yearEl.style.lineHeight = '1.3';
          yearEl.style.color = cfg.backYearColor;
          yearEl.style.letterSpacing = '0.04em';
          backInner.appendChild(yearEl);
        }
      });

      backPage.appendChild(backInner);
      backFrame.appendChild(backPage);
      backWrapper.appendChild(backFrame);
      stage.appendChild(backWrapper);
    }

    // Bind all control inputs
    for (const key of Object.keys(DEFAULTS)) {
      const el = document.getElementById(key);
      if (!el) continue;
      el.addEventListener('input', () => {
        if (el.type === 'checkbox') cfg[key] = el.checked;
        else if (el.type === 'number') cfg[key] = Number(el.value) || 0;
        else cfg[key] = el.value;

        if (key === 'pagePreset' && PRESETS[cfg.pagePreset]) {
          cfg.pageWidth = PRESETS[cfg.pagePreset].pageWidth;
          cfg.pageHeight = PRESETS[cfg.pagePreset].pageHeight;
          document.getElementById('pageWidth').value = String(cfg.pageWidth);
          document.getElementById('pageHeight').value = String(cfg.pageHeight);
        } else if (key === 'pageWidth' || key === 'pageHeight') {
          cfg.pagePreset = 'custom';
          document.getElementById('pagePreset').value = 'custom';
        }
        saveConfig();
        renderAll();
      });
    }

    zoomRange.addEventListener('input', () => {
      zoomLabel.textContent = zoomRange.value + '%';
      renderAll();
    });
    paperSim.addEventListener('change', () => {
      stage.dataset.paper = paperSim.value;
    });
    pageFilter.addEventListener('change', renderAll);

    function fitZoomToViewport() {
      const stagePadding = window.innerWidth <= 900 ? 28 : 420;
      const available = Math.max(240, window.innerWidth - stagePadding);
      const pct = Math.max(20, Math.min(100, Math.floor((available / cfg.pageWidth) * 100)));
      zoomRange.value = String(pct);
      zoomLabel.textContent = pct + '%';
    }

    const sidebar = document.getElementById('sidebar');
    const drawerBackdrop = document.getElementById('drawerBackdrop');
    function setDrawerOpen(open) {
      sidebar.classList.toggle('is-open', open);
      drawerBackdrop.classList.toggle('is-open', open);
    }
    document.getElementById('openDrawerBtn').addEventListener('click', () => setDrawerOpen(true));
    document.getElementById('closeDrawerBtn').addEventListener('click', () => setDrawerOpen(false));
    drawerBackdrop.addEventListener('click', () => setDrawerOpen(false));

    document.getElementById('fitZoomBtn').addEventListener('click', () => {
      fitZoomToViewport();
      renderAll();
    });

    function triggerPrint() {
      setDrawerOpen(false);
      const prevZoom = zoomRange.value;
      document.querySelectorAll('.print-page').forEach((p) => { p.style.transform = 'none'; });
      window.print();
      zoomRange.value = prevZoom;
      renderAll();
    }
    document.getElementById('printBtn').addEventListener('click', triggerPrint);
    document.getElementById('mobilePrintBtn').addEventListener('click', triggerPrint);

    document.getElementById('resetBtn').addEventListener('click', () => {
      cfg = { ...DEFAULTS };
      saveConfig();
      syncInputsFromConfig();
      if (window.innerWidth <= 900) fitZoomToViewport();
      renderAll();
    });

    document.getElementById('exportCfgBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(cfg, null, 2));
        const btn = document.getElementById('exportCfgBtn');
        btn.textContent = 'کپی شد ✓';
        setTimeout(() => { btn.textContent = 'کپی تنظیمات'; }, 1500);
      } catch {}
    });

    syncInputsFromConfig();
    if (window.innerWidth <= 900) fitZoomToViewport();
    renderAll();
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
