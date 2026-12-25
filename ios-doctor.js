/* ==========================================================================
   ViewHTML — iOS / Safari Compatibility Doctor & Auto-Fix Engine
   Detects real Apple/iOS HTML/CSS/JS issues + provides safe sandbox polyfill
   ========================================================================== */

(function (global) {
  'use strict';

  /**
   * Builds a safe in-iframe shim that:
   * 1. Provides an in-memory localStorage & sessionStorage fallback (fixes SecurityError crashes!)
   * 2. Forwards console logs & runtime errors to the ViewHTML Console drawer
   */
  function buildSandboxShim() {
    return `<script data-viewhtml-shim="1">(function(){
  // 1. Safe in-memory Storage polyfill (prevents SecurityError in sandbox / iOS Quick Look)
  function createMemStorage(){
    var store = Object.create(null);
    return {
      getItem: function(k){ k = String(k); return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
      setItem: function(k, v){ store[String(k)] = String(v); },
      removeItem: function(k){ delete store[String(k)]; },
      clear: function(){ store = Object.create(null); },
      key: function(i){ var keys = Object.keys(store); return i >= 0 && i < keys.length ? keys[i] : null; },
      get length(){ return Object.keys(store).length; }
    };
  }
  ['localStorage','sessionStorage'].forEach(function(name){
    try {
      var s = window[name];
      var testKey = '__vh_test__';
      s.setItem(testKey, '1');
      s.removeItem(testKey);
    } catch (err) {
      try {
        Object.defineProperty(window, name, { value: createMemStorage(), configurable: true });
      } catch (e2) {}
    }
  });

  // 2. Safe Cookie fallback (prevents SecurityError on document.cookie read/write)
  try { var _c = document.cookie; } catch (e) {
    var _memCookie = '';
    try {
      Object.defineProperty(document, 'cookie', {
        get: function(){ return _memCookie; },
        set: function(v){ _memCookie = String(v); },
        configurable: true
      });
    } catch (e2) {}
  }

  // 3. Console & runtime error bridge
  function send(level, args){
    try{
      var parts = Array.prototype.slice.call(args).map(function(a){
        if(a instanceof Error) return a.stack || a.message;
        if(typeof a === 'object'){ try{ return JSON.stringify(a); }catch(e){ return String(a); } }
        return String(a);
      });
      parent.postMessage({ __viewhtml_console: true, level: level, message: parts.join(' ') }, '*');
    }catch(e){}
  }
  ['log','info','warn','error'].forEach(function(lvl){
    var orig = console[lvl];
    console[lvl] = function(){ send(lvl, arguments); if(orig) orig.apply(console, arguments); };
  });
  window.addEventListener('error', function(e){
    send('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
  });
  window.addEventListener('unhandledrejection', function(e){
    send('error', ['Unhandled Promise: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason))]);
  });
})();<\/script>`;
  }

  /**
   * Analyzes an HTML document for iPhone / Safari / Quick Look issues
   * Returns { score, issues: [{ id, severity, fixable, ar, en, detail }] }
   */
  function analyze(html, options) {
    const src = String(html || '');
    const issues = [];
    let score = 100;

    const add = (id, severity, penalty, fixable, arTitle, arDesc, enTitle, enDesc, detail) => {
      score = Math.max(0, score - penalty);
      issues.push({ id, severity, fixable, arTitle, arDesc, enTitle, enDesc, detail: detail || '' });
    };

    const hasDoctype = /^\s*<!doctype\s+html/i.test(src);
    if (!hasDoctype) {
      add(
        'doctype', 'warn', 8, true,
        'ينقص وسم <!DOCTYPE html>',
        'بدون DOCTYPE يعمل متصفح Safari في وضع التوافق القديم (Quirks Mode) مما يفسد القياسات والتنسيق.',
        'Missing <!DOCTYPE html>',
        'Without DOCTYPE, Safari falls back to Quirks Mode and breaks layout sizing.',
        ''
      );
    }

    const hasCharset = /<meta[^>]+charset\s*=\s*["']?utf-8/i.test(src);
    if (!hasCharset) {
      add(
        'charset', 'error', 15, true,
        'ينقص ترميز UTF-8 للعربية',
        'بدون meta charset="UTF-8" تظهر النصوص العربية على الآيفون كرموز غير مفهومة (Ø§Ù„Ø¹...).',
        'Missing UTF-8 charset meta tag',
        'Arabic and emoji text can appear garbled on iPhone without UTF-8 encoding.',
        ''
      );
    }

    const hasViewport = /<meta[^>]+name\s*=\s*["']viewport["']/i.test(src);
    if (!hasViewport) {
      add(
        'viewport', 'error', 18, true,
        'ينقص وسم Viewport للجوال',
        'على الآيفون ستظهر الصفحة مصغّرة جداً كشاشة كمبيوتر وغير مريحة للمس.',
        'Missing mobile viewport meta tag',
        'iPhone Safari renders the page zoomed out like a tiny desktop view.',
        ''
      );
    }

    // 100vh without 100dvh
    const has100vh = /(?:height|min-height)\s*:\s*100vh\b/i.test(src);
    const hasDvh = /100dvh\b/i.test(src);
    if (has100vh && !hasDvh) {
      add(
        'vh100', 'warn', 8, true,
        'استخدام 100vh قد يخفي الأزرار السفلية على الآيفون',
        'شريط العنوان في Safari على الآيفون يقتطع جزءاً من ارتفاع 100vh. الأفضل إضافة 100dvh.',
        '100vh may clip bottom UI on iPhone Safari',
        'Safari’s dynamic address bar shrinks the viewport; use 100dvh as a modern enhancement.',
        '100vh → 100dvh'
      );
    }

    // backdrop-filter missing -webkit- prefix (safe regex for all iOS Safari versions)
    const strippedWebkit = src.replace(/-webkit-backdrop-filter\s*:/gi, '');
    const hasBackdrop = /backdrop-filter\s*:/i.test(strippedWebkit);
    const hasWebkitBackdrop = /-webkit-backdrop-filter\s*:/i.test(src);
    if (hasBackdrop && !hasWebkitBackdrop) {
      add(
        'webkitBackdrop', 'warn', 5, true,
        'تأثير البلور بدون -webkit-backdrop-filter',
        'إضافة البادئة -webkit- تضمن ظهور تأثير الزجاج الضبابي بسلاسة في كل إصدارات Safari.',
        'backdrop-filter missing -webkit- prefix',
        'Adding -webkit-backdrop-filter ensures frosted glass blur works across iOS Safari versions.',
        ''
      );
    }

    // localStorage / sessionStorage usage
    const usesStorage = /\b(localStorage|sessionStorage)\s*\./.test(src);
    if (usesStorage) {
      add(
        'storage', 'info', 0, true,
        'تم رصد استخدام localStorage / sessionStorage',
        'عادةً هذا السبب يوقف الجافا سكريبت تماماً على الآيفون (SecurityError)، لكن ViewHTML يقوم بحمايته وتشغيله تلقائياً!',
        'localStorage / sessionStorage detected',
        'This often crashes JS on iPhone Quick Look (SecurityError). ViewHTML auto-patches it in the sandbox so it runs smoothly!',
        'Auto-shielded ✓'
      );
    }

    // Check inline JS syntax safely (parse only, never executes)
    const scriptMatches = [...src.matchAll(/<script(?:\s+([^>]*))?>([\s\S]*?)<\/script>/gi)];
    let syntaxErrCount = 0;
    for (const m of scriptMatches) {
      const attrs = m[1] || '';
      const code = (m[2] || '').trim();
      if (!code || /\bsrc\s*=/i.test(attrs) || /type\s*=\s*["'](application\/json|application\/ld\+json|importmap|text\/template)/i.test(attrs)) {
        continue;
      }
      if (/type\s*=\s*["']module["']/i.test(attrs)) continue; // modules allow top-level import/export
      try {
        // eslint-disable-next-line no-new-func
        new Function(code);
      } catch (err) {
        syntaxErrCount++;
        add(
          `jsSyntax-${syntaxErrCount}`, 'error', 20, false,
          'خطأ برمجي (Syntax Error) داخل JavaScript',
          'هذا الخطأ يوقف تشغيل التفاعلات والأزرار في الصفحة على كل الأجهزة.',
          'JavaScript syntax error detected',
          'A syntax error stops the script from executing on iPhone and all browsers.',
          err.message
        );
      }
    }

    // Detect missing external local file references (e.g. style.css, app.js, image.png not bundled)
    const missingAssets = [];
    const checkMissing = (rawRef) => {
      const r = (rawRef || '').trim();
      if (!r || /^(data:|https?:|mailto:|tel:|blob:|#|\/\/|javascript:)/i.test(r)) return;
      if (missingAssets.length < 6 && !missingAssets.includes(r)) missingAssets.push(r);
    };
    const isBundledDoc = options && options.bundledCount > 0;
    if (!isBundledDoc || /<(link|script|img)\b/i.test(src)) {
      const parser = new DOMParser();
      const parsed = parser.parseFromString(src, 'text/html');
      parsed.querySelectorAll('link[rel~="stylesheet"][href], script[src], img[src]').forEach((node) => {
        checkMissing(node.getAttribute('href') || node.getAttribute('src'));
      });
    }
    if (missingAssets.length > 0) {
      add(
        'missingAssets', 'error', 18, false,
        `ملفات خارجية غير مرفوعة (${missingAssets.length})`,
        'ملف HTML يطلب ملفات CSS/JS/صور محلية غير موجودة. ارفع المشروع كله معاً أو كملف ZIP واحد!',
        `Unbundled local files detected (${missingAssets.length})`,
        'This HTML references local CSS/JS/images that were not uploaded. Upload them together or as a single .zip file!',
        missingAssets.join(', ')
      );
    }

    // Check small input font size (causes annoying Safari auto-zoom)
    if (/<(input|select|textarea)\b/i.test(src) && /font-size\s*:\s*(?:1[0-5]|[1-9])px\b/i.test(src)) {
      add(
        'inputZoom', 'info', 3, true,
        'حجم خط حقول الإدخال أقل من 16px',
        'متصفح Safari على الآيفون يقوم بعمل Zoom مزعج تلقائياً عند الضغط على حقل خطه أصغر من 16px.',
        'Input font-size below 16px',
        'iPhone Safari automatically zooms in when tapping inputs with font-size under 16px.',
        '16px recommended'
      );
    }

    // HTTP mixed content
    const httpMatch = src.match(/(?:src|href)\s*=\s*["']http:\/\/[^"']+/i);
    if (httpMatch && location.protocol === 'https:') {
      add(
        'mixedHttp', 'warn', 6, false,
        'روابط http:// غير مشفّرة',
        'Safari قد يحظر تحميل الصور أو السكربتات عبر HTTP داخل موقع HTTPS.',
        'Insecure http:// resource links',
        'Safari may block http:// scripts or images when served over HTTPS.',
        httpMatch[0].slice(0, 60)
      );
    }

    // Sort: errors first, then warn, then info
    const order = { error: 0, warn: 1, info: 2 };
    issues.sort((a, b) => order[a.severity] - order[b.severity]);

    return {
      score,
      issues,
      hasFixable: issues.some((i) => i.fixable)
    };
  }

  /**
   * Automatically patches common iOS / Safari issues and optionally injects storage polyfill
   */
  function autoFixHtml(rawHtml, opts) {
    let html = String(rawHtml || '');
    const changes = [];

    if (!/^\s*<!doctype\s+html/i.test(html)) {
      html = `<!DOCTYPE html>\n${html}`;
      changes.push('Added <!DOCTYPE html>');
    }

    if (!/<html[\s>]/i.test(html)) {
      html = html.replace(/<!DOCTYPE html>\s*/i, '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="UTF-8" />\n<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />\n</head>\n<body>\n') + '\n</body>\n</html>';
      changes.push('Wrapped snippet in full HTML5 shell');
    } else {
      if (!/<head[\s>]/i.test(html)) {
        html = html.replace(/<html([^>]*)>/i, '<html$1>\n<head>\n</head>');
      }
      if (!/<meta[^>]+charset\s*=\s*["']?utf-8/i.test(html)) {
        html = html.replace(/<head([^>]*)>/i, '<head$1>\n  <meta charset="UTF-8" />');
        changes.push('Added UTF-8 charset');
      }
      if (!/<meta[^>]+name\s*=\s*["']viewport["']/i.test(html)) {
        html = html.replace(/<head([^>]*)>/i, '<head$1>\n  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />');
        changes.push('Added iPhone viewport meta');
      }
    }

    // Upgrade 100vh -> 100vh + 100dvh fallback
    if (/(?:height|min-height)\s*:\s*100vh\b/i.test(html) && !/100dvh\b/i.test(html)) {
      html = html.replace(/(min-height|height)\s*:\s*100vh(\s*;?)/gi, '$1: 100vh; $1: 100dvh$2');
      changes.push('Added 100dvh dynamic height for iOS Safari');
    }

    // Add -webkit-backdrop-filter where missing (safe regex without lookbehind)
    if (/backdrop-filter\s*:/i.test(html.replace(/-webkit-backdrop-filter\s*:/gi, '')) && !/-webkit-backdrop-filter\s*:/i.test(html)) {
      html = html.replace(/(^|[;{\s])(backdrop-filter\s*:\s*([^;}"']+);?)/gi, '$1-webkit-backdrop-filter: $3; $2');
      changes.push('Added -webkit-backdrop-filter for Safari');
    }

    // Optionally add safe storage polyfill directly into exported file
    if (opts && opts.injectPolyfill && !/data-viewhtml-storage-polyfill/.test(html)) {
      const poly = `<script data-viewhtml-storage-polyfill="1">(function(){function m(){var d=Object.create(null);return{getItem:function(k){return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null},setItem:function(k,v){d[k]=String(v)},removeItem:function(k){delete d[k]},clear:function(){d=Object.create(null)},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}};}['localStorage','sessionStorage'].forEach(function(n){try{window[n].setItem('__t','1');window[n].removeItem('__t');}catch(e){try{Object.defineProperty(window,n,{value:m(),configurable:true});}catch(x){}}});})();<\/script>`;
      html = html.replace(/<head([^>]*)>/i, `<head$1>\n  ${poly}`);
      changes.push('Injected safe localStorage/sessionStorage shield');
    }

    return { html, changes };
  }

  global.ViewHTMLDoctor = { buildSandboxShim, analyze, autoFixHtml };
})(window);
