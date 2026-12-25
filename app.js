/* ==========================================================================
   ViewHTML — Core Application Engine (V2 Pro)
   Client-Side • ZIP Unpacker • Multi-File Bundler • iOS Doctor • IndexedDB
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEYS = {
    lang: 'viewhtml_lang',
    theme: 'viewhtml_theme'
  };

  const MAX_SHARE_URL_LEN = 120000;

  // Application State
  const state = {
    lang: localStorage.getItem(STORAGE_KEYS.lang) || 'ar',
    theme: localStorage.getItem(STORAGE_KEYS.theme) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    currentFile: {
      name: 'index.html',
      html: '',
      bundledCount: 0
    },
    lastAudit: { score: 100, issues: [], hasFixable: false },
    mode: 'preview',        // 'preview' | 'split' | 'code'
    device: 'full',         // 'full' | 'desktop' | 'tablet' | 'mobile'
    presetW: 393,
    presetH: 852,
    rotated: false,
    zoom: 100,
    jsEnabled: true,
    wrapLines: false,
    consoleOpen: false,
    consoleCount: 0,
    consoleErrors: 0,
    isFullscreen: false
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    html: document.documentElement,
    body: document.body,
    landingView: $('landingView'),
    viewerView: $('viewerView'),
    siteHeader: $('siteHeader'),

    langToggle: $('langToggle'),
    themeToggle: $('themeToggle'),
    headerUploadBtn: $('headerUploadBtn'),
    brandHome: $('brandHome'),

    // Tabs & Upload
    tabFileBtn: $('tabFileBtn'),
    tabPasteBtn: $('tabPasteBtn'),
    panelFile: $('panelFile'),
    panelPaste: $('panelPaste'),
    dropzone: $('dropzone'),
    fileInput: $('fileInput'),
    folderInput: $('folderInput'),
    chooseFilesBtn: $('chooseFilesBtn'),
    chooseFolderBtn: $('chooseFolderBtn'),

    pasteFilename: $('pasteFilename'),
    pasteTextarea: $('pasteTextarea'),
    pasteFromClipboardBtn: $('pasteFromClipboardBtn'),
    clearPasteBtn: $('clearPasteBtn'),
    runPasteBtn: $('runPasteBtn'),

    // Recent Library
    navRecentLink: $('navRecentLink'),
    recentSection: $('recent'),
    recentGrid: $('recentGrid'),
    recentSearchInput: $('recentSearchInput'),
    clearHistoryBtn: $('clearHistoryBtn'),

    // Viewer toolbar
    backToHomeBtn: $('backToHomeBtn'),
    viewerFileName: $('viewerFileName'),
    viewerFileSize: $('viewerFileSize'),
    viewerBundleBadge: $('viewerBundleBadge'),
    liveDot: $('liveDot'),
    macUrlBar: $('macUrlBar'),
    applePresetSelect: $('applePresetSelect'),
    fitScreenBtn: $('fitScreenBtn'),
    rotateBtn: $('rotateBtn'),
    zoomOutBtn: $('zoomOutBtn'),
    zoomInBtn: $('zoomInBtn'),
    zoomLabel: $('zoomLabel'),
    iosScoreBtn: $('iosScoreBtn'),
    iosScoreLabel: $('iosScoreLabel'),
    jsToggleBtn: $('jsToggleBtn'),
    jsToggleLabel: $('jsToggleLabel'),
    safeBanner: $('safeBanner'),
    enableJsQuickBtn: $('enableJsQuickBtn'),
    consoleToggleBtn: $('consoleToggleBtn'),
    consoleBadge: $('consoleBadge'),
    reloadPreviewBtn: $('reloadPreviewBtn'),
    printBtn: $('printBtn'),
    downloadBtn: $('downloadBtn'),
    fullscreenBtn: $('fullscreenBtn'),
    exitFullscreenBtn: $('exitFullscreenBtn'),
    fpReloadBtn: $('fpReloadBtn'),
    fpShareBtn: $('fpShareBtn'),
    fpExitBtn: $('fpExitBtn'),
    shareBtn: $('shareBtn'),

    // Viewer body
    viewerBody: $('viewerBody'),
    codePane: $('codePane'),
    splitResizer: $('splitResizer'),
    codeSearchInput: $('codeSearchInput'),
    wordWrapBtn: $('wordWrapBtn'),
    copyCodeBtn: $('copyCodeBtn'),
    lineNumbers: $('lineNumbers'),
    codeEditor: $('codeEditor'),
    codeStats: $('codeStats'),
    codeMatchStatus: $('codeMatchStatus'),

    previewStage: $('previewStage'),
    deviceFrame: $('deviceFrame'),
    previewIframe: $('previewIframe'),
    viewerDropOverlay: $('viewerDropOverlay'),

    // Console
    consoleDrawer: $('consoleDrawer'),
    consoleLogs: $('consoleLogs'),
    clearConsoleBtn: $('clearConsoleBtn'),
    closeConsoleBtn: $('closeConsoleBtn'),

    // Share modal
    shareModal: $('shareModal'),
    shareOrigSize: $('shareOrigSize'),
    shareCompressedSize: $('shareCompressedSize'),
    shareSavings: $('shareSavings'),
    shareWarning: $('shareWarning'),
    shareContent: $('shareContent'),
    shareFallback: $('shareFallback'),
    shareMinifyCheck: $('shareMinifyCheck'),
    qrBox: $('qrBox'),
    qrCanvas: $('qrCanvas'),
    qrPlaceholder: $('qrPlaceholder'),
    downloadQrBtn: $('downloadQrBtn'),
    shareLinkInput: $('shareLinkInput'),
    copyShareLinkBtn: $('copyShareLinkBtn'),
    nativeShareBtn: $('nativeShareBtn'),
    whatsappShareBtn: $('whatsappShareBtn'),
    fallbackDownloadBtn: $('fallbackDownloadBtn'),

    // iOS Doctor modal
    iosDoctorModal: $('iosDoctorModal'),
    doctorScoreRing: $('doctorScoreRing'),
    doctorScoreNum: $('doctorScoreNum'),
    doctorStatusHeading: $('doctorStatusHeading'),
    doctorStatusSub: $('doctorStatusSub'),
    doctorIssuesList: $('doctorIssuesList'),
    doctorAutoFixBtn: $('doctorAutoFixBtn'),
    doctorExportBtn: $('doctorExportBtn'),

    // Guide modal
    iosGuideModal: $('iosGuideModal'),
    openIosGuideBtn: $('openIosGuideBtn'),
    footerGuideBtn: $('footerGuideBtn'),

    toastContainer: $('toastContainer')
  };

  /* ------------------------------------------------------------------------
     i18n & Theme
     ------------------------------------------------------------------------ */
  function t(key, vars) {
    const dict = (window.VIEWHTML_I18N && window.VIEWHTML_I18N[state.lang]) || {};
    let str = dict[key] || key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), vars[k]);
      });
    }
    return str;
  }

  function applyLanguage() {
    el.html.lang = state.lang;
    el.html.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('pageTitle');

    const langBtnLabel = el.langToggle.querySelector('.lang-label');
    if (langBtnLabel) langBtnLabel.textContent = state.lang === 'ar' ? 'EN' : 'عربي';

    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      const val = t(key);
      if (val.includes('<')) node.innerHTML = val;
      else node.textContent = val;
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
      node.setAttribute('placeholder', t(node.getAttribute('data-i18n-placeholder')));
    });

    updateJsToggleUI();
    updateBundleBadge();
    renderDoctorModal();
    renderRecentFiles();
  }

  function applyTheme() {
    el.html.setAttribute('data-theme', state.theme);
  }

  /* ------------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------------ */
  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatRelativeTime(ts) {
    const diffSec = Math.floor((Date.now() - ts) / 1000);
    if (state.lang === 'ar') {
      if (diffSec < 60) return 'الآن';
      if (diffSec < 3600) return `منذ ${Math.floor(diffSec / 60)} د`;
      if (diffSec < 86400) return `منذ ${Math.floor(diffSec / 3600)} س`;
      return new Date(ts).toLocaleDateString('ar-EG');
    }
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(ts).toLocaleDateString('en-US');
  }

  function showToast(msg, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(successMsg || t('toastCopied'), 'success');
    } catch {
      showToast(t('toastClipboardDenied'), 'error');
    }
  }

  function byteLengthOf(str) {
    return new TextEncoder().encode(str).length;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function escapeAttr(s) {
    return String(s).replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
     Persistent Library (IndexedDB via ViewHTMLLibrary)
     ------------------------------------------------------------------------ */
  async function renderRecentFiles() {
    if (!window.ViewHTMLLibrary) return;
    const allItems = await window.ViewHTMLLibrary.list();
    const hasItems = allItems.length > 0;
    el.recentSection.hidden = !hasItems;
    el.navRecentLink.hidden = !hasItems;
    if (!hasItems) return;

    const query = (el.recentSearchInput && el.recentSearchInput.value.trim().toLowerCase()) || '';
    const filtered = query ? allItems.filter((i) => i.name.toLowerCase().includes(query)) : allItems;

    el.recentGrid.innerHTML = '';
    filtered.forEach((item) => {
      const score = typeof item.iosScore === 'number' ? item.iosScore : null;
      const scoreClass = score === null ? '' : score >= 85 ? 'good' : score >= 60 ? 'warn' : 'bad';
      const card = document.createElement('div');
      card.className = `recent-card ${item.pinned ? 'pinned' : ''}`;
      card.innerHTML = `
        <div class="recent-card-top">
          <span class="recent-name" title="${escapeAttr(item.name)}">${escapeHtml(item.name)}</span>
          <div class="recent-card-actions">
            <button type="button" class="recent-pin ${item.pinned ? 'active' : ''}" aria-label="Pin" title="Pin">${item.pinned ? '★' : '☆'}</button>
            <button type="button" class="recent-delete" aria-label="Remove">×</button>
          </div>
        </div>
        <div class="recent-meta">
          <span>${formatBytes(item.size || byteLengthOf(item.html || ''))}${score !== null ? ` • <span class="recent-score-chip ${scoreClass}">iOS ${score}</span>` : ''}</span>
          <span>${formatRelativeTime(item.updatedAt)}</span>
        </div>
      `;
      card.addEventListener('click', async (e) => {
        if (e.target.closest('.recent-delete')) {
          e.stopPropagation();
          await window.ViewHTMLLibrary.remove(item.id);
          renderRecentFiles();
          return;
        }
        if (e.target.closest('.recent-pin')) {
          e.stopPropagation();
          await window.ViewHTMLLibrary.togglePin(item.id);
          showToast(item.pinned ? t('toastUnpinned') : t('toastPinned'));
          renderRecentFiles();
          return;
        }
        openDocument(item.name, item.html, { bundledCount: item.bundledCount || 0, saveHistory: false });
      });
      el.recentGrid.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------------
     ZIP Unpacker + Multi-File Bundler (HTML + CSS + JS + Images)
     ------------------------------------------------------------------------ */
  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file, 'utf-8');
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  function normalizePath(path) {
    const clean = path.split('#')[0].split('?')[0].replace(/\\/g, '/').replace(/^\/+/, '');
    const parts = clean.split('/');
    const out = [];
    for (const p of parts) {
      if (!p || p === '.') continue;
      if (p === '..') out.pop();
      else out.push(p);
    }
    return out.join('/').toLowerCase();
  }

  function resolveRelative(baseDir, ref) {
    if (!ref) return '';
    if (/^(data:|https?:|mailto:|tel:|blob:|#|\/\/)/i.test(ref.trim())) return '';
    const joined = baseDir ? `${baseDir}/${ref}` : ref;
    return normalizePath(joined);
  }

  function getDir(normPath) {
    const idx = normPath.lastIndexOf('/');
    return idx === -1 ? '' : normPath.slice(0, idx);
  }

  async function processUploadedFiles(fileList) {
    let files = Array.from(fileList || []);
    if (!files.length) return;

    // Auto-extract .zip archive if user uploads a single zip (or mixed zip)
    const zipFiles = files.filter((f) => /\.zip$/i.test(f.name));
    let fromZip = false;
    if (zipFiles.length > 0 && window.ViewHTMLZip) {
      try {
        const extractedAll = [];
        for (const zf of zipFiles) {
          const ex = await window.ViewHTMLZip.extractZip(zf);
          extractedAll.push(...ex);
        }
        files = [...files.filter((f) => !/\.zip$/i.test(f.name)), ...extractedAll];
        fromZip = true;
      } catch {
        showToast(t('toastZipError'), 'error');
        return;
      }
    }

    const entries = files.map((file) => {
      const rel = file.virtualPath || file.webkitRelativePath || file.name;
      const norm = normalizePath(rel);
      return { file, norm, nameLower: file.name.toLowerCase() };
    });

    const htmlEntries = entries.filter((e) => /\.(html?|xhtml)$/i.test(e.file.name));
    if (!htmlEntries.length) {
      const alt = entries.find((e) => /\.(svg|txt)$/i.test(e.file.name));
      if (alt) {
        const text = await readFileAsText(alt.file);
        openDocument(alt.file.name, text, { bundledCount: 0, saveHistory: true });
        return;
      }
      showToast(t('toastNoHtmlFound'), 'error');
      return;
    }

    // Prefer index.html at shallowest directory depth
    htmlEntries.sort((a, b) => {
      const aIndex = a.nameLower === 'index.html' || a.nameLower === 'index.htm' ? 0 : 1;
      const bIndex = b.nameLower === 'index.html' || b.nameLower === 'index.htm' ? 0 : 1;
      if (aIndex !== bIndex) return aIndex - bIndex;
      return a.norm.split('/').length - b.norm.split('/').length;
    });

    const mainEntry = htmlEntries[0];
    const htmlText = await readFileAsText(mainEntry.file);

    if (entries.length === 1) {
      openDocument(mainEntry.file.name, htmlText, { bundledCount: 0, saveHistory: true });
      return;
    }

    // Asset lookup maps
    const byPath = new Map();
    const byName = new Map();
    entries.forEach((e) => {
      byPath.set(e.norm, e.file);
      if (!byName.has(e.nameLower)) byName.set(e.nameLower, e.file);
    });

    const findAsset = (baseDir, ref) => {
      const resolved = resolveRelative(baseDir, ref);
      if (!resolved) return null;
      if (byPath.has(resolved)) return { file: byPath.get(resolved), norm: resolved };
      const baseName = resolved.split('/').pop();
      if (byName.has(baseName)) {
        const f = byName.get(baseName);
        return { file: f, norm: normalizePath(f.virtualPath || f.webkitRelativePath || f.name) };
      }
      return null;
    };

    const dataUrlCache = new Map();
    const getDataUrl = async (file) => {
      if (dataUrlCache.has(file)) return dataUrlCache.get(file);
      const url = await readFileAsDataUrl(file);
      dataUrlCache.set(file, url);
      return url;
    };

    const replaceCssUrls = async (cssText, cssDir) => {
      const urlRegex = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;
      const matches = [...cssText.matchAll(urlRegex)];
      let out = cssText;
      for (const m of matches) {
        const found = findAsset(cssDir, m[2].trim());
        if (found) {
          const dataUrl = await getDataUrl(found.file);
          out = out.replace(m[0], `url("${dataUrl}")`);
        }
      }
      return out;
    };

    const mainDir = getDir(mainEntry.norm);
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlText, 'text/html');
    let bundledCount = 0;

    // 1. Inline stylesheets & icons
    for (const link of [...doc.querySelectorAll('link[href]')]) {
      const rel = (link.getAttribute('rel') || '').toLowerCase();
      const href = link.getAttribute('href');
      const found = findAsset(mainDir, href);
      if (!found) continue;
      if (rel.includes('stylesheet') || /\.css$/i.test(found.file.name)) {
        let css = await readFileAsText(found.file);
        css = await replaceCssUrls(css, getDir(found.norm));
        const styleEl = doc.createElement('style');
        styleEl.setAttribute('data-bundled-from', href);
        styleEl.textContent = css;
        link.replaceWith(styleEl);
        bundledCount++;
      } else if (rel.includes('icon')) {
        link.setAttribute('href', await getDataUrl(found.file));
        bundledCount++;
      }
    }

    // 2. CSS url(...) in <style> blocks
    for (const styleEl of doc.querySelectorAll('style')) {
      styleEl.textContent = await replaceCssUrls(styleEl.textContent || '', mainDir);
    }

    // 3. Inline scripts
    for (const sc of [...doc.querySelectorAll('script[src]')]) {
      const src = sc.getAttribute('src');
      const found = findAsset(mainDir, src);
      if (!found) continue;
      const jsText = await readFileAsText(found.file);
      const inlineScript = doc.createElement('script');
      if (sc.getAttribute('type')) inlineScript.setAttribute('type', sc.getAttribute('type'));
      inlineScript.setAttribute('data-bundled-from', src);
      inlineScript.textContent = jsText.replace(/<\/script/gi, '<\\/script');
      sc.replaceWith(inlineScript);
      bundledCount++;
    }

    // 4. Inline media attributes
    for (const node of [...doc.querySelectorAll('img[src], source[src], video[poster], audio[src]')]) {
      const attr = node.tagName === 'VIDEO' ? 'poster' : 'src';
      const found = findAsset(mainDir, node.getAttribute(attr));
      if (found) {
        node.setAttribute(attr, await getDataUrl(found.file));
        bundledCount++;
      }
    }

    // 5. Inline background-image url(...)
    for (const styled of doc.querySelectorAll('[style*="url("]')) {
      styled.setAttribute('style', await replaceCssUrls(styled.getAttribute('style') || '', mainDir));
    }

    const hasDoctype = /^\s*<!doctype/i.test(htmlText);
    const bundledHtml = (hasDoctype ? '<!DOCTYPE html>\n' : '') + doc.documentElement.outerHTML;
    openDocument(mainEntry.file.name, bundledHtml, { bundledCount, saveHistory: true });
    if (fromZip) {
      showToast(t('toastZipExtracted', { n: bundledCount || entries.length }), 'success');
    } else if (bundledCount > 0) {
      showToast(t('toastBundled', { n: bundledCount }), 'success');
    }
  }

  /* ------------------------------------------------------------------------
     iOS / Safari Doctor
     ------------------------------------------------------------------------ */
  function runIosAudit() {
    if (!window.ViewHTMLDoctor) return;
    state.lastAudit = window.ViewHTMLDoctor.analyze(state.currentFile.html, {
      bundledCount: state.currentFile.bundledCount
    });
    const score = state.lastAudit.score;
    const cls = score >= 85 ? 'good' : score >= 60 ? 'warn' : 'bad';
    el.iosScoreBtn.classList.remove('good', 'warn', 'bad');
    el.iosScoreBtn.classList.add(cls);
    el.iosScoreLabel.textContent = `iOS ${score}`;
  }

  function renderDoctorModal() {
    const audit = state.lastAudit || { score: 100, issues: [], hasFixable: false };
    const cls = audit.score >= 85 ? 'good' : audit.score >= 60 ? 'warn' : 'bad';
    el.doctorScoreRing.classList.remove('good', 'warn', 'bad');
    el.doctorScoreRing.classList.add(cls);
    el.doctorScoreNum.textContent = String(audit.score);

    el.doctorStatusHeading.textContent = audit.score === 100
      ? t('doctorPerfect')
      : audit.score >= 80 ? t('doctorGood') : t('doctorNeedsFix');

    el.doctorAutoFixBtn.disabled = !audit.hasFixable;
    el.doctorAutoFixBtn.style.opacity = audit.hasFixable ? '1' : '0.5';

    el.doctorIssuesList.innerHTML = '';
    if (!audit.issues.length) {
      el.doctorIssuesList.innerHTML = `<div class="doctor-empty">${escapeHtml(t('doctorNoIssues'))}</div>`;
      return;
    }

    audit.issues.forEach((issue) => {
      const card = document.createElement('div');
      card.className = `doctor-issue ${issue.severity}`;
      const sevText = issue.severity === 'error' ? t('sevError') : issue.severity === 'warn' ? t('sevWarn') : t('sevInfo');
      const title = state.lang === 'ar' ? issue.arTitle : issue.enTitle;
      const desc = state.lang === 'ar' ? issue.arDesc : issue.enDesc;
      card.innerHTML = `
        <div class="doctor-issue-top">
          <span class="sev-chip ${issue.severity}">${escapeHtml(sevText)}</span>
          <span class="doctor-issue-title">${escapeHtml(title)}</span>
          ${issue.fixable && issue.severity !== 'info' ? `<span class="fix-chip">${escapeHtml(t('autoFixTag'))}</span>` : ''}
        </div>
        <p class="doctor-issue-desc">${escapeHtml(desc)}</p>
        ${issue.detail ? `<div class="doctor-issue-detail">${escapeHtml(issue.detail)}</div>` : ''}
      `;
      el.doctorIssuesList.appendChild(card);
    });
  }

  function applyDoctorAutoFix() {
    if (!window.ViewHTMLDoctor) return;
    const res = window.ViewHTMLDoctor.autoFixHtml(state.currentFile.html, { injectPolyfill: false });
    if (!res.changes.length) {
      showToast(t('doctorAlreadyClean'));
      return;
    }
    state.currentFile.html = res.html;
    el.codeEditor.value = res.html;
    updateFileMeta();
    updateLineNumbers();
    runIosAudit();
    renderDoctorModal();
    renderPreview();
    if (window.ViewHTMLLibrary) {
      window.ViewHTMLLibrary.save(state.currentFile.name, state.currentFile.html, {
        bundledCount: state.currentFile.bundledCount,
        iosScore: state.lastAudit.score
      }).then(renderRecentFiles);
    }
    showToast(t('doctorFixedToast', { n: res.changes.length }), 'success');
  }

  function exportIphoneReadyHtml() {
    if (!window.ViewHTMLDoctor) return;
    const res = window.ViewHTMLDoctor.autoFixHtml(state.currentFile.html, { injectPolyfill: true });
    const baseName = state.currentFile.name.replace(/\.html?$/i, '');
    triggerDownload(`${baseName}-iphone-ready.html`, res.html);
    showToast(t('doctorExportedToast'), 'success');
  }

  /* ------------------------------------------------------------------------
     Sandboxed Preview Renderer (with Storage Crash Shield)
     ------------------------------------------------------------------------ */
  function prepareRenderHtml(rawHtml) {
    let html = rawHtml || '';
    const isFullDoc = /<html[\s>]|<!doctype/i.test(html);
    if (!isFullDoc) {
      html = `<!DOCTYPE html>
<html lang="${state.lang}" dir="${state.lang === 'ar' ? 'rtl' : 'ltr'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:20px;line-height:1.6;}</style>
</head>
<body>
${html}
</body>
</html>`;
    }

    if (!/name=["']viewport["']/i.test(html) && /<head[^>]*>/i.test(html)) {
      html = html.replace(/<head([^>]*)>/i, '<head$1><meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />');
    }

    if (state.jsEnabled && window.ViewHTMLDoctor) {
      const shim = window.ViewHTMLDoctor.buildSandboxShim();
      if (/<head[^>]*>/i.test(html)) {
        html = html.replace(/<head([^>]*)>/i, `<head$1>${shim}`);
      } else {
        html = shim + html;
      }
    }
    return html;
  }

  function renderPreview() {
    clearConsole();
    if (state.jsEnabled) {
      el.previewIframe.setAttribute(
        'sandbox',
        'allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-popups-to-escape-sandbox'
      );
    } else {
      el.previewIframe.setAttribute('sandbox', 'allow-forms');
    }
    el.previewIframe.srcdoc = prepareRenderHtml(state.currentFile.html);
  }

  function openDocument(name, html, options = {}) {
    const cleanName = (name || 'index.html').trim() || 'index.html';
    state.currentFile = {
      name: cleanName,
      html: String(html || ''),
      bundledCount: options.bundledCount || 0
    };

    el.viewerFileName.value = cleanName;
    el.macUrlBar.textContent = cleanName;
    el.codeEditor.value = state.currentFile.html;
    updateFileMeta();
    updateLineNumbers();
    updateBundleBadge();
    runIosAudit();

    el.landingView.hidden = true;
    el.siteHeader.hidden = true;
    el.viewerView.hidden = false;
    el.body.classList.add('viewer-open');

    setMode(options.mode || state.mode || 'preview');
    renderPreview();

    if (options.saveHistory !== false && window.ViewHTMLLibrary) {
      window.ViewHTMLLibrary.save(cleanName, state.currentFile.html, {
        bundledCount: state.currentFile.bundledCount,
        iosScore: state.lastAudit.score
      }).then(renderRecentFiles);
    }
  }

  function closeViewer() {
    if (state.isFullscreen) exitFullscreen();
    el.viewerView.hidden = true;
    el.landingView.hidden = false;
    el.siteHeader.hidden = false;
    el.body.classList.remove('viewer-open');
    el.previewIframe.srcdoc = '';
    if (location.hash.startsWith('#view=') || location.hash.startsWith('#raw=') || new URLSearchParams(location.search).has('s')) {
      history.replaceState(null, '', location.pathname);
    }
  }

  function updateFileMeta() {
    el.viewerFileSize.textContent = formatBytes(byteLengthOf(state.currentFile.html));
    const lines = state.currentFile.html ? state.currentFile.html.split('\n').length : 0;
    el.codeStats.textContent = `${lines.toLocaleString()} lines • ${state.currentFile.html.length.toLocaleString()} chars`;
  }

  function updateBundleBadge() {
    if (state.currentFile.bundledCount > 0) {
      el.viewerBundleBadge.hidden = false;
      el.viewerBundleBadge.textContent = t('bundledBadge', { n: state.currentFile.bundledCount });
    } else {
      el.viewerBundleBadge.hidden = true;
    }
  }

  /* ------------------------------------------------------------------------
     Modes, Apple Device Presets, Auto-Fit, Orientation, Zoom, Fullscreen
     ------------------------------------------------------------------------ */
  function setMode(mode) {
    state.mode = mode;
    el.viewerBody.classList.remove('mode-preview', 'mode-split', 'mode-code');
    el.viewerBody.classList.add(`mode-${mode}`);
    document.querySelectorAll('.seg-btn[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    if (mode !== 'preview') updateLineNumbers();
  }

  function applyPresetDimensions() {
    if (state.device === 'full') {
      el.deviceFrame.style.width = '';
      el.deviceFrame.style.height = '';
      return;
    }
    const w = state.rotated ? state.presetH : state.presetW;
    const h = state.rotated ? state.presetW : state.presetH;
    el.deviceFrame.style.width = `${w}px`;
    el.deviceFrame.style.height = `${h}px`;
  }

  function fitFrameToStage() {
    if (state.device === 'full') {
      state.zoom = 100;
      applyZoom();
      return;
    }
    const rect = el.previewStage.getBoundingClientRect();
    const availW = Math.max(200, rect.width - 76);
    const availH = Math.max(200, rect.height - 76);
    const w = (state.rotated ? state.presetH : state.presetW) + 22;
    const h = (state.rotated ? state.presetW : state.presetH) + 22;
    const ratio = Math.min(1, availW / w, availH / h);
    state.zoom = Math.max(40, Math.floor(ratio * 100 / 5) * 5);
    applyZoom();
  }

  function setDevice(device) {
    state.device = device;
    if (device === 'mobile') {
      state.presetW = 393; state.presetH = 852;
      el.applePresetSelect.value = '393x852';
    } else if (device === 'tablet') {
      state.presetW = 768; state.presetH = 1024;
      el.applePresetSelect.value = '768x1024';
    } else if (device === 'desktop') {
      state.presetW = 1280; state.presetH = 832;
      el.applePresetSelect.value = '1280x832';
      state.rotated = false;
    } else {
      state.rotated = false;
      state.zoom = 100;
    }

    el.previewStage.classList.remove('device-full', 'device-desktop', 'device-tablet', 'device-mobile', 'rotated');
    el.previewStage.classList.add(`device-${device}`);
    if (state.rotated) el.previewStage.classList.add('rotated');

    const isFramed = device !== 'full';
    el.applePresetSelect.hidden = !isFramed;
    el.fitScreenBtn.hidden = !isFramed;
    el.rotateBtn.hidden = !(device === 'tablet' || device === 'mobile');

    document.querySelectorAll('.device-btn[data-device]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.device === device);
    });

    applyPresetDimensions();
    if (isFramed) requestAnimationFrame(fitFrameToStage);
    else applyZoom();
  }

  function applyZoom() {
    el.zoomLabel.textContent = `${state.zoom}%`;
    if (state.device === 'full' && state.zoom === 100) {
      el.deviceFrame.style.transform = '';
      return;
    }
    const scale = state.zoom / 100;
    el.deviceFrame.style.transform = scale === 1 ? '' : `scale(${scale})`;
  }

  function updateJsToggleUI() {
    el.jsToggleBtn.classList.toggle('active', state.jsEnabled);
    el.jsToggleLabel.textContent = state.jsEnabled ? t('jsOn') : t('jsOff');
    el.safeBanner.hidden = state.jsEnabled;
    el.liveDot.classList.toggle('safe', !state.jsEnabled);
  }

  function toggleJs(forceValue) {
    state.jsEnabled = typeof forceValue === 'boolean' ? forceValue : !state.jsEnabled;
    updateJsToggleUI();
    renderPreview();
    showToast(state.jsEnabled ? t('toastJsEnabled') : t('toastJsDisabled'), state.jsEnabled ? 'success' : 'info');
  }

  function enterFullscreen() {
    state.isFullscreen = true;
    el.viewerView.classList.add('is-fullscreen');
    el.exitFullscreenBtn.hidden = false;
    const target = el.viewerView;
    if (target.requestFullscreen) target.requestFullscreen().catch(() => {});
    else if (target.webkitRequestFullscreen) {
      try { target.webkitRequestFullscreen(); } catch {}
    }
  }

  function exitFullscreen() {
    state.isFullscreen = false;
    el.viewerView.classList.remove('is-fullscreen');
    el.exitFullscreenBtn.hidden = true;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  /* ------------------------------------------------------------------------
     Code Editor, Resizer & Console
     ------------------------------------------------------------------------ */
  let editDebounce = null;

  function updateLineNumbers() {
    const count = el.codeEditor.value.split('\n').length;
    const arr = [];
    for (let i = 1; i <= count; i++) arr.push(i);
    el.lineNumbers.textContent = arr.join('\n');
  }

  function searchInCode() {
    const query = el.codeSearchInput.value;
    if (!query) {
      el.codeMatchStatus.textContent = '';
      return;
    }
    const text = el.codeEditor.value.toLowerCase();
    const q = query.toLowerCase();
    let count = 0, pos = 0;
    while ((pos = text.indexOf(q, pos)) !== -1) {
      count++;
      pos += q.length;
    }
    el.codeMatchStatus.textContent = count > 0 ? t('toastMatches', { n: count }) : t('toastNoMatches');
  }

  function initResizer() {
    let dragging = false;
    const startDrag = (e) => {
      dragging = true;
      el.splitResizer.classList.add('dragging');
      el.previewIframe.style.pointerEvents = 'none';
      e.preventDefault();
    };
    const onMove = (e) => {
      if (!dragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const rect = el.viewerBody.getBoundingClientRect();
      const pct = Math.min(75, Math.max(22, ((clientX - rect.left) / rect.width) * 100));
      el.viewerBody.style.setProperty('--split-width', `${pct}%`);
    };
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      el.splitResizer.classList.remove('dragging');
      el.previewIframe.style.pointerEvents = '';
    };
    el.splitResizer.addEventListener('mousedown', startDrag);
    el.splitResizer.addEventListener('touchstart', startDrag, { passive: false });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('mouseup', endDrag);
    window.addEventListener('touchend', endDrag);
  }

  function clearConsole() {
    state.consoleCount = 0;
    state.consoleErrors = 0;
    el.consoleBadge.hidden = true;
    el.consoleLogs.innerHTML = `<div class="console-empty">${escapeHtml(t('consoleEmpty'))}</div>`;
  }

  function appendConsoleLog(level, message) {
    if (state.consoleCount === 0) el.consoleLogs.innerHTML = '';
    state.consoleCount++;
    if (level === 'error') state.consoleErrors++;
    const row = document.createElement('div');
    row.className = `console-entry ${level}`;
    row.innerHTML = `<span class="console-level">${escapeHtml(level)}</span><span>${escapeHtml(message)}</span>`;
    el.consoleLogs.appendChild(row);
    el.consoleLogs.scrollTop = el.consoleLogs.scrollHeight;
    el.consoleBadge.hidden = false;
    el.consoleBadge.textContent = state.consoleErrors > 0 ? String(state.consoleErrors) : String(state.consoleCount);
    el.consoleBadge.style.background = state.consoleErrors > 0 ? 'var(--danger)' : 'var(--accent)';
  }

  window.addEventListener('message', (event) => {
    if (!event.data || !event.data.__viewhtml_console) return;
    if (event.source !== el.previewIframe.contentWindow) return;
    appendConsoleLog(event.data.level || 'log', event.data.message || '');
  });

  /* ------------------------------------------------------------------------
     Download & Print
     ------------------------------------------------------------------------ */
  function triggerDownload(filename, content) {
    const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadCurrentHtml() {
    const name = /\.html?$/i.test(state.currentFile.name) ? state.currentFile.name : `${state.currentFile.name}.html`;
    triggerDownload(name, state.currentFile.html);
    showToast(t('toastDownloaded'), 'success');
  }

  function printPreview() {
    try {
      el.previewIframe.contentWindow.focus();
      el.previewIframe.contentWindow.print();
    } catch {
      window.print();
    }
  }

  /* ------------------------------------------------------------------------
     Server-Free Compressed URL + QR Code Sharing
     ------------------------------------------------------------------------ */
  function lightMinifyHtml(html) {
    return String(html || '')
      .replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
      .replace(/>\s{2,}</g, '> <')
      .replace(/\n\s+/g, '\n')
      .trim();
  }

  function bytesToBase64Url(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    const padLen = (4 - (str.length % 4)) % 4;
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function compressString(str) {
    const rawBytes = new TextEncoder().encode(str);
    if (typeof CompressionStream !== 'undefined') {
      const stream = new Blob([rawBytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      const buf = await new Response(stream).arrayBuffer();
      return { prefix: 'view', data: bytesToBase64Url(new Uint8Array(buf)), compressedBytes: buf.byteLength, origBytes: rawBytes.byteLength };
    }
    return { prefix: 'raw', data: bytesToBase64Url(rawBytes), compressedBytes: rawBytes.byteLength, origBytes: rawBytes.byteLength };
  }

  async function decompressFromHash(hash) {
    if (hash.startsWith('#view=')) {
      if (typeof DecompressionStream === 'undefined') throw new Error('DecompressionStream unavailable');
      const bytes = base64UrlToBytes(hash.slice(6));
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return JSON.parse(await new Response(stream).text());
    }
    if (hash.startsWith('#raw=')) {
      const bytes = base64UrlToBytes(hash.slice(5));
      return JSON.parse(new TextDecoder().decode(bytes));
    }
    return null;
  }

  async function tryCreateShortLink(name, html) {
    if (location.protocol !== 'https:' && location.protocol !== 'http:') {
      return { ok: false, reason: 'local' };
    }
    try {
      const resp = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ n: name, h: html })
      });
      if (resp.status === 503) {
        return { ok: false, reason: 'not_configured' };
      }
      if (resp.status === 404 || resp.status === 405) {
        return { ok: false, reason: 'api_missing' };
      }
      if (!resp.ok) {
        return { ok: false, reason: 'error' };
      }
      const data = await resp.json();
      if (data && data.id) {
        const shortUrl = `${location.origin}${location.pathname}?s=${encodeURIComponent(data.id)}`;
        return { ok: true, url: shortUrl, id: data.id };
      }
      return { ok: false, reason: 'error' };
    } catch {
      return { ok: false, reason: 'offline' };
    }
  }

  function renderShareQr(url) {
    const qrOk = window.ViewHTMLQR && window.ViewHTMLQR.drawToCanvas(el.qrCanvas, url, { size: 560, quiet: 4 });
    el.qrCanvas.style.display = qrOk ? 'block' : 'none';
    if (el.qrPlaceholder) el.qrPlaceholder.hidden = qrOk;
    if (el.qrBox) el.qrBox.hidden = false;
    el.shareContent.classList.remove('no-qr');
    el.downloadQrBtn.hidden = !qrOk;
    return qrOk;
  }

  async function buildShareLink() {
    el.shareWarning.hidden = true;
    el.shareWarning.textContent = '';
    el.shareContent.hidden = false;
    el.shareFallback.hidden = true;
    el.shareLinkInput.value = t('shareCreatingShort');

    const origHtml = state.currentFile.html;
    const htmlToShare = el.shareMinifyCheck.checked ? lightMinifyHtml(origHtml) : origHtml;
    const origBytes = byteLengthOf(origHtml);
    el.shareOrigSize.textContent = formatBytes(origBytes);

    // 1. Try ultra-short link via Vercel /api/share first!
    const shortRes = await tryCreateShortLink(state.currentFile.name, htmlToShare);
    if (shortRes.ok) {
      el.shareCompressedSize.textContent = `${shortRes.url.length} chars`;
      el.shareSavings.textContent = t('shareShortBadge');
      el.shareLinkInput.value = shortRes.url;
      el.whatsappShareBtn.href = `https://wa.me/?text=${encodeURIComponent(t('whatsappMsg') + shortRes.url)}`;
      el.nativeShareBtn.hidden = !navigator.share;
      renderShareQr(shortRes.url);
      return;
    }

    // 2. Graceful fallback: inline compressed #view=... link
    const payloadJson = JSON.stringify({ n: state.currentFile.name, h: htmlToShare });
    try {
      const res = await compressString(payloadJson);
      const base = location.href.split('#')[0].split('?')[0];
      const url = `${base}#${res.prefix}=${res.data}`;
      const savedPct = Math.max(0, Math.round((1 - res.compressedBytes / Math.max(1, origBytes)) * 100));

      el.shareCompressedSize.textContent = formatBytes(res.compressedBytes);
      el.shareSavings.textContent = `${savedPct}%`;

      if (byteLengthOf(url) > MAX_SHARE_URL_LEN) {
        el.shareContent.hidden = true;
        el.shareFallback.hidden = false;
        return;
      }

      el.shareLinkInput.value = url;
      el.whatsappShareBtn.href = `https://wa.me/?text=${encodeURIComponent(t('whatsappMsg') + url)}`;
      el.nativeShareBtn.hidden = !navigator.share;

      const warnParts = [];
      if (location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
        warnParts.push(t('localHostWarn'));
      } else if (shortRes.reason === 'api_missing') {
        warnParts.push(t('shareShortApiMissing'));
      } else if (shortRes.reason === 'not_configured') {
        warnParts.push(t('shareShortNeedSetup'));
      }

      const qrOk = renderShareQr(url);
      if (!qrOk) warnParts.push(t('qrTooBig'));

      if (warnParts.length) {
        el.shareWarning.hidden = false;
        el.shareWarning.textContent = warnParts.join(' — ');
      }
    } catch {
      el.shareContent.hidden = true;
      el.shareFallback.hidden = false;
    }
  }

  function openShareModal() {
    el.shareModal.hidden = false;
    buildShareLink();
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
  }

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */
  function bindEvents() {
    el.langToggle.addEventListener('click', () => {
      state.lang = state.lang === 'ar' ? 'en' : 'ar';
      localStorage.setItem(STORAGE_KEYS.lang, state.lang);
      applyLanguage();
    });

    el.themeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem(STORAGE_KEYS.theme, state.theme);
      applyTheme();
    });

    el.headerUploadBtn.addEventListener('click', () => el.fileInput.click());
    el.brandHome.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Tabs
    [el.tabFileBtn, el.tabPasteBtn].forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const isFile = tabBtn.dataset.tab === 'file';
        el.tabFileBtn.classList.toggle('active', isFile);
        el.tabFileBtn.setAttribute('aria-selected', String(isFile));
        el.tabPasteBtn.classList.toggle('active', !isFile);
        el.tabPasteBtn.setAttribute('aria-selected', String(!isFile));
        el.panelFile.classList.toggle('active', isFile);
        el.panelPaste.classList.toggle('active', !isFile);
      });
    });

    // File / Folder / ZIP pickers
    el.chooseFilesBtn.addEventListener('click', (e) => { e.stopPropagation(); el.fileInput.click(); });
    el.chooseFolderBtn.addEventListener('click', (e) => { e.stopPropagation(); el.folderInput.click(); });
    el.dropzone.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      el.fileInput.click();
    });
    el.dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.fileInput.click();
      }
    });

    el.fileInput.addEventListener('change', (e) => { processUploadedFiles(e.target.files); e.target.value = ''; });
    el.folderInput.addEventListener('change', (e) => { processUploadedFiles(e.target.files); e.target.value = ''; });

    ['dragenter', 'dragover'].forEach((evt) => {
      el.dropzone.addEventListener(evt, (e) => { e.preventDefault(); el.dropzone.classList.add('dragover'); });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      el.dropzone.addEventListener(evt, (e) => { e.preventDefault(); el.dropzone.classList.remove('dragover'); });
    });
    el.dropzone.addEventListener('drop', (e) => processUploadedFiles(e.dataTransfer.files));

    // Drag-to-replace inside open viewer
    let dragDepth = 0;
    el.viewerView.addEventListener('dragenter', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
      e.preventDefault();
      dragDepth++;
      el.viewerDropOverlay.hidden = false;
    });
    el.viewerView.addEventListener('dragover', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
      e.preventDefault();
    });
    el.viewerView.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) el.viewerDropOverlay.hidden = true;
    });
    el.viewerView.addEventListener('drop', (e) => {
      e.preventDefault();
      dragDepth = 0;
      el.viewerDropOverlay.hidden = true;
      if (e.dataTransfer && e.dataTransfer.files.length) processUploadedFiles(e.dataTransfer.files);
    });

    // Paste tab
    el.pasteFromClipboardBtn.addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text) { el.pasteTextarea.value = text; showToast(t('toastPasted'), 'success'); }
      } catch {
        showToast(t('toastClipboardDenied'), 'error');
      }
    });
    el.clearPasteBtn.addEventListener('click', () => { el.pasteTextarea.value = ''; });
    el.runPasteBtn.addEventListener('click', () => {
      const html = el.pasteTextarea.value.trim();
      if (!html) { showToast(t('toastEmptyPaste'), 'error'); return; }
      openDocument(el.pasteFilename.value || 'pasted.html', html, { bundledCount: 0, saveHistory: true });
    });

    // Sample pills
    document.querySelectorAll('.sample-pill[data-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sample = window.VIEWHTML_SAMPLES && window.VIEWHTML_SAMPLES[btn.dataset.sample];
        if (!sample) return;
        openDocument(sample.name, sample.html, { bundledCount: 0, saveHistory: false });
      });
    });

    // Library search & clear
    el.recentSearchInput.addEventListener('input', renderRecentFiles);
    el.clearHistoryBtn.addEventListener('click', async () => {
      if (window.ViewHTMLLibrary) await window.ViewHTMLLibrary.clearAll();
      renderRecentFiles();
      showToast(t('toastHistoryCleared'));
    });

    // Viewer toolbar
    el.backToHomeBtn.addEventListener('click', closeViewer);
    el.viewerFileName.addEventListener('input', () => {
      state.currentFile.name = el.viewerFileName.value.trim() || 'index.html';
      el.macUrlBar.textContent = state.currentFile.name;
    });

    document.querySelectorAll('.seg-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });
    document.querySelectorAll('.device-btn[data-device]').forEach((btn) => {
      btn.addEventListener('click', () => setDevice(btn.dataset.device));
    });
    el.applePresetSelect.addEventListener('change', () => {
      const [w, h] = el.applePresetSelect.value.split('x').map(Number);
      state.presetW = w; state.presetH = h;
      const newDev = w <= 500 ? 'mobile' : w <= 1024 ? 'tablet' : 'desktop';
      state.device = newDev;
      el.previewStage.classList.remove('device-full', 'device-desktop', 'device-tablet', 'device-mobile');
      el.previewStage.classList.add(`device-${newDev}`);
      el.rotateBtn.hidden = newDev === 'desktop';
      applyPresetDimensions();
      requestAnimationFrame(fitFrameToStage);
    });
    el.fitScreenBtn.addEventListener('click', fitFrameToStage);
    el.rotateBtn.addEventListener('click', () => {
      state.rotated = !state.rotated;
      el.previewStage.classList.toggle('rotated', state.rotated);
      applyPresetDimensions();
      requestAnimationFrame(fitFrameToStage);
    });

    el.zoomOutBtn.addEventListener('click', () => { state.zoom = Math.max(40, state.zoom - 10); applyZoom(); });
    el.zoomInBtn.addEventListener('click', () => { state.zoom = Math.min(150, state.zoom + 10); applyZoom(); });

    // iOS Doctor
    el.iosScoreBtn.addEventListener('click', () => {
      runIosAudit();
      renderDoctorModal();
      el.iosDoctorModal.hidden = false;
    });
    el.doctorAutoFixBtn.addEventListener('click', applyDoctorAutoFix);
    el.doctorExportBtn.addEventListener('click', exportIphoneReadyHtml);

    // JS toggle & console
    el.jsToggleBtn.addEventListener('click', () => toggleJs());
    el.enableJsQuickBtn.addEventListener('click', () => toggleJs(true));

    el.consoleToggleBtn.addEventListener('click', () => {
      state.consoleOpen = !state.consoleOpen;
      el.consoleDrawer.hidden = !state.consoleOpen;
      el.consoleToggleBtn.classList.toggle('active', state.consoleOpen);
    });
    el.clearConsoleBtn.addEventListener('click', clearConsole);
    el.closeConsoleBtn.addEventListener('click', () => {
      state.consoleOpen = false;
      el.consoleDrawer.hidden = true;
      el.consoleToggleBtn.classList.remove('active');
    });

    el.reloadPreviewBtn.addEventListener('click', () => { renderPreview(); showToast(t('toastReloaded')); });
    el.printBtn.addEventListener('click', printPreview);
    el.downloadBtn.addEventListener('click', downloadCurrentHtml);
    el.fullscreenBtn.addEventListener('click', enterFullscreen);
    el.fpExitBtn.addEventListener('click', exitFullscreen);
    el.fpReloadBtn.addEventListener('click', () => { renderPreview(); showToast(t('toastReloaded')); });
    el.fpShareBtn.addEventListener('click', openShareModal);
    el.shareBtn.addEventListener('click', openShareModal);

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && state.isFullscreen) {
        state.isFullscreen = false;
        el.viewerView.classList.remove('is-fullscreen');
        el.exitFullscreenBtn.hidden = true;
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!el.shareModal.hidden) closeModal(el.shareModal);
        else if (!el.iosDoctorModal.hidden) closeModal(el.iosDoctorModal);
        else if (!el.iosGuideModal.hidden) closeModal(el.iosGuideModal);
        else if (state.isFullscreen) exitFullscreen();
      }
    });

    // Live editor
    el.codeEditor.addEventListener('input', () => {
      state.currentFile.html = el.codeEditor.value;
      updateLineNumbers();
      updateFileMeta();
      if (el.codeSearchInput.value) searchInCode();
      clearTimeout(editDebounce);
      editDebounce = setTimeout(() => {
        runIosAudit();
        renderPreview();
      }, 320);
    });
    el.codeEditor.addEventListener('scroll', () => { el.lineNumbers.scrollTop = el.codeEditor.scrollTop; });
    el.codeEditor.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = el.codeEditor.selectionStart;
        const end = el.codeEditor.selectionEnd;
        const val = el.codeEditor.value;
        el.codeEditor.value = val.slice(0, start) + '  ' + val.slice(end);
        el.codeEditor.selectionStart = el.codeEditor.selectionEnd = start + 2;
        el.codeEditor.dispatchEvent(new Event('input'));
      }
    });
    el.codeSearchInput.addEventListener('input', searchInCode);
    el.wordWrapBtn.addEventListener('click', () => {
      state.wrapLines = !state.wrapLines;
      el.codeEditor.classList.toggle('wrap', state.wrapLines);
      el.wordWrapBtn.classList.toggle('active', state.wrapLines);
    });
    el.copyCodeBtn.addEventListener('click', () => copyText(el.codeEditor.value, t('toastCopied')));

    // Share modal
    el.shareMinifyCheck.addEventListener('change', buildShareLink);
    el.copyShareLinkBtn.addEventListener('click', () => copyText(el.shareLinkInput.value, t('toastLinkCopied')));
    el.downloadQrBtn.addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = `${state.currentFile.name.replace(/\.[^.]+$/, '')}-qr.png`;
      link.href = el.qrCanvas.toDataURL('image/png');
      link.click();
      showToast(t('toastQrDownloaded'), 'success');
    });
    el.nativeShareBtn.addEventListener('click', async () => {
      try {
        await navigator.share({ title: state.currentFile.name, text: state.currentFile.name, url: el.shareLinkInput.value });
      } catch {}
    });
    el.fallbackDownloadBtn.addEventListener('click', downloadCurrentHtml);

    // Guide modal
    [el.openIosGuideBtn, el.footerGuideBtn].forEach((btn) => {
      btn.addEventListener('click', () => { el.iosGuideModal.hidden = false; });
    });

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal($(btn.dataset.closeModal)));
    });
    [el.shareModal, el.iosDoctorModal, el.iosGuideModal].forEach((modal) => {
      modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(modal); });
    });

    initResizer();
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  async function checkSharedHash() {
    // 1. Check short link query parameter (?s=XXXX)
    const shortId = new URLSearchParams(location.search).get('s');
    if (shortId) {
      try {
        const resp = await fetch(`/api/share?id=${encodeURIComponent(shortId)}`);
        if (resp.status === 404) {
          showToast(t('toastShortNotFound'), 'error');
          return;
        }
        if (!resp.ok) throw new Error('share fetch failed');
        const data = await resp.json();
        if (data && typeof data.h === 'string') {
          openDocument(data.n || 'shared.html', data.h, { bundledCount: 0, saveHistory: true });
          showToast(t('toastLinkLoaded'), 'success');
          return;
        }
      } catch {
        showToast(t('toastShortError'), 'error');
        return;
      }
    }

    // 2. Check inline compressed hash (#view=... or #raw=...)
    if (location.hash.startsWith('#view=') || location.hash.startsWith('#raw=')) {
      try {
        const data = await decompressFromHash(location.hash);
        if (data && typeof data.h === 'string') {
          openDocument(data.n || 'shared.html', data.h, { bundledCount: 0, saveHistory: true });
          showToast(t('toastLinkLoaded'), 'success');
        }
      } catch {
        showToast(t('toastLinkInvalid'), 'error');
      }
    }
  }

  function registerSW() {
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function init() {
    applyTheme();
    applyLanguage();
    bindEvents();
    checkSharedHash();
    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
