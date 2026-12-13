(() => {
  const __main = () => {
  // ============================================================
  //  EDGE DEVTOOLS v4
  //  Menu utama terkategori, tema gelap, tampilan besar dan jelas.
  //  Semua teks berbahasa Indonesia, tanpa emoji.
  // ============================================================

  // Timer asli milik DevTools (tidak ikut berubah saat fitur Kecepatan Waktu dipakai)
  const setTimeout = window.setTimeout.bind(window), clearTimeout = window.clearTimeout.bind(window);
  const setInterval = window.setInterval.bind(window), clearInterval = window.clearInterval.bind(window);
  const requestAnimationFrame = window.requestAnimationFrame.bind(window), cancelAnimationFrame = window.cancelAnimationFrame.bind(window);

  // --- Bersihkan instance lama (semua hook dikembalikan) ---
  try { window.__edgeDT_cleanup && window.__edgeDT_cleanup(); } catch (e) {}
  const oldHost = document.getElementById('__edge_devtools_host');
  if (oldHost) oldHost.remove();

  const cleanups = [];
  const onCleanup = (fn) => cleanups.push(fn);
  const ownFns = new WeakSet();
  const listen = (t, ev, fn, opt) => { ownFns.add(fn); t.addEventListener(ev, fn, opt); onCleanup(() => t.removeEventListener(ev, fn, opt)); };
  const blobUrls = new Set();
  const mkBlobUrl = (blob) => { const u = URL.createObjectURL(blob); blobUrls.add(u); return u; };
  const pageSheets = new Map();

  // Style untuk halaman (dipakai oleh saklar). Memakai constructable stylesheet agar tidak terblokir CSP.
  const removePageStyle = (id) => {
    const s = pageSheets.get(id);
    if (!s) return;
    pageSheets.delete(id);
    if (s.nodeType) s.remove();
    else { try { document.adoptedStyleSheets = document.adoptedStyleSheets.filter((x) => x !== s); } catch (e) {} }
  };
  const addPageStyle = (id, css) => {
    removePageStyle(id);
    try {
      const s = new CSSStyleSheet();
      s.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
      pageSheets.set(id, s);
    } catch (e) {
      const n = document.createElement('style');
      n.id = '__edge_st_' + id;
      n.textContent = css;
      (document.head || document.documentElement).appendChild(n);
      pageSheets.set(id, n);
    }
  };

  window.__edgeDT_cleanup = () => {
    cleanups.splice(0).reverse().forEach((f) => { try { f(); } catch (e) {} });
    blobUrls.forEach((u) => URL.revokeObjectURL(u));
    blobUrls.clear();
    [...pageSheets.keys()].forEach(removePageStyle);
    document.querySelectorAll('[id^="__edge_"]').forEach((n) => n.remove());
    delete window.__edgeDT_cleanup;
  };

  // --- Penyimpanan pengaturan milik script ini ---
  const OWN_PREFIX = '__edge_dt_';
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(OWN_PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(OWN_PREFIX + k, JSON.stringify(v)); } catch (e) {} }
  };
  const cfgDefault = { scale: 100, accent: '#5eead4', anim: true, opacity: 97, lx: 0.94, ly: 0.5, cols: 3, tapLevel: 1, autoPriv: false, autoOn: [], fakeLoc: null, proxy: '', privToast: true, navMode: 'waspada', adCosmetic: true, adPopup: true, adOverlay: true, leaveLock: true, leaveTitle: true, leavePause: false, leaveBlur: false, profiles: null };
  const cfg = Object.assign({}, cfgDefault, LS.get('cfg', {}));
  const saveCfg = () => LS.set('cfg', cfg);


  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on') && typeof v === 'function') e[k] = v;
      else if (k === 'value') e.value = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    // append dan replaceChildren milik elemen buatan sendiri mengabaikan null, undefined, dan false
    const safeKids = (a) => a.flat(Infinity).filter((k) => k != null && k !== false);
    const nAppend = Element.prototype.append, nReplace = Element.prototype.replaceChildren;
    e.append = (...k) => nAppend.apply(e, safeKids(k));
    e.replaceChildren = (...k) => nReplace.apply(e, safeKids(k));
    kids.flat().forEach((c) => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return e;
  };
  const abs = (u) => { try { return new URL(u, document.baseURI).href; } catch (e) { return String(u); } };
  const fmtBytes = (n) => {
    if (n == null || isNaN(n)) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(2) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  };
  const fmtMs = (ms) => (ms == null || isNaN(ms) ? '—' : ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(2) + ' s');
  const fmtDur = (s) => {
    if (!isFinite(s)) return 'langsung';
    s = Math.round(s);
    const m = Math.floor(s / 60), ss = String(s % 60).padStart(2, '0');
    return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  };
  const byteLen = (s) => new Blob([s]).size;
  const shortUrl = (u) => {
    if (u.startsWith('data:')) return u.slice(0, 48) + '… (data URI ~' + fmtBytes(Math.round(u.length * 0.75)) + ')';
    return u;
  };
  const urlParts = (u) => {
    try {
      const x = new URL(u);
      return { host: x.host, path: x.pathname + x.search + x.hash, origin: x.origin };
    } catch (e) { return { host: '', path: u, origin: '' }; }
  };
  const IMG_EXT = 'png jpg jpeg gif webp avif svg bmp ico apng'.split(' ');
  const VID_EXT = 'mp4 webm mov m4v ogv mkv'.split(' ');
  const AUD_EXT = 'mp3 wav ogg oga m4a aac flac opus weba'.split(' ');
  const FONT_EXT = 'woff woff2 ttf otf eot'.split(' ');
  function guessType(url, ctype, init) {
    const c = (ctype || '').toLowerCase();
    if (c.startsWith('image/')) return 'image';
    if (c.startsWith('video/')) return 'video';
    if (c.startsWith('audio/')) return 'audio';
    if (/javascript|ecmascript/.test(c)) return 'script';
    if (c.includes('css')) return 'style';
    if (c.includes('json')) return 'json';
    if (c.includes('html')) return 'html';
    if (c.includes('font')) return 'font';
    if (c.startsWith('text/') || c.includes('xml')) return 'text';
    url = String(url || '');
    if (url.startsWith('data:')) {
      const m = url.slice(5).split(/[;,]/)[0];
      return m ? guessType('', m, init) : 'other';
    }
    let ext = '';
    try { ext = new URL(url, document.baseURI).pathname.split('.').pop().toLowerCase(); } catch (e) {}
    if (IMG_EXT.includes(ext)) return 'image';
    if (VID_EXT.includes(ext)) return 'video';
    if (AUD_EXT.includes(ext)) return 'audio';
    if (FONT_EXT.includes(ext)) return 'font';
    if (ext === 'js' || ext === 'mjs') return 'script';
    if (ext === 'css') return 'style';
    if (ext === 'json') return 'json';
    if (ext === 'html' || ext === 'htm') return 'html';
    if (['txt', 'xml', 'md', 'csv'].includes(ext)) return 'text';
    if (init === 'img' || init === 'image') return 'image';
    if (init === 'audio') return 'audio';
    if (init === 'video') return 'video';
    if (init === 'script') return 'script';
    if (init === 'css') return 'style';
    if (init === 'iframe' || init === 'frame') return 'html';
    return 'other';
  }
  const isTextCt = (c) => /json|text|xml|javascript|ecmascript|html|css|svg|x-www-form-urlencoded|graphql/i.test(c || '');
  const MIME_EXT = {
    'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/avif': 'avif',
    'video/mp4': 'mp4', 'video/webm': 'webm', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a',
    'text/html': 'html', 'text/css': 'css', 'application/json': 'json', 'application/javascript': 'js', 'text/javascript': 'js', 'text/plain': 'txt'
  };
  function fileNameFrom(url, ctype) {
    let n = '';
    try {
      if (!/^(data|blob):/.test(url)) n = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || '');
    } catch (e) {}
    if (!n) n = 'file-' + Date.now();
    if (!/\.[a-z0-9]{2,5}$/i.test(n)) {
      let mime = (ctype || '').split(';')[0].trim();
      if (!mime && url.startsWith('data:')) mime = url.slice(5).split(/[;,]/)[0];
      if (MIME_EXT[mime]) n += '.' + MIME_EXT[mime];
    }
    return n.slice(0, 120);
  }
  const prettify = (text, hint) => {
    const t = String(text).trim();
    if ((hint && /json/i.test(hint)) || /^[\[{]/.test(t)) {
      try { return JSON.stringify(JSON.parse(t), null, 2); } catch (e) {}
    }
    return text;
  };
  function headersToObj(hd) {
    const o = {};
    if (!hd) return o;
    try {
      if (typeof Headers !== 'undefined' && hd instanceof Headers) hd.forEach((v, k) => (o[k] = v));
      else if (Array.isArray(hd)) hd.forEach(([k, v]) => (o[k] = v));
      else Object.assign(o, hd);
    } catch (e) {}
    return o;
  }
  function describeBody(b) {
    if (b == null) return null;
    try {
      if (typeof b === 'string') return b;
      if (typeof URLSearchParams !== 'undefined' && b instanceof URLSearchParams) return b.toString();
      if (typeof FormData !== 'undefined' && b instanceof FormData) {
        const a = [];
        b.forEach((v, k) => a.push(k + '=' + (typeof File !== 'undefined' && v instanceof File ? `[File ${v.name} ${fmtBytes(v.size)}]` : v)));
        return a.join('\n');
      }
      if (b instanceof Blob) return `[Blob ${b.type || '?'} ${fmtBytes(b.size)}]`;
      if (b instanceof ArrayBuffer) return `[ArrayBuffer ${fmtBytes(b.byteLength)}]`;
      if (ArrayBuffer.isView(b)) return `[TypedArray ${fmtBytes(b.byteLength)}]`;
    } catch (e) {}
    return String(b);
  }
  function cssPath(el) {
    const parts = [];
    while (el && el.nodeType === 1 && el !== document.documentElement) {
      if (el.id) { parts.unshift('#' + CSS.escape(el.id)); break; }
      let s = el.tagName.toLowerCase();
      const p = el.parentElement;
      if (p) {
        const sib = [...p.children].filter((c) => c.tagName === el.tagName);
        if (sib.length > 1) s += `:nth-of-type(${sib.indexOf(el) + 1})`;
      }
      parts.unshift(s);
      el = p;
    }
    return parts.join(' > ');
  }

  // --- 2. SHADOW DOM HOST ---
  const host = document.createElement('div');
  host.id = '__edge_devtools_host';
  host.setAttribute('contenteditable', 'false');
  Object.assign(host.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '2147483647', userSelect: 'none', webkitUserSelect: 'none'
  });
  // z-index: batas maksimum browser = 2147483647 (angka lebih besar otomatis dipotong ke nilai ini).
  // Supaya tetap menang dari elemen lain yang juga memakai nilai itu, host dimasukkan ke TOP LAYER (popover),
  // yang selalu di atas semua z-index.
  host.style.setProperty('z-index', '2147483647', 'important');
  host.setAttribute('popover', 'manual');
  Object.assign(host.style, { margin: '0', padding: '0', border: '0', background: 'transparent', overflow: 'visible', maxWidth: 'none', maxHeight: 'none' });
  document.documentElement.appendChild(host);
  const shadow = host.attachShadow({ mode: 'open' });
  const liftToTop = () => {
    try {
      if (!host.showPopover) return;
      if (host.matches(':popover-open')) host.hidePopover();
      host.showPopover();
    } catch (e) {}
  };
  liftToTop();
  try {
    // Kalau halaman membuka <dialog> / popover baru, naikkan lagi (kecuali sedang mengetik di DevTools)
    const lift = (muts) => {
      const hit = muts.some((m) => (m.type === 'attributes' && m.target.tagName === 'DIALOG') ||
        [...m.addedNodes].some((n) => n.nodeType === 1 && n !== host && (n.matches('dialog,[popover]') || n.querySelector('dialog,[popover]'))));
      if (hit && !host.matches(':focus-within')) setTimeout(liftToTop, 30);
    };
    const mo = new MutationObserver(lift);
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    onCleanup(() => mo.disconnect());
    listen(document, 'toggle', (e) => { if (e.target !== host && !host.matches(':focus-within')) setTimeout(liftToTop, 30); }, true);
  } catch (e) {}

  // --- STYLE (tema gelap saja) ---
  const UI_CSS = `
:host{all:initial}
*,*::before,*::after{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
[hidden]{display:none!important}
.root{--s:1;--bg:#0b0f14;--bg2:#121820;--bg3:#1a222d;--bg4:#232e3c;--line:#2b3644;--tx:#e9eef5;--mu:#97a5b7;--ac:#5eead4;--acs:rgba(94,234,212,.13);--ok:#4ade80;--warn:#fbbf24;--bad:#f87171;--info:#60a5fa;--op:.97;
  position:fixed;inset:0;pointer-events:none;color:var(--tx);color-scheme:dark;-webkit-text-size-adjust:100%;
  font:400 calc(16px*var(--s))/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",Arial,sans-serif;user-select:none;-webkit-user-select:none}
button,input,select,textarea{font:inherit;color:inherit}
button{cursor:pointer;touch-action:manipulation}
svg{width:1.25em;height:1.25em;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
.i{display:inline-flex;align-items:center;justify-content:center}
.mono,pre,textarea,.code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace}
::-webkit-scrollbar{width:.5em;height:.5em}::-webkit-scrollbar-thumb{background:var(--bg4);border-radius:1em}

/* peluncur */
.launcher{position:fixed;width:3.4em;height:3.4em;border-radius:50%;background:var(--bg3);border:1px solid var(--line);color:var(--ac);display:flex;align-items:center;justify-content:center;pointer-events:auto;box-shadow:0 8px 24px rgba(0,0,0,.5);touch-action:none;opacity:.92;transition:opacity .2s,transform .2s;padding:0}
.launcher svg{width:1.5em;height:1.5em}
.launcher.hide{opacity:0;transform:scale(.6);pointer-events:none}
#hl{position:fixed;display:none;border:2px solid var(--ac);background:var(--acs);pointer-events:none;border-radius:3px;box-shadow:0 0 0 9999px rgba(0,0,0,.18)}
#fps{position:fixed;top:calc(.6em + env(safe-area-inset-top,0px));left:.6em;padding:.25em .6em;border-radius:.5em;background:rgba(0,0,0,.75);color:var(--ok);font:700 .85em ui-monospace,Menlo,monospace;display:none;pointer-events:none}
.tapdot{position:fixed;width:2.4em;height:2.4em;margin:-1.2em 0 0 -1.2em;border-radius:50%;border:3px solid var(--ac);background:var(--acs);pointer-events:none;animation:tap .6s ease-out forwards}
@keyframes tap{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}

/* panel utama */
.panel{position:fixed;inset:0;display:flex;flex-direction:column;overflow:hidden;overflow:clip;background:rgba(11,15,20,var(--op));backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);pointer-events:auto;
  opacity:0;visibility:hidden;transform:translateY(2.5%);transition:opacity .22s,transform .28s cubic-bezier(.2,.8,.2,1),visibility 0s .28s}
.panel.open{opacity:1;visibility:visible;transform:none;transition:opacity .22s,transform .28s cubic-bezier(.2,.8,.2,1),visibility 0s}
.panel.peek{opacity:.07!important}
@media(min-width:900px){.panel{inset:3vh 5vw;border:1px solid var(--line);border-radius:1.1em}}
.noanim .panel,.noanim .view,.noanim .sheet,.noanim .dim,.noanim .dlg,.noanim .sw,.noanim .sw::after{transition:none!important;animation:none!important}

.top{display:flex;align-items:center;gap:.5em;padding:calc(.55em + env(safe-area-inset-top,0px)) .8em .55em;border-bottom:1px solid var(--line);background:rgba(18,24,32,.92)}
.ttl{flex:1;min-width:0;font-weight:700;font-size:1.12em;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ttl small{display:block;font-weight:400;font-size:.7em;color:var(--mu);margin-top:.15em;overflow:hidden;text-overflow:ellipsis}
.ttl b{color:var(--ac)}
.ibtn{width:2.8em;height:2.8em;border-radius:.8em;border:1px solid var(--line);background:var(--bg3);display:inline-flex;align-items:center;justify-content:center;flex:none;padding:0}
.ibtn:active,.btn:active,.chip:active{transform:scale(.97);background:var(--bg4)}
.ibtn.bad{color:var(--bad)}

.stage{position:relative;flex:1;min-height:0;overflow:hidden;overflow:clip}
.view{position:absolute;inset:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:1em;padding-bottom:calc(1.2em + env(safe-area-inset-bottom,0px));transition:transform .26s cubic-bezier(.2,.8,.2,1),opacity .22s}
.view.home.away{transform:translateX(-5%);opacity:0;pointer-events:none;visibility:hidden;transition:transform .26s,opacity .22s,visibility 0s .26s}
.view.page{display:flex;flex-direction:column;gap:.75em;background:transparent}
.view.page.enter,.view.page.leave{transform:translateX(7%);opacity:0}
.view.page.leave{pointer-events:none}
.view.fit{overflow:hidden}
.view.page>*:not(.scroll):not(.logbox):not(.wv){flex-shrink:0}
.scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}

/* beranda */
.search{position:relative;margin-bottom:.7em}
.search input{padding-left:2.7em;min-height:3em}
.search .i{position:absolute;left:.85em;top:50%;transform:translateY(-50%);color:var(--mu)}
.chips{display:flex;gap:.45em;overflow-x:auto;scrollbar-width:none;padding:.1em 0 .2em}
.chips::-webkit-scrollbar{display:none}
.chip{min-height:2.5em;padding:0 1em;border-radius:99em;border:1px solid var(--line);background:var(--bg2);color:var(--mu);font-weight:600;font-size:.92em;white-space:nowrap;flex:none}
.chip.on{background:var(--acs);border-color:var(--ac);color:var(--ac)}
.strip{display:flex;align-items:center;gap:.6em;justify-content:space-between;margin:.6em 0 0;padding:.6em .8em;border-radius:.8em;background:var(--acs);border:1px solid var(--ac);color:var(--ac);font-weight:600}
.sec{margin-top:1.3em}
.sec-h{display:flex;align-items:center;gap:.65em;margin:0 0 .65em .15em}
.sec-h .i{color:var(--ac)}
.sec-h h2{margin:0;font-size:1.05em;font-weight:700;line-height:1.2}
.sec-h p{margin:.1em 0 0;font-size:.82em;color:var(--mu)}
.grid{display:grid;gap:.6em;grid-template-columns:repeat(auto-fill,minmax(min(100%,19em),1fr))}
.tile{display:flex;align-items:center;gap:.85em;width:100%;text-align:left;padding:.75em .85em;min-height:4.4em;background:var(--bg2);border:1px solid var(--line);border-radius:.95em;transition:border-color .2s,background .2s}
.tile:active{background:var(--bg3)}
.tile.on{border-color:var(--ac);background:linear-gradient(var(--acs),var(--acs)),var(--bg2)}
.tile .ibox{width:2.7em;height:2.7em;border-radius:.75em;background:var(--bg3);display:flex;align-items:center;justify-content:center;color:var(--ac);flex:none}
.tile.on .ibox{background:var(--acs)}
.tile .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:.1em}
.tile .tx b{font-weight:650}
.tile .tx span{font-size:.84em;color:var(--mu);line-height:1.35}
.tile .chev{color:var(--mu)}
.badge{min-width:1.7em;height:1.7em;padding:0 .5em;border-radius:99em;background:var(--bg4);font-size:.78em;font-weight:700;display:none;align-items:center;justify-content:center}
.badge.show{display:inline-flex}.badge.err{background:var(--bad);color:#1c0606}
.sw{width:3.1em;height:1.75em;border-radius:99em;background:var(--bg4);border:1px solid var(--line);position:relative;flex:none;transition:background .2s,border-color .2s}
.sw::after{content:"";position:absolute;top:.18em;left:.18em;width:1.2em;height:1.2em;border-radius:50%;background:#9aa8ba;transition:transform .2s,background .2s}
.sw.on{background:var(--ac);border-color:var(--ac)}
.sw.on::after{transform:translateX(1.32em);background:#04201c}
.empty{padding:2em 1em;text-align:center;color:var(--mu)}

/* komponen umum */
.row{display:flex;gap:.5em;align-items:center;flex-wrap:wrap}
.row.nw{flex-wrap:nowrap}
.col{display:flex;flex-direction:column;gap:.65em}
.grow{flex:1;min-width:0}
.between{justify-content:space-between}
.muted{color:var(--mu);font-size:.88em}
.ok{color:var(--ok)}.warn{color:var(--warn)}.bad{color:var(--bad)}.ac{color:var(--ac)}
.card{background:var(--bg2);border:1px solid var(--line);border-radius:.9em;padding:.85em;display:flex;flex-direction:column;gap:.6em}
.card h3{margin:0;font-size:1em}
.note{padding:.7em .85em;border-radius:.8em;background:rgba(96,165,250,.1);border:1px solid rgba(96,165,250,.35);color:#bcd7fb;font-size:.88em;line-height:1.5}
.note.warn{background:rgba(251,191,36,.09);border-color:rgba(251,191,36,.4);color:#f6dc9a}
.field{display:flex;flex-direction:column;gap:.3em}
.lbl{font-size:.85em;color:var(--mu);font-weight:600}
input,select,textarea{width:100%;background:#0a0e13;border:1px solid var(--line);border-radius:.7em;padding:.6em .8em;min-height:2.9em;outline:none;user-select:text;-webkit-user-select:text}
textarea{resize:vertical;line-height:1.5;font-size:.9em;min-height:6.5em}
input:focus,select:focus,textarea:focus{border-color:var(--ac);box-shadow:0 0 0 3px var(--acs)}
input[type=range]{padding:0;min-height:2em;accent-color:var(--ac)}
input[type=checkbox]{width:1.4em;height:1.4em;min-height:0;accent-color:var(--ac)}
.btn{min-height:2.85em;padding:0 1em;border-radius:.75em;border:1px solid var(--line);background:var(--bg3);font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:.5em;white-space:nowrap}
.btn.pri{background:var(--ac);border-color:var(--ac);color:#04201c}
.btn.ok{background:rgba(74,222,128,.13);border-color:rgba(74,222,128,.5);color:var(--ok)}
.btn.bad{background:rgba(248,113,113,.12);border-color:rgba(248,113,113,.5);color:var(--bad)}
.btn.sm{min-height:2.3em;padding:0 .8em;font-size:.9em}
.btn.full{width:100%}
.btn:disabled{opacity:.45}
.seg{display:flex;background:var(--bg2);border:1px solid var(--line);border-radius:.8em;padding:.2em;gap:.2em}
.seg button{flex:1;min-height:2.4em;border:0;border-radius:.6em;background:transparent;color:var(--mu);font-weight:600;font-size:.92em;padding:0 .5em}
.seg button.on{background:var(--acs);color:var(--ac)}
.list{display:flex;flex-direction:column;gap:.5em}
.item{background:var(--bg2);border:1px solid var(--line);border-radius:.85em;padding:.65em .8em;display:flex;gap:.7em;align-items:center;text-align:left;width:100%}
button.item:active{background:var(--bg3)}
.item .main{flex:1;min-width:0}
.item .t1{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.item .t2{font-size:.84em;color:var(--mu);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.item.wrap .t1,.item.wrap .t2{white-space:normal;overflow-wrap:anywhere}
.item.col{flex-direction:column;align-items:stretch;gap:.5em}
.pill{display:inline-block;padding:.12em .6em;border-radius:99em;font-size:.76em;font-weight:700;background:var(--bg4);color:var(--mu);border:1px solid var(--line);white-space:nowrap}
.pill.ok{color:var(--ok);border-color:rgba(74,222,128,.45)}.pill.warn{color:var(--warn);border-color:rgba(251,191,36,.45)}
.pill.bad{color:var(--bad);border-color:rgba(248,113,113,.45)}.pill.info{color:var(--info);border-color:rgba(96,165,250,.45)}.pill.ac{color:var(--ac);border-color:var(--ac)}
.kv{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:.8em;overflow:hidden;background:var(--bg2)}
.kv div{display:flex;gap:.8em;padding:.5em .8em;border-bottom:1px solid var(--line);align-items:baseline}
.kv div:last-child{border-bottom:0}
.kv span{flex:0 0 32%;color:var(--mu);font-size:.86em}
.kv b{flex:1;min-width:0;font-weight:500;word-break:break-all;user-select:text;-webkit-user-select:text}
pre.code{margin:0;padding:.75em;background:#0a0e13;border:1px solid var(--line);border-radius:.75em;font-size:.82em;line-height:1.55;white-space:pre-wrap;word-break:break-word;overflow:auto;user-select:text;-webkit-user-select:text}
.sub{margin:.4em 0 0;font-size:.82em;font-weight:700;color:var(--mu);text-transform:uppercase;letter-spacing:.06em}
.logbox{flex:1;min-height:10em;overflow:auto;background:#0a0e13;border:1px solid var(--line);border-radius:.8em;padding:.4em;overscroll-behavior:contain}
.lg{font:.84em/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:.35em .6em;border-left:3px solid var(--line);white-space:pre-wrap;word-break:break-word;user-select:text;-webkit-user-select:text}
.lg.info{border-color:var(--info)}.lg.warn{border-color:var(--warn);color:var(--warn)}.lg.error{border-color:var(--bad);color:var(--bad)}.lg.cmd{border-color:var(--ac);color:var(--ac)}
.logbox[data-f=log] .lg:not(.log),.logbox[data-f=info] .lg:not(.info,.cmd),.logbox[data-f=warn] .lg:not(.warn),.logbox[data-f=error] .lg:not(.error){display:none}
.mth{font-weight:800;font-size:.72em;min-width:3.2em;text-align:center;padding:.2em .3em;border-radius:.4em;background:var(--bg4)}
.mth.GET{color:var(--info)}.mth.POST{color:var(--ok)}.mth.PUT,.mth.PATCH{color:var(--warn)}.mth.DELETE{color:var(--bad)}.mth.WS{color:var(--ac)}
.mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(10em,1fr));gap:.6em}
.mcard{background:var(--bg2);border:1px solid var(--line);border-radius:.85em;overflow:hidden;display:flex;flex-direction:column;text-align:left;padding:0}
.mprev{aspect-ratio:1;background:#0a0e13 repeating-conic-gradient(#141b23 0% 25%,#0d1218 0% 50%) 50%/16px 16px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.mprev img,.mprev video{max-width:100%;max-height:100%;object-fit:contain}
.mprev audio{width:92%}
.mprev.big{aspect-ratio:auto;min-height:12em;border-radius:.8em;border:1px solid var(--line)}
.mprev.big img,.mprev.big video{max-height:60vh}
.minfo{padding:.5em .65em;font-size:.8em;color:var(--mu)}
.minfo b{display:block;color:var(--tx);font-size:1.05em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.prev-err{color:var(--warn);font-size:.82em;padding:.6em;text-align:center}
.wv{flex:1;min-height:14em;border:1px solid var(--line);border-radius:.8em;overflow:hidden;background:#fff;position:relative}
.wv iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}
.swatch{width:2.2em;height:2.2em;border-radius:.5em;border:1px solid var(--line);flex:none}
.drop{border:2px dashed var(--line);border-radius:1em;padding:1.4em 1em;text-align:center;display:flex;flex-direction:column;gap:.4em;align-items:center;background:var(--bg2)}
.drop.over{border-color:var(--ac);background:var(--acs)}

/* menu grid */
.ggrid{display:grid;gap:.6em;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr))}
@media(min-width:900px){.ggrid{grid-template-columns:repeat(auto-fill,minmax(9.5em,1fr))}}
.gt{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:.45em;padding:.85em .35em .75em;min-height:6.9em;background:var(--bg2);border:1px solid var(--line);border-radius:1em;text-align:center;transition:border-color .2s,background .2s}
.gt:active{background:var(--bg3)}
.gt.on{border-color:var(--ac);background:linear-gradient(var(--acs),var(--acs)),var(--bg2)}
.gi{width:2.7em;height:2.7em;border-radius:.8em;background:var(--bg3);display:flex;align-items:center;justify-content:center;color:var(--ac);flex:none}
.gi svg{width:1.35em;height:1.35em}
.gt.on .gi{background:var(--acs)}
.gn{font-size:.8em;font-weight:650;line-height:1.25;padding:0 .2em;word-break:break-word}
.gd{display:none;font-size:.7em;color:var(--mu);line-height:1.3;padding:0 .3em}
.ggrid.c2 .gd{display:block}
.gt .sw{font-size:.7em;margin-top:auto}
.gt .badge{position:absolute;top:.35em;right:.35em}
.gt.wide{grid-column:span 2;flex-direction:row;justify-content:flex-start;gap:.8em;padding:.8em;text-align:left;min-height:4.4em}
.gt.wide .gn{font-size:.95em}
.gt.wide .gd{display:block;font-size:.78em}
.gt.wide .tx{display:flex;flex-direction:column;flex:1;min-width:0}
.hint{margin:.9em .1em 0;font-size:.82em;color:var(--mu)}
#shield{position:fixed;inset:0;display:none;pointer-events:none;background:rgba(0,0,0,.3);backdrop-filter:blur(18px) brightness(.55);-webkit-backdrop-filter:blur(18px) brightness(.55);
  -webkit-mask-image:radial-gradient(circle 9em at var(--x,-999px) var(--y,-999px),transparent 0,transparent 58%,#000 100%);mask-image:radial-gradient(circle 9em at var(--x,-999px) var(--y,-999px),transparent 0,transparent 58%,#000 100%)}
.swrow{display:flex;align-items:center;gap:.7em}

/* lembar detail dari bawah */
.dim{position:absolute;inset:0;background:rgba(0,0,0,.6);opacity:0;pointer-events:none;transition:opacity .25s;z-index:3}
.dim.show{opacity:1;pointer-events:auto}
.dim.d2{z-index:6}
.sheet{position:absolute;left:max(0px,calc(50% - 31em));right:max(0px,calc(50% - 31em));bottom:0;height:92%;display:flex;flex-direction:column;background:var(--bg2);border:1px solid var(--line);border-bottom:0;border-radius:1.2em 1.2em 0 0;transform:translateY(106%);transition:transform .3s cubic-bezier(.2,.8,.2,1);z-index:4;box-shadow:0 -10px 40px rgba(0,0,0,.5)}
.sheet.show{transform:none}
.sh-head{padding:.4em .9em .6em;border-bottom:1px solid var(--line)}
.sh-grab{width:2.6em;height:.3em;border-radius:1em;background:var(--bg4);margin:.1em auto .6em}
.sh-row{display:flex;align-items:center;gap:.6em}
#sh-title{flex:1;min-width:0;font-weight:700;word-break:break-all;line-height:1.3;max-height:3.9em;overflow:hidden}
#sh-sub{margin-top:.3em;font-size:.82em;color:var(--mu)}
#sh-act{display:flex;gap:.45em;overflow-x:auto;padding:.6em .9em 0;scrollbar-width:none}
#sh-act::-webkit-scrollbar,#sh-tabs::-webkit-scrollbar{display:none}
#sh-tabs{display:flex;gap:.45em;overflow-x:auto;padding:.6em .9em 0;scrollbar-width:none}
#sh-body{flex:1;min-height:0;overflow:auto;padding:.9em;padding-bottom:calc(1.2em + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}

/* dialog konfirmasi */
.dlg{position:absolute;left:50%;top:50%;width:min(92%,26em);transform:translate(-50%,-46%) scale(.96);opacity:0;pointer-events:none;background:var(--bg2);border:1px solid var(--line);border-radius:1em;padding:1.1em;transition:opacity .2s,transform .2s;z-index:7;display:flex;flex-direction:column;gap:.7em}
.dlg.show{opacity:1;pointer-events:auto;transform:translate(-50%,-50%)}
.dlg h3{margin:0;font-size:1.1em}
.dlg p{margin:0;color:var(--mu);line-height:1.5}
.dlg .row{justify-content:flex-end;margin-top:.3em}
.toast{position:fixed;left:50%;bottom:calc(1.4em + env(safe-area-inset-bottom,0px));transform:translate(-50%,16px);background:var(--bg4);border:1px solid var(--line);color:var(--tx);padding:.65em 1.1em;border-radius:99em;font-weight:600;font-size:.92em;opacity:0;pointer-events:none;transition:opacity .22s,transform .22s;max-width:90%;text-align:center;z-index:20;box-shadow:0 8px 24px rgba(0,0,0,.5)}
.toast.show{opacity:1;transform:translate(-50%,0)}
`;
  const accentSoft = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 'rgba(94,234,212,.13)'; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},.14)`; };


  const UI_CSS2 = `
/* jendela melayang */
.floats{position:fixed;inset:0;pointer-events:none}
.fw{position:absolute;display:flex;flex-direction:column;min-width:15em;min-height:5em;background:var(--bg2);border:1px solid var(--line);border-radius:1em;box-shadow:0 14px 44px rgba(0,0,0,.65);pointer-events:auto;overflow:hidden}
.fw.max{inset:0!important;width:auto!important;height:auto!important;border-radius:0}
.fw.min{height:auto!important;min-height:0}
.fw.min .fwb,.fw.min .fw-rs{display:none}
.fw-h{display:flex;align-items:center;gap:.35em;padding:.3em .4em .3em .8em;background:var(--bg3);border-bottom:1px solid var(--line);touch-action:none;cursor:grab;user-select:none}
.fw-t{flex:1;min-width:0;font-weight:700;font-size:.9em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;gap:.5em;align-items:center}
.fw-t svg{color:var(--ac)}
.fw-h .ibtn{width:2.3em;height:2.3em;border-radius:.6em}
.fwb{flex:1;min-height:0;overflow:auto;padding:.8em;display:flex;flex-direction:column;gap:.7em;overscroll-behavior:contain}
.fwb>*{flex-shrink:0}
.fwb>.scroll,.fwb>.logbox,.fwb>.wv{flex-shrink:1}
.fw-rs{position:absolute;right:0;bottom:0;width:1.9em;height:1.9em;touch-action:none;cursor:nwse-resize;background:linear-gradient(135deg,transparent 52%,var(--mu) 52%,var(--mu) 58%,transparent 58%,transparent 72%,var(--mu) 72%,var(--mu) 78%,transparent 78%)}
#cover{position:fixed;inset:0;display:none;z-index:99;background:#05070a;align-items:center;justify-content:center;text-align:center;color:var(--mu);pointer-events:auto;padding:2em}
#cover.show{display:flex}
#cover .cv{display:flex;flex-direction:column;align-items:center;gap:.6em}
#cover svg{width:2.6em;height:2.6em;color:var(--ac)}
`;

  const UI_CSS3 = `
/* nilai dan konsol ala Eruda */
.vs{color:#9ece6a;white-space:pre-wrap;word-break:break-word}.vn{color:#ff9e64}.vb{color:#bb9af7}.vk{color:#7a88a1}.vf{color:#e0af68}.vkey{color:#7dcfff}
.ot{display:block;min-width:0}
.oh{display:flex;align-items:baseline;gap:.35em;width:100%;text-align:left;background:none;border:0;padding:.1em 0;color:inherit;font:inherit;min-width:0}
.oh .car{display:inline-block;width:.8em;height:.8em;flex:none;color:var(--mu);transition:transform .15s;position:relative;align-self:center}
.oh .car::before{content:"";position:absolute;left:.15em;top:.1em;border:.28em solid transparent;border-left:.4em solid currentColor}
.oh.open .car{transform:rotate(90deg)}
.oh .ol{color:#7dcfff;flex:none}
.oh .op{color:var(--mu);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.ok{margin-left:.9em;border-left:1px dashed var(--line);padding-left:.55em}
.orow{display:flex;gap:.4em;align-items:baseline;padding:.05em 0;min-width:0}
.orow>.vkey{flex:none}
.orow>.ot,.orow>span{min-width:0}
.cons .cl{padding:.4em .55em;border-bottom:1px solid #131a22;border-left:3px solid transparent;font:.84em/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;position:relative;user-select:text;-webkit-user-select:text}
.cons .cl.info{border-left-color:var(--info);background:rgba(96,165,250,.05)}
.cons .cl.warn{border-left-color:var(--warn);background:rgba(251,191,36,.07)}
.cons .cl.error{border-left-color:var(--bad);background:rgba(248,113,113,.08)}
.cons .cl.cmd{border-left-color:var(--ac);color:var(--ac)}
.cons .cl.result{border-left-color:#475569}
.cons .cl.cmd::before{content:"> ";color:var(--ac)}
.cons .cl.result::before{content:"<= ";color:var(--mu)}
.cons .cl .cr{display:flex;gap:.5em;align-items:flex-start}
.cons .cl .cb{flex:1;min-width:0;white-space:pre-wrap;word-break:break-word}
.cons .cl .ct{color:#5b6b80;flex:none;font-size:.85em}
.cons .cl .cs{color:#5b6b80;flex:none;font-size:.82em;max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cons .cl .cc{background:var(--bg4);color:var(--tx);border-radius:99em;padding:0 .5em;font-size:.8em;flex:none}
.cons.hidetime .ct{display:none}
.cd{margin:.4em 0 .2em;padding:.5em;background:#0d131a;border:1px solid var(--line);border-radius:.6em;display:flex;flex-direction:column;gap:.4em;white-space:normal}
.cd pre{margin:0;white-space:pre-wrap;word-break:break-all;color:#c7d2e0}
.tbl{overflow:auto;max-width:100%}
.tbl table{border-collapse:collapse;font-size:.9em}
.tbl td,.tbl th{border:1px solid var(--line);padding:.15em .5em;text-align:left;white-space:nowrap}
.tbl th{background:var(--bg3);color:var(--mu)}
.sug{display:flex;gap:.35em;overflow-x:auto;scrollbar-width:none;padding:.1em 0}
.sug::-webkit-scrollbar{display:none}
.sug button{flex:none;min-height:2.1em;padding:0 .7em;border-radius:.5em;border:1px solid var(--line);background:var(--bg3);font:.85em ui-monospace,Menlo,monospace;color:#7dcfff}
/* pohon html */
.tree{background:#0a0e13;border:1px solid var(--line);border-radius:.8em;padding:.5em .3em;font:.85em/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;user-select:text;-webkit-user-select:text;white-space:nowrap}
.tree.wrap{white-space:pre-wrap;word-break:break-all}
.trow{display:block;padding:.1em .3em .1em 0;border-radius:.3em;min-height:1.7em}
.tk{margin-left:1.15em;border-left:1px solid #1b2430;padding-left:.35em}
.carr,.car0{display:inline-block;width:1.4em;text-align:center;color:var(--mu);cursor:pointer;vertical-align:middle}
.carr::before{content:"";display:inline-block;border:.3em solid transparent;border-left:.45em solid currentColor;transition:transform .15s}
.carr.on::before{transform:rotate(90deg) translate(.12em,-.12em)}
.trow.o .tel{display:none}
.trow.sel{background:var(--acs)}
.trow.hit{outline:1px solid var(--warn)}
.tn{color:#7aa2f7}.ta{color:#e0af68}.tv{color:#9ece6a}.tp{color:#5b6b80}.tt{color:#c0caf5}.tc{color:#5b6b80;font-style:italic}
/* dialog tanya (di luar panel) */
.adim{position:fixed;inset:0;background:rgba(0,0,0,.6);display:none;pointer-events:auto;z-index:50}
.adlg{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92%,27em);max-height:88vh;overflow:auto;background:var(--bg2);border:1px solid var(--line);border-radius:1em;padding:1.1em;z-index:51;display:none;flex-direction:column;gap:.7em;pointer-events:auto;box-shadow:0 20px 60px rgba(0,0,0,.7)}
.adim.show{display:block}.adlg.show{display:flex}
.adlg h3{margin:0;font-size:1.1em}.adlg p{margin:0;color:var(--mu);line-height:1.5}
.adlg .btnrow{display:flex;flex-direction:column;gap:.5em}
.swrow{display:flex;align-items:center;gap:.6em}
/* pemutar, penampil gambar, editor, pengelola berkas */
.pl{display:flex;flex-direction:column;gap:.6em;background:#0a0e13;border:1px solid var(--line);border-radius:.9em;padding:.5em;position:relative}
.pl:fullscreen{background:#000;justify-content:center;border:0;border-radius:0;padding:1em}
.pl-stage{position:relative;display:flex;align-items:center;justify-content:center;min-height:9em;background:#000;border-radius:.6em;overflow:hidden}
.pl-stage video{max-width:100%;max-height:58vh;width:100%;display:block}
.pl:fullscreen .pl-stage video{max-height:78vh}
.pl-art{padding:2em;color:var(--ac)}.pl-art svg{width:4em;height:4em}
.sk{position:relative;height:1.7em;display:flex;align-items:center;touch-action:none;cursor:pointer}
.sk-t{position:absolute;left:0;right:0;height:.38em;background:var(--bg4);border-radius:1em;overflow:hidden}
.sk-b{position:absolute;left:0;top:0;bottom:0;background:#3a4a5e;width:0}
.sk-f{position:absolute;left:0;top:0;bottom:0;background:var(--ac);width:0}
.sk-k{position:absolute;top:50%;left:0;width:1em;height:1em;margin:-.5em 0 0 -.5em;border-radius:50%;background:var(--ac);box-shadow:0 0 0 .25em var(--acs)}
.pl-r{display:flex;align-items:center;gap:.4em;flex-wrap:wrap;justify-content:center}
.ibtn.big{width:3.4em;height:3.4em;border-radius:50%;background:var(--ac);color:#04201c;border-color:var(--ac)}
.pl-time{font:.8em ui-monospace,Menlo,monospace;color:var(--mu);min-width:6em;text-align:center}
.vol{width:5.5em}
.iv{position:relative;height:56vh;min-height:14em;background:#0a0e13 repeating-conic-gradient(#141b23 0% 25%,#0d1218 0% 50%) 50%/16px 16px;border:1px solid var(--line);border-radius:.8em;overflow:hidden;touch-action:none}
.iv img{position:absolute;left:0;top:0;max-width:none;transform-origin:0 0;user-select:none;-webkit-user-drag:none}
.ed{width:100%;flex:1;min-height:14em;font:.85em/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre;overflow:auto;tab-size:2;resize:none;background:#0a0e13}
.ed.wrap{white-space:pre-wrap}
.fm-crumb{display:flex;align-items:center;gap:.25em;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap}
.fm-crumb::-webkit-scrollbar{display:none}
.fm-crumb button{flex:none;min-height:2.2em;padding:0 .65em;border-radius:.5em;border:1px solid var(--line);background:var(--bg2);color:var(--tx);font-size:.9em}
.fm-chk{width:1.55em;height:1.55em;border-radius:.4em;border:2px solid var(--mu);flex:none;display:flex;align-items:center;justify-content:center;color:transparent}
.fm-chk.on{background:var(--ac);border-color:var(--ac);color:#04201c}
.fm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(7.5em,1fr));gap:.55em}
.fm-card{display:flex;flex-direction:column;align-items:center;gap:.3em;padding:.5em;background:var(--bg2);border:1px solid var(--line);border-radius:.8em;text-align:center;position:relative;min-width:0}
.fm-card.sel{border-color:var(--ac);background:var(--acs)}
.fm-card .th{width:100%;aspect-ratio:1;border-radius:.6em;background:var(--bg3);display:flex;align-items:center;justify-content:center;overflow:hidden;color:var(--ac)}
.fm-card .th img{width:100%;height:100%;object-fit:cover}
.fm-card .th svg{width:2em;height:2em}
.fm-card b{font-size:.78em;font-weight:600;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fm-card .fm-chk{position:absolute;top:.4em;left:.4em;background:rgba(0,0,0,.45)}
.pbar{height:.7em;background:var(--bg4);border-radius:1em;overflow:hidden}.pbar>div{height:100%;background:var(--ac);width:0;transition:width .15s}
.selbar{display:flex;gap:.4em;flex-wrap:wrap;padding:.55em;background:var(--bg3);border:1px solid var(--ac);border-radius:.8em;align-items:center}
/* sintaks kode */
.hk{color:#bb9af7}.hs{color:#9ece6a}.hc{color:#5b6b80}.hn{color:#ff9e64}.hf{color:#7dcfff}
`;

  // --- AKAR UI ---
  const root = h('div', { class: 'root' });
  try { const sh = new CSSStyleSheet(); sh.replaceSync(UI_CSS + UI_CSS2 + UI_CSS3); shadow.adoptedStyleSheets = [sh]; } catch (e) { shadow.appendChild(h('style', { text: UI_CSS + UI_CSS2 + UI_CSS3 })); }
  shadow.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));

  const ICON = {
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/>',
    chev: '<polyline points="9 6 15 12 9 18"/>',
    back: '<polyline points="15 6 9 12 15 18"/>',
    down: '<polyline points="6 9 12 15 18 9"/>',
    close: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
    power: '<path d="M12 3v9"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M17.9 17.9A10.1 10.1 0 0 1 12 20c-6.5 0-10-8-10-8a18 18 0 0 1 5.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c6.5 0 10 8 10 8a18 18 0 0 1-2.2 3.2"/><line x1="1" y1="1" x2="23" y2="23"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="17"/><circle cx="12" cy="7.5" r=".7" fill="currentColor"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4 2.5-2.5z"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    net: '<path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/><path d="M1.5 9a15 15 0 0 1 21 0"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V3h6v3"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2.1-9.4L23 10"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2" fill="currentColor"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/><circle cx="16" cy="10" r="1.2" fill="currentColor"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    search2: '<path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3z"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="21" y1="15" x2="15" y2="21"/>',
    box: '<path d="M21 16V8l-9-5-9 5v8l9 5z"/><polyline points="3.3 7 12 12 20.7 7"/><line x1="12" y1="22" x2="12" y2="12"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    arrowup: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    arrowdown: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
    wifioff: '<line x1="1" y1="1" x2="23" y2="23"/><path d="M16.7 11.1A11 11 0 0 1 19 12.5M5 12.5a11 11 0 0 1 5.2-2.8M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
    mouse: '<path d="M5 3l14 7-6 2-2 6z"/>',
    ban: '<circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    fingerprint: '<path d="M12 11v4a6 6 0 0 1-6 6"/><path d="M8 11a4 4 0 0 1 8 0v3"/><path d="M5 12a7 7 0 0 1 14 0v2a9 9 0 0 1-3 7"/><path d="M12 3a9 9 0 0 0-9 9v3"/>',
    clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><line x1="12" y1="12" x2="19" y2="7"/>',
    touch: '<path d="M9 11V5a2 2 0 0 1 4 0v6"/><path d="M13 10a2 2 0 0 1 4 0v3a6 6 0 0 1-6 6H9a5 5 0 0 1-4-2l-2-3a2 2 0 0 1 3-2l2 2"/>',
    speed: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>',
    dropper: '<path d="M2 22l1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="M15 6l3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4z"/>',
    screen: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    watch: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="4"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    film: '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M8 3v18M16 3v18M2 9h6M16 9h6M2 15h6M16 15h6"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    archive: '<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><line x1="10" y1="12" x2="14" y2="12"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    more: '<circle cx="12" cy="5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="19" r="1.5" fill="currentColor"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.1" y2="15.9"/><line x1="14.5" y1="14.5" x2="20" y2="20"/><line x1="8.1" y1="8.1" x2="12" y2="12"/>',
    fullscreen: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    rewind: '<polygon points="11 19 2 12 11 5 11 19"/><polygon points="22 19 13 12 22 5 22 19"/>',
    forward: '<polygon points="13 19 22 12 13 5 13 19"/><polygon points="2 19 11 12 2 5 2 19"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    repeat: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    anchor: '<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="8" y1="20" x2="16" y2="20"/>'
  };
  const ic = (name) => { const s = h('span', { class: 'i' }); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[name] || ICON.info) + '</svg>'; return s; };

  root.innerHTML = `
    <div id="shield"></div>
    <div class="floats" id="floats"></div>
    <button class="launcher hide" id="launcher" aria-label="Buka Edge DevTools" type="button"></button>
    <div id="hl"></div><div id="fps">FPS</div>
    <div class="panel" id="panel" role="dialog" aria-label="Edge DevTools">
      <div class="top">
        <button class="ibtn" id="btn-back" type="button" aria-label="Kembali ke menu utama" hidden></button>
        <div class="ttl" id="ttl"></div>
        <button class="ibtn" id="btn-float" type="button" aria-label="Melayangkan di layar" hidden></button>
        <button class="ibtn" id="btn-peek" type="button" aria-label="Tahan untuk mengintip halaman"></button>
        <button class="ibtn" id="btn-hide" type="button" aria-label="Sembunyikan DevTools"></button>
        <button class="ibtn bad" id="btn-kill" type="button" aria-label="Tutup permanen"></button>
      </div>
      <div class="stage" id="stage"></div>
      <div class="dim" id="sh-dim"></div>
      <div class="sheet" id="sheet">
        <div class="sh-head">
          <div class="sh-grab"></div>
          <div class="sh-row"><div id="sh-title"></div><button class="ibtn" id="sh-x" type="button" aria-label="Tutup detail"></button></div>
          <div id="sh-sub" hidden></div>
        </div>
        <div id="sh-act" hidden></div>
        <div id="sh-tabs" hidden></div>
        <div id="sh-body"></div>
      </div>
      <div class="dim d2" id="dg-dim"></div>
      <div class="dlg" id="dlg" role="alertdialog"></div>
    </div>
    <div class="adim" id="ask-dim"></div><div class="adlg" id="ask" role="alertdialog"></div>
    <div id="cover"><div class="cv"><span id="cover-ic"></span><b>Disembunyikan demi privasi</b><span>Ketuk layar untuk membuka</span></div></div>
    <div class="toast" id="toast"></div>`;
  $('#launcher').append(ic('terminal'));
  $('#btn-back').append(ic('back'));
  $('#btn-peek').append(ic('eye'));
  $('#btn-float').append(ic('layers'));
  $('#cover-ic').append(ic('lock'));
  $('#btn-hide').append(ic('down'));
  $('#btn-kill').append(ic('power'));
  $('#sh-x').append(ic('close'));

  const panel = $('#panel'), stage = $('#stage'), launcher = $('#launcher'), ttl = $('#ttl');
  let isOpen = false, curView = 'home', selectedEl = null;
  let toastTimer = null;

  ['click', 'dblclick', 'auxclick', 'contextmenu', 'pointerdown', 'pointerup', 'pointermove', 'pointercancel', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'touchcancel',
    'keydown', 'keyup', 'keypress', 'input', 'beforeinput', 'change', 'wheel', 'focusin', 'focusout', 'select', 'paste', 'copy', 'cut'].forEach((ev) => root.addEventListener(ev, (e) => e.stopPropagation()));

  // --- KOMPONEN UI ---
  const btn = (label, fn, cls) => h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: fn }, label);
  const btnI = (name, label, fn, cls) => h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: fn }, ic(name), label ? h('span', { text: label }) : null);
  const field = (label, control) => h('label', { class: 'field' }, h('span', { class: 'lbl', text: label }), control);
  const FIELD_ATTR = { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off' };
  const input = (a) => h('input', Object.assign({}, FIELD_ATTR, a));
  const area = (a) => h('textarea', Object.assign({}, FIELD_ATTR, a));
  const empty = (t) => h('div', { class: 'empty', text: t });
  const note = (t, warn) => h('div', { class: 'note' + (warn ? ' warn' : ''), text: t });
  const sub = (t) => h('div', { class: 'sub', text: t });
  const pill = (t, cls) => h('span', { class: 'pill ' + (cls || ''), text: t });
  const kvTable = (pairs) => h('div', { class: 'kv' }, pairs.filter(([, v]) => v != null && v !== '').map(([k, v]) => h('div', {}, h('span', { text: k }), h('b', { text: String(v) }))));
  const objTable = (o) => (Object.keys(o || {}).length ? kvTable(Object.entries(o)) : h('div', { class: 'muted', text: '(tidak ada)' }));
  const codeBlock = (text, hint) => {
    const t = String(text);
    return h('pre', { class: 'code', text: t.length > 250000 ? t.slice(0, 250000) + '\n\n... (dipotong karena terlalu panjang)' : prettify(t, hint) });
  };
  function chipRow(items, initial, onChange, cls) {
    const wrap = h('div', { class: cls || 'chips' });
    const bc = cls === 'seg' ? '' : 'chip';
    let cur = initial;
    const btns = items.map(([v, l]) => h('button', { type: 'button', class: bc + (v === initial ? ' on' : ''), text: l, onclick: () => set(v) }));
    function set(v, silent) { cur = v; items.forEach(([x], i) => btns[i].classList.toggle('on', x === v)); if (!silent && onChange) onChange(v); }
    wrap.append(...btns);
    wrap.get = () => cur;
    wrap.set = set;
    return wrap;
  }
  const seg = (items, initial, onChange) => chipRow(items, initial, onChange, 'seg');
  const countLabel = (n, total, what) => h('div', { class: 'muted', text: n === total ? `${total} ${what}` : `${n} dari ${total} ${what}` });
  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

  function showToast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2300);
  }

  function releaseMedia(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('video,audio').forEach((m) => { try { m.pause(); m.removeAttribute('src'); m.load(); } catch (e) {} });
  }

  // --- LEMBAR DETAIL (muncul dari bawah) ---
  const sheet = $('#sheet'), shDim = $('#sh-dim'), shBody = $('#sh-body'), shTabs = $('#sh-tabs'), shAct = $('#sh-act');
  let sheetCtx = null;
  function openSheet(o) {
    if (sheetCtx && sheetCtx.o.onClose) { try { sheetCtx.o.onClose(); } catch (e) {} }
    releaseMedia(shBody);
    $('#sh-title').textContent = o.title || '';
    const subEl = $('#sh-sub');
    subEl.textContent = o.sub || '';
    subEl.hidden = !o.sub;
    shAct.replaceChildren(...(o.actions || []).map((a) => h('button', { type: 'button', class: 'btn sm ' + (a.cls || ''), onclick: a.fn }, a.label)));
    shAct.hidden = !(o.actions && o.actions.length);
    const secs = o.sections || [];
    sheetCtx = { o, secs };
    shTabs.replaceChildren();
    shTabs.hidden = secs.length < 2;
    if (secs.length > 1) secs.forEach((s, i) => shTabs.append(h('button', { type: 'button', class: 'chip' + (i ? '' : ' on'), text: s.name, onclick: () => showSection(i) })));
    showSection(0);
    sheet.classList.add('show');
    shDim.classList.add('show');
  }
  function showSection(i) {
    if (!sheetCtx) return;
    releaseMedia(shBody);
    shBody.replaceChildren();
    Array.from(shTabs.children).forEach((b, j) => b.classList.toggle('on', j === i));
    const box = h('div', { class: 'col' });
    shBody.append(box);
    const s = sheetCtx.secs[i];
    if (s) { try { s.build(box); } catch (e) { box.append(note('Gagal menampilkan: ' + e.message, true)); } }
    shBody.scrollTop = 0;
  }
  function closeSheet() {
    if (!sheet.classList.contains('show')) return;
    sheet.classList.remove('show');
    shDim.classList.remove('show');
    const o = sheetCtx && sheetCtx.o;
    sheetCtx = null;
    releaseMedia(shBody);
    setTimeout(() => { if (!sheetCtx) shBody.replaceChildren(); }, 320);
    if (o && o.onClose) { try { o.onClose(); } catch (e) {} }
  }
  $('#sh-x').onclick = closeSheet;
  shDim.onclick = closeSheet;

  // --- DIALOG KONFIRMASI ---
  const dlg = $('#dlg'), dgDim = $('#dg-dim');
  function closeDialog() { dlg.classList.remove('show'); dgDim.classList.remove('show'); }
  function confirmBox(o) {
    dlg.replaceChildren(...[
      h('h3', { text: o.title || 'Konfirmasi' }),
      o.text ? h('p', { text: o.text }) : null,
      o.body || null,
      h('div', { class: 'row' },
        btn(o.no || 'Batal', closeDialog),
        btn(o.yes || 'Ya', () => { closeDialog(); if (o.onYes) o.onYes(); }, o.danger ? 'bad' : 'pri'))].filter(Boolean));
    dlg.classList.add('show');
    dgDim.classList.add('show');
  }
  dgDim.onclick = closeDialog;

  function promptBox(o) {
    const inp = o.area ? area({ rows: 5, value: o.value || '' }) : input({ value: o.value || '', placeholder: o.placeholder || '' });
    const done = () => { closeDialog(); o.onOk(inp.value); };
    confirmBox({ title: o.title, text: o.text, body: field(o.label || '', inp), yes: o.yes || 'Simpan', onYes: () => o.onOk(inp.value) });
    if (!o.area) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); });
    setTimeout(() => { inp.focus(); if (inp.select) inp.select(); }, 80);
  }

  // Dialog tanya yang muncul meski panel sedang tertutup (dipakai untuk izin dan konfirmasi pindah halaman)
  const askQ = [];
  let askOpen = false;
  function askBox(o) {
    askQ.push(o);
    if (!askOpen) askNext();
  }
  function askNext() {
    const o = askQ.shift();
    if (!o) { askOpen = false; $('#ask').classList.remove('show'); $('#ask-dim').classList.remove('show'); return; }
    askOpen = true;
    const end = (fn) => () => { askNext(); if (fn) fn(); };
    const ask = $('#ask');
    ask.replaceChildren(...[
      h('h3', { text: o.title }),
      o.text ? h('p', { text: o.text }) : null,
      o.detail ? h('pre', { class: 'code', text: o.detail }) : null,
      h('div', { class: 'btnrow' },
        btn(o.no || 'Tolak', end(o.onNo), 'pri'),
        btn(o.yes || 'Izinkan', end(o.onYes), o.dangerYes ? 'bad' : ''),
        o.extra ? btn(o.extra, end(o.onExtra), 'sm') : null)].filter(Boolean));
    ask.classList.add('show');
    $('#ask-dim').classList.add('show');
  }

  // --- JENDELA MELAYANG ---
  const floatsEl = $('#floats');
  const floats = new Map();
  let zTop = 10;
  function closeFloat(id) {
    const w = floats.get(id);
    if (!w) return;
    floats.delete(id);
    try { if (typeof w.clean === 'function') w.clean(); } catch (e) {}
    releaseMedia(w.el);
    w.el.remove();
  }
  function openFloat(o) {
    const ex = floats.get(o.id);
    if (ex) { ex.el.classList.remove('min'); ex.el.style.zIndex = ++zTop; return ex; }
    const n = floats.size;
    const w = Math.min(o.w || 330, innerWidth - 12), hh = Math.min(o.h || 440, innerHeight - 12);
    const el = h('div', { class: 'fw' });
    el.style.width = w + 'px';
    el.style.height = hh + 'px';
    el.style.left = Math.max(6, Math.min(innerWidth - w - 6, innerWidth - w - 14 - n * 22)) + 'px';
    el.style.top = Math.max(6, Math.min(innerHeight - hh - 6, 64 + n * 26)) + 'px';
    el.style.zIndex = ++zTop;
    const body = h('div', { class: 'fwb' });
    const win = { id: o.id, el, body, clean: null };
    const head = h('div', { class: 'fw-h' },
      h('div', { class: 'fw-t' }, ic(o.icon || 'layers'), h('span', { text: o.title })),
      h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Kecilkan', onclick: () => el.classList.toggle('min') }, ic('down')),
      h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Layar penuh', onclick: () => el.classList.toggle('max') }, ic('screen')),
      h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Tutup', onclick: () => closeFloat(o.id) }, ic('close')));
    const rs = h('div', { class: 'fw-rs' });
    el.append(head, body, rs);
    el.addEventListener('pointerdown', () => { el.style.zIndex = ++zTop; }, true);
    let drag = null;
    head.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.ibtn') || el.classList.contains('max')) return;
      drag = { sx: e.clientX, sy: e.clientY, ox: el.offsetLeft, oy: el.offsetTop };
      try { head.setPointerCapture(e.pointerId); } catch (er) {}
    });
    head.addEventListener('pointermove', (e) => {
      if (!drag) return;
      el.style.left = Math.max(-el.offsetWidth + 60, Math.min(innerWidth - 60, drag.ox + e.clientX - drag.sx)) + 'px';
      el.style.top = Math.max(0, Math.min(innerHeight - 40, drag.oy + e.clientY - drag.sy)) + 'px';
    });
    ['pointerup', 'pointercancel'].forEach((ev) => head.addEventListener(ev, () => { drag = null; }));
    head.addEventListener('dblclick', () => el.classList.toggle('min'));
    let rz = null;
    rs.addEventListener('pointerdown', (e) => { rz = { sx: e.clientX, sy: e.clientY, w: el.offsetWidth, h: el.offsetHeight }; try { rs.setPointerCapture(e.pointerId); } catch (er) {} e.stopPropagation(); });
    rs.addEventListener('pointermove', (e) => {
      if (!rz) return;
      el.style.width = Math.max(220, Math.min(innerWidth - el.offsetLeft, rz.w + e.clientX - rz.sx)) + 'px';
      el.style.height = Math.max(120, Math.min(innerHeight - el.offsetTop, rz.h + e.clientY - rz.sy)) + 'px';
    });
    ['pointerup', 'pointercancel'].forEach((ev) => rs.addEventListener(ev, () => { rz = null; }));
    floats.set(o.id, win);
    floatsEl.append(el);
    try { win.clean = o.render(body, { floating: true, win, close: () => closeFloat(o.id), onSync() {} }); } catch (e) { body.append(note('Gagal membuka: ' + e.message, true)); console.error(e); }
    return win;
  }
  onCleanup(() => [...floats.keys()].forEach(closeFloat));
  function popOut(t) { goHome(); setOpen(false); openFloat({ id: t.id, title: t.name, icon: t.icon, w: t.fw, h: t.fh, render: (body, ctx) => t.render(body, ctx) }); }

  // --- CLIPBOARD, UNDUH, BUKA ---
  async function copyText(text, limit) {
    let out = String(text);
    let cut = false;
    const MAX = limit || 1048576;
    if (new Blob([out]).size > MAX) {
      out = out.slice(0, MAX);
      while (new Blob([out]).size > MAX) out = out.slice(0, -100);
      cut = true;
    }
    try { await navigator.clipboard.writeText(out); }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = out;
      shadow.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e2) {}
      ta.remove();
    }
    showToast(cut ? `Tersalin (dipotong sampai ${fmtBytes(MAX)})` : 'Berhasil disalin');
  }
  function triggerDownload(href, name, newTab) {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    if (newTab) { a.target = '_blank'; a.rel = 'noopener'; }
    shadow.appendChild(a);
    a.click();
    a.remove();
  }
  function downloadText(text, name, mime) {
    const u = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' }));
    triggerDownload(u, name);
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    showToast('Mengunduh: ' + name);
  }
  async function downloadUrl(url, name) {
    const fn = name || fileNameFrom(url);
    try {
      if (/^(data|blob):/.test(url)) { triggerDownload(url, fn); showToast('Mengunduh: ' + fn); return; }
      const res = await origFetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      const u = URL.createObjectURL(blob);
      triggerDownload(u, name || fileNameFrom(url, blob.type));
      setTimeout(() => URL.revokeObjectURL(u), 5000);
      showToast('Mengunduh: ' + fn);
    } catch (err) {
      triggerDownload(url, fn, true);
      showToast('Diblokir CORS, mencoba lewat tautan langsung');
    }
  }
  async function openUrl(url) {
    try {
      if (url.startsWith('data:')) { const b = await (await origFetch(url)).blob(); window.open(mkBlobUrl(b), '_blank'); }
      else window.open(url, '_blank', 'noopener');
    } catch (e) { showToast('Tidak bisa membuka alamat ini'); }
  }
  function flashEl(el) {
    if (!el || !el.isConnected) { showToast('Elemen sudah tidak ada di halaman'); return; }
    setOpen(false);
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    const col = getComputedStyle(host).getPropertyValue('--ac').trim() || cfg.accent;
    try { el.animate([{ outline: `3px solid ${col}`, outlineOffset: '2px' }, { outline: '3px solid transparent', outlineOffset: '14px' }], { duration: 900, iterations: 3 }); } catch (e) {}
  }

  // --- PENGATURAN TAMPILAN ---
  function applyCfg() {
    root.style.setProperty('--s', (cfg.scale / 100).toFixed(2));
    root.style.setProperty('--ac', cfg.accent);
    root.style.setProperty('--acs', accentSoft(cfg.accent));
    root.style.setProperty('--op', (cfg.opacity / 100).toFixed(2));
    root.style.setProperty('--cols', cfg.cols);
    root.classList.toggle('noanim', !cfg.anim);
    placeLauncher();
    if (typeof renderHomeList === 'function' && hList) renderHomeList();
  }
  function placeLauncher() {
    const sz = launcher.offsetWidth || 54;
    launcher.style.left = Math.round(Math.min(1, Math.max(0, cfg.lx)) * (innerWidth - sz)) + 'px';
    launcher.style.top = Math.round(Math.min(1, Math.max(0, cfg.ly)) * (innerHeight - sz)) + 'px';
  }
  listen(window, 'resize', () => { placeLauncher(); updateHl(); });
  (() => {
    let drag = null;
    launcher.addEventListener('pointerdown', (e) => {
      drag = { sx: e.clientX, sy: e.clientY, ox: launcher.offsetLeft, oy: launcher.offsetTop, moved: false };
      try { launcher.setPointerCapture(e.pointerId); } catch (err) {}
    });
    launcher.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) < 8) return;
      drag.moved = true;
      launcher.style.left = Math.min(innerWidth - launcher.offsetWidth, Math.max(0, drag.ox + dx)) + 'px';
      launcher.style.top = Math.min(innerHeight - launcher.offsetHeight, Math.max(0, drag.oy + dy)) + 'px';
    });
    const end = () => {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (!d.moved) { setOpen(true); return; }
      const sz = launcher.offsetWidth;
      cfg.lx = launcher.offsetLeft + sz / 2 < innerWidth / 2 ? 0 : 1;
      cfg.ly = launcher.offsetTop / Math.max(1, innerHeight - sz);
      saveCfg();
      placeLauncher();
    };
    launcher.addEventListener('pointerup', end);
    launcher.addEventListener('pointercancel', () => { drag = null; });
  })();

  // --- DAFTAR ALAT (registry) ---
  const CATS = [
    { id: 'inspeksi', name: 'Inspeksi Halaman', short: 'Inspeksi', desc: 'Periksa dan ubah isi halaman', icon: 'target' },
    { id: 'privasi', name: 'Privasi dan Anti Pengintai', short: 'Privasi', desc: 'Lindungi diri dari pelacakan, penyadapan, dan sidik jari browser', icon: 'shield' },
    { id: 'kode', name: 'Konsol dan Kode', short: 'Konsol', desc: 'Jalankan kode, lihat variabel, impor skrip', icon: 'terminal' },
    { id: 'jaringan', name: 'Jaringan dan Web', short: 'Jaringan', desc: 'Pantau request, kirim request, jelajahi web', icon: 'globe' },
    { id: 'sumber', name: 'Media dan Sumber', short: 'Media', desc: 'Gambar, video, audio, skrip, dan tautan halaman', icon: 'image' },
    { id: 'simpan', name: 'Penyimpanan', short: 'Simpan', desc: 'Lihat dan ubah data yang disimpan situs ini', icon: 'database' },
    { id: 'tampilan', name: 'Tampilan dan Perilaku', short: 'Tampilan', desc: 'Saklar untuk mengubah cara halaman tampil dan bekerja', icon: 'layout' },
    { id: 'info', name: 'Info dan Analisis', short: 'Info', desc: 'Informasi perangkat, performa, SEO, warna, dan font', icon: 'info' },
    { id: 'alat', name: 'Alat Bantu', short: 'Alat', desc: 'Konversi teks dan aksi cepat', icon: 'tool' },
    { id: 'atur', name: 'Pengaturan', short: 'Atur', desc: 'Tampilan DevTools dan cara menutupnya', icon: 'gear' }
  ];
  const TOOLS = [];
  const reg = (o) => TOOLS.push(o);
  const toolById = (id) => TOOLS.find((t) => t.id === id);
  const tog = {};
  const badges = {};
  const tileEls = new Map();
  const toggleSubs = new Set();
  const addTile = (id, el) => { let st = tileEls.get(id); if (!st) tileEls.set(id, (st = new Set())); st.add(el); };
  function paintBadge(id) {
    const st = tileEls.get(id);
    if (!st) return;
    const b = badges[id];
    st.forEach((el) => {
      const be = el.querySelector('.badge');
      if (!be) return;
      be.textContent = b ? b.text : '';
      be.classList.toggle('show', !!b);
      be.classList.toggle('err', !!(b && b.err));
    });
  }
  function setBadge(id, text, err) {
    badges[id] = text === '' || text == null || text === 0 ? null : { text: String(text), err: !!err };
    paintBadge(id);
  }
  function setToggle(id, on, quiet) {
    const t = toolById(id);
    if (!t || t.type !== 'toggle' || !!tog[id] === on) return;
    try { t.apply(on); } catch (e) { showToast('Gagal: ' + ((e && e.message) || e)); return; }
    tog[id] = on;
    refreshHome();
    if (!quiet) showToast(t.name + (on ? ': aktif' : ': mati'));
    toggleSubs.forEach((f) => { try { f(id, on); } catch (e) {} });
  }
  onCleanup(() => Object.keys(tog).forEach((id) => { if (tog[id]) { try { toolById(id).apply(false); } catch (e) {} tog[id] = false; } }));

  // --- BERANDA ---
  const HOME = [
    { title: 'Alat Utama', icon: 'tool', ids: ['elemen', 'pohon', 'listener', 'konsol', 'vars', 'fungsi', 'net', 'web', 'media', 'storage'] },
    { title: 'Alat Bantu', icon: 'layers', ids: ['berkas', 'catatan', 'kalkulator', 'terjemah', 'unduh'] },
    { title: 'Saklar Cepat', icon: 'layout', ids: ['adblock', 'jaga-navigasi', 'edit-teks', 'unlock', 'hide-fixed'] },
    { title: 'Privasi dan Anti Pengintai', icon: 'shield', ids: ['privasi', 'anti-ketuk', 'anti-kamera', 'anti-lokasi', 'anti-fp', 'blok-pelacak', 'layar-privasi', 'keluar-aman'] },
    { title: 'Lainnya', icon: 'grid', ids: ['lainnya', 'pengaturan'] }
  ];
  const MAIN_IDS = new Set(HOME.flatMap((x) => x.ids));
  const hSearch = input({ type: 'search', placeholder: 'Cari alat, misalnya: storage, request, warna', enterkeyhint: 'search' });
  const hStripText = h('span', {});
  const hStrip = h('div', { class: 'strip', hidden: true }, hStripText, btn('Matikan semua', () => Object.keys(tog).forEach((id) => tog[id] && setToggle(id, false, true)), 'sm'));
  const hList = h('div', {});
  const homeEl = h('div', { class: 'view home' });
  homeEl.append(h('div', { class: 'search' }, ic('search'), hSearch), hStrip, hList);
  stage.append(homeEl);
  hSearch.oninput = debounce(() => renderHomeList(), 120);

  const dropTiles = (container) => tileEls.forEach((st) => st.forEach((el) => { if (container.contains(el)) st.delete(el); }));
  function gridTile(t) {
    const isT = t.type === 'toggle';
    const label = t.short || t.name;
    const el = h('button', { type: 'button', class: 'gt' + (t.wide ? ' wide' : ''), 'data-id': t.id, onclick: () => openTool(t.id) });
    if (t.wide) el.append(h('span', { class: 'gi' }, ic(t.icon)), h('span', { class: 'tx' }, h('span', { class: 'gn', text: label }), h('span', { class: 'gd', text: t.desc })), h('span', { class: 'chev' }, ic('chev')));
    else el.append(h('span', { class: 'gi' }, ic(t.icon)), h('span', { class: 'gn', text: label }), h('span', { class: 'gd', text: t.desc }), isT ? h('span', { class: 'sw' }) : null);
    el.append(h('span', { class: 'badge' }));
    if (isT) el.setAttribute('role', 'switch');
    el.oncontextmenu = (e) => { e.preventDefault(); showToast(t.name + ': ' + t.desc, 5200); };
    addTile(t.id, el);
    return el;
  }
  function rowTile(t) {
    const isT = t.type === 'toggle';
    const el = h('button', { type: 'button', class: 'tile', 'data-id': t.id, onclick: () => openTool(t.id) },
      h('span', { class: 'ibox' }, ic(t.icon)),
      h('span', { class: 'tx' }, h('b', { text: t.name }), h('span', { text: t.desc })),
      h('span', { class: 'badge' }),
      isT ? h('span', { class: 'sw' }) : h('span', { class: 'chev' }, ic('chev')));
    if (isT) el.setAttribute('role', 'switch');
    addTile(t.id, el);
    return el;
  }
  function gridSection(title, icon, sub, tools) {
    return h('section', { class: 'sec' },
      h('div', { class: 'sec-h' }, ic(icon), h('div', {}, h('h2', { text: title }), sub ? h('p', { text: sub }) : null)),
      h('div', { class: 'ggrid' + (cfg.cols === 2 ? ' c2' : '') }, tools.map((t) => gridTile(t))));
  }
  function refreshHome() {
    tileEls.forEach((st, id) => {
      const t = toolById(id);
      st.forEach((el) => {
        if (!el.isConnected) { st.delete(el); return; }
        if (t && t.type === 'toggle') {
          const on = !!tog[id];
          el.classList.toggle('on', on);
          const sw = el.querySelector('.sw');
          if (sw) sw.classList.toggle('on', on);
          el.setAttribute('aria-checked', String(on));
        }
      });
      paintBadge(id);
    });
    const n = Object.values(tog).filter(Boolean).length;
    hStrip.hidden = n === 0;
    hStripText.textContent = `${n} saklar sedang aktif`;
  }
  function renderHomeList() {
    dropTiles(hList);
    hList.replaceChildren();
    const q = hSearch.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (q.length) {
      const ts = TOOLS.filter((t) => q.every((w) => (t.name + ' ' + t.desc + ' ' + (t.kw || '')).toLowerCase().includes(w)));
      hList.append(h('div', { class: 'hint', text: ts.length + ' alat ditemukan' }), h('div', { class: 'list', style: { marginTop: '.6em' } }, ts.map((t) => rowTile(t))));
      if (!ts.length) hList.append(empty('Tidak ada alat yang cocok dengan pencarian.'));
    } else {
      HOME.forEach((sec) => {
        const ts = sec.ids.map(toolById).filter(Boolean);
        if (ts.length) hList.append(gridSection(sec.title, sec.icon, '', ts));
      });
      hList.append(h('div', { class: 'hint', text: 'Ketuk ikon untuk membuka. Tahan lama sebuah ikon untuk membaca penjelasannya. Fitur lain ada di menu Fitur Lainnya.' }));
    }
    refreshHome();
  }

  // --- NAVIGASI HALAMAN ALAT ---
  let cur = null;
  function setTitle(main, subText) {
    ttl.replaceChildren(h('span', { text: main }));
    if (subText) ttl.append(h('small', { text: subText }));
  }
  function showBrand() {
    ttl.replaceChildren(h('span', {}, 'Edge ', h('b', { text: 'DevTools' })), h('small', { text: 'Menu utama' }));
  }
  function openTool(id) {
    const t = toolById(id);
    if (!t) return;
    if (t.type === 'toggle') { setToggle(id, !tog[id]); return; }
    if (t.type === 'action') {
      const go = () => { try { t.run(); } catch (e) { showToast('Gagal: ' + ((e && e.message) || e)); } };
      if (t.confirm) confirmBox({ title: t.name, text: t.confirm, yes: 'Lanjutkan', danger: !!t.danger, onYes: go }); else go();
      return;
    }
    const from = cur && cur.t.id === 'lainnya' && id !== 'lainnya' ? 'lainnya' : cur && cur.t.id === id ? cur.from : null;
    closePage(true);
    const page = h('div', { class: 'view page' + (t.fit ? ' fit' : '') });
    stage.append(page);
    const c = { t, el: page, clean: null, sync: null, from };
    cur = c;
    const ctx = { page, tool: t, onSync: (fn) => { c.sync = fn; } };
    try { c.clean = t.render(page, ctx); } catch (e) { page.append(note('Alat ini gagal dibuka: ' + e.message, true)); console.error(e); }
    const cat = CATS.find((x) => x.id === t.cat);
    setTitle(t.name, t.sub || (cat ? cat.name : ''));
    $('#btn-back').hidden = false;
    $('#btn-float').hidden = !t.float;
    homeEl.classList.add('away');
    curView = t.id;
    if (cfg.anim) { page.classList.add('enter'); requestAnimationFrame(() => requestAnimationFrame(() => page.classList.remove('enter'))); }
    updateHl();
  }
  function closePage(instant) {
    if (!cur) return;
    const c = cur;
    cur = null;
    try { if (typeof c.clean === 'function') c.clean(); } catch (e) {}
    releaseMedia(c.el);
    if (instant || !cfg.anim) c.el.remove();
    else { c.el.classList.add('leave'); setTimeout(() => c.el.remove(), 270); }
  }
  function goHome() {
    closeSheet();
    closePage();
    homeEl.classList.remove('away');
    $('#btn-back').hidden = true;
    $('#btn-float').hidden = true;
    showBrand();
    curView = 'home';
    refreshHome();
    updateHl();
  }
  $('#btn-float').onclick = () => { if (cur && cur.t.float) popOut(cur.t); };
  $('#btn-back').onclick = () => { const f = cur && cur.from; if (f) { closeSheet(); openTool(f); } else goHome(); };

  function setOpen(open) {
    isOpen = open;
    if (open) cancelPick();
    panel.classList.toggle('open', open);
    launcher.classList.toggle('hide', open);
    if (!open) { closeDialog(); panel.classList.remove('peek'); }
    updateHl();
  }
  $('#btn-hide').onclick = () => setOpen(false);
  $('#btn-kill').onclick = () => confirmBox({
    title: 'Tutup DevTools secara permanen?',
    text: 'Seluruh tampilan Edge DevTools akan dihapus dari halaman ini, semua saklar dimatikan, dan semua hook dikembalikan seperti semula. Untuk membukanya lagi, jalankan script ini sekali lagi.',
    yes: 'Tutup Permanen', danger: true,
    onYes: () => { setTimeout(() => { try { window.__edgeDT_cleanup(); } catch (e) {} }, 50); }
  });
  (() => {
    const pk = $('#btn-peek');
    const on = (e) => { e.preventDefault(); panel.classList.add('peek'); };
    const off = () => panel.classList.remove('peek');
    pk.addEventListener('pointerdown', on);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => pk.addEventListener(ev, off));
    pk.addEventListener('contextmenu', (e) => e.preventDefault());
  })();
  listen(window, 'keydown', (e) => { if (e.key === 'Escape' && isOpen) { if (dlg.classList.contains('show')) closeDialog(); else if (sheet.classList.contains('show')) closeSheet(); else if (cur) goHome(); else setOpen(false); } }, true);

  function updateHl() {
    const hl = $('#hl');
    const show = selectedEl && selectedEl.isConnected && (!isOpen || curView === 'elemen');
    if (!show) { hl.style.display = 'none'; return; }
    const r = selectedEl.getBoundingClientRect();
    Object.assign(hl.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  }
  listen(window, 'scroll', updateHl, true);


  // ============================================================
  //  MESIN: JARINGAN
  // ============================================================
  const origFetchRaw = window.fetch;
  const origFetch = origFetchRaw ? origFetchRaw.bind(window) : () => Promise.reject(new Error('fetch tidak tersedia'));
  const injectPerf = performance.now();
  const netLog = [];
  const netSubs = new Set();
  let netSeq = 0, netRec = true, netTimer = null, netOffline = false;
  const NET_MAX = 500, BODY_MAX = 1024 * 1024;
  // Alasan sebuah request harus diblokir (mode offline atau pelacak). Kosong berarti lolos.
  function netBlock(url) {
    if (netOffline) return 'Mode offline simulasi aktif (Edge DevTools)';
    const trk = typeof GUARDS !== 'undefined' && GUARDS.trk;
    if (trk && (trk.on || monitorOn)) {
      const m = matchTracker(url);
      if (m) { privNote('Pelacak', `${m.domain} (${m.cat})`, trk.on); if (trk.on) return 'Pelacak diblokir: ' + m.domain; }
    }
    const ads = typeof GUARDS !== 'undefined' && GUARDS.ads;
    if (ads && (ads.on || monitorOn)) {
      const m = matchAd(url);
      if (m) { privNote('Iklan', `${m.domain}`, ads.on); if (ads.on) return 'Iklan diblokir: ' + m.domain; }
    }
    return '';
  }
  const netIsErr = (e) => !!e.error || (e.kind !== 'res' && !e.pending && e.kind !== 'beacon' && e.kind !== 'ws' && !e.status) || e.status >= 400;

  function netAdd(e) {
    if (!netRec) return e;
    e.id = ++netSeq;
    e.ts = e.ts || Date.now();
    netLog.push(e);
    if (netLog.length > NET_MAX) netLog.shift();
    netChanged();
    return e;
  }
  function netChanged() {
    if (netTimer) return;
    netTimer = setTimeout(() => {
      netTimer = null;
      updateNetBadge();
      netSubs.forEach((f) => { try { f(); } catch (e) {} });
    }, 180);
  }
  function updateNetBadge() {
    const errs = netLog.filter((e) => netIsErr(e)).length;
    setBadge('net', netLog.length > 99 ? '99+' : netLog.length, errs > 0);
  }


  if (origFetchRaw) {
    window.fetch = function (input, init) {
      const t0 = performance.now();
      let e = {};
      { const bu = abs(String(input && input.url || input)); const blk = netBlock(bu); if (blk) { netAdd({ kind: 'fetch', method: String((init && init.method) || (input && input.method) || 'GET').toUpperCase(), url: bu, pending: false, error: blk }); netChanged(); return Promise.reject(new TypeError(blk)); } }
      try {
        const isReq = typeof Request !== 'undefined' && input instanceof Request;
        e = netAdd({
          kind: 'fetch', pending: true,
          method: String((init && init.method) || (isReq && input.method) || 'GET').toUpperCase(),
          url: abs(isReq ? input.url : String(input)),
          reqHeaders: headersToObj((init && init.headers) || (isReq ? input.headers : null)),
          reqBody: describeBody(init && init.body)
        });
      } catch (err) {}
      return origFetchRaw.apply(this, arguments).then((res) => {
        try {
          e.pending = false; e.status = res.status; e.statusText = res.statusText; e.dur = performance.now() - t0;
          e.finalUrl = res.url; e.redirected = res.redirected;
          e.resHeaders = headersToObj(res.headers);
          e.ctype = res.headers.get('content-type') || '';
          const cl = res.headers.get('content-length');
          if (cl) e.size = +cl;
          const ty = guessType(e.url, e.ctype);
          if (!['image', 'video', 'audio', 'font'].includes(ty) && (isTextCt(e.ctype) || (!e.ctype && !(e.size > BODY_MAX * 4)))) {
            res.clone().text().then((t) => {
              if (e.size == null) e.size = byteLen(t);
              if (t.length > BODY_MAX) { e.resBody = t.slice(0, BODY_MAX); e.truncated = true; } else e.resBody = t;
              netChanged();
            }).catch(() => {});
          }
          netChanged();
        } catch (err) {}
        return res;
      }, (err) => {
        e.pending = false; e.error = String((err && err.message) || err); e.dur = performance.now() - t0; netChanged();
        throw err;
      });
    };
    onCleanup(() => { window.fetch = origFetchRaw; });
  }

  (() => {
    const xp = XMLHttpRequest.prototype;
    const oOpen = xp.open, oSend = xp.send, oSet = xp.setRequestHeader;
    xp.open = function (method, url) {
      try { this.__edge = { method: String(method).toUpperCase(), url: abs(String(url)), reqHeaders: {} }; } catch (e) {}
      return oOpen.apply(this, arguments);
    };
    xp.setRequestHeader = function (k, v) {
      try { if (this.__edge) this.__edge.reqHeaders[k] = v; } catch (e) {}
      return oSet.apply(this, arguments);
    };
    xp.send = function (body) {
      const m = this.__edge;
      const blkX = m ? netBlock(m.url) : ''; if (blkX) { netAdd({ kind: 'xhr', method: m.method, url: m.url, pending: false, error: blkX }); netChanged(); const xo = this; setTimeout(() => { try { xo.dispatchEvent(new Event('error')); xo.dispatchEvent(new Event('loadend')); } catch (er) {} }, 0); return; }
      if (m) {
        const t0 = performance.now();
        const e = netAdd({ kind: 'xhr', method: m.method, url: m.url, reqHeaders: m.reqHeaders, reqBody: describeBody(body), pending: true });
        const xhr = this;
        xhr.addEventListener('loadend', () => {
          try {
            e.pending = false; e.status = xhr.status; e.statusText = xhr.statusText; e.dur = performance.now() - t0;
            if (xhr.responseURL) e.finalUrl = xhr.responseURL;
            const rh = {};
            (xhr.getAllResponseHeaders() || '').trim().split(/\r?\n/).forEach((l) => { const i = l.indexOf(':'); if (i > 0) rh[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); });
            e.resHeaders = rh; e.ctype = rh['content-type'] || '';
            let txt = null;
            if (xhr.responseType === '' || xhr.responseType === 'text') txt = xhr.responseText;
            else if (xhr.responseType === 'json') txt = JSON.stringify(xhr.response, null, 2);
            if (txt != null) { e.size = byteLen(txt); e.resBody = txt.length > BODY_MAX ? txt.slice(0, BODY_MAX) : txt; e.truncated = txt.length > BODY_MAX; }
            else if (rh['content-length']) e.size = +rh['content-length'];
            if (!xhr.status) e.error = 'Gagal, diblokir, atau dibatalkan';
          } catch (err) {}
          netChanged();
        });
      }
      return oSend.apply(this, arguments);
    };
    onCleanup(() => { xp.open = oOpen; xp.send = oSend; xp.setRequestHeader = oSet; });
  })();

  if (navigator.sendBeacon) {
    const oBeacon = navigator.sendBeacon;
    navigator.sendBeacon = function (url, data) {
      const burl = abs(String(url));
      const blkB = netBlock(burl) || (typeof GUARDS !== 'undefined' && GUARDS.trk && GUARDS.trk.on ? 'Beacon diblokir (anti pelacak)' : '');
      const e = netAdd({ kind: 'beacon', method: 'POST', url: burl, reqBody: describeBody(data), pending: false, note: 'sendBeacon', error: blkB || undefined });
      if (blkB) { if (typeof privNote === 'function') privNote('Beacon', burl, true); netChanged(); return false; }
      const r = oBeacon.apply(navigator, arguments);
      e.status = r ? 202 : 0;
      netChanged();
      return r;
    };
    onCleanup(() => { try { delete navigator.sendBeacon; } catch (e) {} });
  }

  if (window.WebSocket) {
    const OrigWS = window.WebSocket;
    const wsPush = (e, dir, data) => {
      (e.msgs = e.msgs || []).push({ dir, t: Date.now(), data: typeof data === 'string' ? data : data instanceof Blob ? `[Blob ${fmtBytes(data.size)}]` : `[binary ${fmtBytes(data && data.byteLength)}]` });
      if (e.msgs.length > 300) e.msgs.shift();
      netChanged();
    };
    const WS = function (url, protocols) {
      const ws = protocols === undefined ? new OrigWS(url) : new OrigWS(url, protocols);
      const t0 = performance.now();
      const e = netAdd({ kind: 'ws', method: 'WS', url: abs(String(url)), pending: true, msgs: [] });
      ws.addEventListener('open', () => { e.pending = false; e.status = 101; e.statusText = 'Open'; e.dur = performance.now() - t0; netChanged(); });
      ws.addEventListener('message', (ev) => wsPush(e, 'terima', ev.data));
      ws.addEventListener('error', () => { e.error = 'WebSocket error'; e.pending = false; netChanged(); });
      ws.addEventListener('close', (ev) => { e.pending = false; e.closed = true; e.statusText = 'Closed ' + ev.code; netChanged(); });
      const os = ws.send.bind(ws);
      ws.send = function (d) { wsPush(e, 'kirim', d); return os(d); };
      return ws;
    };
    WS.prototype = OrigWS.prototype;
    ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach((k) => (WS[k] = OrigWS[k]));
    window.WebSocket = WS;
    onCleanup(() => { window.WebSocket = OrigWS; });
  }

  const ingestPerf = (en) => {
    if (en.entryType !== 'resource') return;
    if (['fetch', 'xmlhttprequest', 'beacon'].includes(en.initiatorType) && en.startTime >= injectPerf - 5) return;
    netAdd({
      kind: 'res', method: 'GET', url: en.name, initiator: en.initiatorType, pending: false,
      status: en.responseStatus || 0, dur: en.duration, size: en.transferSize || en.encodedBodySize || null,
      ts: Math.round(performance.timeOrigin + en.startTime)
    });
  };
  try {
    performance.setResourceTimingBufferSize && performance.setResourceTimingBufferSize(1000);
    performance.getEntriesByType('resource').forEach(ingestPerf);
    const po = new PerformanceObserver((l) => l.getEntries().forEach(ingestPerf));
    po.observe({ type: 'resource' });
    onCleanup(() => po.disconnect());
  } catch (e) {}

  // Registrasi media dinamis (new Audio(), video.play(), dll)
  const mediaKeep = new Map();
  const oPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    try {
      const u = this.currentSrc || this.src;
      if (u) {
        const k = /^(data|blob):/.test(u) ? u : abs(u);
        mediaKeep.set(k, { url: k, type: this.tagName === 'VIDEO' ? 'video' : 'audio', via: 'play()' });
      }
    } catch (e) {}
    return oPlay.apply(this, arguments);
  };
  onCleanup(() => { HTMLMediaElement.prototype.play = oPlay; });


  const formatVal = (v) => {
    try {
      if (v instanceof Error) return v.stack || v.message;
      if (v === undefined) return 'undefined';
      if (typeof v === 'function') return String(v).slice(0, 300);
      if (typeof Node !== 'undefined' && v instanceof Node) return v.nodeType === 1 ? `<${v.tagName.toLowerCase()}${v.id ? '#' + v.id : ''}${typeof v.className === 'string' && v.className.trim() ? '.' + v.className.trim().split(/\s+/).join('.') : ''}>` : String(v.nodeName);
      if (v instanceof Map) return `Map(${v.size}) ` + JSON.stringify([...v]);
      if (v instanceof Set) return `Set(${v.size}) ` + JSON.stringify([...v]);
      if (typeof v === 'object' && v !== null) {
        const seen = new WeakSet();
        return JSON.stringify(v, (k, val) => {
          if (typeof val === 'bigint') return val + 'n';
          if (typeof val === 'object' && val !== null) { if (seen.has(val)) return '[Circular]'; seen.add(val); }
          return val;
        }, 2);
      }
    } catch (e) {}
    return String(v);
  };


  // ============================================================
  //  MESIN: KONSOL (menyimpan nilai asli, stack, dan kelompok)
  // ============================================================
  const logs = [];
  const logSubs = new Set();
  let errCount = 0, logSeq = 0;
  const grp = { depth: 0 };
  const stackBudget = { t: 0, n: 0 };
  const docHiddenGet = (Object.getOwnPropertyDescriptor(Document.prototype, 'hidden') || {}).get;
  const realHidden = () => { try { return docHiddenGet ? docHiddenGet.call(document) : document.hidden; } catch (e) { return false; } };
  function captureStack(skip) {
    const now = Date.now();
    if (now - stackBudget.t > 1000) { stackBudget.t = now; stackBudget.n = 0; }
    if (++stackBudget.n > 120) return '';
    try { return (new Error().stack || '').split('\n').slice(skip || 3).filter((l) => l.trim()).slice(0, 10).join('\n'); } catch (e) { return ''; }
  }
  const srcOf = (stack) => {
    const m = /(?:\(|at )?((?:https?|file|blob):[^\s)]+?:\d+)(?::\d+)?\)?\s*$/.exec((stack || '').split('\n')[0] || '');
    if (!m) return '';
    const u = m[1];
    const i = u.lastIndexOf('/');
    return u.slice(i + 1);
  };
  function addLog(type, args, extra) {
    extra = extra || {};
    const text = Array.from(args).map(formatVal).join(' ');
    const last = logs[logs.length - 1];
    if (last && last.type === type && last.text === text && last.depth === grp.depth && !extra.noMerge && type !== 'table' && type !== 'cmd') {
      last.count++;
      last.ts = Date.now();
      logSubs.forEach((f) => { try { f(last, true); } catch (e) {} });
      return last;
    }
    const entry = { id: ++logSeq, type: type === 'debug' ? 'log' : type, ts: Date.now(), text, args: Array.from(args), stack: extra.stack || '', src: extra.src || srcOf(extra.stack), depth: grp.depth, count: 1, group: !!extra.group };
    logs.push(entry);
    if (logs.length > 500) logs.shift();
    if (entry.type === 'error') { errCount++; setBadge('konsol', errCount > 99 ? '99+' : errCount, true); }
    logSubs.forEach((f) => { try { f(entry, false); } catch (e) {} });
    return entry;
  }
  function clearLogs() { logs.length = 0; logSubs.forEach((f) => { try { f(null, false); } catch (e) {} }); }
  (() => {
    const cnt = {}, timers = {};
    const hook = (m, fn) => {
      const orig = console[m];
      if (typeof orig !== 'function') return;
      console[m] = function (...args) { orig.apply(console, args); try { fn(args); } catch (e) {} };
      onCleanup(() => { console[m] = orig; });
    };
    ['log', 'info', 'debug'].forEach((m) => hook(m, (a) => addLog(m, a, { stack: captureStack(3) })));
    ['warn', 'error'].forEach((m) => hook(m, (a) => addLog(m, a, { stack: captureStack(3) })));
    hook('dir', (a) => addLog('log', a.slice(0, 1), { stack: captureStack(3) }));
    hook('table', (a) => addLog('table', a, { stack: captureStack(3) }));
    hook('trace', (a) => addLog('trace', a.length ? a : ['console.trace'], { stack: captureStack(3), noMerge: true }));
    hook('assert', (a) => { if (!a[0]) addLog('error', ['Assertion failed:'].concat(a.slice(1)), { stack: captureStack(3) }); });
    hook('clear', () => clearLogs());
    ['group', 'groupCollapsed'].forEach((m) => hook(m, (a) => { addLog('log', a.length ? a : ['grup'], { group: true, noMerge: true }); grp.depth++; }));
    hook('groupEnd', () => { if (grp.depth > 0) grp.depth--; });
    hook('count', (a) => { const k = a.length ? String(a[0]) : 'default'; cnt[k] = (cnt[k] || 0) + 1; addLog('log', [`${k}: ${cnt[k]}`], { noMerge: true }); });
    hook('countReset', (a) => { cnt[a.length ? String(a[0]) : 'default'] = 0; });
    hook('time', (a) => { timers[a.length ? String(a[0]) : 'default'] = performance.now(); });
    ['timeEnd', 'timeLog'].forEach((m) => hook(m, (a) => { const k = a.length ? String(a[0]) : 'default'; if (timers[k] != null) { addLog('log', [`${k}: ${(performance.now() - timers[k]).toFixed(3)} ms`], { noMerge: true }); if (m === 'timeEnd') delete timers[k]; } }));
  })();
  listen(window, 'error', (e) => {
    const t = e.target;
    if (t && t !== window && (t.src || t.href)) addLog('error', [`Gagal memuat <${t.tagName.toLowerCase()}>: ${t.src || t.href}`]);
    else addLog('error', [e.error || e.message], { stack: (e.error && e.error.stack) || '', src: e.filename ? `${String(e.filename).split('/').pop()}:${e.lineno}` : '' });
  }, true);
  listen(window, 'unhandledrejection', (e) => addLog('error', ['Promise ditolak:', e.reason], { stack: (e.reason && e.reason.stack) || '' }));

  async function evalSmart(code) {
    try { return (0, eval)(code); }
    catch (err) {
      if (err instanceof SyntaxError && /await/.test(code)) {
        try { return await (0, eval)(`(async()=>(${code}\n))()`); }
        catch (e2) { if (e2 instanceof SyntaxError) return await (0, eval)(`(async()=>{${code}\n})()`); throw e2; }
      }
      throw err;
    }
  }


  // ============================================================
  //  MESIN: SAMARAN FUNGSI ASLI DAN HUB EVENT (dipakai fitur privasi)
  // ============================================================
  // Fungsi bawaan browser yang kita bungkus tetap terlihat "native code" bila halaman memeriksanya.
  const nativeMap = new WeakMap();
  const origFnToString = Function.prototype.toString;
  const patchedToString = function toString() { const o = nativeMap.get(this); return origFnToString.call(o || this); };
  nativeMap.set(patchedToString, origFnToString);
  Function.prototype.toString = patchedToString;
  onCleanup(() => { if (Function.prototype.toString === patchedToString) Function.prototype.toString = origFnToString; });
  const markNative = (wrapper, orig) => { try { nativeMap.set(wrapper, orig); } catch (e) {} return wrapper; };

  // Satu pintu event tingkat window. Fitur lain berlangganan (hubOn) atau memblokir (hubBlock) lewat sini.
  const hub = { subs: new Map(), block: new Map(), on: new Set() };
  const hubH = (e) => {
    const fns = hub.subs.get(e.type);
    if (fns) fns.forEach((f) => { try { f(e); } catch (er) {} });
    if (e.target === host) return;
    const bm = hub.block.get(e.type);
    if (!bm || !bm.size || picking) return;
    for (const [tag, pred] of bm) {
      if (pred && !pred(e)) continue;
      privNote(HUB_LABEL[tag] || tag, e.type, true);
      e.stopImmediatePropagation();
      return;
    }
  };
  ownFns.add(hubH);
  const HUB_LABEL = { tap: 'Pelacak ketukan dan gerakan', sensor: 'Sensor gerak', tab: 'Status tab' };
  function hubSync(type) {
    const want = (hub.subs.get(type) && hub.subs.get(type).size) || (hub.block.get(type) && hub.block.get(type).size);
    if (want && !hub.on.has(type)) { window.addEventListener(type, hubH, { capture: true, passive: true }); hub.on.add(type); }
    else if (!want && hub.on.has(type)) { window.removeEventListener(type, hubH, { capture: true }); hub.on.delete(type); }
  }
  function hubOn(type, fn) {
    let st = hub.subs.get(type);
    if (!st) hub.subs.set(type, (st = new Set()));
    st.add(fn);
    hubSync(type);
    return () => { st.delete(fn); hubSync(type); };
  }
  function hubBlock(type, tag, pred) {
    let m = hub.block.get(type);
    if (!m) hub.block.set(type, (m = new Map()));
    m.set(tag, pred || null);
    hubSync(type);
    return () => { m.delete(tag); hubSync(type); };
  }
  onCleanup(() => { [...hub.on].forEach((ty) => window.removeEventListener(ty, hubH, { capture: true })); hub.on.clear(); });

  // ============================================================
  //  MESIN: PELACAK EVENT LISTENER
  //  Listener yang dipasang lewat addEventListener hanya bisa dilacak
  //  setelah script ini aktif. Atribut dan properti on... selalu terbaca.
  // ============================================================
  const lstMap = new WeakMap();
  const EV_NAMES = ('click dblclick mousedown mouseup mousemove mouseover mouseout mouseenter mouseleave contextmenu wheel touchstart touchend touchmove touchcancel ' +
    'pointerdown pointerup pointermove pointerover pointerout pointercancel keydown keyup keypress input change beforeinput submit reset focus blur focusin focusout ' +
    'scroll resize load error unload beforeunload hashchange popstate message storage online offline copy cut paste select selectstart drag dragstart dragend dragover ' +
    'dragenter dragleave drop play pause ended timeupdate volumechange loadeddata loadedmetadata canplay seeked animationstart animationend transitionend ' +
    'visibilitychange readystatechange invalid toggle orientationchange devicemotion deviceorientation').split(' ');
  const oAdd = EventTarget.prototype.addEventListener, oRem = EventTarget.prototype.removeEventListener;
  const isOurs = (t) => { try { return t === shadow || t === host || (t instanceof Node && t.getRootNode && t.getRootNode() === shadow); } catch (e) { return false; } };
  const capOf = (opt) => (typeof opt === 'boolean' ? opt : !!(opt && opt.capture));
  const MON_TYPES = { pointermove: 'Pelacak ketukan dan gerakan', mousemove: 'Pelacak ketukan dan gerakan', touchmove: 'Pelacak ketukan dan gerakan', touchstart: 'Pelacak ketukan dan gerakan', pointerdown: 'Pelacak ketukan dan gerakan',
    keydown: 'Pelacak papan ketik', keyup: 'Pelacak papan ketik', keypress: 'Pelacak papan ketik', devicemotion: 'Sensor gerak', deviceorientation: 'Sensor gerak',
    visibilitychange: 'Status tab', blur: 'Status tab', copy: 'Clipboard', paste: 'Clipboard', cut: 'Clipboard' };
  const patchedAdd = function (type, fn, opt) {
    try {
      if (fn && !ownFns.has(fn) && !isOurs(this)) {
        let list = lstMap.get(this);
        if (!list) { list = []; lstMap.set(this, list); }
        const capture = capOf(opt);
        if (!list.some((l) => l.type === String(type) && l.fn === fn && l.capture === capture)) {
          const o = opt && typeof opt === 'object' ? opt : {};
          list.push({ type: String(type), fn, capture, once: !!o.once, passive: !!o.passive });
        }
        if (monitorOn && MON_TYPES[type] && (this === window || this === document || this === document.documentElement)) privNote(MON_TYPES[type], `${type} dipasang di ${elLabel(this)}`, false);
      }
    } catch (e) {}
    return oAdd.apply(this, arguments);
  };
  const patchedRem = function (type, fn, opt) {
    try {
      const list = lstMap.get(this);
      if (list) { const i = list.findIndex((l) => l.type === String(type) && l.fn === fn && l.capture === capOf(opt)); if (i >= 0) list.splice(i, 1); }
    } catch (e) {}
    return oRem.apply(this, arguments);
  };
  markNative(patchedAdd, oAdd);
  markNative(patchedRem, oRem);
  EventTarget.prototype.addEventListener = patchedAdd;
  EventTarget.prototype.removeEventListener = patchedRem;
  onCleanup(() => {
    if (EventTarget.prototype.addEventListener === patchedAdd) EventTarget.prototype.addEventListener = oAdd;
    if (EventTarget.prototype.removeEventListener === patchedRem) EventTarget.prototype.removeEventListener = oRem;
  });

  function getListeners(target) {
    const out = [];
    (lstMap.get(target) || []).forEach((l) => out.push({ src: 'addEventListener', type: l.type, fn: l.fn, capture: l.capture, once: l.once, passive: l.passive }));
    EV_NAMES.forEach((n) => {
      let f;
      try { f = target['on' + n]; } catch (e) {}
      if (typeof f === 'function') {
        const fromAttr = target.hasAttribute && target.hasAttribute('on' + n);
        out.push({ src: fromAttr ? 'atribut on' + n : 'properti on' + n, type: n, fn: f, capture: false, once: false, passive: false, prop: 'on' + n });
      }
    });
    return out;
  }
  function fnSource(fn) {
    try {
      if (typeof fn === 'function') return Function.prototype.toString.call(fn);
      if (fn && typeof fn.handleEvent === 'function') return '// objek dengan handleEvent\n' + Function.prototype.toString.call(fn.handleEvent);
    } catch (e) {}
    return String(fn);
  }
  function removeListener(target, l) {
    if (l.prop) { try { target[l.prop] = null; if (target.removeAttribute) target.removeAttribute(l.prop); } catch (e) {} return; }
    oRem.call(target, l.type, l.fn, l.capture);
    const list = lstMap.get(target);
    if (list) { const i = list.findIndex((x) => x.type === l.type && x.fn === l.fn && x.capture === l.capture); if (i >= 0) list.splice(i, 1); }
  }

  // Daftar nama global bawaan browser (untuk membedakan variabel buatan halaman)
  let nativeGlobals = null;
  function getNativeGlobals() {
    if (nativeGlobals) return nativeGlobals;
    try {
      const f = document.createElement('iframe');
      f.style.display = 'none';
      document.documentElement.appendChild(f);
      nativeGlobals = new Set(Object.getOwnPropertyNames(f.contentWindow));
      f.remove();
    } catch (e) { nativeGlobals = new Set(); }
    return nativeGlobals;
  }

  // Selector ringkas untuk elemen
  const elLabel = (el) => {
    if (el === window) return 'window';
    if (el === document) return 'document';
    if (!el || el.nodeType !== 1) return String(el && el.nodeName);
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
    return '<' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls + '>';
  };
  const inHost = (el) => el === host || host.contains(el);


  // ============================================================
  //  PENGANALISIS SKRIP: variabel dan fungsi per cakupan (berbasis pola)
  // ============================================================
  function tokenizeJS2(code) {
    const T = [];
    const n = code.length;
    let i = 0;
    const isIdStart = (c) => /[A-Za-z_$]/.test(c), isIdPart = (c) => /[A-Za-z0-9_$]/.test(c);
    const regexOk = () => {
      const p = T[T.length - 1];
      if (!p) return true;
      if (p.t === 'num' || p.t === 'str' || p.t === 'tpl' || p.t === 're') return false;
      if (p.t === 'id') return /^(return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/.test(p.v);
      return !/^[)\]}]$/.test(p.v);
    };
    const OPS = /^(===|!==|==|!=|<=|>=|=>|\+\+|--|&&|\|\||\?\?|\.\.\.)/;
    while (i < n) {
      const ch = code[i], nx = code[i + 1];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '/' && nx === '/') { while (i < n && code[i] !== '\n') i++; continue; }
      if (ch === '/' && nx === '*') { i += 2; while (i < n && !(code[i] === '*' && code[i + 1] === '/')) i++; i += 2; continue; }
      const s = i;
      if (ch === '"' || ch === "'") {
        i++;
        while (i < n) { if (code[i] === '\\') { i += 2; continue; } if (code[i] === ch) { i++; break; } if (code[i] === '\n') break; i++; }
        T.push({ t: 'str', v: code.slice(s, i), s, e: i });
        continue;
      }
      if (ch === '`') {
        i++;
        let depth = 0;
        while (i < n) {
          const c = code[i];
          if (c === '\\') { i += 2; continue; }
          if (depth === 0 && c === '`') { i++; break; }
          if (c === '$' && code[i + 1] === '{') { depth++; i += 2; continue; }
          if (depth > 0 && c === '{') depth++;
          else if (depth > 0 && c === '}') depth--;
          i++;
        }
        T.push({ t: 'tpl', v: code.slice(s, i), s, e: i });
        continue;
      }
      if (ch === '/' && regexOk()) {
        i++;
        let cls = false;
        while (i < n) {
          const c = code[i];
          if (c === '\\') { i += 2; continue; }
          if (c === '[') cls = true; else if (c === ']') cls = false;
          else if (c === '/' && !cls) { i++; break; } else if (c === '\n') break;
          i++;
        }
        while (i < n && /[a-z]/i.test(code[i])) i++;
        T.push({ t: 're', v: code.slice(s, i), s, e: i });
        continue;
      }
      if (isIdStart(ch)) {
        i++;
        while (i < n && isIdPart(code[i])) i++;
        const w = code.slice(s, i);
        T.push({ t: w === 'const' || w === 'let' || w === 'var' ? 'decl' : 'id', v: w, s, e: i });
        continue;
      }
      if (/[0-9]/.test(ch)) {
        i++;
        while (i < n && /[0-9a-fA-FxXoObBn._]/.test(code[i])) i++;
        T.push({ t: 'num', v: code.slice(s, i), s, e: i });
        continue;
      }
      const m = OPS.exec(code.slice(i, i + 3));
      if (m) { i += m[0].length; T.push({ t: 'p', v: m[0], s, e: i }); continue; }
      i++;
      T.push({ t: 'p', v: ch, s, e: i });
    }
    return T;
  }

  function analyzeScript(code, label) {
    const T = tokenizeJS2(code);
    const vars = [], funcs = [];
    const KW = new Set(['if', 'for', 'while', 'switch', 'catch', 'with', 'function', 'return', 'typeof', 'new', 'await', 'yield', 'else', 'do', 'try', 'finally', 'in', 'of', 'delete', 'void', 'throw', 'case']);
    const closer = { '(': ')', '[': ']', '{': '}' };
    const matchFwd = (idx) => {
      const o = T[idx].v, c = closer[o];
      let d = 0;
      for (let k = idx; k < T.length; k++) { if (T[k].v === o) d++; else if (T[k].v === c) { d--; if (d === 0) return k; } }
      return -1;
    };
    const matchBack = (idx) => {
      const c = T[idx].v, o = c === ')' ? '(' : c === ']' ? '[' : '{';
      let d = 0;
      for (let k = idx; k >= 0; k--) { if (T[k].v === c) d++; else if (T[k].v === o) { d--; if (d === 0) return k; } }
      return -1;
    };
    const inferName = (st) => {
      const p = st - 1;
      if (p < 1) return null;
      if (T[p].v === '=' && T[p - 1].t === 'id') {
        let q = p - 1;
        const parts = [T[q].v];
        while (q >= 2 && T[q - 1].v === '.' && T[q - 2].t === 'id') { q -= 2; parts.unshift(T[q].v); }
        return parts.join('.');
      }
      if (T[p].v === ':' && (T[p - 1].t === 'id' || T[p - 1].t === 'str')) return T[p - 1].v.replace(/^['"]|['"]$/g, '');
      return null;
    };
    const mark = new Map();
    const setMark = (idx, o) => { if (idx > 0 && T[idx] && T[idx].v === '{' && !mark.has(idx)) mark.set(idx, o); };
    for (let i = 0; i < T.length; i++) {
      const tk = T[i], prev = T[i - 1];
      if (tk.t === 'id' && tk.v === 'function' && !(prev && prev.v === '.')) {
        let j = i + 1;
        if (T[j] && T[j].v === '*') j++;
        let nm = null;
        if (T[j] && T[j].t === 'id' && T[j].v !== 'function') { nm = T[j].v; j++; }
        if (T[j] && T[j].v === '(') {
          const k = matchFwd(j);
          const st = prev && prev.v === 'async' ? i - 1 : i;
          if (k > 0) setMark(k + 1, { kind: 'func', name: nm || inferName(st) || '(anonim)', type: 'function', st });
        }
      } else if (tk.v === '=>') {
        let st;
        if (prev && prev.v === ')') st = matchBack(i - 1);
        else if (prev && prev.t === 'id') st = i - 1;
        else continue;
        if (st < 0) continue;
        if (T[st - 1] && T[st - 1].v === 'async') st--;
        if (T[i + 1] && T[i + 1].v === '{') setMark(i + 1, { kind: 'func', name: inferName(st) || '(anonim)', type: 'arrow', st });
        else {
          let d = 0, k = i + 1;
          for (; k < T.length; k++) {
            const v = T[k].v;
            if (v === '(' || v === '[' || v === '{') d++;
            else if (v === ')' || v === ']' || v === '}') { if (d === 0) break; d--; }
            else if (d === 0 && (v === ',' || v === ';')) break;
          }
          const nm = inferName(st);
          if (nm && k - 1 > i) funcs.push({ name: nm, type: 'arrow', parent: null, code: code.slice(T[st].s, T[k - 1].e), source: label, pending: true, tokStart: st });
        }
      } else if (tk.v === '(' && prev && prev.t === 'id' && !KW.has(prev.v) && !(T[i - 2] && (T[i - 2].v === '.' || T[i - 2].v === 'function' || T[i - 2].v === '*' && T[i - 3] && T[i - 3].v === 'function'))) {
        const k = matchFwd(i);
        if (k > 0 && T[k + 1] && T[k + 1].v === '{') setMark(k + 1, { kind: 'func', name: prev.v, type: 'method', st: i - 1 });
      } else if (tk.t === 'id' && tk.v === 'class' && !(prev && prev.v === '.')) {
        let j = i + 1, nm = null;
        if (T[j] && T[j].t === 'id' && T[j].v !== 'extends') { nm = T[j].v; j++; }
        let d = 0;
        while (j < T.length && !(T[j].v === '{' && d === 0)) { if (T[j].v === '(') d++; else if (T[j].v === ')') d--; j++; }
        if (j < T.length) setMark(j, { kind: 'class', name: nm || inferName(i) || '(kelas anonim)', st: i });
      } else if (tk.v === '{' && prev && (prev.v === '=' || prev.v === ':') && T[i - 2] && T[i - 2].t === 'id') {
        setMark(i, { kind: 'obj', name: T[i - 2].v });
      }
    }
    const stack = [];
    const qual = (name) => {
      const parts = [];
      for (let k = stack.length - 1; k >= 0 && (stack[k].kind === 'class' || stack[k].kind === 'obj'); k--) parts.unshift(stack[k].name);
      return parts.length && !name.includes('.') ? parts.join('.') + '.' + name : name;
    };
    const scopeName = () => { for (let k = stack.length - 1; k >= 0; k--) if (stack[k].kind === 'func') return stack[k].qname; return 'Global'; };
    for (let i = 0; i < T.length; i++) {
      const tk = T[i];
      if (tk.v === '{' && tk.t === 'p') {
        const d = mark.get(i) || { kind: 'block' };
        const sc = { kind: d.kind, name: d.name, open: i };
        if (d.kind === 'func') {
          sc.qname = qual(d.name);
          sc.rec = { name: sc.qname, type: d.type, parent: scopeName(), code: '', source: label, tokStart: d.st };
          funcs.push(sc.rec);
        } else if (d.kind === 'class') {
          sc.rec = { name: d.name, type: 'class', parent: scopeName(), code: '', source: label, tokStart: d.st };
          funcs.push(sc.rec);
        }
        stack.push(sc);
      } else if (tk.v === '}' && tk.t === 'p') {
        const sc = stack.pop();
        if (sc && sc.rec) sc.rec.code = code.slice(T[sc.rec.tokStart].s, tk.e);
      } else if (tk.t === 'decl' && !(T[i - 1] && T[i - 1].v === '.')) {
        const kind = tk.v;
        let j = i + 1;
        while (j < T.length) {
          const names = [];
          const cur = T[j];
          if (!cur) break;
          if (cur.t === 'id') { names.push(cur.v); j++; }
          else if (cur.v === '{') {
            let depth = 1; j++;
            while (j < T.length && depth > 0) {
              if (T[j].v === '{') depth++; else if (T[j].v === '}') depth--;
              else if (depth === 1 && T[j].t === 'id' && !(T[j + 1] && T[j + 1].v === ':')) names.push(T[j].v);
              j++;
            }
          } else if (cur.v === '[') {
            let depth = 1; j++;
            while (j < T.length && depth > 0) {
              if (T[j].v === '[') depth++; else if (T[j].v === ']') depth--;
              else if (depth === 1 && T[j].t === 'id') names.push(T[j].v);
              j++;
            }
          } else break;
          let initExpr = '(tanpa nilai awal)';
          if (T[j] && T[j].v === '=') {
            j++;
            const parts = [];
            let p = 0, b = 0, br = 0;
            while (j < T.length) {
              const t = T[j];
              if (t.v === '(') p++; else if (t.v === ')') p--;
              else if (t.v === '{') b++; else if (t.v === '}') b--;
              else if (t.v === '[') br++; else if (t.v === ']') br--;
              if (p < 0 || b < 0 || br < 0) break;
              if (p === 0 && b === 0 && br === 0 && (t.v === ',' || t.v === ';')) break;
              if (p === 0 && b === 0 && br === 0 && t.t === 'decl') break;
              parts.push(t.v);
              j++;
              if (parts.length > 60) break;
            }
            initExpr = parts.join(' ').trim() || 'undefined';
          }
          const sc = scopeName();
          names.forEach((nm) => vars.push({ kind, name: nm, initExpr, scope: sc, source: label }));
          if (T[j] && T[j].v === ',') j++; else break;
        }
      }
    }
    funcs.forEach((f) => { if (f.pending) { f.parent = 'Global'; delete f.pending; } });
    // tentukan kategori fungsi
    funcs.forEach((f) => { f.cat = f.type === 'class' ? 'obj' : f.parent && f.parent !== 'Global' ? 'nested' : f.name.includes('.') || f.type === 'method' ? 'obj' : 'global'; });
    return { vars, funcs };
  }

  const JS_KW = new Set('break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new of return super switch this throw try typeof var void while with yield async await static get set true false null undefined'.split(' '));
  function highlightJS(code) {
    const frag = document.createDocumentFragment();
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(\d[\d._xXa-fA-F]*)\b|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)/g;
    let last = 0, m;
    while ((m = re.exec(code))) {
      if (m.index > last) frag.append(code.slice(last, m.index));
      let cls = null;
      if (m[1]) cls = 'hc'; else if (m[2]) cls = 'hs'; else if (m[3]) cls = 'hn';
      else if (m[4]) cls = JS_KW.has(m[4]) ? 'hk' : 'hf';
      else if (m[5] && JS_KW.has(m[5])) cls = 'hk';
      if (cls) frag.append(h('span', { class: cls, text: m[0] })); else frag.append(m[0]);
      last = re.lastIndex;
    }
    if (last < code.length) frag.append(code.slice(last));
    return frag;
  }
  const jsBlock = (code) => h('pre', { class: 'code' }, code.length > 40000 ? code.slice(0, 40000) + '\n... (dipotong)' : highlightJS(code));


  async function extractZipJS(buffer) {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    let eocdOffset = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocdOffset = i; break; }
    }
    if (eocdOffset === -1) throw new Error('File ZIP tidak valid');
    const totalEntries = view.getUint16(eocdOffset + 10, true);
    let cdOffset = view.getUint32(eocdOffset + 16, true);
    const decoder = new TextDecoder();
    const jsFiles = [];
    for (let i = 0; i < totalEntries; i++) {
      if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
      const method = view.getUint16(cdOffset + 10, true);
      const compSize = view.getUint32(cdOffset + 20, true);
      const fnLen = view.getUint16(cdOffset + 28, true);
      const exLen = view.getUint16(cdOffset + 30, true);
      const cmLen = view.getUint16(cdOffset + 32, true);
      const localOffset = view.getUint32(cdOffset + 42, true);
      const fileName = decoder.decode(bytes.slice(cdOffset + 46, cdOffset + 46 + fnLen));
      cdOffset += 46 + fnLen + exLen + cmLen;
      if (!fileName.toLowerCase().endsWith('.js') || fileName.startsWith('__MACOSX')) continue;
      const lFnLen = view.getUint16(localOffset + 26, true);
      const lExLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lFnLen + lExLen;
      const compData = bytes.slice(dataStart, dataStart + compSize);
      let code = '';
      if (method === 0) code = decoder.decode(compData);
      else if (method === 8) {
        const ds = new DecompressionStream('deflate-raw');
        code = await new Response(new Blob([compData]).stream().pipeThrough(ds)).text();
      } else throw new Error(`Metode kompresi (${method}) di ${fileName} tidak didukung`);
      jsFiles.push({ name: fileName, code });
    }
    return jsFiles;
  }

  // ============================================================
  //  ALAT: MEDIA DAN SUMBER
  // ============================================================
  function previewNode(it, big, onMeta) {
    let n;
    if (it.type === 'image') {
      n = h('img', { alt: '', referrerpolicy: 'no-referrer', decoding: 'async' });
      n.onload = () => onMeta && onMeta(`${n.naturalWidth} x ${n.naturalHeight}`);
      n.onerror = () => { const p = n.parentNode; if (p) p.replaceChild(h('div', { class: 'prev-err', text: 'Pratinjau gagal dimuat (diblokir, CORS, atau format tidak didukung)' }), n); onMeta && onMeta('gagal dimuat'); };
      n.src = it.url;
    } else {
      n = h(it.type === 'video' ? 'video' : 'audio', { controls: true, preload: 'metadata', playsinline: true });
      n.onloadedmetadata = () => onMeta && onMeta((it.type === 'video' ? `${n.videoWidth} x ${n.videoHeight}  |  ` : '') + fmtDur(n.duration));
      n.onerror = () => onMeta && onMeta('gagal dimuat');
      n.addEventListener('play', () => shadow.querySelectorAll('video,audio').forEach((m) => { if (m !== n) m.pause(); }));
      n.src = it.url;
    }
    return n;
  }

  function urlSize(url) {
    if (url.startsWith('data:')) return Math.round((url.length - url.indexOf(',') - 1) * 0.75);
    if (url.startsWith('blob:')) return null;
    const ne = netLog.slice().reverse().find((e) => e.url === url && e.size);
    if (ne) return ne.size;
    try { const en = performance.getEntriesByName(url).pop(); if (en) return en.transferSize || en.encodedBodySize || en.decodedBodySize || null; } catch (e) {}
    return null;
  }

  function parseSrcset(s) {
    return String(s || '').split(',').map((x) => x.trim().split(/\s+/)[0]).filter(Boolean);
  }

  function collectMedia() {
    const map = new Map();
    const add = (raw, type, via, el, extra) => {
      if (!raw) return;
      raw = String(raw).trim();
      if (!raw || raw.startsWith('javascript:') || raw === 'about:blank') return;
      const url = /^(data|blob):/.test(raw) ? raw : abs(raw);
      let it = map.get(url);
      if (!it) { it = { url, type: type || guessType(url), vias: new Set(), els: [] }; map.set(url, it); }
      if (it.type === 'other' && type) it.type = type;
      it.vias.add(via);
      if (el) it.els.push(el);
      if (extra) Object.assign(it, extra);
    };
    const q = (s) => document.querySelectorAll(s);
    q('img').forEach((el) => { add(el.currentSrc || el.src, 'image', '<img>', el); parseSrcset(el.srcset).forEach((u) => add(u, 'image', 'srcset', el)); });
    q('picture source[srcset]').forEach((el) => parseSrcset(el.srcset).forEach((u) => add(u, 'image', '<picture>', el)));
    q('video').forEach((el) => { add(el.currentSrc || el.src, 'video', '<video>', el); if (el.poster) add(el.poster, 'image', 'poster', el); });
    q('audio').forEach((el) => add(el.currentSrc || el.src, 'audio', '<audio>', el));
    q('video source[src], audio source[src]').forEach((el) => add(el.src, el.parentElement.tagName === 'AUDIO' ? 'audio' : 'video', '<source>', el));
    q('input[type=image]').forEach((el) => add(el.src, 'image', '<input image>', el));
    q('link[rel~=icon], link[rel=apple-touch-icon]').forEach((el) => add(el.href, 'image', '<link icon>', el));
    q('meta[property="og:image"], meta[name="twitter:image"]').forEach((el) => add(el.content, 'image', '<meta>', el));
    q('svg image').forEach((el) => add(el.getAttribute('href') || el.getAttribute('xlink:href'), 'image', '<svg image>', el));
    q('embed[src], object[data]').forEach((el) => add(el.src || el.data, null, '<embed/object>', el));
    const all = document.querySelectorAll('html, body, body *');
    const lim = Math.min(all.length, 6000);
    for (let i = 0; i < lim; i++) {
      let bg = '';
      try { bg = getComputedStyle(all[i]).backgroundImage; } catch (e) {}
      if (bg && bg !== 'none') {
        const re = /url\((['"]?)(.*?)\1\)/g;
        let m;
        while ((m = re.exec(bg))) add(m[2], 'image', 'background', all[i]);
      }
    }
    q('canvas').forEach((cv, i) => {
      try { if (cv.width * cv.height > 0) add(cv.toDataURL('image/png'), 'image', '<canvas>', cv, { label: `Kanvas ke-${i + 1} (${cv.width} x ${cv.height})`, fname: `canvas-${i + 1}.png` }); } catch (e) {}
    });
    mediaKeep.forEach((m) => add(m.url, m.type, m.via));
    netLog.forEach((e) => {
      if (e.kind === 'ws') return;
      const t = guessType(e.url, e.ctype, e.initiator);
      if (['image', 'video', 'audio'].includes(t)) add(e.url, t, e.kind === 'res' ? 'network' : e.kind.toUpperCase());
    });
    return [...map.values()].filter((it) => ['image', 'video', 'audio'].includes(it.type));
  }

  const catOf = (t) => ({ image: 'image', video: 'media', audio: 'media', script: 'script', style: 'style', font: 'font', html: 'frame' }[t] || 'other');

  function collectSources() {
    const items = [], seen = new Set();
    const push = (o) => { const k = o.cat + '|' + (o.url || o.label) + '|' + o.attr; if (seen.has(k)) return; seen.add(k); items.push(o); };
    const add = (el, attr, val, cat) => {
      if (!val) return;
      const raw = String(val).trim();
      if (!raw || raw.startsWith('javascript:') || raw.startsWith('#')) return;
      const url = /^(data|blob|mailto|tel):/.test(raw) ? raw : abs(raw);
      push({ cat: cat || catOf(guessType(url)), url, tag: el.tagName.toLowerCase(), attr, el });
    };
    const q = (s) => document.querySelectorAll(s);
    q('script[src]').forEach((el) => add(el, 'src', el.getAttribute('src'), 'script'));
    q('link[href]').forEach((el) => {
      const rel = (el.getAttribute('rel') || '').toLowerCase();
      const cat = rel.includes('stylesheet') ? 'style' : rel.includes('icon') ? 'image' : /preload|prefetch|modulepreload/.test(rel) ? catOf(guessType(el.href, '', el.getAttribute('as') === 'font' ? '' : el.getAttribute('as'))) : rel.includes('manifest') ? 'other' : 'link';
      add(el, 'href', el.getAttribute('href'), cat);
    });
    q('img').forEach((el) => { add(el, 'src', el.getAttribute('src'), 'image'); parseSrcset(el.getAttribute('srcset')).forEach((u) => add(el, 'srcset', u, 'image')); });
    q('picture source[srcset]').forEach((el) => parseSrcset(el.getAttribute('srcset')).forEach((u) => add(el, 'srcset', u, 'image')));
    q('video, audio').forEach((el) => { add(el, 'src', el.getAttribute('src'), 'media'); if (el.getAttribute('poster')) add(el, 'poster', el.getAttribute('poster'), 'image'); });
    q('source[src], track[src]').forEach((el) => add(el, 'src', el.getAttribute('src'), 'media'));
    q('iframe[src], frame[src], embed[src]').forEach((el) => add(el, 'src', el.getAttribute('src'), 'frame'));
    q('object[data]').forEach((el) => add(el, 'data', el.getAttribute('data'), 'frame'));
    q('input[type=image][src]').forEach((el) => add(el, 'src', el.getAttribute('src'), 'image'));
    q('a[href]').forEach((el) => add(el, 'href', el.getAttribute('href'), 'link'));
    q('form[action]').forEach((el) => add(el, 'action', el.getAttribute('action'), 'other'));
    q('[data-src]').forEach((el) => add(el, 'data-src', el.getAttribute('data-src')));
    q('[data-srcset]').forEach((el) => parseSrcset(el.getAttribute('data-srcset')).forEach((u) => add(el, 'data-srcset', u)));
    q('svg image').forEach((el) => add(el, 'href', el.getAttribute('href') || el.getAttribute('xlink:href'), 'image'));
    let n = 0;
    q('script:not([src])').forEach((el, i) => {
      const t = el.textContent || '';
      if (!t.trim() || t.includes('__edge_devtools_host')) return;
      push({ cat: 'inline', url: null, tag: 'script', attr: el.type || 'inline', label: `Skrip inline ke-${++n} (${fmtBytes(byteLen(t))})`, text: t, el });
    });
    n = 0;
    q('style').forEach((el) => {
      const t = el.textContent || '';
      if (!t.trim() || el.id === '__edge_outline' || el.id.startsWith('__edge')) return;
      push({ cat: 'inline', url: null, tag: 'style', attr: 'inline', label: `Gaya (style) inline ke-${++n} (${fmtBytes(byteLen(t))})`, text: t, el });
    });
    // url() di dalam CSS
    let rc = 0;
    for (const sh of document.styleSheets) {
      let rules;
      try { rules = sh.cssRules; } catch (e) { continue; }
      const base = sh.href || document.baseURI;
      for (const r of rules) {
        if (++rc > 4000) break;
        if (r.href) push({ cat: 'style', url: abs(r.href), tag: '@import', attr: 'css', el: null });
        const re = /url\(\s*(['"]?)(.*?)\1\s*\)/g;
        let m;
        const txt = r.cssText || '';
        while ((m = re.exec(txt))) {
          const raw = m[2];
          if (!raw || raw.startsWith('#')) continue;
          let url = raw;
          if (!/^(data|blob):/.test(raw)) { try { url = new URL(raw, base).href; } catch (e) {} }
          push({ cat: catOf(guessType(url)), url, tag: 'css', attr: 'url()', el: null });
        }
      }
    }
    // resource lain yang benar-benar dimuat browser
    try {
      performance.getEntriesByType('resource').forEach((en) => {
        if (items.some((x) => x.url === en.name)) return;
        push({ cat: catOf(guessType(en.name, '', en.initiatorType)), url: en.name, tag: en.initiatorType || 'res', attr: 'loaded', el: null });
      });
    } catch (e) {}
    return items;
  }

  // ============================================================
  //  ALAT: INSPEKSI HALAMAN
  // ============================================================
  let picking = false, pickReturn = null;
  const pickHandler = (e) => {
    if (inHost(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    cancelPick();
    selectElement(e.target);
    const back = pickReturn || 'elemen';
    if (back === 'autoklik') ac.el = e.target;
    pickReturn = null;
    setOpen(true);
    openTool(back);
  };
  ownFns.add(pickHandler);
  function cancelPick() { if (picking) { document.removeEventListener('click', pickHandler, true); picking = false; } }
  onCleanup(cancelPick);
  function startPick(returnTo) {
    pickReturn = typeof returnTo === 'string' ? returnTo : null;
    setOpen(false);
    showToast('Ketuk elemen apa saja di halaman');
    setTimeout(() => { picking = true; document.addEventListener('click', pickHandler, true); }, 100);
  }
  function selectElement(el) {
    if (!el || inHost(el)) return;
    selectedEl = el;
    if (cur && cur.t.id === 'elemen' && cur.sync) cur.sync();
    updateHl();
  }

  // --- Kartu daftar listener (dipakai oleh dua alat) ---
  const fnName = (fn) => (typeof fn === 'function' ? `${fn.name || '(fungsi tanpa nama)'}, ${fn.length} parameter` : 'objek dengan handleEvent');
  function fireEvent(target, type) {
    try {
      if (type === 'click' && target.click) target.click();
      else target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
      showToast('Event "' + type + '" dipicu');
    } catch (e) { showToast('Gagal memicu event: ' + e.message); }
  }
  function listenerCard(target, l, rerender) {
    const code = fnSource(l.fn);
    const srcBox = h('pre', { class: 'code', hidden: true, text: code.length > 8000 ? code.slice(0, 8000) + '\n... (dipotong, tekan Salin kode untuk mengambil semuanya)' : code });
    return h('div', { class: 'card' },
      h('div', { class: 'row between' },
        h('div', { class: 'row' }, pill(l.type, 'ac'), l.capture ? pill('capture', 'info') : null, l.once ? pill('sekali jalan', 'warn') : null, l.passive ? pill('pasif', 'info') : null),
        h('span', { class: 'muted', text: l.src })),
      h('div', { class: 'muted mono', text: fnName(l.fn) }),
      h('div', { class: 'row' },
        btn('Lihat kode', () => { srcBox.hidden = !srcBox.hidden; }, 'sm'),
        btn('Salin kode', () => copyText(code), 'sm'),
        btn('Picu event', () => fireEvent(target, l.type), 'sm'),
        btn('Hapus listener', () => { removeListener(target, l); showToast('Listener dihapus'); rerender(); }, 'sm bad')),
      srcBox);
  }
  function targetBlock(target, rerender, opts) {
    const ls = getListeners(target);
    const box = h('div', { class: 'col' });
    const isEl = target !== window && target !== document;
    box.append(h('div', { class: 'row between' },
      h('div', { class: 'grow' }, h('div', { class: 'mono', style: { fontWeight: '700', wordBreak: 'break-all' }, text: elLabel(target) }), h('div', { class: 'muted', text: ls.length + ' listener terbaca' })),
      isEl && !(opts && opts.noPick) ? btn('Pilih', () => { selectElement(target); showToast('Elemen dipilih'); }, 'sm') : null,
      isEl ? btn('Tunjukkan', () => flashEl(target), 'sm') : null));
    if (!ls.length) box.append(note('Tidak ada listener yang terbaca pada target ini. Jika listener dipasang sebelum script ini dijalankan, hanya yang berupa atribut atau properti on... (misalnya onclick) yang bisa dibaca.'));
    ls.forEach((l) => box.append(listenerCard(target, l, rerender)));
    return box;
  }

  // --- Alat: Pilih dan ubah elemen ---
  reg({
    id: 'elemen', cat: 'inspeksi', name: 'Pilih dan Ubah Elemen', icon: 'target', type: 'page',
    desc: 'Ketuk elemen di halaman, lalu ubah teks, atribut, gaya, atau HTML-nya',
    kw: 'dom inspect element selector atribut style html teks pilih',
    render(page, ctx) {
      let tab = 'teks', htmlMode = 'outer';
      const info = h('div', { class: 'col' });
      const body = h('div', { class: 'col' });
      const tabs = seg([['teks', 'Teks'], ['atribut', 'Atribut'], ['gaya', 'Gaya'], ['html', 'HTML']], tab, (v) => { tab = v; fillBody(); });
      const need = () => { if (!selectedEl || !selectedEl.isConnected) { showToast('Pilih elemen dulu'); return false; } return true; };
      const go = (getter) => () => { if (!need()) return; const n = getter(selectedEl); if (n) selectElement(n); else showToast('Tidak ada elemen di arah itu'); };
      const navRow = h('div', { class: 'row' },
        btnI('arrowup', 'Induk', go((e) => e.parentElement && e.parentElement !== document.documentElement ? e.parentElement : null), 'sm'),
        btnI('arrowdown', 'Anak', go((e) => e.firstElementChild), 'sm'),
        btn('Sebelumnya', go((e) => e.previousElementSibling), 'sm'),
        btn('Berikutnya', go((e) => e.nextElementSibling), 'sm'),
        btnI('trash', 'Hapus', () => { if (!need()) return; selectedEl.remove(); selectedEl = null; fill(); updateHl(); showToast('Elemen dihapus dari halaman'); }, 'sm bad'));
      const actRow = h('div', { class: 'row' },
        btnI('copy', 'Salin selector', () => need() && copyText(cssPath(selectedEl)), 'sm'),
        btnI('copy', 'Salin HTML', () => need() && copyText(selectedEl.outerHTML), 'sm'),
        btnI('zap', 'Listener', () => need() && openListenerSheet(selectedEl), 'sm'),
        btnI('eye', 'Tunjukkan', () => need() && flashEl(selectedEl), 'sm'));

      function fillInfo() {
        info.replaceChildren();
        if (!selectedEl || !selectedEl.isConnected) {
          info.append(note('Belum ada elemen yang dipilih. Tekan tombol "Pilih dari halaman", lalu ketuk elemen apa saja di halaman.'));
          return;
        }
        const r = selectedEl.getBoundingClientRect();
        info.append(kvTable([
          ['Elemen', elLabel(selectedEl)], ['Selector', cssPath(selectedEl)],
          ['Ukuran', `${Math.round(r.width)} x ${Math.round(r.height)} px`], ['Posisi', `${Math.round(r.left)}, ${Math.round(r.top)}`],
          ['Anak elemen', selectedEl.children.length], ['Event listener', getListeners(selectedEl).length]]));
      }
      function fillBody() {
        body.replaceChildren();
        if (!selectedEl || !selectedEl.isConnected) return;
        const el = selectedEl;
        if (tab === 'teks') {
          const ta = area({ rows: 6, value: el.textContent });
          body.append(el.children.length ? note('Elemen ini punya anak elemen. Menyimpan teks akan mengganti semua isinya dengan teks biasa.', true) : null, field('Isi teks elemen', ta),
            btn('Simpan teks', () => { el.textContent = ta.value; showToast('Teks diperbarui'); fill(); }, 'pri'));
        } else if (tab === 'atribut') {
          Array.from(el.attributes).forEach((a) => {
            const ta = area({ rows: 2, value: a.value, style: { minHeight: '4em' } });
            body.append(h('div', { class: 'card' }, h('div', { class: 'mono', style: { fontWeight: '700' }, text: a.name }), ta,
              h('div', { class: 'row' }, btn('Simpan', () => { el.setAttribute(a.name, ta.value); showToast('Atribut diperbarui'); fill(); }, 'sm ok'),
                btn('Hapus atribut', () => { el.removeAttribute(a.name); showToast('Atribut dihapus'); fill(); }, 'sm bad'))));
          });
          if (!el.attributes.length) body.append(h('div', { class: 'muted', text: 'Elemen ini belum punya atribut.' }));
          const nk = input({ placeholder: 'contoh: data-id' }), nv = area({ rows: 2, placeholder: 'nilai atribut', style: { minHeight: '4em' } });
          body.append(h('div', { class: 'card' }, h('h3', { text: 'Tambah atribut baru' }), field('Nama atribut', nk), field('Nilai', nv),
            btn('Tambah', () => { const k = nk.value.trim(); if (!k) return; try { el.setAttribute(k, nv.value); showToast('Atribut ditambahkan'); fill(); } catch (e) { showToast('Nama atribut tidak valid'); } }, 'pri')));
        } else if (tab === 'gaya') {
          const ta = area({ rows: 5, value: (el.getAttribute('style') || '').split(';').map((s) => s.trim()).filter(Boolean).join(';\n') + (el.getAttribute('style') ? ';' : ''), placeholder: 'color: red;\npadding: 8px;' });
          body.append(field('Gaya inline (style)', ta), btn('Terapkan gaya', () => { el.setAttribute('style', ta.value.replace(/\n/g, ' ')); showToast('Gaya diterapkan'); fillInfo(); updateHl(); }, 'pri'));
          const cs = getComputedStyle(el);
          const keys = ['display', 'position', 'width', 'height', 'margin', 'padding', 'color', 'background-color', 'font-size', 'font-family', 'font-weight', 'z-index', 'opacity', 'overflow'];
          body.append(sub('Gaya yang berlaku (ringkas)'), kvTable(keys.map((k) => [k, cs.getPropertyValue(k)])),
            btn('Lihat semua gaya komputasi', () => openSheet({ title: 'Gaya komputasi ' + elLabel(el), sections: [{ name: 'Semua', build: (c) => c.append(kvTable(Array.from(cs).map((k) => [k, cs.getPropertyValue(k)]))) }] }), 'sm'));
        } else {
          const m = seg([['outer', 'outerHTML'], ['inner', 'innerHTML']], htmlMode, (v) => { htmlMode = v; fillBody(); });
          const ta = area({ rows: 12, value: htmlMode === 'outer' ? el.outerHTML : el.innerHTML });
          body.append(m, field(htmlMode === 'outer' ? 'HTML elemen beserta tag-nya' : 'HTML di dalam elemen', ta),
            h('div', { class: 'row' }, btn('Terapkan perubahan', () => {
              try {
                if (htmlMode === 'inner') el.innerHTML = ta.value;
                else { const t = document.createElement('template'); t.innerHTML = ta.value; const n = t.content.firstElementChild; el.replaceWith(t.content); selectedEl = n || null; }
                showToast('HTML diterapkan'); fill(); updateHl();
              } catch (e) { showToast('Gagal: ' + e.message); }
            }, 'pri'), btn('Salin', () => copyText(ta.value))));
        }
      }
      function fill() { fillInfo(); fillBody(); }
      ctx.onSync(fill);
      page.append(btnI('target', 'Pilih dari halaman', startPick, 'pri full'), info, navRow, actRow, tabs, body);
      fill();
    }
  });
  function openListenerSheet(target) {
    const sec = { name: 'Listener', build: (c) => { const draw = () => { c.replaceChildren(targetBlock(target, draw, { noPick: true })); }; draw(); } };
    openSheet({ title: 'Event listener ' + elLabel(target), sections: [sec] });
  }

  // --- Alat: Cari elemen ---
  const ATTR_PRESETS = ['onclick', 'innerText', 'innerHTML', 'textContent', 'outerHTML', 'id', 'className', 'href', 'src', 'value', 'style', 'title', 'name', 'type', 'placeholder', 'role', 'aria-label', 'data-id'];
  function propText(el, name) {
    let v = null;
    try { if (name in el) v = el[name]; } catch (e) {}
    if (typeof v === 'function') v = Function.prototype.toString.call(v);
    else if (v !== null && v !== undefined && typeof v === 'object') v = (name === 'style' || name === 'dataset') ? (el.getAttribute(name) || '') : String(v);
    if (v === null || v === undefined || v === '') { const a = el.getAttribute ? el.getAttribute(name) : null; if (a !== null) v = a; }
    return v === null || v === undefined ? null : String(v);
  }
  reg({
    id: 'cari', cat: 'inspeksi', name: 'Cari Elemen', icon: 'search', type: 'page',
    desc: 'Cari elemen lewat selector CSS, teks, XPath, atau atribut dan properti seperti onclick dan innerHTML',
    kw: 'query selector xpath teks find cari atribut properti onclick innerhtml innertext textcontent',
    render(page) {
      let mode = 'css', op = 'has', cs = false;
      const q = input({ placeholder: 'contoh: button.primary atau #menu a' });
      const aName = input({ placeholder: 'nama atribut atau properti, misalnya onclick', value: 'onclick', list: '__edge_attrs' });
      const aOp = h('select', {}, [['has', 'mengandung'], ['eq', 'sama persis'], ['sw', 'diawali'], ['ew', 'diakhiri'], ['re', 'regex'], ['any', 'ada isinya'], ['none', 'kosong atau tidak ada']].map(([v, l]) => h('option', { value: v, text: l })));
      aOp.onchange = () => { op = aOp.value; q.disabled = op === 'any' || op === 'none'; };
      const attrBox = h('div', { class: 'card', hidden: true },
        h('div', { class: 'lbl', text: 'Pilih cepat nama atribut atau properti' }),
        h('div', { class: 'chips' }, ATTR_PRESETS.map((n) => h('button', { type: 'button', class: 'chip', text: n, onclick: () => { aName.value = n; } }))),
        field('Nama atribut atau properti', aName), field('Cara mencocokkan', aOp),
        h('label', { class: 'swrow' }, h('input', { type: 'checkbox', onchange: (e) => { cs = e.target.checked; } }), h('span', { class: 'muted', text: 'Huruf besar dan kecil dibedakan' })));
      const modes = seg([['css', 'Selector CSS'], ['text', 'Teks'], ['xpath', 'XPath'], ['attr', 'Atribut']], mode, (v) => {
        mode = v;
        attrBox.hidden = v !== 'attr';
        q.placeholder = v === 'css' ? 'contoh: button.primary atau #menu a' : v === 'text' ? 'teks yang tampil di elemen' : v === 'xpath' ? "contoh: //a[contains(@href,'login')]" : 'nilai yang dicari, misalnya beli atau alert(';
      });
      const out = h('div', { class: 'col' });
      function run() {
        out.replaceChildren();
        const val = q.value.trim();
        if (!val && !(mode === 'attr' && (op === 'any' || op === 'none'))) return;
        let list = [];
        const snippet = new Map();
        try {
          if (mode === 'css') list = Array.from(document.querySelectorAll(val));
          else if (mode === 'text') {
            const low = val.toLowerCase();
            list = Array.from(document.body.querySelectorAll('*')).filter((e) => !inHost(e) && e.children.length === 0 && (e.textContent || '').toLowerCase().includes(low));
          } else if (mode === 'xpath') {
            const r = document.evaluate(val, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
            for (let i = 0; i < r.snapshotLength; i++) if (r.snapshotItem(i).nodeType === 1) list.push(r.snapshotItem(i));
          } else {
            const nm = aName.value.trim();
            if (!nm) { showToast('Isi nama atribut atau properti dulu'); return; }
            let rx = null;
            if (op === 're') rx = new RegExp(val, cs ? '' : 'i');
            const norm = (s) => (cs ? s : s.toLowerCase());
            const needle = norm(val);
            const all = document.querySelectorAll('*');
            for (let i = 0; i < all.length && i < 6000 && list.length < 200; i++) {
              const el = all[i];
              if (inHost(el)) continue;
              let v = propText(el, nm);
              if (v !== null && v.length > 30000) v = v.slice(0, 30000);
              let ok;
              if (op === 'any') ok = v !== null && v !== '';
              else if (op === 'none') ok = v === null || v === '';
              else if (v === null) ok = false;
              else if (op === 're') ok = rx.test(v);
              else { const s = norm(v); ok = op === 'has' ? s.includes(needle) : op === 'eq' ? s === needle : op === 'sw' ? s.startsWith(needle) : s.endsWith(needle); }
              if (ok) { list.push(el); if (v) snippet.set(el, v.replace(/\s+/g, ' ').slice(0, 90)); }
            }
          }
        } catch (e) { out.append(note('Pencarian tidak valid: ' + e.message, true)); return; }
        list = list.filter((e) => !inHost(e));
        out.append(h('div', { class: 'muted', text: list.length + ' elemen ditemukan' + (list.length > 100 ? ' (ditampilkan 100 pertama)' : '') }));
        list.slice(0, 100).forEach((el) => {
          out.append(h('div', { class: 'item' },
            h('button', { type: 'button', class: 'main', style: { textAlign: 'left', background: 'none', border: 0, padding: 0 }, onclick: () => { selectElement(el); openTool('elemen'); } },
              h('div', { class: 't1 mono', text: elLabel(el) }), h('div', { class: 't2', text: snippet.get(el) || (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80) || '(tanpa teks)' })),
            btn('Tunjukkan', () => flashEl(el), 'sm')));
        });
      }
      q.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
      const dl = h('datalist', { id: '__edge_attrs' }, ATTR_PRESETS.map((n) => h('option', { value: n })));
      page.append(modes, attrBox, field('Kata kunci atau nilai pencarian', q), btnI('search', 'Cari', run, 'pri'), out, dl);
      return () => {};
    }
  });

  // --- Alat: Event listener ---
  reg({
    id: 'listener', cat: 'inspeksi', name: 'Lihat Event Listener', icon: 'zap', type: 'page',
    desc: 'Lihat isi kode event listener dari id, class, atau selector',
    kw: 'event listener handler click onclick addEventListener',
    render(page) {
      const q = input({ placeholder: 'contoh: tombol-kirim, menu, #header, button.beli' });
      const out = h('div', { class: 'col' });
      function resolveTargets(s) {
        s = s.trim();
        if (!s) return [];
        if (s === 'window') return [window];
        if (s === 'document') return [document];
        let list = [];
        try { list = Array.from(document.querySelectorAll(s)); } catch (e) {}
        if (!list.length && /^[\w-]+$/.test(s)) {
          const byId = document.getElementById(s);
          if (byId) list = [byId];
          else { list = Array.from(document.getElementsByClassName(s)); if (!list.length) list = Array.from(document.getElementsByTagName(s)); }
        }
        return list.filter((x) => !inHost(x));
      }
      function show(targets) {
        out.replaceChildren();
        if (!targets.length) { out.append(note('Tidak ada elemen yang cocok. Coba tulis dengan format selector, misalnya #id atau .class.', true)); return; }
        out.append(h('div', { class: 'muted', text: targets.length + ' target ditemukan' + (targets.length > 40 ? ' (ditampilkan 40 pertama)' : '') }));
        targets.slice(0, 40).forEach((t) => {
          const holder = h('div', { class: 'card' });
          const draw = () => holder.replaceChildren(targetBlock(t, draw));
          draw();
          out.append(holder);
        });
      }
      const run = () => show(resolveTargets(q.value));
      q.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
      page.append(
        note('Alat ini membaca listener yang dipasang lewat addEventListener setelah script ini aktif, serta atribut dan properti on... (misalnya onclick) kapan pun dipasang. Jalankan script ini lebih awal agar semua listener tercatat.'),
        field('Cari dari id, class, atau selector', q),
        h('div', { class: 'row' }, btnI('search', 'Cari', run, 'pri'),
          btn('Elemen terpilih', () => { if (selectedEl && selectedEl.isConnected) show([selectedEl]); else showToast('Belum ada elemen terpilih'); }),
          btn('window', () => show([window])), btn('document', () => show([document]))),
        out);
    }
  });

  // --- Alat: HTML halaman ---
  reg({
    id: 'htmlhal', cat: 'inspeksi', name: 'HTML Halaman', icon: 'file', type: 'page', fit: true,
    desc: 'Lihat, salin, dan unduh HTML halaman (kondisi sekarang atau sumber asli)',
    kw: 'html source sumber view-source dom unduh',
    render(page) {
      let mode = 'dom', text = '';
      const box = h('div', { class: 'scroll' });
      const metaEl = h('div', { class: 'muted' });
      function load() {
        box.replaceChildren(h('div', { class: 'muted', text: 'Memuat...' }));
        if (mode === 'dom') {
          const clone = document.documentElement.cloneNode(true);
          clone.querySelectorAll('[id^="__edge_"]').forEach((n) => n.remove());
          text = '<!DOCTYPE html>\n' + clone.outerHTML;
          draw();
        } else {
          origFetch(location.href).then((r) => r.text()).then((t) => { text = t; draw(); }).catch((e) => { text = ''; box.replaceChildren(note('Sumber asli tidak bisa diambil: ' + e.message, true)); });
        }
      }
      function draw() { metaEl.textContent = fmtBytes(byteLen(text)); box.replaceChildren(codeBlock(text)); }
      page.append(
        seg([['dom', 'DOM sekarang'], ['src', 'Sumber asli']], mode, (v) => { mode = v; load(); }),
        h('div', { class: 'row between' }, metaEl, h('div', { class: 'row' }, btnI('copy', 'Salin', () => text && copyText(text), 'sm'),
          btnI('download', 'Unduh', () => text && downloadText(text, (document.title || 'halaman').replace(/[^\w-]+/g, '_') + '.html', 'text/html'), 'sm ok'))),
        box);
      load();
    }
  });

  // --- Saklar: pantau perubahan DOM ---
  let domObs = null, domLogT = 0;
  reg({
    id: 'pantau-dom', cat: 'inspeksi', name: 'Pantau Perubahan DOM', icon: 'activity', type: 'toggle',
    desc: 'Catat ke konsol setiap kali isi halaman berubah',
    kw: 'mutation observer dom watch perubahan',
    apply(on) {
      if (domObs) { domObs.disconnect(); domObs = null; }
      if (!on) return;
      domObs = new MutationObserver((muts) => {
        const now = Date.now();
        if (now - domLogT < 400) return;
        domLogT = now;
        let add = 0, rem = 0, attr = 0, txt = 0;
        const names = new Set();
        muts.forEach((m) => {
          if (m.target === host || inHost(m.target)) return;
          if (m.type === 'childList') { add += m.addedNodes.length; rem += m.removedNodes.length; }
          else if (m.type === 'attributes') { attr++; names.add(m.attributeName); }
          else txt++;
        });
        if (add + rem + attr + txt === 0) return;
        addLog('info', [`DOM berubah: +${add} node, -${rem} node, ${attr} atribut${names.size ? ' (' + [...names].slice(0, 5).join(', ') + ')' : ''}, ${txt} teks`]);
      });
      domObs.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    }
  });
  onCleanup(() => { if (domObs) domObs.disconnect(); });


  // ============================================================
  //  POHON HTML (buka tutup elemen, berwarna, bisa di-zoom)
  // ============================================================
  const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  const treeState = { zoom: 1, wrap: false };
  reg({
    id: 'pohon', cat: 'inspeksi', name: 'Pohon HTML', short: 'Pohon HTML', icon: 'layers', type: 'page', fit: true,
    desc: 'Lihat seluruh HTML sebagai pohon berwarna, buka dan tutup tiap elemen, bisa di-zoom',
    kw: 'html pohon tree elements dom struktur eruda buka tutup zoom',
    render(page) {
      const nodeMap = new Map();
      const box = h('div', { class: 'scroll tree' });
      const info = h('div', { class: 'card', hidden: true });
      const q = input({ type: 'search', placeholder: 'Cari tag, class, atau teks...' });
      let selRow = null, selEl = null;
      const applyZoom = () => { box.style.fontSize = treeState.zoom + 'em'; box.classList.toggle('wrap', treeState.wrap); zl.textContent = Math.round(treeState.zoom * 100) + '%'; };
      const zl = h('span', { class: 'muted', style: { minWidth: '3em', textAlign: 'center' } });
      const attrNodes = (el) => {
        const out = [];
        Array.from(el.attributes).slice(0, 14).forEach((a) => {
          const v = a.value.length > 70 ? a.value.slice(0, 70) + '…' : a.value;
          out.push(' ', h('span', { class: 'ta', text: a.name }), h('span', { class: 'tp', text: '="' }), h('span', { class: 'tv', text: v }), h('span', { class: 'tp', text: '"' }));
        });
        if (el.attributes.length > 14) out.push(' …');
        return out;
      };
      function select(el, row) {
        if (selRow) selRow.classList.remove('sel');
        selRow = row; selEl = el;
        row.classList.add('sel');
        selectedEl = el;
        updateHl();
        info.hidden = false;
        info.replaceChildren(h('div', { class: 'mono', style: { wordBreak: 'break-all', fontSize: '.85em' }, text: cssPath(el) }),
          h('div', { class: 'row' }, btn('Ubah di alat Elemen', () => openTool('elemen'), 'sm pri'), btn('Salin HTML', () => copyText(el.outerHTML), 'sm'), btn('Salin selector', () => copyText(cssPath(el)), 'sm'),
            btn('Tunjukkan', () => flashEl(el), 'sm'), btn('Hapus', () => { el.remove(); info.hidden = true; selRow = null; build(); updateHl(); }, 'sm bad')));
      }
      function kidsOf(el) {
        return Array.from(el.childNodes).filter((n) => !(n.nodeType === 3 && !n.textContent.trim()) && !(n.nodeType === 1 && inHost(n)) && n.nodeType !== 7);
      }
      function nodeRow(n, depth) {
        if (n.nodeType === 3) {
          const t = n.textContent.trim().replace(/\s+/g, ' ');
          return h('div', { class: 'trow tx' }, h('span', { class: 'tt', text: t.length > 400 ? t.slice(0, 400) + '…' : t }));
        }
        if (n.nodeType === 8) return h('div', { class: 'trow' }, h('span', { class: 'tc', text: '<!-- ' + n.textContent.trim().slice(0, 200) + ' -->' }));
        if (n.nodeType !== 1) return null;
        const el = n;
        const tag = el.tagName.toLowerCase();
        const kids = kidsOf(el);
        const open = [h('span', { class: 'tp', text: '<' }), h('span', { class: 'tn', text: tag }), attrNodes(el), h('span', { class: 'tp', text: '>' })];
        const close = [h('span', { class: 'tp', text: '</' }), h('span', { class: 'tn', text: tag }), h('span', { class: 'tp', text: '>' })];
        const simple = VOID_TAGS.has(tag) || !kids.length || (kids.length === 1 && kids[0].nodeType === 3 && kids[0].textContent.trim().length < 70);
        const row = h('div', { class: 'trow' });
        if (simple) {
          const txt = kids.length === 1 && kids[0].nodeType === 3 ? [h('span', { class: 'tt', text: kids[0].textContent.trim() })] : [];
          row.append(h('span', { class: 'car0' }), open, txt, VOID_TAGS.has(tag) ? null : close);
          row.addEventListener('click', () => select(el, row));
          nodeMap.set(el, { row, expand() {}, simple: true });
          const wrap = h('div', {}, row);
          return wrap;
        }
        const car = h('span', { class: 'carr' });
        const tail = h('span', { class: 'tel' }, h('span', { class: 'tp', text: ' … ' }), close);
        row.append(car, open, tail);
        const box2 = h('div', { class: 'tk', hidden: true });
        const wrap = h('div', {}, row, box2);
        let built = false;
        const api = {
          row, open: false,
          expand() {
            if (!built) {
              built = true;
              kids.slice(0, 300).forEach((k) => { const r = nodeRow(k, depth + 1); if (r) box2.append(r); });
              if (kids.length > 300) box2.append(h('div', { class: 'trow' }, h('span', { class: 'tc', text: '… ' + (kids.length - 300) + ' simpul lagi (tidak ditampilkan)' })));
              box2.append(h('div', { class: 'trow' }, h('span', { class: 'car0' }), close.map((x) => x.cloneNode(true))));
            }
            api.open = true; box2.hidden = false; car.classList.add('on'); row.classList.add('o');
          },
          collapse() { api.open = false; box2.hidden = true; car.classList.remove('on'); row.classList.remove('o'); }
        };
        car.addEventListener('click', (e) => { e.stopPropagation(); api.open ? api.collapse() : api.expand(); });
        row.addEventListener('click', () => select(el, row));
        nodeMap.set(el, api);
        return wrap;
      }
      function build() {
        nodeMap.clear();
        box.replaceChildren();
        const dt = document.doctype ? h('div', { class: 'trow' }, h('span', { class: 'tc', text: '<!DOCTYPE ' + document.doctype.name + '>' })) : null;
        if (dt) box.append(dt);
        box.append(nodeRow(document.documentElement, 0));
        const api = nodeMap.get(document.documentElement);
        if (api && api.expand) { api.expand(); kidsOf(document.documentElement).forEach((k) => { const a = nodeMap.get(k); if (a && a.expand) a.expand(); }); }
      }
      const scrollIn = (el) => { const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(); box.scrollTop += (r.top - b.top) - box.clientHeight / 2 + r.height / 2; };
      function reveal(el) {
        const chain = [];
        for (let x = el; x && x !== document; x = x.parentElement) chain.unshift(x);
        chain.forEach((x) => { const a = nodeMap.get(x); if (a && a.expand && x !== el) a.expand(); });
        const a = nodeMap.get(el);
        return a ? a.row : null;
      }
      function expandAll(max) {
        let count = 0;
        const walk = (el, d) => { if (count > max || d > 14) return; const a = nodeMap.get(el); if (!a || !a.expand) return; a.expand(); count++; kidsOf(el).forEach((k) => { if (k.nodeType === 1) walk(k, d + 1); }); };
        walk(document.documentElement, 0);
      }
      function collapseAll() { nodeMap.forEach((a, el) => { if (a.collapse && el !== document.documentElement) a.collapse(); }); const r = nodeMap.get(document.documentElement); if (r && r.expand) r.expand(); }
      function search() {
        const s = q.value.trim().toLowerCase();
        box.querySelectorAll('.hit').forEach((x) => x.classList.remove('hit'));
        if (!s) return;
        const hits = [];
        const all = document.documentElement.querySelectorAll('*');
        for (let i = 0; i < all.length && hits.length < 40; i++) {
          const el = all[i];
          if (inHost(el)) continue;
          const head = el.tagName.toLowerCase() + ' ' + Array.from(el.attributes).map((a) => a.name + '=' + a.value).join(' ');
          const own = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ');
          if (head.toLowerCase().includes(s) || own.toLowerCase().includes(s)) hits.push(el);
        }
        if (!hits.length) { showToast('Tidak ditemukan'); return; }
        let first = null;
        hits.forEach((el) => { const r = reveal(el); if (r) { r.classList.add('hit'); if (!first) first = r; } });
        if (first) scrollIn(first);
        showToast(hits.length + ' elemen cocok' + (hits.length >= 40 ? ' (40 pertama)' : ''));
      }
      q.addEventListener('keydown', (e) => { if (e.key === 'Enter') search(); });
      // pinch zoom
      const ptrs = new Map();
      let pd = 0;
      box.style.touchAction = 'pan-x pan-y';
      box.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, e); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pd = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } });
      box.addEventListener('pointermove', (e) => {
        if (!ptrs.has(e.pointerId)) return;
        ptrs.set(e.pointerId, e);
        if (ptrs.size === 2 && pd) {
          const [a, b] = [...ptrs.values()];
          const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
          treeState.zoom = Math.max(0.5, Math.min(2.6, treeState.zoom * d / pd));
          pd = d;
          applyZoom();
        }
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => box.addEventListener(ev, (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pd = 0; }));
      page.append(
        h('div', { class: 'row nw' }, q, btn('Cari', search, 'sm pri')),
        h('div', { class: 'row' },
          btn('A-', () => { treeState.zoom = Math.max(0.5, +(treeState.zoom - 0.1).toFixed(2)); applyZoom(); }, 'sm'), zl,
          btn('A+', () => { treeState.zoom = Math.min(2.6, +(treeState.zoom + 0.1).toFixed(2)); applyZoom(); }, 'sm'),
          btn('Buka semua', () => expandAll(1500), 'sm'), btn('Tutup semua', collapseAll, 'sm'),
          btn('Bungkus baris', () => { treeState.wrap = !treeState.wrap; applyZoom(); }, 'sm'),
          btnI('refresh', '', () => { build(); info.hidden = true; }, 'sm'), btnI('target', 'Pilih', () => startPick('pohon'), 'sm')),
        info, box);
      applyZoom();
      build();
      if (selectedEl && selectedEl.isConnected && !inHost(selectedEl)) { const r = reveal(selectedEl); if (r) { select(selectedEl, r); setTimeout(() => scrollIn(r), 60); } }
      return () => { nodeMap.clear(); };
    }
  });


  // ============================================================
  //  ALAT: KONSOL DAN KODE
  // ============================================================
  // --- Penjelajah variabel global (window) ---
  const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
  function openValueSheet(title, getVal, setExpr, opt) {
    const sec = {
      name: 'Nilai', build: (c) => {
        let v;
        try { v = getVal(); } catch (e) { c.append(note('Nilai tidak bisa dibaca: ' + e.message, true)); return; }
        const text = formatVal(v);
        c.append(kvTable([['Tipe', typeOf(v)], ['Pratinjau', text.length > 80 ? text.slice(0, 80) + '...' : text]]), sub('Isi lengkap'), h('pre', { class: 'code', text: text.length > 60000 ? text.slice(0, 60000) + '\n... (dipotong)' : text }));
        c.append(h('div', { class: 'row' }, btn('Salin nilai', () => copyText(text), 'sm'), btn('Kirim ke konsol', () => { console.log(v); showToast('Dikirim ke konsol'); }, 'sm')));
        if (setExpr) {
          const prim = ['string', 'number', 'boolean'].includes(typeof v);
          const ta = area({ rows: 4, value: prim ? (typeof v === 'string' ? JSON.stringify(v) : String(v)) : '', placeholder: 'ekspresi JavaScript, misalnya 100 atau "teks" atau {a:1}' });
          c.append(sub('Ubah nilai'), field('Nilai baru (ekspresi JavaScript)', ta), btn('Simpan nilai baru', async () => {
            try { await setExpr(ta.value); showToast('Nilai diperbarui'); if (opt && opt.after) opt.after(); showSection(0); } catch (e) { showToast('Gagal: ' + e.message); }
          }, 'pri'));
        }
      }
    };
    openSheet({ title, sections: [sec] });
  }
  reg({
    id: 'window', cat: 'kode', name: 'Variabel Global (window)', icon: 'box', type: 'page', fit: true,
    desc: 'Lihat dan ubah variabel global buatan halaman, misalnya skor atau pengaturan',
    kw: 'window global variabel variable objek ubah nilai cheat',
    render(page) {
      const q = input({ type: 'search', placeholder: 'Filter nama variabel...' });
      const box = h('div', { class: 'scroll list' });
      let all = [];
      function scan() {
        const nat = getNativeGlobals();
        all = Object.getOwnPropertyNames(window).filter((k) => !nat.has(k) && !k.startsWith('__edge')).sort();
        draw();
      }
      function draw() {
        const f = q.value.trim().toLowerCase();
        const items = all.filter((k) => !f || k.toLowerCase().includes(f));
        box.replaceChildren();
        box.append(countLabel(items.length, all.length, 'variabel'));
        if (!items.length) box.append(empty('Tidak ada variabel global yang cocok.'));
        items.slice(0, 300).forEach((k) => {
          let v, pv;
          try { v = window[k]; pv = formatVal(v).replace(/\s+/g, ' ').slice(0, 70); } catch (e) { v = undefined; pv = '(tidak bisa dibaca)'; }
          box.append(h('button', { type: 'button', class: 'item', onclick: () => openValueSheet('window.' + k, () => window[k], (expr) => { window[k] = (0, eval)('(' + expr + '\n)'); }, { after: draw }) },
            h('div', { class: 'main' }, h('div', { class: 't1 mono', text: k }), h('div', { class: 't2 mono', text: pv })), pill(typeOf(v), 'info')));
        });
      }
      q.oninput = debounce(draw, 120);
      page.append(note('Menampilkan variabel global yang dibuat oleh halaman (bukan bawaan browser). Variabel let dan const tingkat atas tidak muncul di sini, gunakan alat Variabel Skrip.'),
        h('div', { class: 'row nw' }, q, btnI('refresh', '', scan, 'grow-0')), box);
      scan();
    }
  });

  // --- Snippet tersimpan ---
  reg({
    id: 'snippet', cat: 'kode', name: 'Snippet Tersimpan', icon: 'bookmark', type: 'page',
    desc: 'Simpan potongan kode favorit lalu jalankan kapan saja',
    kw: 'snippet kode simpan jalankan script favorit',
    render(page) {
      let snips = LS.get('snips', null);
      if (!snips) snips = [{ name: 'Daftar semua id di halaman', code: "[...document.querySelectorAll('[id]')].map(e => e.id)" }, { name: 'Ukuran halaman', code: "document.documentElement.scrollWidth + ' x ' + document.documentElement.scrollHeight" }];
      const list = h('div', { class: 'list' });
      const nm = input({ placeholder: 'Nama snippet' });
      const cd = area({ rows: 6, placeholder: '// kode JavaScript' });
      const run = async (code) => { addLog('info', ['> (snippet) ' + code.slice(0, 120)]); try { const r = await evalSmart(code); if (r !== undefined) console.log(r); showToast('Snippet dijalankan, lihat hasilnya di Konsol'); } catch (e) { console.error(e); showToast('Snippet error: ' + e.message); } };
      function draw() {
        list.replaceChildren();
        if (!snips.length) list.append(empty('Belum ada snippet tersimpan.'));
        snips.forEach((s, i) => list.append(h('div', { class: 'card' }, h('b', { text: s.name }), h('pre', { class: 'code', text: s.code.slice(0, 400) }),
          h('div', { class: 'row' }, btnI('play', 'Jalankan', () => run(s.code), 'sm pri'), btn('Muat ke editor', () => { nm.value = s.name; cd.value = s.code; }, 'sm'),
            btn('Hapus', () => { snips.splice(i, 1); LS.set('snips', snips); draw(); }, 'sm bad')))));
      }
      page.append(h('div', { class: 'card' }, h('h3', { text: 'Editor snippet' }), field('Nama', nm), field('Kode', cd),
        h('div', { class: 'row' }, btnI('play', 'Jalankan', () => cd.value.trim() && run(cd.value), 'pri'),
          btnI('plus', 'Simpan', () => {
            const n = nm.value.trim() || 'Snippet ' + (snips.length + 1), c = cd.value;
            if (!c.trim()) { showToast('Kode masih kosong'); return; }
            const i = snips.findIndex((s) => s.name === n);
            if (i >= 0) snips[i].code = c; else snips.push({ name: n, code: c });
            LS.set('snips', snips); draw(); showToast('Snippet disimpan');
          }, 'ok'))), sub('Snippet tersimpan'), list);
      draw();
    }
  });

  // --- Impor skrip (.js / .zip / URL) ---
  reg({
    id: 'impor', cat: 'kode', name: 'Impor Skrip', icon: 'upload', type: 'page',
    desc: 'Jalankan file .js atau .zip dari perangkat, atau muat skrip dari alamat URL',
    kw: 'import file js zip jalankan skrip upload url',
    render(page) {
      const fileLog = h('div', { class: 'logbox', style: { minHeight: '9em', flex: 'none' } }, h('div', { class: 'muted', style: { padding: '.5em' }, text: 'Menunggu file...' }));
      const logFile = (msg, bad) => { fileLog.append(h('div', { class: 'lg ' + (bad ? 'error' : ''), text: msg })); fileLog.scrollTop = fileLog.scrollHeight; };
      async function processFiles(fl) {
        const files = Array.from(fl);
        if (!files.length) return;
        fileLog.replaceChildren();
        for (const file of files) {
          const kb = (file.size / 1024).toFixed(1);
          try {
            if (file.name.toLowerCase().endsWith('.zip')) {
              logFile(`Mengekstrak ${file.name} (${kb} KB)...`);
              const scripts = await extractZipJS(await file.arrayBuffer());
              if (!scripts.length) logFile(`Tidak ada file .js di dalam ${file.name}`, true);
              for (const s of scripts) { logFile(`Menjalankan ${s.name}`); (0, eval)(s.code); }
            } else { logFile(`Menjalankan ${file.name} (${kb} KB)`); (0, eval)(await file.text()); }
            logFile(`Selesai: ${file.name}`);
          } catch (err) { logFile(`Gagal (${file.name}): ${err.message}`, true); console.error(err); }
        }
      }
      const fi = h('input', { type: 'file', multiple: true, accept: '.js,.zip,application/zip,text/javascript', style: { display: 'none' } });
      fi.onchange = (e) => { processFiles(e.target.files); e.target.value = ''; };
      const dz = h('label', { class: 'drop' }, ic('upload'), h('b', { text: 'Ketuk untuk memilih file' }), h('span', { class: 'muted', text: 'Boleh pilih banyak file .js atau satu .zip. Di komputer, file juga bisa diseret ke sini.' }), fi);
      dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('over'); };
      dz.ondragleave = () => dz.classList.remove('over');
      dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('over'); processFiles(e.dataTransfer.files); };
      const url = input({ type: 'url', placeholder: 'https://contoh.com/skrip.js' });
      page.append(dz,
        h('div', { class: 'card' }, h('h3', { text: 'Muat skrip dari URL' }), field('Alamat skrip', url),
          btnI('download', 'Muat dan jalankan', () => {
            const u = url.value.trim();
            if (!u) return;
            const s = document.createElement('script');
            s.src = abs(u);
            s.onload = () => { logFile('Berhasil dimuat: ' + u); showToast('Skrip dimuat'); };
            s.onerror = () => { logFile('Gagal memuat: ' + u + ' (diblokir atau alamat salah)', true); showToast('Skrip gagal dimuat'); };
            document.head.appendChild(s);
          }, 'pri')),
        sub('Catatan proses'), fileLog);
    }
  });


  // ============================================================
  //  PENAMPIL NILAI (pohon objek yang bisa dibuka) DAN KONSOL
  // ============================================================
  const jsHist = [];
  const typeLabel = (v) => { if (Array.isArray(v)) return 'Array(' + v.length + ')'; try { return (v && v.constructor && v.constructor.name) || typeof v; } catch (e) { return 'Object'; } };
  const fnSig = (f) => { try { const s = Function.prototype.toString.call(f); const m = /^(?:async\s+)?(?:function\*?\s*[\w$]*\s*)?(\([^)]*\)|[\w$]+\s*(?==>))/.exec(s); return (f.name || 'anonim') + (m ? m[1].replace(/\s+/g, ' ') : '()'); } catch (e) { return f.name || 'fungsi'; } };
  function previewVal(v, d) {
    const t = typeof v;
    if (v === null) return 'null';
    if (v === undefined) return 'undefined';
    if (t === 'string') return JSON.stringify(v.length > 40 ? v.slice(0, 40) + '…' : v);
    if (t === 'function') return 'fn ' + (v.name || 'anonim') + '()';
    if (t !== 'object') return String(v);
    if (v instanceof Element) return elLabel(v);
    if (v instanceof Error) return v.name + ': ' + v.message;
    if (d > 0) return Array.isArray(v) ? 'Array(' + v.length + ')' : '{…}';
    try {
      if (Array.isArray(v)) return '[' + v.slice(0, 5).map((x) => previewVal(x, d + 1)).join(', ') + (v.length > 5 ? ', …' : '') + ']';
      if (v instanceof Map) return 'Map(' + v.size + ')';
      if (v instanceof Set) return 'Set(' + v.size + ')';
      if (v instanceof Date) return v.toString();
      if (v instanceof RegExp) return String(v);
      const ks = Object.keys(v);
      const pre = typeLabel(v);
      return (pre !== 'Object' ? pre + ' ' : '') + '{' + ks.slice(0, 4).map((k) => k + ': ' + previewVal(v[k], d + 1)).join(', ') + (ks.length > 4 ? ', …' : '') + '}';
    } catch (e) { return typeLabel(v); }
  }
  function expandable(v, depth) {
    const isFn = typeof v === 'function', isErr = v instanceof Error, isEl = typeof Element !== 'undefined' && v instanceof Element;
    const caret = h('span', { class: 'car' });
    const label = isFn ? 'fn' : isErr ? v.name : isEl ? '' : typeLabel(v);
    const prev = isFn ? fnSig(v) : isErr ? v.message : isEl ? elLabel(v) : previewVal(v, 0);
    const head = h('button', { type: 'button', class: 'oh' }, caret, label ? h('span', { class: 'ol', text: label }) : null, h('span', { class: 'op', text: prev }));
    const kids = h('div', { class: 'ok', hidden: true });
    let built = false;
    const row = (k, node) => h('div', { class: 'orow' }, h('span', { class: 'vkey', text: k + ':' }), node);
    function build() {
      if (depth > 7) { kids.append(h('span', { class: 'vk', text: '(terlalu dalam)' })); return; }
      if (isFn) kids.append(h('pre', { class: 'code', text: Function.prototype.toString.call(v).slice(0, 4000) }), row('length', valueNode(v.length, true)), row('name', valueNode(v.name, true)));
      if (isErr) kids.append(h('pre', { class: 'code', text: String(v.stack || v.message) }));
      if (isEl) {
        kids.append(h('div', { class: 'row' }, btn('Pilih di alat Elemen', () => { selectElement(v); openTool('elemen'); }, 'sm'), btn('Tunjukkan', () => flashEl(v), 'sm')),
          row('outerHTML', valueNode(v.outerHTML.length > 400 ? v.outerHTML.slice(0, 400) + '…' : v.outerHTML, true)), row('children', valueNode(v.children.length, true)));
      }
      if (v instanceof Map) { let i = 0; v.forEach((val, key) => { if (i++ < 200) kids.append(row('[' + previewVal(key, 1) + ']', valueNode(val, true, depth + 1))); }); }
      else if (v instanceof Set) { let i = 0; v.forEach((val) => { if (i++ < 200) kids.append(row(String(i - 1), valueNode(val, true, depth + 1))); }); }
      let keys = [];
      try { keys = Reflect.ownKeys(v).filter((k) => !(isFn && ['length', 'name', 'prototype', 'arguments', 'caller'].includes(k)) && !(isErr && ['stack', 'message'].includes(k))); } catch (e) {}
      keys.slice(0, 250).forEach((k) => {
        let d;
        try { d = Object.getOwnPropertyDescriptor(v, k); } catch (e) {}
        const name = typeof k === 'symbol' ? k.toString() : k;
        if (d && d.get && !('value' in d)) {
          const slot = h('span', {});
          slot.append(h('button', { type: 'button', class: 'chip', style: { minHeight: '1.8em', padding: '0 .6em' }, text: '(getter) ambil nilai', onclick: () => { try { slot.replaceChildren(valueNode(v[k], true, depth + 1)); } catch (e) { slot.replaceChildren(h('span', { class: 'vk', text: 'galat: ' + e.message })); } } }));
          kids.append(row(name, slot));
        } else kids.append(row(name, valueNode(d ? d.value : undefined, true, depth + 1)));
      });
      if (keys.length > 250) kids.append(h('span', { class: 'vk', text: '… ' + (keys.length - 250) + ' properti lagi' }));
      let proto = null;
      try { proto = Object.getPrototypeOf(v); } catch (e) {}
      if (proto && !Array.isArray(v)) {
        const pw = h('div', { class: 'ot' });
        const ph = h('button', { type: 'button', class: 'oh' }, h('span', { class: 'car' }), h('span', { class: 'ol', text: '[[Prototype]]' }), h('span', { class: 'op', text: typeLabel(proto) }));
        const pk = h('div', { class: 'ok', hidden: true });
        let pb = false;
        ph.onclick = () => { if (!pb) { pb = true; Object.getOwnPropertyNames(proto).slice(0, 120).forEach((k) => pk.append(row(k, h('span', { class: 'vk', text: (() => { try { return typeof proto[k] === 'function' ? 'fn' : typeof proto[k]; } catch (e) { return 'getter'; } })() })))); } pk.hidden = !pk.hidden; ph.classList.toggle('open', !pk.hidden); };
        pw.append(ph, pk);
        kids.append(pw);
      }
    }
    head.onclick = (e) => { e.stopPropagation(); if (!built) { built = true; build(); } kids.hidden = !kids.hidden; head.classList.toggle('open', !kids.hidden); };
    return h('div', { class: 'ot' }, head, kids);
  }
  function valueNode(v, nested, depth) {
    const t = typeof v;
    const sp = (cls, text) => h('span', { class: cls, text });
    if (v === null) return sp('vk', 'null');
    if (v === undefined) return sp('vk', 'undefined');
    if (t === 'string') return sp('vs', nested ? JSON.stringify(v.length > 400 ? v.slice(0, 400) + '…' : v) : v);
    if (t === 'number') return sp('vn', String(v));
    if (t === 'bigint') return sp('vn', v + 'n');
    if (t === 'boolean') return sp('vb', String(v));
    if (t === 'symbol') return sp('vk', v.toString());
    return expandable(v, depth || 0);
  }
  function tableNode(data, cols) {
    let rows = [];
    if (data && typeof data === 'object') rows = Array.isArray(data) ? data.map((x, i) => [i, x]) : Object.keys(data).map((k) => [k, data[k]]);
    if (!rows.length) return valueNode(data, true);
    const keys = [];
    rows.slice(0, 50).forEach(([, r]) => { if (r && typeof r === 'object') Object.keys(r).forEach((k) => { if (!keys.includes(k) && (!cols || cols.includes(k))) keys.push(k); }); });
    const hasVal = rows.some(([, r]) => !(r && typeof r === 'object'));
    const c = keys.slice(0, 12);
    const tb = h('table', {}, h('tr', {}, h('th', { text: '(indeks)' }), c.map((k) => h('th', { text: k })), hasVal ? h('th', { text: 'Nilai' }) : null),
      rows.slice(0, 50).map(([i, r]) => h('tr', {}, h('td', { text: String(i) }), c.map((k) => h('td', { text: r && typeof r === 'object' && k in r ? previewVal(r[k], 1) : '' })), hasVal ? h('td', { text: r && typeof r === 'object' ? '' : previewVal(r, 1) }) : null)));
    return h('div', { class: 'tbl' }, tb);
  }
  function jsSuggest(code) {
    const m = /([A-Za-z_$][\w$]*(?:(?:\.[A-Za-z_$][\w$]*)|(?:\[(?:\d+|'[^']*'|"[^"]*")\]))*)\.([A-Za-z_$][\w$]*)?$/.exec(code);
    let base, prefix;
    if (m) { try { base = (0, eval)(m[1]); } catch (e) { return []; } prefix = m[2] || ''; }
    else { const w = /([A-Za-z_$][\w$]*)$/.exec(code); if (!w) return []; base = window; prefix = w[1]; }
    if (base == null) return [];
    const set = new Set();
    let o = Object(base), n = 0;
    while (o && n++ < 7) { Object.getOwnPropertyNames(o).forEach((k) => set.add(k)); o = Object.getPrototypeOf(o); }
    return { prefix, list: [...set].filter((k) => k.toLowerCase().startsWith(prefix.toLowerCase()) && k !== prefix && !/^(__|\d)/.test(k) && !(base === window && /^(webkit|on[a-z])/.test(k))).sort().slice(0, 16) };
  }

  reg({
    id: 'konsol', cat: 'kode', name: 'Konsol JavaScript', icon: 'terminal', type: 'page', fit: true, float: true, fw: 360, fh: 520,
    desc: 'Lihat log dan error halaman beserta rinciannya, lalu jalankan kode JavaScript langsung',
    kw: 'console log js eval jalankan error javascript eruda stack rincian',
    render(page, ctx) {
      errCount = 0;
      setBadge('konsol', '');
      let hi = jsHist.length, filter = 'all', query = '', showTime = true;
      const list = h('div', { class: 'logbox cons' });
      const nodes = new Map();
      const counts = { all: 0, log: 0, info: 0, warn: 0, error: 0 };
      const kindOf = (e) => (e.type === 'warn' || e.type === 'error' || e.type === 'info' ? e.type : 'log');
      const chipEls = {};
      const filterBar = h('div', { class: 'chips' });
      [['all', 'Semua'], ['log', 'Log'], ['info', 'Info'], ['warn', 'Peringatan'], ['error', 'Error']].forEach(([k, l]) => {
        const b = h('button', { type: 'button', class: 'chip' + (k === 'all' ? ' on' : ''), onclick: () => { filter = k; Object.entries(chipEls).forEach(([kk, bb]) => bb.b.classList.toggle('on', kk === k)); applyAll(); } });
        chipEls[k] = { b, l };
        filterBar.append(b);
      });
      const drawChips = () => Object.entries(chipEls).forEach(([k, c]) => { c.b.textContent = c.l + ' ' + counts[k]; });
      const q = input({ type: 'search', placeholder: 'Cari di log...' });
      const visible = (e) => (filter === 'all' || kindOf(e) === filter) && (!query || e.text.toLowerCase().includes(query));
      function applyAll() { logs.forEach((e) => { const n = nodes.get(e.id); if (n) n.hidden = !visible(e); }); }
      function entryNode(e) {
        const row = h('div', { class: 'cl ' + e.type });
        row.style.paddingLeft = 0.55 + e.depth * 0.9 + 'em';
        const cc = h('span', { class: 'cc', text: String(e.count), hidden: e.count <= 1 });
        const body = h('div', { class: 'cb' });
        if (e.type === 'table') body.append(tableNode(e.args[0], Array.isArray(e.args[1]) ? e.args[1] : null));
        else e.args.forEach((a, i) => { if (i) body.append(' '); body.append(e.type === 'cmd' ? h('span', { text: String(a) }) : valueNode(a, false, 0)); });
        row.append(h('div', { class: 'cr' }, h('span', { class: 'ct', text: timeStr(e.ts) }), body, cc, e.src ? h('span', { class: 'cs', text: e.src }) : null));
        row._cc = cc;
        let det = null;
        row.addEventListener('click', (ev) => {
          if (ev.target.closest('.oh,button,.tbl')) return;
          if (det) { det.remove(); det = null; return; }
          det = h('div', { class: 'cd' },
            kvTable([['Waktu', new Date(e.ts).toLocaleString('id-ID')], ['Jenis', e.type], ['Sumber', e.src || null], ['Diulang', e.count > 1 ? e.count + ' kali' : null]]),
            e.stack ? h('pre', { text: e.stack }) : null,
            h('div', { class: 'row' }, btn('Salin teks', () => copyText(e.text), 'sm'), btn('Salin stack', () => copyText(e.stack || e.text), 'sm'), btn('Masukkan ke input', () => { ta.value = e.text; ta.focus(); }, 'sm')));
          row.append(det);
        });
        return row;
      }
      function onLog(e, upd) {
        if (e === null) { list.replaceChildren(); nodes.clear(); Object.keys(counts).forEach((k) => { counts[k] = 0; }); drawChips(); return; }
        if (upd) { const n = nodes.get(e.id); if (n) { n._cc.textContent = String(e.count); n._cc.hidden = e.count <= 1; } return; }
        const near = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
        const n = entryNode(e);
        n.hidden = !visible(e);
        nodes.set(e.id, n);
        list.append(n);
        counts.all++; counts[kindOf(e)]++;
        drawChips();
        while (list.children.length > 500) { const f = list.firstChild; f.remove(); }
        if (near) list.scrollTop = list.scrollHeight;
      }
      logs.forEach((e) => onLog(e, false));
      logSubs.add(onLog);
      list.scrollTop = list.scrollHeight;

      const ta = area({ rows: 3, placeholder: '// Tulis kode JavaScript. await juga bisa dipakai.' });
      const sug = h('div', { class: 'sug', hidden: true });
      const refreshSug = debounce(() => {
        sug.replaceChildren();
        let r = null;
        try { r = jsSuggest(ta.value.slice(0, ta.selectionStart == null ? ta.value.length : ta.selectionStart)); } catch (e) {}
        if (!r || !r.list || !r.list.length) { sug.hidden = true; return; }
        sug.hidden = false;
        r.list.forEach((k) => sug.append(h('button', { type: 'button', text: k, onclick: () => { const pos = ta.selectionStart; const before = ta.value.slice(0, pos); ta.value = before.slice(0, before.length - r.prefix.length) + k + ta.value.slice(pos); const np = before.length - r.prefix.length + k.length; ta.focus(); ta.setSelectionRange(np, np); refreshSug(); } })));
      }, 160);
      ta.addEventListener('input', refreshSug);
      const run = async () => {
        const code = ta.value.trim();
        if (!code) return;
        if (jsHist[jsHist.length - 1] !== code) jsHist.push(code);
        hi = jsHist.length;
        addLog('cmd', [code], { noMerge: true });
        try { const res = await evalSmart(code); addLog('result', [res], { noMerge: true }); }
        catch (err) { addLog('error', [err], { stack: (err && err.stack) || '', noMerge: true }); }
        sug.hidden = true;
      };
      const snips = [['Judul', 'document.title'], ['Cookie', 'document.cookie'], ['Jumlah elemen', 'document.querySelectorAll("*").length'], ['Alamat', 'location.href'], ['Variabel global', 'Object.keys(window).slice(-25)'], ['Storage', 'Object.entries(localStorage)']];
      page.append(
        filterBar,
        h('div', { class: 'row nw' }, q, btn('Waktu', () => { showTime = !showTime; list.classList.toggle('hidetime', !showTime); }, 'sm'), btn('Salin', () => copyText(logs.map((e) => '[' + e.type + '] ' + e.text).join('\n')), 'sm'), btn('Hapus', clearLogs, 'sm bad')),
        list, sug, ta,
        h('div', { class: 'row' },
          btnI('play', 'Jalankan', run, 'pri'),
          btn('Naik', () => { if (!jsHist.length) return; hi = Math.max(0, hi - 1); ta.value = jsHist[hi]; }, 'sm'),
          btn('Turun', () => { if (!jsHist.length) return; hi = Math.min(jsHist.length, hi + 1); ta.value = jsHist[hi] || ''; }, 'sm'),
          btn('Kosongkan', () => { ta.value = ''; sug.hidden = true; }, 'sm')),
        h('div', { class: 'chips' }, snips.map(([l, c]) => h('button', { type: 'button', class: 'chip', text: l, onclick: () => { ta.value = c; run(); } }))));
      q.oninput = debounce(() => { query = q.value.trim().toLowerCase(); applyAll(); }, 120);
      drawChips();
      return () => logSubs.delete(onLog);
    }
  });


  // ============================================================
  //  VARIABEL SKRIP (BERKATEGORI) DAN PEMBUKA FUNGSI
  // ============================================================
  const scanData = { vars: [], funcs: [], at: 0 };
  function liveRead(name) { try { return { ok: true, v: (0, eval)(name) }; } catch (e) { return { ok: false }; } }
  async function scanScripts(includeExternal) {
    const vars = [], funcs = [];
    const scripts = Array.from(document.querySelectorAll('script'));
    for (let idx = 0; idx < scripts.length; idx++) {
      const sc = scripts[idx];
      let code = '', label = '';
      if (sc.src) {
        if (!includeExternal) continue;
        try { if (new URL(sc.src, document.baseURI).origin !== location.origin) continue; } catch (e) { continue; }
        try { code = await (await origFetch(sc.src)).text(); } catch (e) { continue; }
        label = sc.getAttribute('src').split('/').pop().split('?')[0] || sc.src;
      } else {
        code = sc.textContent || '';
        if (!code.trim() || code.indexOf('__edgeDT_cleanup') >= 0) continue;
        label = sc.id ? `script#${sc.id}` : `skrip inline ke-${idx + 1}`;
      }
      if (code.length > 1500000) continue;
      try { const r = analyzeScript(code, label); vars.push(...r.vars); funcs.push(...r.funcs); } catch (e) {}
    }
    scanData.vars = vars; scanData.funcs = funcs; scanData.at = Date.now();
  }
  const isPath = (n) => /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(n);

  reg({
    id: 'vars', cat: 'kode', name: 'Variabel Skrip', icon: 'hash', type: 'page', fit: true,
    desc: 'Lihat variabel skrip dikelompokkan: global atau di dalam fungsi tertentu, beserta nilainya',
    kw: 'variable const let var skrip script scanner nilai kategori global fungsi cakupan scope',
    render(page) {
      let ext = true, view = null, kind = 'ALL';
      const q = input({ type: 'search', placeholder: 'Cari nama variabel atau isi...' });
      const box = h('div', { class: 'scroll list' });
      const crumb = h('div', { class: 'row' });
      const extChip = h('button', { type: 'button', class: 'chip on', text: 'Termasuk skrip eksternal', onclick: () => { ext = !ext; extChip.classList.toggle('on', ext); } });
      async function scan() {
        box.replaceChildren(h('div', { class: 'muted', text: 'Memindai skrip...' }));
        await scanScripts(ext);
        draw();
      }
      function varItem(v, showScope) {
        const lv = v.scope === 'Global' ? liveRead(v.name) : { ok: false };
        return h('button', { type: 'button', class: 'item wrap', onclick: () => openVarSheet(v) },
          h('div', { class: 'main' },
            h('div', { class: 'row' }, pill(v.kind, v.kind === 'const' ? 'warn' : v.kind === 'let' ? 'info' : 'ok'), h('b', { class: 'mono', text: v.name }), showScope ? pill(v.scope, '') : null),
            h('div', { class: 't2 mono', text: '= ' + v.initExpr.slice(0, 120) }),
            lv.ok ? h('div', { class: 't2 mono ok', text: 'Nilai sekarang: ' + formatVal(lv.v).replace(/\s+/g, ' ').slice(0, 100) }) : null));
      }
      function openVarSheet(v) {
        const readable = v.scope === 'Global' && liveRead(v.name).ok;
        if (v.scope !== 'Global') {
          openSheet({ title: `${v.kind} ${v.name}`, sub: 'di dalam fungsi ' + v.scope, sections: [{ name: 'Info', build: (c) => c.append(note('Variabel ini hanya ada selama fungsi berjalan sehingga nilainya tidak bisa dibaca dari luar.'), kvTable([['Jenis', v.kind], ['Cakupan', v.scope], ['Sumber', v.source], ['Nilai awal', v.initExpr]])) }] });
          return;
        }
        openValueSheet(`${v.kind} ${v.name}`, () => { const r = liveRead(v.name); if (!r.ok) throw new Error('variabel tidak bisa diakses dari luar skrip'); return r.v; },
          v.kind === 'const' || !readable ? null : (expr) => (0, eval)(`${v.name} = (${expr}\n)`), { after: draw });
      }
      function draw() {
        const f = q.value.trim().toLowerCase();
        box.replaceChildren();
        crumb.replaceChildren();
        const total = scanData.vars.length;
        if (f) {
          const items = scanData.vars.filter((v) => (kind === 'ALL' || v.kind === kind) && (v.name.toLowerCase().includes(f) || v.initExpr.toLowerCase().includes(f) || v.scope.toLowerCase().includes(f)));
          box.append(countLabel(items.length, total, 'variabel (hasil pencarian)'));
          if (!items.length) box.append(empty('Tidak ada variabel yang cocok.'));
          items.slice(0, 300).forEach((v) => box.append(varItem(v, true)));
          return;
        }
        if (view === null) {
          const groups = new Map();
          scanData.vars.forEach((v) => { const g = groups.get(v.scope) || { n: 0, src: new Set() }; g.n++; g.src.add(v.source); groups.set(v.scope, g); });
          const names = [...groups.keys()].sort((a, b) => (a === 'Global' ? -1 : b === 'Global' ? 1 : a.localeCompare(b)));
          crumb.append(h('div', { class: 'muted', text: `${total} variabel dalam ${names.length} kategori. Ketuk kategori untuk membukanya.` }));
          if (!names.length) box.append(empty('Belum ada variabel yang terdeteksi.'));
          names.forEach((nm) => {
            const g = groups.get(nm);
            box.append(h('button', { type: 'button', class: 'item', onclick: () => { view = nm; draw(); } },
              ic(nm === 'Global' ? 'globe' : 'code'),
              h('div', { class: 'main' }, h('div', { class: 't1 mono', text: nm === 'Global' ? 'Global (tingkat atas)' : 'Fungsi ' + nm }), h('div', { class: 't2', text: [...g.src].slice(0, 2).join(', ') })),
              pill(g.n + ' variabel', 'ac'), ic('chev')));
          });
          return;
        }
        crumb.append(btn('Kembali ke kategori', () => { view = null; draw(); }, 'sm'), h('b', { class: 'mono', text: view === 'Global' ? 'Global' : 'Fungsi ' + view }));
        const items = scanData.vars.filter((v) => v.scope === view && (kind === 'ALL' || v.kind === kind));
        box.append(countLabel(items.length, scanData.vars.filter((v) => v.scope === view).length, 'variabel'));
        if (view !== 'Global') box.append(note('Ini variabel lokal di dalam fungsi, jadi nilainya hanya tampil sebagai ekspresi awal.'));
        items.forEach((v) => box.append(varItem(v, false)));
      }
      q.oninput = debounce(draw, 120);
      page.append(h('div', { class: 'row nw' }, q, btnI('refresh', '', scan)),
        chipRow([['ALL', 'Semua'], ['const', 'const'], ['let', 'let'], ['var', 'var']], 'ALL', (v) => { kind = v; draw(); }, 'chips'), h('div', { class: 'row' }, extChip), crumb, box);
      if (scanData.at) draw(); else scan();
    }
  });

  // --- Pembuka fungsi ---
  const fnWatch = new Map();
  function watchFn(name) {
    if (fnWatch.has(name)) return true;
    const parts = name.split('.'), prop = parts.pop();
    let obj;
    try { obj = parts.length ? (0, eval)(parts.join('.')) : window; } catch (e) { return false; }
    if (!obj || typeof obj[prop] !== 'function') return false;
    const orig = obj[prop];
    const w = function () { addLog('info', ['[pantau] ' + name + '(', ...Array.from(arguments), ')'], { stack: captureStack(2), noMerge: true }); return orig.apply(this, arguments); };
    try { obj[prop] = w; } catch (e) { return false; }
    if (obj[prop] !== w) return false;
    fnWatch.set(name, { obj, prop, orig, w });
    return true;
  }
  function unwatchFn(name) { const x = fnWatch.get(name); if (!x) return; if (x.obj[x.prop] === x.w) x.obj[x.prop] = x.orig; fnWatch.delete(name); }
  onCleanup(() => [...fnWatch.keys()].forEach(unwatchFn));
  function openFnSheet(title, code, info, liveName) {
    const lines = code.split('\n').length;
    openSheet({
      title, sub: info,
      actions: [{ label: 'Salin kode', fn: () => copyText(code) }, { label: 'Unduh', fn: () => downloadText(code, (title.replace(/[^\w.$-]+/g, '_') || 'fungsi') + '.js', 'text/javascript') }]
        .concat(liveName && isPath(liveName) ? [{ label: fnWatch.has(liveName) ? 'Berhenti memantau' : 'Pantau panggilan', cls: 'ok', fn: () => { if (fnWatch.has(liveName)) { unwatchFn(liveName); showToast('Pemantauan dihentikan'); } else showToast(watchFn(liveName) ? 'Setiap panggilan akan dicatat di Konsol' : 'Fungsi ini tidak bisa dipantau (bukan properti yang bisa diubah)'); closeSheet(); } },
          { label: 'Kirim ke konsol', fn: () => { const r = liveRead(liveName); if (r.ok) { console.log(r.v); showToast('Dikirim ke konsol'); } else showToast('Fungsi tidak ditemukan secara langsung'); } }] : []),
      sections: [{ name: 'Kode', build: (c) => c.append(h('div', { class: 'muted', text: lines + ' baris, ' + fmtBytes(byteLen(code)) }), jsBlock(code)) }]
    });
  }
  reg({
    id: 'fungsi', cat: 'kode', name: 'Pembuka Fungsi', short: 'Fungsi', icon: 'code', type: 'page', fit: true,
    desc: 'Lihat daftar fungsi di skrip halaman dan baca isi kodenya dengan warna sintaks',
    kw: 'function fungsi viewer kode isi method kelas class source lihat',
    render(page) {
      let cat = 'all';
      const q = input({ type: 'search', placeholder: 'Cari nama fungsi...' });
      const expr = input({ placeholder: 'atau ketik ekspresi, misalnya Game.update' });
      const box = h('div', { class: 'scroll list' });
      const CATN = { global: 'Global', obj: 'Objek dan kelas', nested: 'Bersarang' };
      async function scan() { box.replaceChildren(h('div', { class: 'muted', text: 'Memindai skrip...' })); await scanScripts(true); draw(); }
      function liveFuncs() {
        const nat = getNativeGlobals();
        return Object.getOwnPropertyNames(window).filter((k) => !nat.has(k) && !k.startsWith('__edge')).filter((k) => { try { return typeof window[k] === 'function'; } catch (e) { return false; } }).sort();
      }
      function draw() {
        const f = q.value.trim().toLowerCase();
        box.replaceChildren();
        if (cat === 'live') {
          const names = liveFuncs().filter((k) => !f || k.toLowerCase().includes(f));
          box.append(h('div', { class: 'muted', text: names.length + ' fungsi global yang hidup di window' }));
          names.forEach((k) => box.append(h('button', { type: 'button', class: 'item', onclick: () => openFnSheet(k, Function.prototype.toString.call(window[k]), 'fungsi window.' + k + ', ' + window[k].length + ' parameter', k) },
            ic('code'), h('div', { class: 'main' }, h('div', { class: 't1 mono', text: k }), h('div', { class: 't2', text: window[k].length + ' parameter' })), ic('chev'))));
          if (!names.length) box.append(empty('Tidak ada fungsi global buatan halaman.'));
          return;
        }
        const items = scanData.funcs.filter((fn) => (cat === 'all' || fn.cat === cat) && (!f || fn.name.toLowerCase().includes(f) || (fn.parent || '').toLowerCase().includes(f)));
        box.append(countLabel(items.length, scanData.funcs.length, 'fungsi'));
        if (!items.length) box.append(empty('Tidak ada fungsi yang cocok. Tekan tombol segarkan untuk memindai ulang.'));
        items.slice(0, 400).forEach((fn) => {
          const lines = fn.code.split('\n').length;
          box.append(h('button', { type: 'button', class: 'item', onclick: () => openFnSheet(fn.name, fn.code, `${fn.type}, ${CATN[fn.cat]}${fn.parent && fn.parent !== 'Global' ? ', di dalam ' + fn.parent : ''}, ${fn.source}`, fn.cat === 'global' || fn.cat === 'obj' ? fn.name : null) },
            ic(fn.type === 'class' ? 'box' : 'code'),
            h('div', { class: 'main' }, h('div', { class: 't1 mono', text: fn.name }), h('div', { class: 't2', text: `${fn.type} | ${lines} baris | ${fn.source}` })),
            pill(CATN[fn.cat], fn.cat === 'global' ? 'ok' : fn.cat === 'obj' ? 'info' : 'warn')));
        });
      }
      const go = () => {
        const e = expr.value.trim();
        if (!e) return;
        const r = (() => { try { return { v: (0, eval)(e) }; } catch (er) { return { err: er }; } })();
        if (r.err) { showToast('Gagal: ' + r.err.message); return; }
        if (typeof r.v !== 'function') { showToast('Ekspresi itu bukan fungsi'); return; }
        openFnSheet(e, Function.prototype.toString.call(r.v), 'dibaca langsung dari memori halaman, ' + r.v.length + ' parameter', e);
      };
      expr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      q.oninput = debounce(draw, 120);
      page.append(h('div', { class: 'row nw' }, expr, btn('Lihat', go, 'sm pri')),
        h('div', { class: 'row nw' }, q, btnI('refresh', '', scan)),
        chipRow([['all', 'Semua'], ['global', 'Global'], ['obj', 'Objek dan kelas'], ['nested', 'Bersarang'], ['live', 'Hidup di window']], 'all', (v) => { cat = v; draw(); }, 'chips'), box);
      if (scanData.at) draw(); else scan();
    }
  });


  // ============================================================
  //  ALAT: JARINGAN DAN WEB
  // ============================================================
  function switchRow(label, initial, onChange, desc) {
    let st = !!initial;
    const sw = h('span', { class: 'sw' + (st ? ' on' : '') });
    const el = h('button', { type: 'button', class: 'item', role: 'switch', 'aria-checked': String(st) },
      h('div', { class: 'main' }, h('div', { class: 't1', text: label }), desc ? h('div', { class: 't2', text: desc }) : null), sw);
    el.onclick = () => { st = !st; sw.classList.toggle('on', st); el.setAttribute('aria-checked', String(st)); onChange(st); };
    return el;
  }
  const timeStr = (ts) => new Date(ts).toLocaleTimeString('id-ID', { hour12: false });
  const statusCls = (e) => (e.pending ? '' : netIsErr(e) ? 'bad' : e.status >= 300 ? 'warn' : e.status ? 'ok' : '');
  const netType = (e) => {
    if (e.kind === 'ws') return 'ws';
    if (e.kind === 'fetch' || e.kind === 'xhr' || e.kind === 'beacon') return 'api';
    const t = guessType(e.url, e.ctype, e.initiator);
    return ['image', 'video', 'audio', 'font'].includes(t) ? 'media' : ['script', 'style', 'html'].includes(t) ? 'code' : 'other';
  };
  const shq = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'";
  function toCurl(e) {
    let c = `curl ${shq(e.url)}`;
    if (e.method && e.method !== 'GET') c += ` -X ${e.method}`;
    Object.entries(e.reqHeaders || {}).forEach(([k, v]) => (c += ` -H ${shq(k + ': ' + v)}`));
    if (e.reqBody) c += ` --data-raw ${shq(e.reqBody)}`;
    return c;
  }

  // --- Memuat isi sumber lewat fetch (dipakai Net dan Src) ---
  async function loadResource(url) {
    if (loadResource.cache.has(url)) return loadResource.cache.get(url);
    const out = { url };
    try {
      const res = await origFetch(url, { credentials: 'same-origin' });
      out.status = res.status; out.ok = res.ok;
      out.ctype = res.headers.get('content-type') || '';
      out.headers = headersToObj(res.headers);
      const type = guessType(url, out.ctype);
      out.type = type;
      const cl = +res.headers.get('content-length') || 0;
      if (cl > 25 * 1048576 && !isTextCt(out.ctype)) { out.size = cl; out.tooBig = true; try { res.body && res.body.cancel(); } catch (e) {} }
      else {
        const buf = await res.arrayBuffer();
        out.size = buf.byteLength;
        let textual = isTextCt(out.ctype) || ['script', 'style', 'json', 'html', 'text'].includes(type);
        if (!textual) { const u8 = new Uint8Array(buf.slice(0, 512)); textual = u8.length > 0 && !u8.includes(0) && !['image', 'video', 'audio', 'font'].includes(type); }
        if (textual) out.text = new TextDecoder().decode(buf);
        else { out.blob = new Blob([buf], { type: out.ctype }); out.blobUrl = mkBlobUrl(out.blob); }
      }
    } catch (err) { out.error = err.message || String(err); }
    loadResource.cache.set(url, out);
    return out;
  }
  loadResource.cache = new Map();
  function renderLoaded(c, r, url) {
    if (r.error) {
      c.append(h('div', { class: 'card' }, note('Isi tidak bisa dibaca lewat JavaScript: ' + r.error + '. Biasanya karena CORS. Gunakan tombol Buka atau Unduh di atas.', true),
        btnI('refresh', 'Coba lagi', () => { loadResource.cache.delete(url); c.replaceChildren(); loadIntoSection(c, url); }, 'sm')));
      return;
    }
    c.append(kvTable([['Status', r.status], ['Content-Type', r.ctype], ['Ukuran', r.size != null ? fmtBytes(r.size) : null]]));
    if (r.tooBig) c.append(note('File terlalu besar untuk dimuat ke memori (lebih dari 25 MB). Gunakan Buka atau Unduh.'));
    else if (r.text != null) c.append(codeBlock(r.text, r.ctype));
    else if (r.blobUrl) {
      if (['image', 'video', 'audio'].includes(r.type)) c.append(h('div', { class: 'mprev big' }, previewNode({ url: r.blobUrl, type: r.type }, true)));
      else c.append(note(`File biner (${r.type}). Gunakan Unduh untuk menyimpannya.`));
    }
  }
  async function loadIntoSection(c, url) {
    c.append(h('div', { class: 'muted', text: 'Memuat isi...' }));
    const r = await loadResource(url);
    c.replaceChildren();
    renderLoaded(c, r, url);
  }

  // --- Alat: Monitor request ---
  let reqState = { method: 'GET', url: '', headers: '', body: '' };
  function fillReq(r) {
    reqState = { method: r.method || 'GET', url: r.url || '', body: r.body || '', headers: r.headers && Object.keys(r.headers).length ? JSON.stringify(r.headers, null, 2) : '' };
  }
  function openNetDetail(e) {
    const secs = [
      { name: 'Ringkasan', build: (c) => c.append(kvTable([
        ['URL', e.url], ['URL akhir', e.finalUrl && e.finalUrl !== e.url ? e.finalUrl : null], ['Method', e.method],
        ['Status', e.pending ? 'masih berjalan' : `${e.status || '-'} ${e.statusText || ''}`.trim()], ['Error', e.error],
        ['Jenis', e.kind === 'res' ? 'resource (' + (e.initiator || '?') + ')' : e.kind], ['Content-Type', e.ctype],
        ['Ukuran', e.size != null ? fmtBytes(e.size) : null], ['Durasi', e.dur != null ? fmtMs(e.dur) : null],
        ['Waktu', new Date(e.ts).toLocaleString('id-ID')], ['Catatan', e.note], ['Redirect', e.redirected ? 'ya' : null]])) },
      { name: 'Request', build: (c) => {
        c.append(sub('Header'), e.kind === 'res' ? h('div', { class: 'muted', text: 'Tidak tersedia untuk resource yang dimuat langsung oleh browser (gambar, skrip, css).' }) : objTable(e.reqHeaders));
        c.append(sub('Body'), e.reqBody ? codeBlock(e.reqBody, e.reqHeaders && (e.reqHeaders['Content-Type'] || e.reqHeaders['content-type'])) : h('div', { class: 'muted', text: '(kosong)' }));
      } },
      { name: 'Response', build: (c) => {
        if (e.kind === 'ws') { c.append(h('div', { class: 'muted', text: 'Lihat tab Pesan.' })); return; }
        c.append(sub('Header'), e.resHeaders ? objTable(e.resHeaders) : h('div', { class: 'muted', text: '(tidak tersedia)' }), sub('Body'));
        const ty = guessType(e.url, e.ctype, e.initiator);
        if (e.resBody != null) { c.append(codeBlock(e.resBody, e.ctype)); if (e.truncated) c.append(h('div', { class: 'muted', text: 'Body dipotong 1 MB saat direkam.' })); }
        else if (['image', 'video', 'audio'].includes(ty)) c.append(h('div', { class: 'mprev big' }, previewNode({ url: e.url, type: ty }, true)));
        else if (e.pending) c.append(h('div', { class: 'muted', text: 'Request masih berjalan...' }));
        else {
          const holder = h('div', { class: 'col' });
          c.append(holder, btnI('download', 'Muat isi (ambil ulang dengan GET)', () => { holder.replaceChildren(); loadIntoSection(holder, e.url); }, 'pri'));
        }
      } }
    ];
    if (e.kind === 'ws') secs.push({ name: 'Pesan', build: (c) => {
      const m = e.msgs || [];
      if (!m.length) { c.append(h('div', { class: 'muted', text: 'Belum ada pesan.' })); return; }
      m.slice().reverse().forEach((x) => c.append(h('div', { class: 'card' }, h('div', { class: 'muted', text: `${x.dir === 'kirim' ? 'DIKIRIM' : 'DITERIMA'} pukul ${timeStr(x.t)}` }), h('pre', { class: 'code', text: prettify(x.data) }))));
    } });
    openSheet({
      title: e.url,
      sub: `${e.method}  |  ${e.pending ? 'berjalan' : e.status || 'gagal'}  |  ${e.kind}`,
      actions: [
        { label: 'Salin URL', fn: () => copyText(e.url) },
        { label: 'Salin cURL', fn: () => copyText(toCurl(e)) },
        { label: 'Buka', fn: () => openUrl(e.url) },
        { label: 'Unduh', fn: () => (e.resBody != null ? downloadText(e.resBody, fileNameFrom(e.url, e.ctype) || 'response.txt', e.ctype || 'text/plain') : downloadUrl(e.url)) },
        { label: 'Salin body', fn: () => (e.resBody != null ? copyText(e.resBody) : showToast('Body belum ada, buka tab Response lalu muat isi')) },
        { label: 'Ulangi di Kirim Request', cls: 'ok', fn: () => { fillReq({ method: e.method === 'WS' ? 'GET' : e.method, url: e.url, body: e.reqBody && !e.reqBody.startsWith('[') ? e.reqBody : '', headers: e.reqHeaders }); closeSheet(); openTool('req'); } }
      ],
      sections: secs
    });
  }
  reg({
    id: 'net', cat: 'jaringan', name: 'Monitor Request', icon: 'net', type: 'page', fit: true,
    desc: 'Catat semua request fetch, XHR, WebSocket, dan resource yang dimuat halaman',
    kw: 'network net request fetch xhr websocket api monitor curl',
    render(page) {
      let filter = 'all';
      const q = input({ type: 'search', placeholder: 'Cari URL, method, atau status...' });
      const box = h('div', { class: 'scroll list' });
      const cnt = h('div', { class: 'muted' });
      const draw = () => {
        const f = q.value.trim().toLowerCase();
        const items = netLog.filter((e) => {
          if (filter === 'err' ? !netIsErr(e) : filter !== 'all' && netType(e) !== filter) return false;
          return !f || (e.url + ' ' + e.method + ' ' + (e.status || '')).toLowerCase().includes(f);
        });
        cnt.textContent = items.length === netLog.length ? `${netLog.length} request` : `${items.length} dari ${netLog.length} request`;
        box.replaceChildren();
        if (!items.length) { box.append(empty(netRec ? 'Belum ada request yang cocok. Request baru akan muncul otomatis.' : 'Perekaman sedang dimatikan.')); return; }
        items.slice(-300).reverse().forEach((e) => {
          const p = urlParts(e.url);
          box.append(h('button', { type: 'button', class: 'item', onclick: () => openNetDetail(e) },
            h('span', { class: 'mth ' + e.method, text: e.method }),
            h('div', { class: 'main' },
              h('div', { class: 't1 mono', text: e.url.startsWith('data:') || !p.host ? shortUrl(e.url) : p.path }),
              h('div', { class: 't2', text: [p.host, e.size != null ? fmtBytes(e.size) : null, e.dur != null ? fmtMs(e.dur) : null, timeStr(e.ts)].filter(Boolean).join('  |  ') })),
            pill(e.pending ? 'berjalan' : e.error ? 'gagal' : e.status || '-', statusCls(e))));
        });
      };
      netSubs.add(draw);
      q.oninput = debounce(draw, 120);
      page.append(
        q,
        chipRow([['all', 'Semua'], ['api', 'Fetch dan XHR'], ['ws', 'WebSocket'], ['media', 'Media'], ['code', 'JS, CSS, HTML'], ['err', 'Error'], ['other', 'Lainnya']], 'all', (v) => { filter = v; draw(); }, 'chips'),
        switchRow('Rekam request', netRec, (v) => { netRec = v; draw(); }, 'Matikan jika tidak ingin request baru dicatat'),
        h('div', { class: 'row between' }, cnt, h('div', { class: 'row' },
          btnI('trash', 'Hapus', () => { netLog.length = 0; updateNetBadge(); draw(); }, 'sm bad'),
          btnI('download', 'Ekspor JSON', () => downloadText(JSON.stringify(netLog.map((e) => Object.assign({}, e, { msgs: undefined })), null, 2), `request-${Date.now()}.json`, 'application/json'), 'sm'))),
        box);
      draw();
      return () => netSubs.delete(draw);
    }
  });

  // --- Alat: Kirim request ---
  let lastRes = { text: '', headers: {}, body: '', status: 'Belum ada request' };
  const reqHist = [];
  reg({
    id: 'req', cat: 'jaringan', name: 'Kirim Request', icon: 'send', type: 'page',
    desc: 'Kirim request GET, POST, PUT, atau DELETE secara manual dan lihat hasilnya',
    kw: 'request fetch api kirim post get header body tes',
    render(page) {
      const method = h('select', { style: { width: '7.5em', flex: 'none' } }, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => h('option', { value: m, text: m })));
      method.value = reqState.method;
      const url = input({ type: 'url', placeholder: 'https://api.contoh.com/data', value: reqState.url });
      const hd = area({ rows: 3, placeholder: '{"Authorization": "Bearer ..."}', value: reqState.headers });
      const bd = area({ rows: 4, placeholder: '{"kunci": "nilai"}', value: reqState.body });
      const stat = h('span', { class: 'muted', text: lastRes.status });
      const out = h('div', { class: 'col' });
      const hist = h('div', { class: 'chips' });
      let showHeaders = false;
      const drawHist = () => hist.replaceChildren(...reqHist.map((r) => h('button', { type: 'button', class: 'chip', text: `${r.method} ${urlParts(r.url).path.slice(0, 24)}`, onclick: () => { method.value = r.method; url.value = r.url; bd.value = r.body || ''; hd.value = r.headersText || ''; } })));
      const drawOut = () => {
        out.replaceChildren();
        if (!lastRes.text && !Object.keys(lastRes.headers).length) return;
        out.append(h('div', { class: 'row' }, chipRow([['body', 'Isi (body)'], ['head', 'Header']], showHeaders ? 'head' : 'body', (v) => { showHeaders = v === 'head'; drawOut(); }, 'seg'),
          btnI('copy', 'Salin', () => copyText(lastRes.text, 102400), 'sm'),
          btnI('download', 'Unduh', () => { const t = lastRes.text.trim(); const j = t.startsWith('{') || t.startsWith('['); downloadText(lastRes.text, `response-${Date.now()}.${j ? 'json' : 'txt'}`, j ? 'application/json' : 'text/plain'); }, 'sm ok')));
        out.append(showHeaders ? (Object.keys(lastRes.headers).length ? objTable(lastRes.headers) : h('div', { class: 'muted', text: '(header tidak terbaca)' })) : h('pre', { class: 'code', text: lastRes.body }));
      };
      async function send() {
        const u = url.value.trim();
        if (!u) { showToast('Isi alamat URL dulu'); return; }
        let headers = {};
        const rawH = hd.value.trim(), rawB = bd.value.trim(), m = method.value;
        if (rawH) { try { headers = JSON.parse(rawH); } catch (e) { showToast('Header harus berupa JSON yang valid'); return; } }
        const opts = { method: m, headers };
        if (rawB && m !== 'GET') { if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) headers['Content-Type'] = 'application/json'; opts.body = rawB; }
        stat.textContent = 'Mengirim...';
        out.replaceChildren();
        const t0 = performance.now();
        const e = netAdd({ kind: 'fetch', method: m, url: abs(u), reqHeaders: headers, reqBody: rawB || null, pending: true, note: 'dikirim dari alat Kirim Request' });
        reqHist.unshift({ method: m, url: u, body: rawB, headersText: rawH });
        if (reqHist.length > 12) reqHist.pop();
        drawHist();
        try {
          const res = await origFetch(u, opts);
          const text = await res.text();
          const dur = performance.now() - t0;
          Object.assign(e, { pending: false, status: res.status, statusText: res.statusText, dur, ctype: res.headers.get('content-type') || '', resHeaders: headersToObj(res.headers), size: byteLen(text), resBody: text.slice(0, BODY_MAX) });
          netChanged();
          lastRes = { text, headers: headersToObj(res.headers), body: prettify(text, e.ctype), status: `${res.status} ${res.statusText}  |  ${fmtBytes(byteLen(text))}  |  ${fmtMs(dur)}` };
        } catch (err) {
          Object.assign(e, { pending: false, error: err.message });
          netChanged();
          lastRes = { text: '', headers: {}, body: err.message + '\n\nKemungkinan diblokir CORS atau jaringan bermasalah.', status: 'Gagal' };
        }
        showHeaders = false;
        stat.textContent = lastRes.status;
        out.replaceChildren(h('pre', { class: 'code', text: lastRes.body }));
        drawOut();
      }
      page.append(h('div', { class: 'row nw' }, method, url), field('Header (format JSON, boleh kosong)', hd), field('Body (untuk POST, PUT, PATCH)', bd),
        btnI('send', 'Kirim request', send, 'pri full'), hist, h('div', { class: 'row between' }, h('b', { text: 'Hasil' }), stat), out);
      drawHist();
      if (lastRes.text || lastRes.body) { out.append(h('pre', { class: 'code', text: lastRes.body })); drawOut(); }
    }
  });

  // --- Alat: Web viewer ---
  const wvState = { hist: [], idx: -1, mode: 'frame', proxy: cfg.proxy || '' };
  reg({
    id: 'web', cat: 'jaringan', name: 'Web Viewer', icon: 'globe', type: 'page', fit: true,
    desc: 'Jelajahi situs web langsung di dalam DevTools, tanpa meninggalkan halaman ini',
    kw: 'web viewer browser iframe jelajah buka situs',
    render(page) {
      const url = input({ type: 'url', placeholder: 'Ketik alamat web, misalnya wikipedia.org', enterkeyhint: 'go' });
      const frameBox = h('div', { class: 'wv' });
      let frame = null;
      const hint = h('div', { class: 'muted' });
      const proxyIn = input({ placeholder: 'Contoh: https://corsproxy.io/?url=', value: wvState.proxy });
      const proxyField = field('Awalan proxy CORS (opsional, hanya untuk mode fetch)', proxyIn);
      proxyIn.onchange = () => { wvState.proxy = proxyIn.value.trim(); cfg.proxy = wvState.proxy; saveCfg(); };
      const normalize = (s) => {
        s = s.trim();
        if (!s) return '';
        if (/^(https?:|data:|blob:|about:)/i.test(s)) return s;
        if (/\s/.test(s) || !/[.:]/.test(s)) return '';
        return 'https://' + s;
      };
      function newFrame() {
        if (frame) frame.remove();
        frameBox.replaceChildren();
        frame = h('iframe', { referrerpolicy: 'no-referrer', allow: 'fullscreen' });
        frame.setAttribute('sandbox', wvState.mode === 'frame' ? 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads' : 'allow-scripts allow-forms allow-popups');
        frameBox.append(frame);
      }
      const injectNav = function () {
        document.addEventListener('click', function (e) {
          var a = e.target.closest && e.target.closest('a[href]');
          if (!a) return;
          var hr = a.getAttribute('href');
          if (!hr || hr.charAt(0) === '#' || /^javascript:/i.test(hr)) return;
          e.preventDefault();
          parent.postMessage({ edgeNav: a.href }, '*');
        }, true);
        document.addEventListener('submit', function (e) {
          var f = e.target;
          if (f.method && f.method.toLowerCase() === 'post') return;
          e.preventDefault();
          var u = new URL(f.action || location.href);
          new FormData(f).forEach(function (v, k) { if (typeof v === 'string') u.searchParams.set(k, v); });
          parent.postMessage({ edgeNav: u.href }, '*');
        }, true);
      };
      const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      async function load(u) {
        url.value = u;
        newFrame();
        if (wvState.mode === 'frame') {
          hint.textContent = 'Jika halaman kosong atau ditolak, situs itu melarang tampil di dalam frame. Coba mode "Render lewat fetch" atau tombol Buka di tab baru.';
          frame.src = u;
          return;
        }
        hint.textContent = 'Memuat lewat fetch...';
        try {
          const target = wvState.proxy ? wvState.proxy + encodeURIComponent(u) : u;
          const res = await origFetch(target);
          const text = await res.text();
          const ct = res.headers.get('content-type') || '';
          const base = res.url && !wvState.proxy ? res.url : u;
          let html;
          if (/html/i.test(ct) || /^\s*(<!doctype|<html|<head|<body)/i.test(text)) {
            const inj = `<base href="${esc(base)}"><script>(${injectNav.toString()})()<\/script>`;
            html = /<head[^>]*>/i.test(text) ? text.replace(/<head[^>]*>/i, (m) => m + inj) : inj + text;
          } else html = '<pre style="white-space:pre-wrap;word-break:break-word;font:14px monospace;padding:12px">' + esc(text.slice(0, 500000)) + '</pre>';
          frame.srcdoc = html;
          hint.textContent = 'Mode fetch aktif. Tautan dan form GET tetap bisa dipakai.';
        } catch (e) {
          frameBox.replaceChildren(h('div', { style: { padding: '1em', color: '#222', background: '#fff', height: '100%', overflow: 'auto' } },
            h('b', { text: 'Halaman tidak bisa dimuat lewat fetch.' }), h('p', { text: e.message + '. Situs ini kemungkinan memblokir akses lewat JavaScript (CORS). Coba mode "Frame langsung", isi awalan proxy CORS, atau buka di tab baru.' })));
          frame = null;
          hint.textContent = '';
        }
      }
      function go(raw, push = true) {
        const u = normalize(raw);
        if (!u) { showToast('Masukkan alamat web yang valid, misalnya wikipedia.org'); return; }
        if (push) { wvState.hist = wvState.hist.slice(0, wvState.idx + 1); wvState.hist.push(u); wvState.idx = wvState.hist.length - 1; }
        load(u);
      }
      const msgHandler = (e) => { if (frame && e.source === frame.contentWindow && e.data && typeof e.data.edgeNav === 'string') go(e.data.edgeNav); };
      ownFns.add(msgHandler);
      window.addEventListener('message', msgHandler);
      url.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(url.value); });
      const cur0 = () => wvState.hist[wvState.idx];
      const modeSeg = seg([['frame', 'Frame langsung'], ['fetch', 'Render lewat fetch']], wvState.mode, (v) => { wvState.mode = v; proxyField.hidden = v !== 'fetch'; if (cur0()) load(cur0()); });
      proxyField.hidden = wvState.mode !== 'fetch';
      page.append(
        h('div', { class: 'row nw' },
          h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Mundur', onclick: () => { if (wvState.idx > 0) { wvState.idx--; load(wvState.hist[wvState.idx]); } } }, ic('back')),
          h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Maju', onclick: () => { if (wvState.idx < wvState.hist.length - 1) { wvState.idx++; load(wvState.hist[wvState.idx]); } } }, ic('chev')),
          h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Muat ulang', onclick: () => cur0() && load(cur0()) }, ic('refresh')),
          url, btn('Buka', () => go(url.value), 'pri')),
        modeSeg, proxyField,
        h('div', { class: 'row' },
          btnI('link', 'Tab baru', () => cur0() ? openUrl(cur0()) : showToast('Belum ada halaman'), 'sm'),
          btnI('code', 'Lihat sumber', async () => {
            const u = cur0();
            if (!u) { showToast('Belum ada halaman'); return; }
            const holder = h('div', { class: 'col' });
            openSheet({ title: 'Sumber ' + u, sections: [{ name: 'Sumber', build: (c) => c.append(holder) }] });
            loadIntoSection(holder, wvState.proxy && wvState.mode === 'fetch' ? wvState.proxy + encodeURIComponent(u) : u);
          }, 'sm'),
          btnI('copy', 'Salin alamat', () => cur0() && copyText(cur0()), 'sm')),
        frameBox, hint);
      if (cur0()) load(cur0());
      else hint.textContent = 'Ketik alamat web di atas lalu tekan Buka.';
      return () => { window.removeEventListener('message', msgHandler); if (frame) frame.remove(); };
    }
  });

  // --- Saklar: mode offline simulasi ---
  reg({
    id: 'offline', cat: 'jaringan', name: 'Mode Offline Simulasi', icon: 'wifioff', type: 'toggle',
    desc: 'Semua fetch dan XHR dari halaman akan gagal, untuk menguji tampilan saat tidak ada koneksi',
    kw: 'offline putus koneksi simulasi uji jaringan',
    apply(on) { netOffline = on; }
  });



  const CAT_LABEL = { script: 'JS', style: 'CSS', image: 'Gambar', media: 'Media', frame: 'Frame', link: 'Tautan', font: 'Font', inline: 'Inline', other: 'Lainnya' };
  function openInViewer(u) {
    wvState.hist = wvState.hist.slice(0, wvState.idx + 1);
    wvState.hist.push(u);
    wvState.idx = wvState.hist.length - 1;
    closeSheet();
    openTool('web');
  }
  function sourceActions(url, el) {
    const a = [];
    if (url && !/^(mailto|tel):/.test(url)) {
      a.push({ label: 'Salin URL', fn: () => copyText(url) }, { label: 'Buka', fn: () => openUrl(url) }, { label: 'Unduh', fn: () => downloadUrl(url) });
      if (/^https?:/i.test(url)) a.push({ label: 'Buka di Web Viewer', fn: () => openInViewer(url) });
    }
    if (el) a.push({ label: 'Tunjukkan di halaman', cls: 'ok', fn: () => { closeSheet(); flashEl(el); } });
    return a;
  }

  // --- Alat: Penampil media ---
  let mediaItems = [];
  function openMediaDetail(it) {
    const size = urlSize(it.url);
    openSheet({
      title: it.label || shortUrl(it.url),
      sub: `${it.type}  |  ${[...it.vias].join(', ')}`,
      actions: sourceActions(it.url, it.els && it.els[0]),
      sections: [{ name: 'Detail', build: (c) => {
        const meta = h('div', { class: 'muted', text: 'Memeriksa...' });
        c.append(h('div', { class: 'mprev big' }, previewNode(it, true, (t) => { meta.textContent = t; })), meta,
          kvTable([['URL', shortUrl(it.url)], ['Jenis', it.type], ['Ukuran', size != null ? fmtBytes(size) : null], ['Ditemukan lewat', [...it.vias].join(', ')], ['Dipakai oleh', it.els && it.els.length ? it.els.length + ' elemen' : null]]));
      } }]
    });
  }
  reg({
    id: 'media', cat: 'sumber', name: 'Penampil Media', icon: 'image', type: 'page', fit: true,
    desc: 'Temukan semua gambar, video, dan audio di halaman, lihat pratinjau dan unduh',
    kw: 'media gambar image video audio foto unduh download pratinjau',
    render(page) {
      let filter = 'all', limit = 60;
      const q = input({ type: 'search', placeholder: 'Filter URL...' });
      const grid = h('div', { class: 'mgrid' });
      const box = h('div', { class: 'scroll' }, grid);
      const cnt = h('div', { class: 'muted' });
      function draw() {
        releaseMedia(grid);
        grid.replaceChildren();
        const f = q.value.trim().toLowerCase();
        const items = mediaItems.filter((it) => (filter === 'all' || it.type === filter) && (!f || it.url.toLowerCase().includes(f)));
        cnt.textContent = items.length === mediaItems.length ? `${items.length} file media` : `${items.length} dari ${mediaItems.length} file media`;
        if (!items.length) { box.replaceChildren(empty('Tidak ada media yang cocok. Tekan Pindai ulang jika halaman baru berubah.')); return; }
        box.replaceChildren(grid);
        items.slice(0, limit).forEach((it) => {
          const meta = h('span', { text: '...' });
          const sz = urlSize(it.url);
          const prev = h('div', { class: 'mprev' }, previewNode(it, false, (t) => { meta.textContent = [t, sz != null ? fmtBytes(sz) : null].filter(Boolean).join('  |  '); }));
          grid.append(h('div', { class: 'mcard' }, prev,
            h('button', { type: 'button', class: 'minfo', style: { background: 'none', border: 0, textAlign: 'left', borderTop: '1px solid var(--line)' }, onclick: () => openMediaDetail(it) },
              h('b', { text: it.fname || it.label || fileNameFrom(it.url) }), meta)));
        });
        if (items.length > limit) box.append(h('div', { class: 'row', style: { justifyContent: 'center', padding: '.8em 0' } }, btn(`Tampilkan lebih banyak (${items.length - limit} lagi)`, () => { limit += 60; draw(); })));
      }
      function scan() { releaseMedia(grid); grid.replaceChildren(); mediaItems = collectMedia(); limit = 60; draw(); }
      q.oninput = debounce(draw, 150);
      page.append(h('div', { class: 'row nw' }, q, btnI('refresh', 'Pindai', scan, 'pri')),
        chipRow([['all', 'Semua'], ['image', 'Gambar'], ['video', 'Video'], ['audio', 'Audio']], 'all', (v) => { filter = v; limit = 60; draw(); }, 'chips'), cnt, box);
      scan();
      return () => { releaseMedia(grid); };
    }
  });

  // --- Alat: Daftar sumber ---
  let srcItems = [];
  function openSrcDetail(it) {
    const secs = [{ name: 'Info', build: (c) => c.append(kvTable([['Kategori', CAT_LABEL[it.cat] || it.cat], ['Tag', '<' + it.tag + '>'], ['Atribut', it.attr], ['URL', it.url ? shortUrl(it.url) : null], ['Keterangan', it.label]])) }];
    if (it.text != null) secs.push({ name: 'Isi', build: (c) => c.append(codeBlock(it.text)) });
    else if (it.url && /^https?:|^data:|^blob:/i.test(it.url)) secs.push({ name: 'Isi', build: (c) => loadIntoSection(c, it.url) });
    openSheet({ title: it.label || shortUrl(it.url), sub: CAT_LABEL[it.cat], actions: it.text != null ? [{ label: 'Salin isi', fn: () => copyText(it.text) }, { label: 'Unduh', fn: () => downloadText(it.text, it.tag === 'style' ? 'gaya.css' : 'skrip.js') }].concat(sourceActions(null, it.el)) : sourceActions(it.url, it.el), sections: secs });
  }
  reg({
    id: 'src', cat: 'sumber', name: 'Daftar Sumber', icon: 'code', type: 'page', fit: true,
    desc: 'Lihat semua skrip, CSS, gambar, font, dan tautan yang dipakai halaman beserta isinya',
    kw: 'src sumber script js css font resource file link href',
    render(page) {
      let filter = 'all', limit = 150;
      const q = input({ type: 'search', placeholder: 'Filter alamat, tag, atau nama...' });
      const box = h('div', { class: 'scroll list' });
      function draw() {
        const f = q.value.trim().toLowerCase();
        const items = srcItems.filter((it) => (filter === 'all' || it.cat === filter) && (!f || ((it.url || '') + ' ' + it.tag + ' ' + (it.label || '')).toLowerCase().includes(f)));
        box.replaceChildren(countLabel(items.length, srcItems.length, 'sumber'));
        if (!items.length) box.append(empty('Tidak ada sumber yang cocok.'));
        items.slice(0, limit).forEach((it) => box.append(h('button', { type: 'button', class: 'item wrap', onclick: () => openSrcDetail(it) },
          pill(CAT_LABEL[it.cat] || it.cat, 'ac'),
          h('div', { class: 'main' }, h('div', { class: 't1 mono', text: it.label || shortUrl(it.url) }), h('div', { class: 't2', text: `<${it.tag}> ${it.attr}` })))));
        if (items.length > limit) box.append(btn(`Tampilkan lebih banyak (${items.length - limit} lagi)`, () => { limit += 150; draw(); }));
      }
      function scan() { srcItems = collectSources(); limit = 150; draw(); }
      q.oninput = debounce(draw, 150);
      page.append(h('div', { class: 'row nw' }, q, btnI('refresh', 'Pindai', scan, 'pri')),
        chipRow([['all', 'Semua'], ...Object.entries(CAT_LABEL)], 'all', (v) => { filter = v; limit = 150; draw(); }, 'chips'), box);
      scan();
    }
  });

  // --- Alat: Daftar tautan ---
  reg({
    id: 'links', cat: 'sumber', name: 'Daftar Tautan', icon: 'link', type: 'page', fit: true,
    desc: 'Lihat semua tautan di halaman, bedakan tautan dalam situs dan ke situs lain',
    kw: 'link tautan href anchor a url',
    render(page) {
      let filter = 'all', limit = 150;
      const q = input({ type: 'search', placeholder: 'Filter teks atau alamat tautan...' });
      const box = h('div', { class: 'scroll list' });
      let all = [];
      function scan() {
        const seen = new Set();
        all = Array.from(document.links).filter((a) => !inHost(a) && a.href && !seen.has(a.href + '|' + a.textContent.trim()) && seen.add(a.href + '|' + a.textContent.trim()))
          .map((a) => { let ext = false; try { ext = new URL(a.href).origin !== location.origin; } catch (e) {} return { el: a, href: a.href, text: a.textContent.trim().replace(/\s+/g, ' ') || a.getAttribute('aria-label') || a.title || '(ikon atau gambar)', ext }; });
        draw();
      }
      function draw() {
        const f = q.value.trim().toLowerCase();
        const items = all.filter((l) => (filter === 'all' || (filter === 'ext') === l.ext) && (!f || (l.text + ' ' + l.href).toLowerCase().includes(f)));
        box.replaceChildren(countLabel(items.length, all.length, 'tautan'));
        if (!items.length) box.append(empty('Tidak ada tautan yang cocok.'));
        items.slice(0, limit).forEach((l) => box.append(h('button', { type: 'button', class: 'item wrap', onclick: () => openSheet({ title: l.text, sub: l.href, actions: sourceActions(l.href, l.el), sections: [{ name: 'Detail', build: (c) => c.append(kvTable([['Teks', l.text], ['Alamat', l.href], ['Jenis', l.ext ? 'ke situs lain' : 'dalam situs ini'], ['Target', l.el.target || null], ['rel', l.el.rel || null]])) }] }) },
          h('div', { class: 'main' }, h('div', { class: 't1', text: l.text }), h('div', { class: 't2 mono', text: l.href })), pill(l.ext ? 'luar' : 'dalam', l.ext ? 'warn' : 'ok'))));
        if (items.length > limit) box.append(btn(`Tampilkan lebih banyak (${items.length - limit} lagi)`, () => { limit += 150; draw(); }));
      }
      q.oninput = debounce(draw, 150);
      page.append(h('div', { class: 'row nw' }, q, btnI('refresh', 'Pindai', scan, 'pri')), chipRow([['all', 'Semua'], ['int', 'Dalam situs'], ['ext', 'Situs lain']], 'all', (v) => { filter = v; limit = 150; draw(); }, 'chips'), box);
      scan();
    }
  });


  // ============================================================
  //  ALAT: PENYIMPANAN
  // ============================================================
  const cookieList = () => (document.cookie ? document.cookie.split(';').map((c) => { const i = c.indexOf('='); return i < 0 ? [c.trim(), ''] : [c.slice(0, i).trim(), c.slice(i + 1).trim()]; }) : []);
  const STORES = {
    local: { name: 'localStorage', list: () => Object.keys(localStorage).filter((k) => !k.startsWith(OWN_PREFIX)).map((k) => [k, localStorage.getItem(k)]), set: (k, v) => localStorage.setItem(k, v), del: (k) => localStorage.removeItem(k), clear: () => Object.keys(localStorage).filter((k) => !k.startsWith(OWN_PREFIX)).forEach((k) => localStorage.removeItem(k)) },
    session: { name: 'sessionStorage', list: () => Object.keys(sessionStorage).map((k) => [k, sessionStorage.getItem(k)]), set: (k, v) => sessionStorage.setItem(k, v), del: (k) => sessionStorage.removeItem(k), clear: () => sessionStorage.clear() },
    cookie: { name: 'Cookie', list: cookieList, set: (k, v) => { document.cookie = `${k}=${v}; path=/`; }, del: (k) => { document.cookie = `${k}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`; }, clear: () => cookieList().forEach(([k]) => { document.cookie = `${k}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`; }) }
  };
  function storageEditor(type, origKey, done) {
    const S = STORES[type];
    const isNew = origKey == null;
    const keyIn = input({ placeholder: 'nama key', value: isNew ? '' : origKey });
    let cur = '';
    try { const f = S.list().find(([k]) => k === origKey); cur = f ? f[1] : ''; } catch (e) {}
    const valTa = area({ rows: 14, value: cur == null ? '' : cur, placeholder: 'isi nilai', style: { minHeight: '16em' } });
    const info = h('div', { class: 'muted' });
    const upd = () => { let js = false; try { JSON.parse(valTa.value); js = valTa.value.trim() !== ''; } catch (e) {} info.textContent = `${fmtBytes(byteLen(valTa.value))}  |  ${js ? 'JSON valid' : 'bukan JSON'}`; };
    valTa.addEventListener('input', upd);
    const save = () => {
      const k = keyIn.value.trim();
      if (!k) { showToast('Nama key tidak boleh kosong'); return; }
      try { if (!isNew && k !== origKey) S.del(origKey); S.set(k, valTa.value); showToast('Disimpan'); closeSheet(); done(); }
      catch (e) { showToast('Gagal menyimpan: ' + e.message); }
    };
    openSheet({
      title: (isNew ? 'Tambah data ' : 'Ubah data ') + S.name, sub: isNew ? '' : origKey,
      actions: [
        { label: 'Simpan', cls: 'ok', fn: save },
        { label: 'Rapikan JSON', fn: () => { try { valTa.value = JSON.stringify(JSON.parse(valTa.value), null, 2); upd(); } catch (e) { showToast('Isi bukan JSON yang valid'); } } },
        { label: 'Padatkan JSON', fn: () => { try { valTa.value = JSON.stringify(JSON.parse(valTa.value)); upd(); } catch (e) { showToast('Isi bukan JSON yang valid'); } } },
        { label: 'Salin nilai', fn: () => copyText(valTa.value) },
        isNew ? null : { label: 'Hapus', cls: 'bad', fn: () => { S.del(origKey); showToast('Dihapus'); closeSheet(); done(); } }
      ].filter(Boolean),
      sections: [{ name: 'Editor', build: (c) => { c.append(field('Key (nama)', keyIn), field('Value (isi), edit langsung di kotak ini', valTa), info); upd(); } }]
    });
  }
  function storageBulkEditor(type, done) {
    const S = STORES[type];
    const obj = {};
    S.list().forEach(([k, v]) => { obj[k] = v; });
    const ta = area({ rows: 18, value: JSON.stringify(obj, null, 2), style: { minHeight: '20em' } });
    const apply = () => {
      let next;
      try { next = JSON.parse(ta.value); if (!next || typeof next !== 'object' || Array.isArray(next)) throw new Error('harus berupa objek JSON'); }
      catch (e) { showToast('JSON tidak valid: ' + e.message); return; }
      const removed = Object.keys(obj).filter((k) => !(k in next));
      const doit = () => { try { removed.forEach((k) => S.del(k)); Object.entries(next).forEach(([k, v]) => S.set(k, typeof v === 'string' ? v : JSON.stringify(v))); showToast('Semua perubahan diterapkan'); closeSheet(); done(); } catch (e) { showToast('Gagal: ' + e.message); } };
      if (removed.length) confirmBox({ title: 'Hapus key yang hilang?', text: `${removed.length} key tidak ada lagi di JSON dan akan dihapus: ${removed.slice(0, 5).join(', ')}${removed.length > 5 ? ', ...' : ''}`, yes: 'Terapkan', danger: true, onYes: doit });
      else doit();
    };
    openSheet({
      title: 'Edit semua ' + S.name, sub: 'Format JSON: key sebagai nama, value sebagai isi',
      actions: [{ label: 'Terapkan semua', cls: 'ok', fn: apply }, { label: 'Salin', fn: () => copyText(ta.value) }],
      sections: [{ name: 'JSON', build: (c) => c.append(note('Key yang dihapus dari JSON akan ikut dihapus dari penyimpanan. Value yang bukan teks akan disimpan sebagai JSON.'), ta) }]
    });
  }
  reg({
    id: 'storage', cat: 'simpan', name: 'Storage dan Cookie', icon: 'database', type: 'page', fit: true,
    desc: 'Lihat dan ubah localStorage, sessionStorage, dan cookie dengan editor kotak teks',
    kw: 'storage localstorage sessionstorage cookie edit data simpan textarea',
    render(page) {
      let type = 'local';
      const q = input({ type: 'search', placeholder: 'Cari key...' });
      const box = h('div', { class: 'scroll list' });
      function draw() {
        const S = STORES[type];
        let rows = [];
        try { rows = S.list(); } catch (e) { box.replaceChildren(note('Penyimpanan tidak bisa diakses: ' + e.message, true)); return; }
        const f = q.value.trim().toLowerCase();
        const items = rows.filter(([k, v]) => !f || k.toLowerCase().includes(f) || String(v).toLowerCase().includes(f));
        box.replaceChildren(countLabel(items.length, rows.length, 'data'));
        if (type === 'cookie') box.append(note('Cookie yang diberi tanda HttpOnly tidak bisa dibaca oleh JavaScript, jadi tidak muncul di sini.'));
        if (!items.length) box.append(empty('Belum ada data.'));
        items.forEach(([k, v]) => box.append(h('button', { type: 'button', class: 'item', onclick: () => storageEditor(type, k, draw) },
          h('div', { class: 'main' }, h('div', { class: 't1 mono', text: k }), h('div', { class: 't2 mono', text: String(v).replace(/\s+/g, ' ').slice(0, 100) || '(kosong)' })), pill(fmtBytes(byteLen(String(v))), ''))));
      }
      q.oninput = debounce(draw, 120);
      page.append(
        seg([['local', 'localStorage'], ['session', 'sessionStorage'], ['cookie', 'Cookie']], type, (v) => { type = v; draw(); }), q,
        h('div', { class: 'row' },
          btnI('plus', 'Tambah', () => storageEditor(type, null, draw), 'pri sm'),
          btnI('edit', 'Edit semua (JSON)', () => storageBulkEditor(type, draw), 'sm'),
          btnI('copy', 'Salin semua', () => { const o = {}; STORES[type].list().forEach(([k, v]) => { o[k] = v; }); copyText(JSON.stringify(o, null, 2)); }, 'sm'),
          btnI('trash', 'Hapus semua', () => confirmBox({ title: 'Hapus semua ' + STORES[type].name + '?', text: 'Seluruh data di jenis penyimpanan ini akan dihapus dan tidak bisa dikembalikan.', yes: 'Hapus semua', danger: true, onYes: () => { STORES[type].clear(); draw(); showToast('Dihapus'); } }), 'sm bad')),
        box);
      draw();
    }
  });

  // --- IndexedDB ---
  const idbReq = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const openDb = (name) => new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('akses diblokir')); });
  const keyStr = (k) => { try { return JSON.stringify(k); } catch (e) { return String(k); } };
  reg({
    id: 'idb', cat: 'simpan', name: 'IndexedDB', icon: 'layers', type: 'page', fit: true,
    desc: 'Jelajahi database IndexedDB, lihat isi data, ubah, atau hapus',
    kw: 'indexeddb idb database store objectstore data game save',
    render(page) {
      const crumb = h('div', { class: 'row' });
      const box = h('div', { class: 'scroll list' });
      let lastDb = null;
      const closeLast = () => { if (lastDb) { try { lastDb.close(); } catch (e) {} lastDb = null; } };
      async function viewDbs() {
        closeLast();
        crumb.replaceChildren(h('b', { text: 'Daftar database' }));
        box.replaceChildren(h('div', { class: 'muted', text: 'Memuat...' }));
        if (!indexedDB.databases) { box.replaceChildren(note('Browser ini tidak mendukung daftar database IndexedDB.', true)); return; }
        const dbs = (await indexedDB.databases()).filter((d) => d.name && !d.name.startsWith(OWN_PREFIX));
        box.replaceChildren(countLabel(dbs.length, dbs.length, 'database'));
        if (!dbs.length) box.append(empty('Situs ini belum punya database IndexedDB.'));
        dbs.forEach((d) => box.append(h('button', { type: 'button', class: 'item', onclick: () => viewStores(d.name) },
          h('div', { class: 'main' }, h('div', { class: 't1 mono', text: d.name }), h('div', { class: 't2', text: 'versi ' + d.version })), ic('chev'))));
      }
      async function viewStores(name) {
        closeLast();
        crumb.replaceChildren(btn('Kembali', viewDbs, 'sm'), h('b', { class: 'mono', text: name }));
        box.replaceChildren(h('div', { class: 'muted', text: 'Membuka database...' }));
        try {
          lastDb = await openDb(name);
          const names = Array.from(lastDb.objectStoreNames);
          const counts = await Promise.all(names.map((n) => idbReq(lastDb.transaction(n).objectStore(n).count()).catch(() => '?')));
          box.replaceChildren(countLabel(names.length, names.length, 'object store'));
          names.forEach((n, i) => box.append(h('button', { type: 'button', class: 'item', onclick: () => viewRecords(name, n) },
            h('div', { class: 'main' }, h('div', { class: 't1 mono', text: n }), h('div', { class: 't2', text: counts[i] + ' data' })), ic('chev'))));
          box.append(btnI('trash', 'Hapus database ini', () => confirmBox({ title: 'Hapus database ' + name + '?', text: 'Seluruh isinya akan hilang permanen.', yes: 'Hapus', danger: true, onYes: () => { closeLast(); indexedDB.deleteDatabase(name); showToast('Database dihapus'); setTimeout(viewDbs, 300); } }), 'sm bad'));
        } catch (e) { box.replaceChildren(note('Gagal membuka database: ' + (e && e.message), true)); }
      }
      async function viewRecords(dbName, store) {
        crumb.replaceChildren(btn('Kembali', () => viewStores(dbName), 'sm'), h('b', { class: 'mono', text: dbName + ' / ' + store }));
        box.replaceChildren(h('div', { class: 'muted', text: 'Membaca data...' }));
        try {
          if (!lastDb) lastDb = await openDb(dbName);
          const st = lastDb.transaction(store).objectStore(store);
          const total = await idbReq(st.count());
          const recs = [];
          await new Promise((res, rej) => { const c = st.openCursor(); c.onsuccess = () => { const cu = c.result; if (cu && recs.length < 100) { recs.push({ key: cu.key, value: cu.value }); cu.continue(); } else res(); }; c.onerror = () => rej(c.error); });
          box.replaceChildren(note(`Menampilkan ${recs.length} dari ${total} data. Kunci (keyPath): ${st.keyPath == null ? 'tidak ada (kunci terpisah)' : JSON.stringify(st.keyPath)}`));
          if (!recs.length) box.append(empty('Store ini kosong.'));
          recs.forEach((r) => box.append(h('button', { type: 'button', class: 'item', onclick: () => editRecord(dbName, store, r, st.keyPath) },
            h('div', { class: 'main' }, h('div', { class: 't1 mono', text: keyStr(r.key) }), h('div', { class: 't2 mono', text: formatVal(r.value).replace(/\s+/g, ' ').slice(0, 100) })))));
          box.append(btnI('trash', 'Kosongkan store ini', () => confirmBox({ title: 'Kosongkan store ' + store + '?', text: 'Semua data di store ini akan dihapus.', yes: 'Kosongkan', danger: true, onYes: async () => { try { const tx = lastDb.transaction(store, 'readwrite'); await idbReq(tx.objectStore(store).clear()); showToast('Store dikosongkan'); viewRecords(dbName, store); } catch (e) { showToast('Gagal: ' + e.message); } } }), 'sm bad'));
        } catch (e) { box.replaceChildren(note('Gagal membaca data: ' + (e && e.message), true)); }
      }
      function editRecord(dbName, store, r, keyPath) {
        const ta = area({ rows: 14, value: (() => { try { return JSON.stringify(r.value, null, 2); } catch (e) { return formatVal(r.value); } })(), style: { minHeight: '16em' } });
        openSheet({
          title: 'Ubah data', sub: keyStr(r.key),
          actions: [
            { label: 'Simpan', cls: 'ok', fn: async () => { try { const v = JSON.parse(ta.value); const tx = lastDb.transaction(store, 'readwrite'); const os = tx.objectStore(store); await idbReq(keyPath == null ? os.put(v, r.key) : os.put(v)); showToast('Disimpan'); closeSheet(); viewRecords(dbName, store); } catch (e) { showToast('Gagal: ' + e.message); } } },
            { label: 'Salin', fn: () => copyText(ta.value) },
            { label: 'Hapus', cls: 'bad', fn: async () => { try { await idbReq(lastDb.transaction(store, 'readwrite').objectStore(store).delete(r.key)); showToast('Dihapus'); closeSheet(); viewRecords(dbName, store); } catch (e) { showToast('Gagal: ' + e.message); } } }
          ],
          sections: [{ name: 'Nilai', build: (c) => c.append(note('Nilai disimpan sebagai JSON. Tipe khusus seperti Blob, Date, atau Map tidak bisa dipertahankan jika disimpan dari sini.', true), field('Isi data (JSON), edit langsung', ta)) }]
        });
      }
      page.append(crumb, box);
      viewDbs();
      return closeLast;
    }
  });

  // --- Cache Storage dan Service Worker ---
  reg({
    id: 'cache', cat: 'simpan', name: 'Cache dan Service Worker', icon: 'box', type: 'page', fit: true,
    desc: 'Lihat isi Cache Storage dan service worker yang terpasang, lalu hapus bila perlu',
    kw: 'cache storage service worker sw pwa offline unregister',
    render(page) {
      const crumb = h('div', { class: 'row' });
      const box = h('div', { class: 'scroll list' });
      async function viewRoot() {
        crumb.replaceChildren(h('b', { text: 'Cache dan service worker' }));
        box.replaceChildren(h('div', { class: 'muted', text: 'Memuat...' }));
        box.replaceChildren();
        box.append(sub('Service worker'));
        try {
          const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
          if (!regs.length) box.append(h('div', { class: 'muted', text: 'Tidak ada service worker terpasang.' }));
          regs.forEach((r) => box.append(h('div', { class: 'card' }, h('div', { class: 'mono', style: { wordBreak: 'break-all' }, text: r.scope }),
            h('div', { class: 'muted', text: 'Status: ' + ((r.active && r.active.state) || (r.waiting && 'menunggu') || (r.installing && 'memasang') || '-') + (r.active ? '  |  ' + r.active.scriptURL : '') }),
            btn('Hapus pendaftaran', async () => { await r.unregister(); showToast('Service worker dihapus'); viewRoot(); }, 'sm bad'))));
        } catch (e) { box.append(note('Tidak bisa membaca service worker: ' + e.message, true)); }
        box.append(sub('Cache Storage'));
        try {
          if (!window.caches) { box.append(note('Cache Storage tidak tersedia di halaman ini (butuh HTTPS).', true)); return; }
          const keys = await caches.keys();
          if (!keys.length) box.append(h('div', { class: 'muted', text: 'Tidak ada cache.' }));
          for (const k of keys) {
            const c = await caches.open(k);
            const n = (await c.keys()).length;
            box.append(h('button', { type: 'button', class: 'item', onclick: () => viewCache(k) }, h('div', { class: 'main' }, h('div', { class: 't1 mono', text: k }), h('div', { class: 't2', text: n + ' item' })), ic('chev')));
          }
        } catch (e) { box.append(note('Gagal membaca cache: ' + e.message, true)); }
      }
      async function viewCache(name) {
        crumb.replaceChildren(btn('Kembali', viewRoot, 'sm'), h('b', { class: 'mono', text: name }));
        box.replaceChildren(h('div', { class: 'muted', text: 'Memuat...' }));
        const c = await caches.open(name);
        const reqs = await c.keys();
        box.replaceChildren(countLabel(reqs.length, reqs.length, 'item'));
        reqs.slice(0, 300).forEach((rq) => box.append(h('button', { type: 'button', class: 'item wrap', onclick: () => viewEntry(c, rq, name) },
          h('div', { class: 'main' }, h('div', { class: 't1 mono', text: rq.url }), h('div', { class: 't2', text: rq.method })))));
        box.append(btnI('trash', 'Hapus cache ini', () => confirmBox({ title: 'Hapus cache ' + name + '?', text: 'Seluruh isinya akan dihapus.', yes: 'Hapus', danger: true, onYes: async () => { await caches.delete(name); showToast('Cache dihapus'); viewRoot(); } }), 'sm bad'));
      }
      async function viewEntry(c, rq, name) {
        const holder = h('div', { class: 'col' });
        openSheet({
          title: rq.url,
          actions: [{ label: 'Salin URL', fn: () => copyText(rq.url) }, { label: 'Hapus item', cls: 'bad', fn: async () => { await c.delete(rq); showToast('Item dihapus'); closeSheet(); viewCache(name); } }],
          sections: [{ name: 'Isi', build: async (box2) => {
            box2.append(holder);
            holder.append(h('div', { class: 'muted', text: 'Memuat...' }));
            try {
              const res = await c.match(rq);
              const ct = res.headers.get('content-type') || '';
              holder.replaceChildren(kvTable([['Status', res.status], ['Content-Type', ct]]));
              if (/^(image|video|audio)\//.test(ct)) { const u = mkBlobUrl(await res.blob()); holder.append(h('div', { class: 'mprev big' }, previewNode({ url: u, type: ct.split('/')[0] }, true))); }
              else holder.append(codeBlock(await res.text(), ct));
            } catch (e) { holder.replaceChildren(note('Gagal membaca isi: ' + e.message, true)); }
          } }]
        });
      }
      page.append(crumb, box);
      viewRoot();
    }
  });

  // --- Aksi: hapus semua data situs ---
  reg({
    id: 'hapus-data', cat: 'simpan', name: 'Hapus Semua Data Situs', icon: 'trash', type: 'action', danger: true,
    desc: 'Hapus localStorage, sessionStorage, cookie, cache, dan IndexedDB situs ini',
    confirm: 'Seluruh data situs ini (localStorage, sessionStorage, cookie, Cache Storage, dan IndexedDB) akan dihapus permanen. Lanjutkan?',
    kw: 'hapus bersihkan clear reset data situs cookie cache',
    async run() {
      try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}
      document.cookie.split(';').forEach((c) => { const n = c.split('=')[0].trim(); if (n) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`; });
      try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
      try { if (indexedDB.databases) for (const d of await indexedDB.databases()) if (d.name && !d.name.startsWith(OWN_PREFIX)) indexedDB.deleteDatabase(d.name); } catch (e) {}
      showToast('Data situs sudah dihapus');
    }
  });


  // ============================================================
  //  SAKLAR: TAMPILAN DAN PERILAKU
  // ============================================================
  const styleToggle = (id, cat, name, desc, icon, css, kw) => reg({ id, cat, name, desc, icon, kw, type: 'toggle', apply(on) { if (on) addPageStyle(id, css); else removePageStyle(id); } });

  reg({
    id: 'edit-teks', cat: 'tampilan', name: 'Edit Teks Halaman', icon: 'edit', type: 'toggle',
    desc: 'Ketuk teks mana pun di halaman lalu ketik untuk mengubahnya (hanya sementara)',
    kw: 'edit teks designmode ubah tulis halaman',
    apply(on) { document.designMode = on ? 'on' : 'off'; }
  });
  styleToggle('outline', 'tampilan', 'Garis Tata Letak', 'Beri garis merah di tepi semua elemen agar susunan halaman terlihat', 'layout',
    'body,body *{outline:1px solid rgba(255,70,70,.65)!important;outline-offset:-1px!important}', 'outline layout garis kotak elemen');
  styleToggle('freeze', 'tampilan', 'Bekukan Animasi', 'Hentikan semua animasi dan transisi CSS di halaman', 'pause',
    '*,*::before,*::after{animation-play-state:paused!important;transition:none!important;scroll-behavior:auto!important}', 'animasi freeze beku transisi');
  styleToggle('hide-media', 'tampilan', 'Sembunyikan Gambar dan Video', 'Sembunyikan semua gambar, video, dan kanvas supaya halaman lebih ringan dilihat', 'eyeoff',
    'img,picture,video,canvas{visibility:hidden!important}', 'sembunyikan gambar video image hemat');
  styleToggle('hl-links', 'tampilan', 'Sorot Semua Tautan', 'Beri garis putus-putus oranye pada semua tautan di halaman', 'link',
    'a[href]{outline:2px dashed #f59e0b!important;outline-offset:2px!important}', 'tautan link sorot highlight');
  styleToggle('scroll', 'tampilan', 'Paksa Halaman Bisa Digulir', 'Buka kunci scroll saat halaman atau popup mengunci layar', 'arrowdown',
    'html,body{overflow:auto!important;overscroll-behavior:auto!important}', 'scroll gulir kunci lock overflow popup');
  reg({
    id: 'dark', cat: 'tampilan', name: 'Paksa Mode Gelap', icon: 'moon', type: 'toggle',
    desc: 'Balik warna halaman menjadi gelap, gambar dan video tetap normal',
    kw: 'dark gelap mode malam invert',
    apply(on) {
      if (on) addPageStyle('dark', 'body{filter:invert(1) hue-rotate(180deg)!important;background:#fff} body img,body video,body canvas,body picture,body svg image{filter:invert(1) hue-rotate(180deg)!important}');
      else removePageStyle('dark');
    }
  });
  let cssOff = [];
  reg({
    id: 'no-css', cat: 'tampilan', name: 'Matikan CSS Halaman', icon: 'ban', type: 'toggle',
    desc: 'Nonaktifkan semua stylesheet halaman untuk melihat struktur HTML polos',
    kw: 'css style matikan polos stylesheet',
    apply(on) {
      if (on) { cssOff = Array.from(document.styleSheets).filter((s) => !s.disabled); cssOff.forEach((s) => { try { s.disabled = true; } catch (e) {} }); }
      else { cssOff.forEach((s) => { try { s.disabled = false; } catch (e) {} }); cssOff = []; }
    }
  });
  let hiddenFixed = [];
  reg({
    id: 'hide-fixed', cat: 'tampilan', name: 'Sembunyikan Elemen Melayang', icon: 'layers', type: 'toggle',
    desc: 'Sembunyikan elemen fixed dan sticky seperti banner, popup, dan bar yang menutupi layar',
    kw: 'fixed sticky banner iklan popup melayang sembunyikan overlay',
    apply(on) {
      if (on) {
        hiddenFixed = [];
        Array.from(document.body.querySelectorAll('*')).slice(0, 8000).forEach((el) => {
          let p = '';
          try { p = getComputedStyle(el).position; } catch (e) {}
          if (p === 'fixed' || p === 'sticky') { hiddenFixed.push([el, el.style.getPropertyValue('display'), el.style.getPropertyPriority('display')]); el.style.setProperty('display', 'none', 'important'); }
        });
        showToast(hiddenFixed.length + ' elemen melayang disembunyikan');
      } else {
        hiddenFixed.forEach(([el, v, pr]) => { if (v) el.style.setProperty('display', v, pr); else el.style.removeProperty('display'); });
        hiddenFixed = [];
      }
    }
  });
  let passChanged = [], passObs = null;
  const revealPasswords = () => document.querySelectorAll('input[type=password]').forEach((i) => { passChanged.push(i); i.type = 'text'; });
  reg({
    id: 'reveal-pass', cat: 'tampilan', name: 'Tampilkan Password', icon: 'eye', type: 'toggle',
    desc: 'Ubah kolom password menjadi teks biasa agar isinya terlihat',
    kw: 'password sandi tampilkan lihat reveal',
    apply(on) {
      if (passObs) { passObs.disconnect(); passObs = null; }
      if (on) { revealPasswords(); passObs = new MutationObserver(revealPasswords); passObs.observe(document.documentElement, { childList: true, subtree: true }); }
      else { passChanged.forEach((i) => { try { i.type = 'password'; } catch (e) {} }); passChanged = []; }
    }
  });
  const unlockEvents = ['contextmenu', 'copy', 'cut', 'paste', 'selectstart', 'dragstart'];
  const unlockH = (e) => { if (e.target !== host) e.stopImmediatePropagation(); };
  ownFns.add(unlockH);
  reg({
    id: 'unlock', cat: 'tampilan', name: 'Buka Kunci Klik Kanan dan Salin', icon: 'lock', type: 'toggle',
    desc: 'Izinkan memilih teks, menyalin, dan klik kanan di situs yang memblokirnya',
    kw: 'unlock klik kanan copy salin seleksi blokir context menu',
    apply(on) {
      if (on) {
        addPageStyle('unlock', '*{-webkit-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important}');
        unlockEvents.forEach((ev) => window.addEventListener(ev, unlockH, true));
        try { document.oncontextmenu = null; document.onselectstart = null; document.oncopy = null; if (document.body) { document.body.oncontextmenu = null; document.body.onselectstart = null; document.body.oncopy = null; } } catch (e) {}
      } else { removePageStyle('unlock'); unlockEvents.forEach((ev) => window.removeEventListener(ev, unlockH, true)); }
    }
  });
  let fpsRaf = 0;
  reg({
    id: 'fps', cat: 'tampilan', name: 'Meter FPS', icon: 'activity', type: 'toggle',
    desc: 'Tampilkan angka frame per detik di pojok layar untuk memeriksa kelancaran',
    kw: 'fps frame performa lancar game',
    apply(on) {
      const el = $('#fps');
      cancelAnimationFrame(fpsRaf);
      if (!on) { el.style.display = 'none'; return; }
      el.style.display = 'block';
      let last = performance.now(), frames = 0;
      const loop = (t) => { frames++; if (t - last >= 500) { el.textContent = Math.round((frames * 1000) / (t - last)) + ' FPS'; frames = 0; last = t; } fpsRaf = requestAnimationFrame(loop); };
      fpsRaf = requestAnimationFrame(loop);
    }
  });
  onCleanup(() => cancelAnimationFrame(fpsRaf));
  const tapHandler = (e) => {
    if (e.target === host) return;
    const d = h('div', { class: 'tapdot' });
    d.style.left = e.clientX + 'px';
    d.style.top = e.clientY + 'px';
    root.append(d);
    setTimeout(() => d.remove(), 650);
  };
  let tapOff = null;
  reg({
    id: 'taps', cat: 'tampilan', name: 'Tampilkan Titik Sentuhan', icon: 'mouse', type: 'toggle',
    desc: 'Tampilkan lingkaran di setiap titik layar yang disentuh, berguna untuk rekaman layar',
    kw: 'tap sentuh touch titik rekam layar',
    apply(on) { if (tapOff) { tapOff(); tapOff = null; } if (on) tapOff = hubOn('pointerdown', tapHandler); }
  });
  onCleanup(() => { if (tapOff) tapOff(); });
  let realOpen = null;
  reg({
    id: 'no-popup', cat: 'tampilan', name: 'Blokir Popup (window.open)', icon: 'shield', type: 'toggle',
    desc: 'Cegah halaman membuka tab atau jendela baru, setiap percobaan dicatat di konsol',
    kw: 'popup blokir window open tab iklan',
    apply(on) {
      if (on) { realOpen = window.open; window.open = function (u) { addLog('warn', ['Popup diblokir: ' + (u || '(kosong)')]); return null; }; }
      else if (realOpen) { window.open = realOpen; realOpen = null; }
    }
  });
  onCleanup(() => { if (realOpen) { window.open = realOpen; realOpen = null; } });

  // ============================================================
  //  ALAT BANTU: AKSI CEPAT DAN KONVERTER
  // ============================================================
  const quick = (id, name, desc, icon, run, kw) => reg({ id, cat: 'alat', name, desc, icon, kw, type: 'action', run });
  quick('q-reload', 'Muat Ulang Halaman', 'Muat ulang halaman ini', 'refresh', () => location.reload(), 'reload refresh muat ulang');
  quick('q-top', 'Gulir ke Paling Atas', 'Pindah ke bagian atas halaman', 'arrowup', () => { setOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }, 'scroll atas top');
  quick('q-bottom', 'Gulir ke Paling Bawah', 'Pindah ke bagian bawah halaman', 'arrowdown', () => { setOpen(false); window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }); }, 'scroll bawah bottom');
  quick('q-text', 'Salin Seluruh Teks Halaman', 'Salin semua teks yang terlihat di halaman', 'copy', () => copyText(document.body.innerText || ''), 'salin teks copy halaman');
  quick('q-url', 'Salin Alamat Halaman', 'Salin URL halaman ini', 'link', () => copyText(location.href), 'salin url alamat');
  quick('q-pause', 'Jeda Semua Media', 'Hentikan semua video dan audio yang sedang diputar', 'pause', () => { const m = document.querySelectorAll('video,audio'); m.forEach((x) => { try { x.pause(); } catch (e) {} }); showToast(m.length + ' media dijeda'); }, 'jeda pause video audio');
  quick('q-full', 'Layar Penuh', 'Masuk ke mode layar penuh', 'layout', () => { setOpen(false); (document.documentElement.requestFullscreen || (() => Promise.reject(new Error('tidak didukung')))).call(document.documentElement).catch((e) => showToast('Gagal: ' + e.message)); }, 'fullscreen layar penuh');
  quick('q-print', 'Cetak atau Simpan PDF', 'Buka dialog cetak browser', 'file', () => { setOpen(false); setTimeout(() => window.print(), 200); }, 'print cetak pdf');

  const b64e = (s) => { const b = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < b.length; i += 8192) bin += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(bin); };
  const b64d = (s) => { const bin = atob(s.trim().replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))); };
  reg({
    id: 'konversi', cat: 'alat', name: 'Konverter Teks', icon: 'hash', type: 'page',
    desc: 'Base64, URL encode, JSON, dan hash SHA-256 dalam satu tempat',
    kw: 'base64 encode decode url json hash sha256 konversi',
    render(page) {
      const inp = area({ rows: 6, placeholder: 'Tempel teks di sini' });
      const outp = area({ rows: 6, placeholder: 'Hasil muncul di sini', readonly: true });
      const run = (fn) => async () => { try { outp.value = await fn(inp.value); } catch (e) { outp.value = ''; showToast('Gagal: ' + e.message); } };
      const ops = [
        ['Base64 Encode', b64e], ['Base64 Decode', b64d],
        ['URL Encode', encodeURIComponent], ['URL Decode', decodeURIComponent],
        ['JSON Rapikan', (s) => JSON.stringify(JSON.parse(s), null, 2)], ['JSON Padatkan', (s) => JSON.stringify(JSON.parse(s))],
        ['SHA-256', async (s) => { if (!crypto.subtle) throw new Error('butuh koneksi HTTPS'); const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(d)).map((x) => x.toString(16).padStart(2, '0')).join(''); }],
        ['Huruf Besar', (s) => s.toUpperCase()], ['Huruf Kecil', (s) => s.toLowerCase()]
      ];
      page.append(field('Teks masukan', inp),
        h('div', { class: 'row' }, ops.map(([l, fn]) => btn(l, run(fn), 'sm'))),
        field('Hasil', outp),
        h('div', { class: 'row' }, btnI('copy', 'Salin hasil', () => outp.value && copyText(outp.value), 'sm pri'), btn('Jadikan masukan', () => { inp.value = outp.value; outp.value = ''; }, 'sm'), btn('Kosongkan', () => { inp.value = ''; outp.value = ''; }, 'sm')));
    }
  });


  // ============================================================
  //  PRIVASI: pencatat, penambal, penjaga
  // ============================================================
  const priv = { log: [], counts: {}, last: {}, subs: new Set() };
  let monitorOn = false;
  const privBadge = debounce(() => setBadge('privasi', Object.values(priv.counts).reduce((a, b) => a + b, 0)), 400);
  function privNote(cat, detail, blocked) {
    priv.counts[cat] = (priv.counts[cat] || 0) + 1;
    privBadge();
    const now = Date.now(), key = cat + '|' + detail;
    if (blocked && cfg.privToast !== false) privToast(cat, detail, now);
    if (priv.last[key] && now - priv.last[key] < 2500) return;
    priv.last[key] = now;
    priv.log.push({ t: now, cat, detail: String(detail || '').slice(0, 200), blocked: !!blocked });
    if (priv.log.length > 300) priv.log.shift();
    addLog(blocked ? 'warn' : 'info', [`[Privasi] ${blocked ? 'Diblokir' : 'Terdeteksi'}: ${cat}${detail ? ' (' + String(detail).slice(0, 100) + ')' : ''}`]);
    priv.subs.forEach((f) => { try { f(); } catch (e) {} });
  }

  const toastAt = { g: 0 };
  function privToast(cat, detail, now) {
    const noisy = /ketukan|Sensor|Status tab|Pelacak|Iklan/.test(cat);
    const k = 'toast|' + cat;
    if (priv.last[k] && now - priv.last[k] < (noisy ? 9000 : 1800)) return;
    if (now - toastAt.g < 900) return;
    priv.last[k] = now; toastAt.g = now;
    const d = String(detail || '').slice(0, 50);
    const M = [[/Kamera/, 'Permintaan kamera atau mikrofon ditolak'], [/Lokasi/, 'Permintaan lokasi ditolak'], [/Baca clipboard/, 'Halaman mencoba membaca clipboard: ditolak'], [/Pelacak ketukan/, 'Perekaman ketukan dan gerakan diputus'],
      [/Sensor/, 'Permintaan sensor gerak ditolak'], [/Status tab/, 'Pengecekan status tab disamarkan'], [/WebRTC/, 'Permintaan WebRTC ditolak'], [/notifikasi|push/i, 'Permintaan notifikasi ditolak'], [/Sidik jari/, 'Percobaan sidik jari disamarkan'],
      [/Beacon/, 'Beacon pelacak ditolak'], [/Pelacak/, 'Pelacak diblokir: ' + d], [/Iklan/, 'Iklan diblokir: ' + d], [/Popup/, 'Popup ditolak: ' + d], [/Pindah/, 'Perpindahan halaman ditolak: ' + d], [/Cek izin/, 'Pengecekan izin ditolak'], [/Perangkat|Getar/, 'Permintaan perangkat ditolak']];
    const hit = M.find((x) => x[0].test(cat));
    showToast(hit ? hit[1] : `Permintaan ${cat.toLowerCase()} ditolak`);
  }

  // Penambal berlapis: tiap properti punya daftar lapisan. Saat satu lapisan dilepas, properti disusun ulang
  // dari bentuk aslinya sehingga beberapa perlindungan boleh menambal hal yang sama tanpa meninggalkan sisa.
  const patchRegistry = new Map();
  function patchEntry(obj, name) {
    let m = patchRegistry.get(obj);
    if (!m) patchRegistry.set(obj, (m = new Map()));
    let e = m.get(name);
    if (!e) {
      const d = Object.getOwnPropertyDescriptor(obj, name);
      if (!d) return null;
      e = { obj, name, base: d, layers: [], kind: d.get || d.set ? 'acc' : typeof d.value === 'function' ? 'fn' : 'val' };
      m.set(name, e);
    }
    return e;
  }
  function patchApply(e) {
    const { obj, name, base } = e;
    try {
      if (!e.layers.length) { Object.defineProperty(obj, name, base); return; }
      if (e.kind === 'acc') {
        let g = base.get, s = base.set;
        e.layers.forEach((L) => { if (L.mg && g) g = markNative(L.mg(g), base.get); if (L.ms && s) s = markNative(L.ms(s), base.set); });
        Object.defineProperty(obj, name, { configurable: true, enumerable: base.enumerable, get: g, set: s });
      } else {
        let f = base.value;
        e.layers.forEach((L) => { f = L.make(f); });
        if (typeof f === 'function' && typeof base.value === 'function') markNative(f, base.value);
        Object.defineProperty(obj, name, Object.assign({}, base, { value: f }));
      }
    } catch (er) {}
  }
  function patcher() {
    const undo = [];
    const addLayer = (e, L) => {
      e.layers.push(L);
      patchApply(e);
      undo.push(() => { const i = e.layers.indexOf(L); if (i >= 0) { e.layers.splice(i, 1); patchApply(e); } });
      return true;
    };
    const fnLayer = (obj, name, make) => { const e = patchEntry(obj, name); return e && e.kind !== 'acc' ? addLayer(e, { make }) : false; };
    return {
      method: fnLayer,
      value: fnLayer,
      accessor(obj, name, makeGet, makeSet) { const e = patchEntry(obj, name); return e && e.kind === 'acc' ? addLayer(e, { mg: makeGet, ms: makeSet }) : false; },
      undo(fn) { undo.push(fn); },
      restore() { undo.splice(0).reverse().forEach((f) => { try { f(); } catch (e) {} }); }
    };
  }

  const GUARDS = {};
  const guard = (cat, o) => { GUARDS[cat] = Object.assign({ on: false, monitor: true, p: null }, o); };
  const gstate = (cat) => { const g = GUARDS[cat]; return g.on ? 'block' : monitorOn && g.monitor ? 'log' : 'off'; };
  function guardSync(cat) {
    const g = GUARDS[cat];
    const need = g.on || (monitorOn && g.monitor);
    if (need && !g.p) { g.p = patcher(); try { g.install(g.p); } catch (e) { addLog('error', ['[Privasi] gagal memasang perlindungan ' + cat + ': ' + e.message]); } }
    else if (!need && g.p) { g.p.restore(); g.p = null; }
  }
  const guardReinstall = (cat) => { const g = GUARDS[cat]; if (g.p) { g.p.restore(); g.p = null; } guardSync(cat); };
  onCleanup(() => Object.keys(GUARDS).forEach((k) => { GUARDS[k].on = false; if (GUARDS[k].p) { GUARDS[k].p.restore(); GUARDS[k].p = null; } }));
  // Pembungkus standar: catat, lalu blokir (bila saklar aktif) atau teruskan
  const gate = (cat, label, detail, blockFn) => (orig) => function () {
    const st = gstate(cat);
    if (st === 'off') return orig.apply(this, arguments);
    const doBlock = st === 'block' && blockFn;
    privNote(label, detail ? detail.apply(this, arguments) : '', !!doBlock);
    return doBlock ? blockFn.apply(this, arguments) : orig.apply(this, arguments);
  };
  const denyP = (msg) => () => Promise.reject(new DOMException(msg || 'Permission denied', 'NotAllowedError'));

  // --- Daftar pelacak ---
  const TRACKERS = [
    ['google-analytics.com', 'Analitik'], ['analytics.google.com', 'Analitik'], ['googletagmanager.com', 'Analitik'], ['googletagservices.com', 'Iklan'], ['doubleclick.net', 'Iklan'],
    ['googlesyndication.com', 'Iklan'], ['googleadservices.com', 'Iklan'], ['adservice.google.com', 'Iklan'], ['connect.facebook.net', 'Media sosial'], ['facebook.com/tr', 'Media sosial'],
    ['analytics.tiktok.com', 'Media sosial'], ['ads-twitter.com', 'Media sosial'], ['ads.linkedin.com', 'Media sosial'], ['snap.licdn.com', 'Media sosial'],
    ['hotjar.com', 'Perekam layar'], ['hotjar.io', 'Perekam layar'], ['clarity.ms', 'Perekam layar'], ['fullstory.com', 'Perekam layar'], ['logrocket.com', 'Perekam layar'], ['logrocket.io', 'Perekam layar'],
    ['mouseflow.com', 'Perekam layar'], ['smartlook.com', 'Perekam layar'], ['luckyorange.com', 'Perekam layar'], ['inspectlet.com', 'Perekam layar'], ['crazyegg.com', 'Perekam layar'],
    ['heapanalytics.com', 'Analitik'], ['segment.io', 'Analitik'], ['segment.com', 'Analitik'], ['mixpanel.com', 'Analitik'], ['amplitude.com', 'Analitik'], ['newrelic.com', 'Analitik'], ['nr-data.net', 'Analitik'],
    ['quantserve.com', 'Analitik'], ['scorecardresearch.com', 'Analitik'], ['bat.bing.com', 'Analitik'], ['mc.yandex.ru', 'Analitik'], ['cloudflareinsights.com', 'Analitik'],
    ['adsrvr.org', 'Iklan'], ['criteo.com', 'Iklan'], ['criteo.net', 'Iklan'], ['taboola.com', 'Iklan'], ['outbrain.com', 'Iklan'], ['adnxs.com', 'Iklan'], ['pubmatic.com', 'Iklan'],
    ['rubiconproject.com', 'Iklan'], ['openx.net', 'Iklan'], ['amazon-adsystem.com', 'Iklan'], ['moatads.com', 'Iklan'], ['adform.net', 'Iklan'], ['casalemedia.com', 'Iklan']
  ];
  let trkCustom = LS.get('trk_custom', []);
  const AD_ONLY = ['popads.net', 'popcash.net', 'propellerads.com', 'propu.sh', 'ad-maven.com', 'admaven.com', 'exoclick.com', 'exosrv.com', 'juicyads.com', 'trafficjunky.com', 'adsterra.com', 'hilltopads.net', 'hilltopads.com',
    'clickadu.com', 'mgid.com', 'revcontent.com', 'zedo.com', 'adcolony.com', 'ironsrc.com', 'applovin.com', 'inmobi.com', 'smaato.net', 'teads.tv', 'smartadserver.com', 'bidswitch.net', 'indexww.com', 'sovrn.com', 'lijit.com',
    'media.net', 'yieldmo.com', 'triplelift.com', 'gumgum.com', '33across.com', 'sharethrough.com', 'adblade.com', 'adskeeper.com', 'onclickads.net', 'onclkds.com', 'plugrush.com', 'adcash.com', 'a-ads.com', 'serving-sys.com',
    'advertising.com', 'bannerflow.com', 'adtech.de', 'doubleverify.com', 'adsafeprotected.com', 'innovid.com', 'tapad.com', 'bluekai.com', 'demdex.net', 'krxd.net', 'rlcdn.com', 'mathtag.com', 'everesttech.net',
    'sitescout.com', 'spotxchange.com', 'springserve.com', 'tremorhub.com', 'ads.yahoo.com', 'an.yandex.ru', 'yandexadexchange.net', 'trafficfactory.biz', 'richpush.co', 'push-sdk.com', 'notix.io', 'pushails.com'];
  function matchList(url, list) {
    let u;
    try { u = new URL(url, location.href); } catch (e) { return null; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const host = u.hostname.toLowerCase(), me = location.hostname.toLowerCase();
    for (let i = 0; i < list.length; i++) {
      const d = list[i][0], slash = d.indexOf('/'), dom = slash < 0 ? d : d.slice(0, slash);
      if (!(host === dom || host.endsWith('.' + dom))) continue;
      if (me === dom || me.endsWith('.' + dom)) continue;
      if (slash >= 0 && !u.pathname.startsWith(d.slice(slash))) continue;
      return { domain: d, cat: list[i][1] };
    }
    return null;
  }
  function matchTracker(url) { return matchList(url, TRACKERS.concat(trkCustom.map((d) => [d, 'Kustom']))); }
  function matchAd(url) { return matchList(url, TRACKERS.filter((x) => x[1] === 'Iklan').concat(AD_ONLY.map((d) => [d, 'Iklan']), trkCustom.map((d) => [d, 'Kustom']))); }

  // --- Penjaga ---
  const TAP_EVENTS = [
    ['mousemove', 'pointermove', 'pointerrawupdate', 'touchmove', 'mouseover', 'mouseout', 'pointerover', 'pointerout'],
    ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel', 'keydown', 'keyup', 'keypress', 'beforeinput'],
    ['click', 'dblclick', 'auxclick', 'contextmenu', 'wheel']
  ];
  guard('tap', { monitor: false, install(p) { for (let i = 0; i < Math.min(3, cfg.tapLevel); i++) TAP_EVENTS[i].forEach((ev) => p.undo(hubBlock(ev, 'tap', null))); } });

  guard('cam', { install(p) {
    const lab = 'Kamera dan mikrofon';
    if (window.MediaDevices) {
      const D = MediaDevices.prototype;
      p.method(D, 'getUserMedia', gate('cam', lab, (c) => 'getUserMedia ' + [c && c.video ? 'kamera' : '', c && c.audio ? 'mikrofon' : ''].filter(Boolean).join(' + '), denyP()));
      p.method(D, 'getDisplayMedia', gate('cam', lab, () => 'getDisplayMedia (rekam layar)', denyP()));
      p.method(D, 'enumerateDevices', gate('cam', lab, () => 'enumerateDevices', () => Promise.resolve([])));
    }
    ['getUserMedia', 'webkitGetUserMedia', 'mozGetUserMedia'].forEach((n) => p.method(Navigator.prototype, n, gate('cam', lab, () => n, function (c, ok, err) { if (typeof err === 'function') setTimeout(() => err(new DOMException('Permission denied', 'NotAllowedError')), 20); })));
  } });

  const fakeOn = () => cfg.fakeLoc && isFinite(cfg.fakeLoc.lat) && isFinite(cfg.fakeLoc.lng);
  const fakePos = () => ({ coords: { latitude: cfg.fakeLoc.lat, longitude: cfg.fakeLoc.lng, accuracy: 25, altitude: null, altitudeAccuracy: null, heading: null, speed: null }, timestamp: Date.now() });
  guard('geo', { install(p) {
    if (!window.Geolocation) return;
    const G = Geolocation.prototype;
    const handle = function (ok, err) {
      if (fakeOn()) { if (typeof ok === 'function') setTimeout(() => ok(fakePos()), 60); }
      else if (typeof err === 'function') setTimeout(() => err({ code: 1, message: 'User denied Geolocation', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }), 60);
    };
    p.method(G, 'getCurrentPosition', gate('geo', 'Lokasi', () => 'getCurrentPosition' + (fakeOn() ? ' (dijawab lokasi palsu)' : ''), handle));
    p.method(G, 'watchPosition', gate('geo', 'Lokasi', () => 'watchPosition', function (ok, err) { handle(ok, err); return 1; }));
  } });

  guard('clip', { install(p) {
    if (!window.Clipboard) return;
    const C = Clipboard.prototype;
    ['readText', 'read'].forEach((n) => p.method(C, n, gate('clip', 'Baca clipboard', () => n, denyP('Read permission denied.'))));
    ['writeText', 'write'].forEach((n) => p.method(C, n, gate('clip', 'Tulis clipboard', () => n, null)));
  } });

  guard('fp', { install(p) {
    const origGID = CanvasRenderingContext2D.prototype.getImageData;
    const jitter = (data) => { const n = Math.max(6, (data.length / 4 / 250) | 0); for (let i = 0; i < n; i++) { const k = ((Math.random() * data.length / 4) | 0) * 4; data[k] = (data[k] + 1) & 255; data[k + 2] ^= 1; } };
    const noisy = (cv) => {
      try {
        const w = cv.width, hh = cv.height;
        if (!w || !hh || w * hh > 160000) return null;
        const c = document.createElement('canvas');
        c.width = w; c.height = hh;
        const x = c.getContext('2d');
        x.drawImage(cv, 0, 0);
        const d = origGID.call(x, 0, 0, w, hh);
        jitter(d.data);
        x.putImageData(d, 0, 0);
        return c;
      } catch (e) { return null; }
    };
    ['toDataURL', 'toBlob'].forEach((n) => p.method(HTMLCanvasElement.prototype, n, (orig) => function () {
      const st = gstate('fp');
      if (st === 'off') return orig.apply(this, arguments);
      privNote('Sidik jari kanvas', `${n} ${this.width}x${this.height}`, st === 'block');
      const c = st === 'block' ? noisy(this) : null;
      return orig.apply(c || this, arguments);
    }));
    p.method(CanvasRenderingContext2D.prototype, 'getImageData', (orig) => function () {
      const st = gstate('fp');
      const d = orig.apply(this, arguments);
      if (st !== 'off') { privNote('Sidik jari kanvas', 'getImageData', st === 'block'); if (st === 'block' && d && d.data && d.data.length <= 640000) jitter(d.data); }
      return d;
    });
    [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach((C) => {
      if (!C) return;
      p.method(C.prototype, 'getParameter', (orig) => function (pn) {
        if (pn === 37445 || pn === 37446) {
          const st = gstate('fp');
          if (st !== 'off') { privNote('Sidik jari WebGL', pn === 37445 ? 'vendor GPU' : 'nama GPU', st === 'block'); if (st === 'block') return pn === 37445 ? 'Google Inc.' : 'ANGLE (Generic Renderer)'; }
        }
        return orig.apply(this, arguments);
      });
    });
    if (window.AnalyserNode) ['getFloatFrequencyData', 'getFloatTimeDomainData'].forEach((n) => p.method(AnalyserNode.prototype, n, (orig) => function (arr) {
      const r = orig.apply(this, arguments);
      const st = gstate('fp');
      if (st !== 'off') { privNote('Sidik jari audio', n, st === 'block'); if (st === 'block' && arr && arr.length) for (let i = 0; i < arr.length; i += 7) arr[i] += (Math.random() - 0.5) * 1e-4; }
      return r;
    }));
    if (window.AudioBuffer) {
      const seen = new WeakSet();
      p.method(AudioBuffer.prototype, 'getChannelData', (orig) => function () {
        const r = orig.apply(this, arguments);
        const st = gstate('fp');
        if (st !== 'off' && this.length > 20000) {
          privNote('Sidik jari audio', 'getChannelData', st === 'block');
          if (st === 'block' && !seen.has(r)) { seen.add(r); for (let i = 0; i < r.length; i += 97) r[i] += (Math.random() - 0.5) * 1e-7; }
        }
        return r;
      });
    }
    const N = Navigator.prototype;
    p.accessor(N, 'hardwareConcurrency', (og) => function () { return gstate('fp') === 'block' ? 4 : og.call(this); });
    p.accessor(N, 'deviceMemory', (og) => function () { return gstate('fp') === 'block' ? 8 : og.call(this); });
    p.accessor(N, 'connection', (og) => function () { return gstate('fp') === 'block' ? undefined : og.call(this); });
    p.method(N, 'getBattery', gate('fp', 'Baterai', () => 'getBattery', denyP('Battery API dinonaktifkan')));
  } });

  guard('sensor', { install(p) {
    ['devicemotion', 'deviceorientation', 'deviceorientationabsolute'].forEach((t) => p.undo(hubBlock(t, 'sensor', () => gstate('sensor') === 'block')));
    ['Accelerometer', 'Gyroscope', 'Magnetometer', 'AmbientLightSensor', 'LinearAccelerationSensor', 'AbsoluteOrientationSensor', 'RelativeOrientationSensor', 'GravitySensor'].forEach((n) => {
      if (!window[n]) return;
      p.value(window, n, (Orig) => {
        const W = function () {
          const st = gstate('sensor');
          if (st !== 'off') privNote('Sensor gerak', n, st === 'block');
          if (st === 'block') throw new DOMException('Akses sensor dinonaktifkan', 'SecurityError');
          return Reflect.construct(Orig, arguments, new.target || W);
        };
        W.prototype = Orig.prototype;
        return W;
      });
    });
  } });

  guard('tab', { monitor: false, install(p) {
    const D = Document.prototype;
    ['hidden', 'webkitHidden'].forEach((n) => p.accessor(D, n, (og) => function () { return gstate('tab') === 'block' ? false : og.call(this); }));
    ['visibilityState', 'webkitVisibilityState'].forEach((n) => p.accessor(D, n, (og) => function () { return gstate('tab') === 'block' ? 'visible' : og.call(this); }));
    p.method(D, 'hasFocus', (orig) => function () { return gstate('tab') === 'block' ? true : orig.apply(this, arguments); });
    const isWin = (e) => e.target === window || e.target === document;
    p.undo(hubBlock('visibilitychange', 'tab', null));
    ['blur', 'focus', 'pagehide', 'pageshow', 'freeze', 'resume'].forEach((t) => p.undo(hubBlock(t, 'tab', isWin)));
  } });

  guard('rtc', { install(p) {
    ['RTCPeerConnection', 'webkitRTCPeerConnection'].forEach((n) => {
      if (!window[n]) return;
      p.value(window, n, (Orig) => {
        const W = function () {
          const st = gstate('rtc');
          if (st !== 'off') privNote('WebRTC (bocor IP)', n, st === 'block');
          if (st === 'block') throw new DOMException('WebRTC dinonaktifkan oleh Edge DevTools', 'NotSupportedError');
          return Reflect.construct(Orig, arguments, new.target || W);
        };
        W.prototype = Orig.prototype;
        return W;
      });
    });
  } });

  guard('perm', { install(p) {
    if (window.Notification) {
      p.method(Notification, 'requestPermission', gate('perm', 'Izin notifikasi', () => 'requestPermission', function (cb) { if (typeof cb === 'function') setTimeout(() => cb('denied'), 0); return Promise.resolve('denied'); }));
      p.accessor(Notification, 'permission', (og) => function () { return gstate('perm') === 'block' ? 'denied' : og.call(this); });
    }
    if (window.PushManager) p.method(PushManager.prototype, 'subscribe', gate('perm', 'Izin push', () => 'subscribe', denyP()));
    if (window.Permissions) p.method(Permissions.prototype, 'query', (orig) => function (d) {
      const n = d && d.name;
      if (gstate('perm') === 'block' && ['notifications', 'push', 'geolocation', 'camera', 'microphone', 'clipboard-read', 'midi', 'bluetooth'].includes(n)) {
        privNote('Cek izin', n, true);
        return Promise.resolve({ state: 'denied', name: n, onchange: null, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } });
      }
      return orig.apply(this, arguments);
    });
    p.method(Navigator.prototype, 'vibrate', gate('perm', 'Getar', () => 'vibrate', () => false));
    [['Bluetooth', 'requestDevice'], ['USB', 'requestDevice'], ['Serial', 'requestPort'], ['HID', 'requestDevice']].forEach(([cn, m]) => {
      const C = window[cn];
      if (C && C.prototype) p.method(C.prototype, m, gate('perm', 'Perangkat ' + cn, () => m, denyP()));
    });
  } });

  guard('trk', { install(p) {
    const chk = (v) => {
      const st = gstate('trk');
      if (st === 'off') return false;
      const m = matchTracker(String(v));
      if (!m) return false;
      privNote('Pelacak', `${m.domain} (${m.cat})`, st === 'block');
      return st === 'block';
    };
    const fail = (el) => setTimeout(() => { try { el.dispatchEvent(new Event('error')); } catch (e) {} }, 0);
    [HTMLScriptElement, HTMLImageElement, HTMLIFrameElement].forEach((C) => p.accessor(C.prototype, 'src', null, (os) => function (v) { if (chk(v)) { fail(this); return; } return os.call(this, v); }));
    p.method(Element.prototype, 'setAttribute', (orig) => function (name, v) {
      if (typeof name === 'string' && name.length === 3 && /^src$/i.test(name) && /^(SCRIPT|IMG|IFRAME)$/.test(this.tagName) && chk(v)) { fail(this); return; }
      return orig.apply(this, arguments);
    });
  } });

  // --- Saklar privasi ---
  const privIds = () => TOOLS.filter((t) => t.priv).map((t) => t.id);
  function privPersist() { if (!cfg.autoPriv) return; setTimeout(() => { cfg.autoOn = privIds().filter((id) => tog[id]); saveCfg(); }, 0); }
  const privToggle = (o) => reg({ id: o.id, cat: 'privasi', name: o.name, short: o.short, desc: o.desc, icon: o.icon, kw: 'privasi anti spy intip ' + (o.kw || ''), type: 'toggle', priv: true,
    apply(on) { GUARDS[o.cat].on = on; guardSync(o.cat); privPersist(); } });

  privToggle({ id: 'anti-ketuk', cat: 'tap', name: 'Anti Pelacak Ketukan dan Gerakan', short: 'Anti Ketukan', icon: 'touch', kw: 'ketukan sentuh touch klik gerak mouse keylogger session replay rekam',
    desc: 'Halaman dan skrip perekam tidak bisa melihat gerakan jari, sentuhan, atau ketikan Anda. Tingkatnya diatur di Pusat Privasi' });
  privToggle({ id: 'anti-kamera', cat: 'cam', name: 'Anti Kamera, Mikrofon, dan Rekam Layar', short: 'Anti Kamera', icon: 'camera', kw: 'kamera mikrofon camera microphone rekam layar',
    desc: 'Blokir akses kamera, mikrofon, dan perekaman layar oleh halaman' });
  privToggle({ id: 'anti-lokasi', cat: 'geo', name: 'Anti Pelacak Lokasi', short: 'Anti Lokasi', icon: 'pin', kw: 'lokasi gps geolocation palsu',
    desc: 'Tolak permintaan lokasi GPS, atau jawab dengan lokasi palsu yang dipilih di Pusat Privasi' });
  privToggle({ id: 'anti-clipboard', cat: 'clip', name: 'Anti Intip Clipboard', short: 'Anti Clipboard', icon: 'clipboard', kw: 'clipboard salin tempel',
    desc: 'Cegah halaman membaca isi salinan (clipboard) Anda' });
  privToggle({ id: 'anti-fp', cat: 'fp', name: 'Anti Sidik Jari Browser', short: 'Anti Sidik Jari', icon: 'fingerprint', kw: 'fingerprint canvas webgl audio baterai sidik jari',
    desc: 'Samarkan kanvas, WebGL, audio, baterai, dan info perangkat yang dipakai untuk mengenali Anda' });
  privToggle({ id: 'anti-sensor', cat: 'sensor', name: 'Anti Sensor Gerak', short: 'Anti Sensor', icon: 'activity', kw: 'sensor gerak accelerometer gyroscope orientasi',
    desc: 'Blokir akses sensor gerak, orientasi, dan cahaya' });
  privToggle({ id: 'anti-tab', cat: 'tab', name: 'Sembunyikan Status Tab', short: 'Anti Deteksi Tab', icon: 'eyeoff', kw: 'tab visibility fokus pindah ujian',
    desc: 'Halaman tidak bisa tahu Anda berpindah tab atau meninggalkan layar' });
  privToggle({ id: 'anti-webrtc', cat: 'rtc', name: 'Anti Bocor IP (WebRTC)', short: 'Anti WebRTC', icon: 'net', kw: 'webrtc ip bocor vpn',
    desc: 'Matikan WebRTC supaya IP asli tidak bocor. Video call di halaman tidak akan berjalan' });
  privToggle({ id: 'anti-izin', cat: 'perm', name: 'Tolak Izin Sensitif', short: 'Tolak Izin', icon: 'ban', kw: 'izin permission notifikasi bluetooth usb getar',
    desc: 'Tolak notifikasi, push, Bluetooth, USB, getar, dan pengecekan izin oleh halaman' });
  privToggle({ id: 'blok-pelacak', cat: 'trk', name: 'Blokir Pelacak dan Iklan', short: 'Blokir Pelacak', icon: 'shield', kw: 'pelacak tracker iklan ads analytics blokir beacon pixel',
    desc: 'Blokir skrip, piksel, dan beacon pelacak dari daftar domain pelacak' });

  let refMeta = null;
  reg({ id: 'tanpa-referrer', cat: 'privasi', name: 'Sembunyikan Asal Kunjungan (Referrer)', short: 'Tanpa Referrer', icon: 'link', type: 'toggle', priv: true, kw: 'referrer asal kunjungan privasi',
    desc: 'Situs tujuan tidak diberi tahu dari halaman mana Anda datang',
    apply(on) {
      if (refMeta) { refMeta.remove(); refMeta = null; }
      if (on) { refMeta = document.createElement('meta'); refMeta.name = 'referrer'; refMeta.content = 'no-referrer'; refMeta.id = '__edge_ref'; (document.head || document.documentElement).appendChild(refMeta); }
      privPersist();
    } });

  let shieldOff = null;
  reg({ id: 'layar-privasi', cat: 'privasi', name: 'Layar Privasi (Anti Intip)', short: 'Layar Privasi', icon: 'screen', type: 'toggle', priv: true, kw: 'layar privasi blur buram intip orang lain',
    desc: 'Layar dikaburkan, hanya area di sekitar jari Anda yang terlihat jelas, supaya orang di samping tidak bisa mengintip',
    apply(on) {
      const el = $('#shield');
      if (shieldOff) { shieldOff(); shieldOff = null; }
      if (!on) { el.style.display = 'none'; privPersist(); return; }
      el.style.display = 'block';
      el.style.setProperty('--x', '-999px');
      el.style.setProperty('--y', '-999px');
      const move = (e) => { const t = (e.touches && e.touches[0]) || e; if (t && t.clientX != null) { el.style.setProperty('--x', t.clientX + 'px'); el.style.setProperty('--y', t.clientY + 'px'); } };
      const offs = ['pointermove', 'pointerdown', 'touchstart', 'touchmove', 'mousemove'].map((ev) => hubOn(ev, move));
      shieldOff = () => offs.forEach((f) => f());
      privPersist();
    } });
  onCleanup(() => { if (shieldOff) shieldOff(); });

  reg({ id: 'pantau-pengintai', cat: 'privasi', name: 'Pantau Siapa yang Mengintip', short: 'Pantau Pengintai', icon: 'radar', type: 'toggle', priv: true, kw: 'pantau monitor spy deteksi intip log',
    desc: 'Catat setiap kali halaman mencoba memakai kamera, lokasi, clipboard, sidik jari, atau memasang pelacak ketukan, tanpa memblokir',
    apply(on) { monitorOn = on; Object.keys(GUARDS).forEach(guardSync); privPersist(); } });

  // Preset dan tingkat
  const PRESET_SEIMBANG = ['anti-kamera', 'anti-lokasi', 'anti-clipboard', 'anti-fp', 'anti-sensor', 'anti-izin', 'blok-pelacak', 'adblock', 'tanpa-referrer', 'jaga-navigasi'];
  const PRESET_KETAT = PRESET_SEIMBANG.concat(['anti-ketuk', 'anti-tab', 'anti-webrtc', 'keluar-aman', 'pantau-pengintai']);
  function applyPreset(ids, level) {
    if (level) { cfg.tapLevel = level; saveCfg(); guardReinstall('tap'); }
    privIds().forEach((id) => setToggle(id, ids.includes(id), true));
    showToast(ids.length ? 'Perlindungan diterapkan: ' + ids.length + ' saklar aktif' : 'Semua perlindungan dimatikan');
  }
  const TAP_LABELS = [[1, 'Gerakan saja'], [2, 'Gerakan, sentuhan, dan ketikan'], [3, 'Semua termasuk klik']];


  // ============================================================
  //  PEMBLOKIR IKLAN
  // ============================================================
  const AD_CSS = 'ins.adsbygoogle,.adsbygoogle,[id^="google_ads"],[id*="div-gpt-ad"],[id^="ad-"],[id^="ads-"],[class*="advert"],[id*="advert"],[class*="sponsor"],[class*="ad-slot"],[class*="ad-container"],[class*="ad-banner"],[class*="adbox"],[class^="ad-"],[class*=" ad-"],[class*="popunder"],[class*="interstitial"],iframe[src*="doubleclick"],iframe[src*="googlesyndication"],iframe[src*="adservice"],iframe[src*="ads."],[aria-label="Advertisement"],[aria-label="Iklan"],[data-ad],[data-ad-slot],[data-google-query-id],a[href*="/aff_c?"],a[href*="clickadu"],a[href*="popads"]{display:none!important;visibility:hidden!important;height:0!important;min-height:0!important}';
  guard('ads', { install(p) {
    const chk = (v) => {
      const st = gstate('ads');
      if (st === 'off') return false;
      const m = matchAd(String(v));
      if (!m) return false;
      privNote('Iklan', m.domain, st === 'block');
      return st === 'block';
    };
    const fail = (el) => setTimeout(() => { try { el.dispatchEvent(new Event('error')); } catch (e) {} }, 0);
    [HTMLScriptElement, HTMLImageElement, HTMLIFrameElement].forEach((C) => p.accessor(C.prototype, 'src', null, (os) => function (v) { if (chk(v)) { fail(this); return; } return os.call(this, v); }));
    p.method(Element.prototype, 'setAttribute', (orig) => function (name, v) {
      if (typeof name === 'string' && name.length === 3 && /^src$/i.test(name) && /^(SCRIPT|IMG|IFRAME)$/.test(this.tagName) && chk(v)) { fail(this); return; }
      return orig.apply(this, arguments);
    });
    let lastTap = null;
    p.undo(hubOn('pointerdown', (e) => { lastTap = e.target; }));
    if (cfg.adPopup) p.method(window, 'open', (orig) => function (url) {
      const st = gstate('ads');
      if (st === 'off') return orig.apply(this, arguments);
      const u = url == null ? '' : String(url);
      const act = navigator.userActivation && navigator.userActivation.isActive;
      let cross = false;
      try { cross = new URL(u, location.href).hostname !== location.hostname; } catch (e) {}
      const interactive = lastTap && lastTap.closest && lastTap.closest('a,button,input,select,textarea,summary,[role=button],[role=link],[onclick]');
      const bad = !act || !u || u === 'about:blank' || matchAd(u) || (cross && !interactive);
      if (st === 'block' && bad) { privNote('Popup iklan', u || '(kosong)', true); return null; }
      return orig.apply(this, arguments);
    });
    if (!GUARDS.ads.on) return;
    if (cfg.adCosmetic) { addPageStyle('ads-css', AD_CSS); p.undo(() => removePageStyle('ads-css')); }
    const hideAdFrame = (el) => {
      if (el.nodeType !== 1 || inHost(el)) return;
      const list = el.tagName === 'IFRAME' ? [el] : Array.from(el.querySelectorAll ? el.querySelectorAll('iframe') : []);
      list.forEach((f) => {
        const hit = matchAd(f.src || '') || /google_ads|adsbygoogle|doubleclick|ad[-_]?(frame|slot|container)/i.test((f.id || '') + ' ' + (f.className || ''));
        if (hit) { f.style.setProperty('display', 'none', 'important'); privNote('Iklan', 'iframe ' + (f.id || f.src || '').slice(0, 60), true); }
      });
    };
    const mo = new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(hideAdFrame)));
    mo.observe(document.documentElement, { childList: true, subtree: true });
    p.undo(() => mo.disconnect());
    if (cfg.adOverlay) {
      const sweep = () => {
        if (!document.body) return;
        const vw = innerWidth, vh = innerHeight;
        document.body.querySelectorAll(':scope > *, :scope > * > *').forEach((el) => {
          if (inHost(el) || el.dataset.edgeSeen) return;
          let cs;
          try { cs = getComputedStyle(el); } catch (e) { return; }
          if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
          const r = el.getBoundingClientRect();
          if (r.width < vw * 0.8 || r.height < vh * 0.8) return;
          const z = parseInt(cs.zIndex, 10) || 0;
          const invisible = parseFloat(cs.opacity) < 0.05 || (/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) && !el.textContent.trim() && !el.querySelector('img,video,canvas,input,button,form,svg'));
          if (z >= 50 && invisible && (el.tagName === 'A' || el.querySelector('a[href]') || el.onclick || el.querySelector('iframe'))) { el.remove(); privNote('Lapisan klik tak terlihat', elLabel(el), true); }
        });
      };
      const iv = setInterval(sweep, 1500);
      p.undo(() => clearInterval(iv));
    }
  } });
  privToggle({ id: 'adblock', cat: 'ads', name: 'Pemblokir Iklan', short: 'Blokir Iklan', icon: 'ban', kw: 'iklan ads adblock popup banner blokir popunder overlay',
    desc: 'Blokir jaringan iklan, popup, dan lapisan klik tak terlihat, serta sembunyikan kotak iklan' });

  // ============================================================
  //  PENGAMAN PINDAH HALAMAN
  // ============================================================
  const navg = { denied: new Set(), allowUntil: 0, handler: null, fallback: null, blocked: 0 };
  function navGo(url) { navg.allowUntil = Date.now() + 5000; location.href = url; }
  function navAsk(url, auto, ad) {
    let host = url;
    try { host = new URL(url).hostname; } catch (e) {}
    askBox({
      title: 'Halaman ingin pindah', detail: url,
      text: (auto ? 'Dipicu otomatis oleh halaman, bukan oleh ketukan Anda. ' : 'Dipicu oleh ketukan Anda. ') + (ad ? 'Alamat ini dikenali sebagai iklan atau pelacak. ' : '') + 'Pilih tindakan:',
      no: 'Tetap di halaman ini', yes: 'Izinkan pindah', extra: 'Tolak dan blokir ' + host,
      onNo: () => { navg.blocked++; privNote('Pindah halaman', url, true); },
      onYes: () => navGo(url),
      onExtra: () => { navg.denied.add(host); if (!trkCustom.includes(host)) { trkCustom.push(host); LS.set('trk_custom', trkCustom); } privNote('Pindah halaman', url, true); }
    });
  }
  reg({ id: 'jaga-navigasi', cat: 'privasi', name: 'Konfirmasi Sebelum Pindah Halaman', short: 'Jaga Navigasi', icon: 'anchor', type: 'toggle', priv: true, kw: 'navigasi pindah halaman redirect pengalihan iklan konfirmasi navigation',
    desc: 'Minta persetujuan Anda sebelum halaman berpindah ke alamat lain, untuk menahan iklan yang suka mengalihkan halaman',
    apply(on) {
      if (navg.handler && window.navigation) window.navigation.removeEventListener('navigate', navg.handler);
      navg.handler = null;
      if (navg.fallback) { window.removeEventListener('beforeunload', navg.fallback); navg.fallback = null; }
      if (on) {
        if (window.navigation && window.navigation.addEventListener) {
          navg.handler = (e) => {
            try {
              if (!e.cancelable || e.hashChange || (e.destination && e.destination.sameDocument)) return;
              if (e.navigationType === 'reload' || e.navigationType === 'traverse' || e.formData || e.downloadRequest != null) return;
              if (Date.now() < navg.allowUntil) return;
              const dest = new URL(e.destination.url);
              const me = location.hostname;
              const cross = dest.hostname !== me && !dest.hostname.endsWith('.' + me) && !me.endsWith('.' + dest.hostname);
              const auto = !e.userInitiated;
              const ad = !!(matchAd(dest.href) || matchTracker(dest.href));
              const mode = cfg.navMode || 'waspada';
              const ask = mode === 'semua' ? true : mode === 'luar' ? cross : (auto && (cross || ad)) || (ad && cross);
              if (!ask) return;
              e.preventDefault();
              if (navg.denied.has(dest.hostname)) { navg.blocked++; privNote('Pindah halaman', dest.href, true); return; }
              navAsk(dest.href, auto, ad);
            } catch (err) {}
          };
          ownFns.add(navg.handler);
          window.navigation.addEventListener('navigate', navg.handler);
        } else {
          navg.fallback = (e) => { e.preventDefault(); e.returnValue = ''; return ''; };
          ownFns.add(navg.fallback);
          window.addEventListener('beforeunload', navg.fallback);
          showToast('Browser ini memakai peringatan bawaan saat meninggalkan halaman', 3500);
        }
      }
      privPersist();
    } });
  onCleanup(() => { if (navg.handler && window.navigation) window.navigation.removeEventListener('navigate', navg.handler); if (navg.fallback) window.removeEventListener('beforeunload', navg.fallback); });

  // ============================================================
  //  PERLINDUNGAN SAAT KELUAR APLIKASI ATAU TAB
  // ============================================================
  const coverEl = $('#cover');
  let leaveOffs = [], leaveSaved = null;
  const coverHide = () => coverEl.classList.remove('show');
  coverEl.addEventListener('click', coverHide);
  function leaveRestore() {
    if (!leaveSaved) return;
    document.title = leaveSaved.title;
    leaveSaved.icons.forEach(([l, hr]) => l.setAttribute('href', hr));
    leaveSaved = null;
  }
  function leaveHide() {
    coverEl.classList.add('show');
    if (cfg.leaveTitle && !leaveSaved) {
      leaveSaved = { title: document.title, icons: [] };
      document.title = 'Tab';
      document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]').forEach((l) => { leaveSaved.icons.push([l, l.getAttribute('href')]); l.setAttribute('href', 'data:,'); });
    }
    if (cfg.leavePause) document.querySelectorAll('video,audio').forEach((m) => { try { m.pause(); } catch (e) {} });
  }
  function leaveBack() { if (!cfg.leaveLock) coverHide(); leaveRestore(); }
  reg({ id: 'keluar-aman', cat: 'privasi', name: 'Lindungi Saat Keluar Aplikasi atau Tab', short: 'Anti Intip Keluar', icon: 'lock', type: 'toggle', priv: true, kw: 'keluar aplikasi tab recent switcher sembunyikan layar judul gemini',
    desc: 'Saat Anda berpindah aplikasi atau tab, layar ditutup dan judul tab disamarkan agar isi tidak terlihat di daftar aplikasi',
    apply(on) {
      leaveOffs.splice(0).forEach((f) => f());
      if (!on) { coverHide(); leaveRestore(); privPersist(); return; }
      const hidden = () => realHidden();
      leaveOffs.push(hubOn('visibilitychange', () => (hidden() ? leaveHide() : leaveBack())), hubOn('pagehide', leaveHide), hubOn('pageshow', leaveBack), hubOn('freeze', leaveHide));
      if (cfg.leaveBlur) leaveOffs.push(hubOn('blur', (e) => { if (e.target === window) leaveHide(); }), hubOn('focus', (e) => { if (e.target === window) leaveBack(); }));
      privPersist();
    } });
  onCleanup(() => { leaveOffs.splice(0).forEach((f) => f()); coverHide(); leaveRestore(); });

  // --- Kaburkan teks layar ---
  reg({ id: 'kabur-teks', cat: 'privasi', name: 'Kaburkan Teks Layar (Ketuk untuk Membaca)', short: 'Kabur Teks', icon: 'eyeoff', type: 'toggle', priv: true, kw: 'kabur blur teks chat percakapan intip bahu gemini',
    desc: 'Semua teks dan gambar di halaman dikaburkan, dan baru terbaca jelas saat bagian itu Anda sentuh',
    apply(on) {
      if (on) addPageStyle('kabur-teks', 'body *:not(img):not(video):not(canvas):not(svg):not(:hover):not(:hover *):not(:active):not(:active *):not(:focus-within){color:transparent!important;text-shadow:0 0 9px rgba(170,175,185,.95)!important}img:not(:hover):not(:active),video:not(:hover):not(:active),canvas:not(:hover):not(:active),picture:not(:hover):not(:active){filter:blur(14px)!important}');
      else removePageStyle('kabur-teks');
      privPersist();
    } });

  // ============================================================
  //  PROFIL PRIVASI PER SITUS (contoh bawaan: Gemini)
  // ============================================================
  const DEFAULT_PROFILES = [{ id: 'gemini', name: 'Gemini', match: ['gemini.google.com', 'aistudio.google.com', 'bard.google.com'], enabled: true,
    ids: ['blok-pelacak', 'adblock', 'anti-fp', 'anti-clipboard', 'anti-lokasi', 'anti-sensor', 'anti-izin', 'tanpa-referrer', 'keluar-aman', 'pantau-pengintai'],
    note: 'Kamera dan mikrofon sengaja tidak diblokir agar fitur suara Gemini tetap berjalan' }];
  if (!Array.isArray(cfg.profiles)) cfg.profiles = DEFAULT_PROFILES.map((x) => Object.assign({}, x));
  const siteMatch = (host, pat) => { pat = String(pat).trim().toLowerCase(); return !!pat && (host === pat || host.endsWith('.' + pat)); };
  const profileFor = (host) => (cfg.profiles || []).find((p) => p.enabled && (p.match || []).some((m) => siteMatch(host, m)));
  function applyProfile(p, quiet) {
    privIds().forEach((id) => { if (p.ids.includes(id)) setToggle(id, true, true); });
    if (!quiet) showToast('Profil privasi "' + p.name + '" aktif', 3200);
  }


  // ============================================================
  //  PENYIMPANAN INTERNAL (IndexedDB): catatan dan sistem berkas virtual
  //  Catatan: IndexedDB bersifat per situs, jadi isinya milik situs yang sedang dibuka.
  // ============================================================
  const EDB = { name: '__edge_dt_db', db: null };
  const idbp = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  function edbOpen() {
    if (EDB.db) return Promise.resolve(EDB.db);
    return new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('IndexedDB tidak tersedia di halaman ini')); return; }
      const r = indexedDB.open(EDB.name, 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('notes')) d.createObjectStore('notes', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('fs')) { const fs = d.createObjectStore('fs', { keyPath: 'path' }); fs.createIndex('parent', 'parent'); }
      };
      r.onsuccess = () => { EDB.db = r.result; EDB.db.onversionchange = () => { try { EDB.db.close(); } catch (e) {} EDB.db = null; }; res(EDB.db); };
      r.onerror = () => rej(r.error || new Error('Gagal membuka IndexedDB'));
      r.onblocked = () => rej(new Error('Akses IndexedDB diblokir'));
    });
  }
  onCleanup(() => { try { if (EDB.db) EDB.db.close(); } catch (e) {} EDB.db = null; });
  // Menjalankan fungsi di dalam satu transaksi. fn hanya boleh menunggu permintaan IndexedDB (idbp).
  async function edbTx(stores, mode, fn) {
    const db = await edbOpen();
    const tx = db.transaction(stores, mode);
    const done = new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('Transaksi dibatalkan')); });
    done.catch(() => {});
    let out;
    try { out = await fn(Array.isArray(stores) ? stores.map((s) => tx.objectStore(s)) : tx.objectStore(stores)); }
    catch (e) { try { tx.abort(); } catch (er) {} throw e; }
    await done;
    return out;
  }

  // --- Catatan ---
  const noteId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const notesAll = async () => (await edbTx('notes', 'readonly', (os) => idbp(os.getAll()))).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated);
  const noteGet = (id) => edbTx('notes', 'readonly', (os) => idbp(os.get(id)));
  const notePut = (n) => edbTx('notes', 'readwrite', (os) => idbp(os.put(n)));
  const noteDel = (id) => edbTx('notes', 'readwrite', (os) => idbp(os.delete(id)));

  // --- Utilitas path ---
  function normPath(p) {
    const out = [];
    String(p || '/').split('/').forEach((s) => { if (!s || s === '.') return; if (s === '..') out.pop(); else out.push(s); });
    return '/' + out.join('/');
  }
  const parentOf = (p) => { const i = p.lastIndexOf('/'); return i <= 0 ? '/' : p.slice(0, i); };
  const baseOf = (p) => p.slice(p.lastIndexOf('/') + 1);
  const joinPath = (a, b) => normPath((a === '/' ? '' : a) + '/' + b);
  const extOf = (n) => { const i = n.lastIndexOf('.'); return i > 0 ? n.slice(i + 1).toLowerCase() : ''; };
  const MIME_BY_EXT = { txt: 'text/plain', md: 'text/markdown', html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', xml: 'application/xml', csv: 'text/csv', svg: 'image/svg+xml',
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', ico: 'image/x-icon', avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', mov: 'video/quicktime',
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', pdf: 'application/pdf', zip: 'application/zip', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', wasm: 'application/wasm' };
  const mimeOf = (name) => MIME_BY_EXT[extOf(name)] || 'application/octet-stream';
  const TEXT_EXT = new Set(['txt', 'md', 'html', 'htm', 'css', 'js', 'mjs', 'json', 'xml', 'csv', 'svg', 'yml', 'yaml', 'ini', 'log', 'tsv', 'ts', 'jsx', 'tsx', 'vue', 'php', 'py', 'sh', 'bat', 'sql', 'cfg', 'conf', 'env', 'gitignore', 'toml', 'rss', 'atom', 'srt', 'vtt']);
  function kindOf(rec) {
    if (rec.type === 'dir') return 'dir';
    const e = extOf(rec.name), m = rec.mime || '';
    if (e === 'html' || e === 'htm') return 'html';
    if (e === 'zip' || m === 'application/zip') return 'zip';
    if (m.startsWith('image/') && e !== 'svg') return 'image';
    if (m.startsWith('video/')) return 'video';
    if (m.startsWith('audio/')) return 'audio';
    if (e === 'pdf') return 'pdf';
    if (TEXT_EXT.has(e) || m.startsWith('text/') || m === 'application/json' || e === 'svg') return 'text';
    return 'other';
  }
  const toBlob = (d, mime) => (d instanceof Blob ? d : new Blob([d], { type: mime || 'application/octet-stream' }));

  // --- Sistem berkas ---
  const fsList = (dir) => edbTx('fs', 'readonly', (os) => idbp(os.index('parent').getAll(dir))).then((l) => l.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }) : a.type === 'dir' ? -1 : 1)));
  const fsGet = (path) => edbTx('fs', 'readonly', (os) => idbp(os.get(path)));
  const fsTreeOf = (os, path) => idbp(os.getAll(IDBKeyRange.bound(path + '/', path + '/\uffff')));
  async function fsMkdirs(dir) {
    dir = normPath(dir);
    if (dir === '/') return;
    const parts = dir.split('/').filter(Boolean);
    await edbTx('fs', 'readwrite', async (os) => {
      let cur = '';
      for (const p of parts) {
        cur += '/' + p;
        const ex = await idbp(os.get(cur));
        if (!ex) await idbp(os.put({ path: cur, parent: parentOf(cur), name: p, type: 'dir', mtime: Date.now(), size: 0 }));
        else if (ex.type !== 'dir') throw new Error(cur + ' sudah ada sebagai file');
      }
    });
  }
  async function fsWrite(path, data, mime) {
    path = normPath(path);
    await fsMkdirs(parentOf(path));
    const blob = toBlob(data, mime || mimeOf(baseOf(path)));
    await edbTx('fs', 'readwrite', (os) => idbp(os.put({ path, parent: parentOf(path), name: baseOf(path), type: 'file', mime: blob.type || mime || mimeOf(baseOf(path)), size: blob.size, mtime: Date.now(), data: blob })));
    return path;
  }
  async function fsUniqueName(dir, name) {
    const siblings = new Set((await fsList(dir)).map((r) => r.name));
    if (!siblings.has(name)) return name;
    const i = name.lastIndexOf('.');
    const stem = i > 0 ? name.slice(0, i) : name, ext = i > 0 ? name.slice(i) : '';
    for (let n = 2; n < 999; n++) { const c = `${stem} (${n})${ext}`; if (!siblings.has(c)) return c; }
    return name + '-' + Date.now();
  }
  async function fsDelete(paths) {
    await edbTx('fs', 'readwrite', async (os) => {
      for (const p of paths) { await idbp(os.delete(IDBKeyRange.bound(p + '/', p + '/\uffff'))); await idbp(os.delete(p)); }
    });
  }
  // Salin atau pindahkan; kembalikan jalur baru
  async function fsTransfer(paths, destDir, copy) {
    destDir = normPath(destDir);
    const names = {};
    for (const src of paths) {
      if (destDir === src || destDir.startsWith(src + '/')) throw new Error('Tidak bisa memindahkan folder ke dalam dirinya sendiri');
      names[src] = parentOf(src) === destDir && !copy ? baseOf(src) : await fsUniqueName(destDir, baseOf(src));
    }
    const made = [];
    await edbTx('fs', 'readwrite', async (os) => {
      for (const src of paths) {
        const root = await idbp(os.get(src));
        if (!root) continue;
        const nd = joinPath(destDir, names[src]);
        if (nd === src) continue;
        const all = [root].concat(root.type === 'dir' ? await fsTreeOf(os, src) : []);
        for (const r of all) {
          const np = nd + r.path.slice(src.length);
          await idbp(os.put(Object.assign({}, r, { path: np, parent: parentOf(np), name: baseOf(np), mtime: r === root ? Date.now() : r.mtime })));
        }
        if (!copy) { await idbp(os.delete(IDBKeyRange.bound(src + '/', src + '/\uffff'))); await idbp(os.delete(src)); }
        made.push(nd);
      }
    });
    return made;
  }
  async function fsRename(path, newName) {
    newName = String(newName || '').trim().replace(/\//g, '');
    if (!newName) throw new Error('Nama tidak boleh kosong');
    const dir = parentOf(path), np = joinPath(dir, newName);
    if (np === path) return path;
    if (await fsGet(np)) throw new Error('Nama itu sudah dipakai');
    await edbTx('fs', 'readwrite', async (os) => {
      const root = await idbp(os.get(path));
      if (!root) throw new Error('Berkas tidak ditemukan');
      const all = [root].concat(root.type === 'dir' ? await fsTreeOf(os, path) : []);
      for (const r of all) { const p2 = np + r.path.slice(path.length); await idbp(os.put(Object.assign({}, r, { path: p2, parent: parentOf(p2), name: baseOf(p2), mime: r === root && r.type === 'file' ? (mimeOf(newName) !== 'application/octet-stream' ? mimeOf(newName) : r.mime) : r.mime }))); }
      await idbp(os.delete(IDBKeyRange.bound(path + '/', path + '/\uffff')));
      await idbp(os.delete(path));
    });
    return np;
  }
  async function fsUsage() {
    return edbTx('fs', 'readonly', (os) => new Promise((res, rej) => {
      let total = 0, files = 0, dirs = 0;
      const c = os.openCursor();
      c.onsuccess = () => { const cu = c.result; if (!cu) { res({ total, files, dirs }); return; } if (cu.value.type === 'file') { total += cu.value.size || 0; files++; } else dirs++; cu.continue(); };
      c.onerror = () => rej(c.error);
    }));
  }
  async function fsAllUnder(path) {
    return edbTx('fs', 'readonly', async (os) => { const root = path === '/' ? [] : [await idbp(os.get(path))].filter(Boolean); return root.concat(await (path === '/' ? idbp(os.getAll()) : fsTreeOf(os, path))); });
  }

  // ============================================================
  //  ZIP: buat dan baca (kompresi memakai CompressionStream bila tersedia)
  // ============================================================
  const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  async function streamBytes(stream, u8) {
    const w = stream.writable.getWriter();
    w.write(u8).catch(() => {});
    w.close().catch(() => {});
    return new Uint8Array(await new Response(stream.readable).arrayBuffer());
  }
  const deflateRaw = async (u8) => { if (!window.CompressionStream) return null; try { return await streamBytes(new CompressionStream('deflate-raw'), u8); } catch (e) { return null; } };
  const inflateRaw = (u8) => { if (!window.DecompressionStream) throw new Error('Browser ini tidak mendukung ekstraksi ZIP terkompresi'); return streamBytes(new DecompressionStream('deflate-raw'), u8); };
  async function toU8(d) {
    if (d instanceof Uint8Array) return d;
    if (d instanceof Blob) return new Uint8Array(await d.arrayBuffer());
    if (d instanceof ArrayBuffer) return new Uint8Array(d);
    return new TextEncoder().encode(String(d));
  }
  async function zipBuild(entries, onProgress) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const dt = new Date();
    const dosTime = ((dt.getHours() << 11) | (dt.getMinutes() << 5) | (dt.getSeconds() >> 1)) & 0xFFFF;
    const dosDate = ((((dt.getFullYear() - 1980) << 9) | ((dt.getMonth() + 1) << 5) | dt.getDate()) & 0xFFFF);
    let i = 0;
    for (const e of entries) {
      i++;
      if (onProgress) onProgress(i, entries.length, e.path);
      let path = e.path.replace(/^\/+/, '');
      if (e.dir && !path.endsWith('/')) path += '/';
      const name = enc.encode(path);
      const u8 = e.dir ? new Uint8Array(0) : await toU8(e.data);
      const crc = e.dir ? 0 : crc32(u8);
      let method = 0, comp = u8;
      if (!e.dir && u8.length > 64) { const d = await deflateRaw(u8); if (d && d.length < u8.length) { method = 8; comp = d; } }
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, method, true); lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, comp.length, true); lh.setUint32(22, u8.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(lh.buffer, name, comp);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true); ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, comp.length, true); ch.setUint32(24, u8.length, true); ch.setUint16(28, name.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true);
      ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, e.dir ? 0x10 : 0, true); ch.setUint32(42, offset, true);
      central.push(ch.buffer, name);
      offset += 30 + name.length + comp.length;
    }
    const cdSize = central.reduce((s, b) => s + (b.byteLength !== undefined ? b.byteLength : b.length), 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
  }
  async function zipRead(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf);
    let e = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65600); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('File ZIP tidak valid atau rusak');
    const n = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const out = [];
    const dec = new TextDecoder('utf-8');
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), size = dv.getUint32(p + 24, true);
      const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + el + cl;
      const dir = name.endsWith('/');
      out.push({ path: name.replace(/\/$/, ''), dir, size, csize, method, encrypted: !!(flags & 1),
        async data() {
          if (this.encrypted) throw new Error('ZIP terenkripsi tidak didukung');
          const ln = dv.getUint16(off + 26, true), le = dv.getUint16(off + 28, true), s = off + 30 + ln + le;
          const raw = u8.subarray(s, s + csize);
          if (method === 0) return raw.slice();
          if (method === 8) return inflateRaw(raw);
          throw new Error('Metode kompresi ' + method + ' tidak didukung');
        } });
    }
    return out;
  }


  // ============================================================
  //  ALAT: INFO DAN ANALISIS
  // ============================================================
  const toHex = (s) => {
    const m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/.exec(s || '');
    if (!m) return null;
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return null;
    return '#' + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, '0')).join('');
  };
  const kvText = (pairs) => pairs.filter(([, v]) => v != null && v !== '').map(([k, v]) => `${k}: ${v}`).join('\n');

  reg({
    id: 'device', cat: 'info', name: 'Info Perangkat dan Layar', icon: 'info', type: 'page',
    desc: 'Ukuran layar, browser, koneksi, memori, dan informasi perangkat lainnya',
    kw: 'device perangkat layar viewport user agent koneksi baterai memori',
    render(page) {
      const nav = navigator, cn = nav.connection || {};
      const rows = [
        ['Alamat', location.href], ['Judul', document.title], ['Referrer', document.referrer || '-'], ['Charset', document.characterSet], ['Status dokumen', document.readyState],
        ['User agent', nav.userAgent], ['Platform', nav.platform], ['Bahasa', nav.language],
        ['Ukuran layar', `${screen.width} x ${screen.height}`], ['Ukuran viewport', `${innerWidth} x ${innerHeight}`], ['Pixel ratio', devicePixelRatio],
        ['Orientasi', innerWidth > innerHeight ? 'landscape (lebar)' : 'portrait (tegak)'], ['Titik sentuh', nav.maxTouchPoints],
        ['Inti CPU', nav.hardwareConcurrency || '?'], ['RAM perkiraan', (nav.deviceMemory || '?') + ' GB'],
        ['Koneksi', `${cn.effectiveType || '?'}, ${cn.downlink || '?'} Mbps, RTT ${cn.rtt || '?'} ms`], ['Status jaringan', nav.onLine ? 'online' : 'offline'],
        ['Cookie aktif', nav.cookieEnabled ? 'ya' : 'tidak'], ['Skema warna gelap', matchMedia('(prefers-color-scheme: dark)').matches ? 'ya' : 'tidak'], ['Konteks aman (HTTPS)', isSecureContext ? 'ya' : 'tidak']
      ];
      const extra = h('div', { class: 'col' });
      page.append(kvTable(rows), extra, btnI('copy', 'Salin semua info', () => copyText(kvText(rows)), 'pri'));
      (async () => {
        const more = [];
        try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); more.push(['Penyimpanan terpakai', `${fmtBytes(e.usage)} dari ${fmtBytes(e.quota)}`]); } } catch (e) {}
        try { if (nav.getBattery) { const b = await nav.getBattery(); more.push(['Baterai', `${Math.round(b.level * 100)}%${b.charging ? ', sedang mengisi' : ''}`]); } } catch (e) {}
        if (more.length) { extra.append(sub('Penyimpanan dan baterai'), kvTable(more)); rows.push(...more); }
      })();
    }
  });

  reg({
    id: 'perf', cat: 'info', name: 'Performa Halaman', icon: 'clock', type: 'page',
    desc: 'Waktu muat halaman, resource terlambat dan terbesar, memori, dan jumlah elemen',
    kw: 'performa performance kecepatan muat load waktu ttfb resource lambat',
    render(page) {
      const nav = performance.getEntriesByType('navigation')[0];
      if (nav) page.append(sub('Waktu muat halaman'), kvTable([['DNS', fmtMs(nav.domainLookupEnd - nav.domainLookupStart)], ['Koneksi', fmtMs(nav.connectEnd - nav.connectStart)], ['Waktu respons pertama (TTFB)', fmtMs(nav.responseStart - nav.requestStart)],
        ['Unduh dokumen', fmtMs(nav.responseEnd - nav.responseStart)], ['DOM interaktif', fmtMs(nav.domInteractive)], ['DOMContentLoaded', fmtMs(nav.domContentLoadedEventEnd)], ['Selesai dimuat', fmtMs(nav.loadEventEnd)]]));
      const res = performance.getEntriesByType('resource');
      const sum = res.reduce((s, r) => s + (r.transferSize || 0), 0);
      page.append(sub('Ringkasan'), kvTable([['Jumlah resource', res.length], ['Total transfer', fmtBytes(sum)], ['Jumlah elemen DOM', document.querySelectorAll('*').length],
        ['Memori JS', performance.memory ? `${fmtBytes(performance.memory.usedJSHeapSize)} dari ${fmtBytes(performance.memory.jsHeapSizeLimit)}` : null]]));
      const list = (title, arr, f) => { page.append(sub(title)); arr.forEach((r) => page.append(h('div', { class: 'item wrap' }, h('div', { class: 'main' }, h('div', { class: 't1', text: f(r) }), h('div', { class: 't2 mono', text: r.name }))))); if (!arr.length) page.append(h('div', { class: 'muted', text: '(kosong)' })); };
      list('5 resource paling lambat', res.slice().sort((a, b) => b.duration - a.duration).slice(0, 5), (r) => fmtMs(r.duration));
      list('5 resource paling besar', res.slice().sort((a, b) => (b.transferSize || b.encodedBodySize || 0) - (a.transferSize || a.encodedBodySize || 0)).slice(0, 5), (r) => fmtBytes(r.transferSize || r.encodedBodySize));
    }
  });

  reg({
    id: 'forms', cat: 'info', name: 'Form dan Input', icon: 'list', type: 'page',
    desc: 'Daftar semua form dan kolom input beserta isinya, ketuk untuk memeriksa elemennya',
    kw: 'form input kolom field isian password select textarea',
    render(page) {
      const fieldRow = (x) => h('button', { type: 'button', class: 'item wrap', onclick: () => { selectElement(x); openTool('elemen'); } },
        pill(x.tagName.toLowerCase() + (x.type && x.type !== 'select-one' && x.type !== 'textarea' ? ':' + x.type : ''), 'info'),
        h('div', { class: 'main' }, h('div', { class: 't1 mono', text: x.name || x.id || '(tanpa nama)' }), h('div', { class: 't2 mono', text: x.type === 'password' ? `(tersembunyi, ${x.value.length} karakter)` : 'isi: ' + (String(x.value).slice(0, 60) || '(kosong)') })));
      const forms = Array.from(document.forms).filter((f) => !inHost(f));
      forms.forEach((f, i) => {
        page.append(h('div', { class: 'card' }, h('h3', { text: `Form ${i + 1}: ${(f.method || 'get').toUpperCase()} ke ${f.getAttribute('action') || '(halaman ini)'}` }),
          h('div', { class: 'list' }, Array.from(f.querySelectorAll('input,select,textarea,button')).map(fieldRow))));
      });
      const loose = Array.from(document.querySelectorAll('input,select,textarea')).filter((x) => !x.form && !inHost(x));
      if (loose.length) page.append(h('div', { class: 'card' }, h('h3', { text: 'Input di luar form' }), h('div', { class: 'list' }, loose.map(fieldRow))));
      if (!forms.length && !loose.length) page.append(empty('Tidak ada form atau input di halaman ini.'));
    }
  });

  reg({
    id: 'meta', cat: 'info', name: 'Meta dan SEO', icon: 'search2', type: 'page',
    desc: 'Judul, deskripsi, tag Open Graph, struktur heading, dan pemeriksaan dasar SEO',
    kw: 'meta seo og open graph twitter heading title deskripsi canonical',
    render(page) {
      const m = (sel, attr) => { const e = document.querySelector(sel); return e ? e.getAttribute(attr || 'content') : null; };
      const title = document.title;
      const desc = m('meta[name="description"]');
      page.append(sub('Dasar'), kvTable([
        ['Judul', title ? `${title} (${title.length} karakter)` : 'TIDAK ADA'], ['Deskripsi', desc ? `${desc} (${desc.length} karakter)` : 'TIDAK ADA'],
        ['Canonical', m('link[rel="canonical"]', 'href')], ['Bahasa (lang)', document.documentElement.lang || 'TIDAK ADA'], ['Charset', document.characterSet],
        ['Viewport', m('meta[name="viewport"]') || 'TIDAK ADA'], ['Robots', m('meta[name="robots"]')], ['Ikon situs', m('link[rel~="icon"]', 'href')], ['Warna tema', m('meta[name="theme-color"]')]]));
      const og = Array.from(document.querySelectorAll('meta[property^="og:"],meta[name^="twitter:"]')).map((e) => [e.getAttribute('property') || e.getAttribute('name'), e.content]);
      if (og.length) page.append(sub('Open Graph dan Twitter'), kvTable(og));
      const imgs = Array.from(document.images);
      page.append(sub('Pemeriksaan cepat'), kvTable([
        ['Jumlah H1', document.querySelectorAll('h1').length + (document.querySelectorAll('h1').length === 1 ? ' (baik)' : ' (sebaiknya tepat 1)')],
        ['Gambar tanpa teks alt', imgs.filter((i) => !i.hasAttribute('alt')).length + ' dari ' + imgs.length], ['Jumlah tautan', document.links.length], ['Skrip', document.scripts.length], ['Stylesheet', document.styleSheets.length]]));
      const hs = Array.from(document.querySelectorAll('h1,h2,h3,h4')).filter((e) => !inHost(e));
      page.append(sub('Struktur heading'));
      if (!hs.length) page.append(h('div', { class: 'muted', text: 'Tidak ada heading.' }));
      hs.slice(0, 80).forEach((e) => page.append(h('div', { class: 'item', style: { marginLeft: (+e.tagName[1] - 1) * 0.8 + 'em', width: 'calc(100% - ' + (+e.tagName[1] - 1) * 0.8 + 'em)' } }, pill(e.tagName, 'ac'), h('div', { class: 'main' }, h('div', { class: 't1', text: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 90) || '(kosong)' })))));
    }
  });

  reg({
    id: 'warna', cat: 'info', name: 'Palet Warna Halaman', icon: 'palette', type: 'page',
    desc: 'Kumpulkan warna yang dipakai halaman, urut dari yang paling sering muncul',
    kw: 'warna color palet hex rgb desain tema',
    render(page) {
      const cnt = new Map();
      const els = Array.from(document.querySelectorAll('body, body *')).filter((e) => !inHost(e)).slice(0, 3000);
      els.forEach((el) => {
        let cs;
        try { cs = getComputedStyle(el); } catch (e) { return; }
        [['Teks', cs.color], ['Latar', cs.backgroundColor], ['Garis', parseFloat(cs.borderTopWidth) > 0 ? cs.borderTopColor : null]].forEach(([role, c]) => {
          const hex = toHex(c);
          if (!hex) return;
          const o = cnt.get(hex) || { n: 0, roles: new Set() };
          o.n++; o.roles.add(role); cnt.set(hex, o);
        });
      });
      const sorted = [...cnt.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 40);
      page.append(h('div', { class: 'muted', text: `${sorted.length} warna teratas dari ${els.length} elemen. Ketuk untuk menyalin kode warna.` }));
      if (!sorted.length) page.append(empty('Tidak ada warna yang terbaca.'));
      sorted.forEach(([hex, o]) => page.append(h('button', { type: 'button', class: 'item', onclick: () => copyText(hex) },
        h('span', { class: 'swatch', style: { background: hex } }), h('div', { class: 'main' }, h('div', { class: 't1 mono', text: hex.toUpperCase() }), h('div', { class: 't2', text: [...o.roles].join(', ') })), pill(o.n + 'x', ''))));
    }
  });

  reg({
    id: 'font', cat: 'info', name: 'Font Halaman', icon: 'type', type: 'page',
    desc: 'Lihat font, ukuran, dan ketebalan teks yang dipakai halaman',
    kw: 'font huruf typography ukuran teks family weight',
    render(page) {
      const fam = new Map(), size = new Map();
      const els = Array.from(document.querySelectorAll('body, body *')).filter((e) => !inHost(e) && e.childNodes.length && Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())).slice(0, 3000);
      els.forEach((el) => {
        const cs = getComputedStyle(el);
        const f = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim() + ' (' + cs.fontWeight + ')';
        fam.set(f, (fam.get(f) || 0) + 1);
        size.set(cs.fontSize, (size.get(cs.fontSize) || 0) + 1);
      });
      const draw = (title, map, mono) => {
        page.append(sub(title));
        [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, n]) => page.append(h('div', { class: 'item' }, h('div', { class: 'main' }, h('div', { class: 't1' + (mono ? ' mono' : ''), text: k })), pill(n + ' elemen', ''))));
      };
      page.append(h('div', { class: 'muted', text: `Dihitung dari ${els.length} elemen yang berisi teks.` }));
      draw('Font dan ketebalan', fam);
      draw('Ukuran teks', size, true);
      const faces = Array.from(document.fonts || []).map((f) => `${f.family} (${f.status})`);
      if (faces.length) { page.append(sub('Font yang dimuat (@font-face)')); faces.slice(0, 30).forEach((f) => page.append(h('div', { class: 'item' }, h('div', { class: 'main' }, h('div', { class: 't1', text: f }))))); }
    }
  });

  reg({
    id: 'izin', cat: 'info', name: 'Status Izin Browser', icon: 'shield', type: 'page',
    desc: 'Periksa izin lokasi, notifikasi, kamera, mikrofon, dan clipboard untuk situs ini',
    kw: 'izin permission lokasi kamera mikrofon notifikasi clipboard geolocation',
    render(page) {
      const names = [['geolocation', 'Lokasi'], ['notifications', 'Notifikasi'], ['camera', 'Kamera'], ['microphone', 'Mikrofon'], ['clipboard-read', 'Baca clipboard'], ['clipboard-write', 'Tulis clipboard'], ['persistent-storage', 'Penyimpanan permanen'], ['push', 'Push'], ['midi', 'MIDI']];
      const box = h('div', { class: 'list' }, h('div', { class: 'muted', text: 'Memeriksa...' }));
      page.append(box);
      (async () => {
        box.replaceChildren();
        for (const [n, l] of names) {
          let st = 'tidak didukung', cls = '';
          try { const r = await navigator.permissions.query({ name: n }); st = { granted: 'diizinkan', denied: 'ditolak', prompt: 'akan ditanya' }[r.state] || r.state; cls = r.state === 'granted' ? 'ok' : r.state === 'denied' ? 'bad' : 'warn'; } catch (e) {}
          box.append(h('div', { class: 'item' }, h('div', { class: 'main' }, h('div', { class: 't1', text: l }), h('div', { class: 't2 mono', text: n })), pill(st, cls)));
        }
      })();
    }
  });


  // ============================================================
  //  HALAMAN PRIVASI
  // ============================================================
  reg({
    id: 'privasi', cat: 'privasi', name: 'Pusat Privasi', short: 'Pusat Privasi', icon: 'shield', type: 'page',
    desc: 'Atur semua perlindungan sekaligus dan lihat apa saja yang dicoba diintip halaman',
    kw: 'privasi pusat anti spy intip keamanan preset lokasi palsu catatan',
    render(page) {
      const sumBox = h('div', { class: 'card' });
      const listBox = h('div', { class: 'list' });
      const tapBox = h('div', { class: 'card' });
      const logBox = h('div', { class: 'col' });
      const FAKES = [['Jakarta', -6.2088, 106.8456], ['Surabaya', -7.2575, 112.7521], ['Tokyo', 35.6762, 139.6503], ['London', 51.5072, -0.1276], ['New York', 40.7128, -74.006]];

      function drawSummary() {
        const ids = privIds();
        const on = ids.filter((id) => tog[id]).length;
        const total = Object.values(priv.counts).reduce((a, b) => a + b, 0);
        sumBox.replaceChildren(
          h('div', { class: 'row between' }, h('h3', { text: on + ' dari ' + ids.length + ' perlindungan aktif' }), pill(total + ' kejadian', total ? 'warn' : '')),
          h('div', { class: 'muted', text: 'Kejadian adalah jumlah percobaan halaman memakai fitur sensitif yang tertangkap sejak DevTools dibuka.' }),
          h('div', { class: 'row' },
            btn('Seimbang', () => applyPreset(PRESET_SEIMBANG, 0), 'sm pri'),
            btn('Ketat', () => applyPreset(PRESET_KETAT, 2), 'sm ok'),
            btn('Matikan semua', () => applyPreset([], 0), 'sm bad')),
          h('div', { class: 'muted', text: 'Seimbang aman untuk kebanyakan situs. Ketat juga menyembunyikan ketukan, ketikan, status tab, dan WebRTC, jadi sebagian situs bisa tidak berfungsi normal.' }));
      }
      function drawList() {
        listBox.replaceChildren(...TOOLS.filter((t) => t.priv).map((t) => h('button', { type: 'button', class: 'item', role: 'switch', 'aria-checked': String(!!tog[t.id]), onclick: () => setToggle(t.id, !tog[t.id]) },
          ic(t.icon), h('div', { class: 'main' }, h('div', { class: 't1', style: { whiteSpace: 'normal' }, text: t.name }), h('div', { class: 't2', style: { whiteSpace: 'normal' }, text: t.desc })), h('span', { class: 'sw' + (tog[t.id] ? ' on' : '') }))));
      }
      function drawTap() {
        const lvl = chipRow(TAP_LABELS, cfg.tapLevel, (v) => { cfg.tapLevel = v; saveCfg(); guardReinstall('tap'); showToast('Tingkat anti ketukan diubah'); }, 'chips');
        tapBox.replaceChildren(h('h3', { text: 'Tingkat Anti Pelacak Ketukan' }), lvl,
          h('div', { class: 'muted', text: 'Gerakan saja: aman untuk hampir semua situs. Tambah sentuhan dan ketikan: tombol tetap bisa diketuk tetapi pintasan papan ketik dan sebagian game bisa rusak. Semua termasuk klik: halaman tidak bisa bereaksi sama sekali, cocok hanya untuk membaca halaman yang mencurigakan.' }));
      }
      function drawLog() {
        logBox.replaceChildren();
        const items = priv.log.slice(-40).reverse();
        const counts = Object.entries(priv.counts).sort((a, b) => b[1] - a[1]);
        if (counts.length) logBox.append(kvTable(counts.map(([k, v]) => [k, v + 'x'])));
        if (!items.length) { logBox.append(empty('Belum ada percobaan yang tertangkap. Aktifkan "Pantau Siapa yang Mengintip" untuk mencatat tanpa memblokir.')); return; }
        items.forEach((e) => logBox.append(h('div', { class: 'item wrap' }, pill(e.blocked ? 'diblokir' : 'terdeteksi', e.blocked ? 'ok' : 'warn'),
          h('div', { class: 'main' }, h('div', { class: 't1', text: e.cat }), h('div', { class: 't2 mono', text: e.detail || '-' })), h('span', { class: 'muted', text: timeStr(e.t) }))));
      }

      const latIn = input({ type: 'number', step: 'any', placeholder: 'Lintang', value: fakeOn() ? cfg.fakeLoc.lat : '' });
      const lngIn = input({ type: 'number', step: 'any', placeholder: 'Bujur', value: fakeOn() ? cfg.fakeLoc.lng : '' });
      const locStatus = h('div', { class: 'muted', text: fakeOn() ? `Lokasi palsu aktif: ${cfg.fakeLoc.lat}, ${cfg.fakeLoc.lng}` : 'Lokasi palsu mati. Permintaan lokasi akan ditolak.' });
      const setFake = (la, ln) => { cfg.fakeLoc = la == null ? null : { lat: la, lng: ln }; saveCfg(); latIn.value = la == null ? '' : la; lngIn.value = ln == null ? '' : ln; locStatus.textContent = la == null ? 'Lokasi palsu mati. Permintaan lokasi akan ditolak.' : `Lokasi palsu aktif: ${la}, ${ln}`; };
      const locCard = h('div', { class: 'card' }, h('h3', { text: 'Lokasi palsu (untuk Anti Pelacak Lokasi)' }),
        h('div', { class: 'chips' }, [h('button', { type: 'button', class: 'chip', text: 'Tolak saja', onclick: () => setFake(null, null) })].concat(FAKES.map(([n, la, ln]) => h('button', { type: 'button', class: 'chip', text: n, onclick: () => setFake(la, ln) })))),
        h('div', { class: 'row nw' }, latIn, lngIn, btn('Pakai', () => { const la = parseFloat(latIn.value), ln = parseFloat(lngIn.value); if (isFinite(la) && isFinite(ln)) setFake(la, ln); else showToast('Isi lintang dan bujur dengan angka'); }, 'sm')), locStatus);

      const autoRow = switchRow('Aktifkan otomatis saat script dijalankan', cfg.autoPriv, (v) => { cfg.autoPriv = v; if (v) cfg.autoOn = privIds().filter((id) => tog[id]); saveCfg(); }, 'Perlindungan yang sedang aktif diingat dan dipasang lagi tiap script ini dijalankan');

      const optsBox = h('div', { class: 'col' });
      const profBox = h('div', { class: 'card' });
      const reapply = (id) => { if (tog[id]) { setToggle(id, false, true); setToggle(id, true, true); } };
      function drawOpts() {
        const sw = (label, key, desc, after) => switchRow(label, !!cfg[key], (v) => { cfg[key] = v; saveCfg(); if (after) after(); }, desc);
        optsBox.replaceChildren(
          sw('Tampilkan notifikasi saat permintaan ditolak', 'privToast', 'Muncul pesan singkat, misalnya "Permintaan lokasi ditolak"'),
          h('div', { class: 'card' }, h('h3', { text: 'Saat keluar aplikasi atau tab' }),
            sw('Tetap tertutup sampai diketuk', 'leaveLock', 'Layar tidak terbuka sendiri saat Anda kembali'),
            sw('Samarkan judul dan ikon tab', 'leaveTitle', 'Judul tab menjadi "Tab" selama Anda pergi'),
            sw('Jeda video dan audio', 'leavePause'),
            sw('Juga saat jendela kehilangan fokus', 'leaveBlur', 'Berguna di komputer. Bisa mengganggu bila halaman memakai iframe', () => reapply('keluar-aman')),
            h('div', { class: 'muted', text: 'Aktifkan saklar "Anti Intip Keluar" agar perlindungan ini berjalan. Hasil pada daftar aplikasi terbaru tergantung browser.' })),
          h('div', { class: 'card' }, h('h3', { text: 'Pengaman pindah halaman' }),
            chipRow([['waspada', 'Waspada'], ['luar', 'Semua ke situs lain'], ['semua', 'Semua perpindahan']], cfg.navMode || 'waspada', (v) => { cfg.navMode = v; saveCfg(); }, 'chips'),
            h('div', { class: 'muted', text: 'Waspada: tanya bila halaman berpindah sendiri ke situs lain atau ke alamat iklan, atau bila Anda mengetuk tautan iklan. Semua ke situs lain: tanya setiap kali tujuan beda situs. Semua perpindahan: tanya untuk semua alamat baru. Perpindahan lewat tombol kembali dan muat ulang tidak ditanya.' }),
            h('div', { class: 'row' }, btn('Hapus daftar tolak sesi ini', () => { navg.denied.clear(); showToast('Daftar dikosongkan'); }, 'sm'), pill(navg.blocked + ' perpindahan ditolak', navg.blocked ? 'ok' : ''))),
          h('div', { class: 'card' }, h('h3', { text: 'Pemblokir iklan' }),
            sw('Sembunyikan kotak iklan', 'adCosmetic', null, () => guardReinstall('ads')),
            sw('Blokir popup iklan', 'adPopup', 'Popup tanpa ketukan Anda atau ke alamat iklan ditolak', () => guardReinstall('ads')),
            sw('Hapus lapisan klik tak terlihat', 'adOverlay', 'Lapisan transparan yang menangkap ketukan lalu membuka iklan', () => guardReinstall('ads')),
            h('div', { class: 'muted', text: 'Tambahkan domain iklan sendiri lewat Pemindai Pelacak.' })));
      }
      function drawProfiles() {
        const cur = profileFor(location.hostname);
        profBox.replaceChildren(h('h3', { text: 'Profil privasi per situs' }),
          h('div', { class: 'muted', text: 'Profil menyalakan perlindungan tertentu otomatis saat Anda membuka situs yang cocok. Situs ini: ' + location.hostname + (cur ? ' (profil "' + cur.name + '" berlaku)' : ' (belum ada profil)') }),
          ...cfg.profiles.map((p, i) => {
            const dom = input({ value: p.match.join(', '), placeholder: 'domain, dipisah koma' });
            return h('div', { class: 'card', style: { background: 'var(--bg3)' } },
              h('div', { class: 'row between' }, h('b', { text: p.name }), pill(p.ids.length + ' perlindungan', 'ac')),
              p.note ? h('div', { class: 'muted', text: p.note }) : null,
              field('Berlaku untuk situs', dom),
              h('div', { class: 'row' },
                btn(p.enabled ? 'Aktif' : 'Mati', () => { p.enabled = !p.enabled; saveCfg(); drawProfiles(); }, 'sm ' + (p.enabled ? 'ok' : '')),
                btn('Simpan situs', () => { p.match = dom.value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean); saveCfg(); showToast('Profil disimpan'); drawProfiles(); }, 'sm'),
                btn('Terapkan sekarang', () => { applyProfile(p); }, 'sm pri'),
                btn('Hapus', () => { cfg.profiles.splice(i, 1); saveCfg(); drawProfiles(); }, 'sm bad')));
          }),
          btn('Buat profil untuk situs ini dari pengaturan sekarang', () => {
            const ids = privIds().filter((id) => tog[id]);
            if (!ids.length) { showToast('Nyalakan dulu perlindungan yang diinginkan'); return; }
            const host = location.hostname;
            const ex = cfg.profiles.find((p) => p.match.includes(host));
            if (ex) { ex.ids = ids; ex.enabled = true; } else cfg.profiles.push({ id: 'p' + Date.now(), name: host, match: [host], ids, enabled: true, note: '' });
            saveCfg(); showToast('Profil disimpan untuk ' + host); drawProfiles();
          }, 'sm pri'));
      }
      const sync = () => { drawSummary(); drawList(); };
      toggleSubs.add(sync);
      priv.subs.add(drawLog);
      page.append(sumBox, sub('Semua perlindungan'), listBox, tapBox, optsBox, profBox, locCard, autoRow,
        note('Catatan jujur: Edge DevTools berjalan di dalam halaman yang sama. Perlindungan paling kuat bila script dijalankan sebelum halaman memuat skripnya (misalnya lewat userscript yang berjalan di awal) dengan opsi aktifkan otomatis di atas. Listener atau skrip yang sudah terpasang sebelum script ini dijalankan tidak bisa dicabut, tetapi anti ketukan tetap memutus event yang sampai ke mereka.', true),
        h('div', { class: 'row' }, btnI('radar', 'Pindai pelacak', () => openTool('pelacak'), 'sm'), btnI('fingerprint', 'Samarkan identitas', () => openTool('identitas'), 'sm'), btnI('shield', 'Audit keamanan', () => openTool('audit'), 'sm')),
        h('div', { class: 'row between' }, sub('Catatan pengintai'), btn('Hapus catatan', () => { priv.log.length = 0; priv.counts = {}; priv.last = {}; setBadge('privasi', ''); drawLog(); drawSummary(); }, 'sm bad')), logBox);
      drawSummary(); drawList(); drawTap(); drawLog(); drawOpts(); drawProfiles();
      return () => { toggleSubs.delete(sync); priv.subs.delete(drawLog); };
    }
  });

  // --- Pemindai pelacak ---
  reg({
    id: 'pelacak', cat: 'privasi', name: 'Pemindai Pelacak dan Iklan', short: 'Pemindai Pelacak', icon: 'radar', type: 'page',
    desc: 'Cari pelacak, iklan, dan domain pihak ketiga yang dipakai halaman ini',
    kw: 'pelacak tracker iklan ads pihak ketiga domain pindai analytics',
    render(page) {
      const out = h('div', { class: 'col' });
      function scan() {
        out.replaceChildren();
        const hosts = new Map();
        const addUrl = (u) => {
          try {
            const x = new URL(u, location.href);
            if (x.protocol !== 'http:' && x.protocol !== 'https:') return;
            const e = hosts.get(x.hostname) || { n: 0, tr: null };
            e.n++;
            if (!e.tr) e.tr = matchTracker(x.href);
            hosts.set(x.hostname, e);
          } catch (er) {}
        };
        document.querySelectorAll('script[src],img[src],iframe[src],link[href],source[src],video[src],audio[src]').forEach((el) => { if (!inHost(el)) addUrl(el.src || el.href); });
        performance.getEntriesByType('resource').forEach((r) => addUrl(r.name));
        const me = location.hostname;
        const third = [...hosts.entries()].filter(([hn]) => hn !== me && !hn.endsWith('.' + me) && !me.endsWith('.' + hn));
        const trackers = third.filter(([, e]) => e.tr).sort((a, b) => b[1].n - a[1].n);
        const others = third.filter(([, e]) => !e.tr).sort((a, b) => b[1].n - a[1].n);
        const keys = [];
        [localStorage, sessionStorage].forEach((s) => { try { Object.keys(s).forEach((k) => { if (/^(_ga|_gid|_fbp|_fbc|ajs_|mp_|amplitude|hj|_hj|optimizely|__utm|_clck|_clsk|intercom|mixpanel)/i.test(k)) keys.push(k); }); } catch (e) {} });
        const ck = document.cookie ? document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((k) => /^(_ga|_gid|_fbp|_fbc|__utm|_clck|_clsk|hjSession|_hj|ajs_|mp_)/i.test(k)) : [];
        out.append(kvTable([['Domain pihak ketiga', third.length], ['Pelacak dikenal', trackers.length], ['Penyimpanan pelacak', keys.length + ck.length]]));
        if (!tog['blok-pelacak']) out.append(note('Blokir Pelacak belum aktif. Aktifkan agar pelacak baru yang dimuat halaman diblokir.', true), btnI('shield', 'Aktifkan Blokir Pelacak', () => { setToggle('blok-pelacak', true); scan(); }, 'pri'));
        out.append(sub('Pelacak dan iklan dikenal'));
        if (!trackers.length) out.append(h('div', { class: 'muted', text: 'Tidak ada pelacak dikenal yang terdeteksi.' }));
        trackers.forEach(([hn, e]) => out.append(h('div', { class: 'item wrap' }, pill(e.tr.cat, 'bad'), h('div', { class: 'main' }, h('div', { class: 't1 mono', text: hn }), h('div', { class: 't2', text: e.n + ' sumber daya' })))));
        out.append(sub('Domain pihak ketiga lainnya'));
        if (!others.length) out.append(h('div', { class: 'muted', text: 'Tidak ada.' }));
        others.slice(0, 60).forEach(([hn, e]) => out.append(h('div', { class: 'item wrap' }, h('div', { class: 'main' }, h('div', { class: 't1 mono', text: hn }), h('div', { class: 't2', text: e.n + ' sumber daya' })),
          btn('Blokir', () => { if (!trkCustom.includes(hn)) { trkCustom.push(hn); LS.set('trk_custom', trkCustom); } showToast(hn + ' ditambahkan ke daftar blokir'); scan(); }, 'sm bad'))));
        if (keys.length || ck.length) { out.append(sub('Jejak pelacak di penyimpanan')); out.append(h('pre', { class: 'code', text: keys.map((k) => 'storage: ' + k).concat(ck.map((k) => 'cookie: ' + k)).join('\n') }), btnI('trash', 'Hapus jejak ini', () => { keys.forEach((k) => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {} }); ck.forEach((k) => { document.cookie = `${k}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`; }); showToast('Jejak dihapus'); scan(); }, 'sm bad')); }
        const ta = area({ rows: 4, value: trkCustom.join('\n'), placeholder: 'contoh: pelacak.contoh.com' });
        out.append(sub('Daftar blokir tambahan'), h('div', { class: 'card' }, field('Satu domain per baris', ta), btn('Simpan daftar', () => { trkCustom = ta.value.split('\n').map((s) => s.trim().toLowerCase()).filter(Boolean); LS.set('trk_custom', trkCustom); showToast('Daftar disimpan'); }, 'sm ok')));
      }
      page.append(btnI('refresh', 'Pindai ulang', scan, 'sm'), out);
      scan();
    }
  });

  // --- Samarkan identitas browser ---
  const UA_PRESETS = [
    ['Chrome Windows', { ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', platform: 'Win32', vendor: 'Google Inc.' }],
    ['Safari iPhone', { ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1', platform: 'iPhone', vendor: 'Apple Computer, Inc.' }],
    ['Chrome Android', { ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36', platform: 'Linux armv81', vendor: 'Google Inc.' }],
    ['Firefox Linux', { ua: 'Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0', platform: 'Linux x86_64', vendor: '' }]
  ];
  let idP = null, idName = '';
  function applyIdentity(o, name) {
    if (idP) { idP.restore(); idP = null; }
    idName = '';
    if (!o) return;
    idP = patcher();
    const N = Navigator.prototype;
    const defs = { userAgent: o.ua, appVersion: o.ua.replace(/^Mozilla\//, ''), platform: o.platform, vendor: o.vendor, hardwareConcurrency: 4, deviceMemory: 8, language: 'en-US', userAgentData: undefined };
    Object.entries(defs).forEach(([k, v]) => idP.accessor(N, k, () => function () { return v; }));
    idP.accessor(N, 'languages', () => function () { return Object.freeze(['en-US', 'en']); });
    idName = name || 'Kustom';
    setBadge('identitas', 'ON');
  }
  onCleanup(() => { if (idP) idP.restore(); });
  reg({
    id: 'identitas', cat: 'privasi', name: 'Samarkan Identitas Browser', short: 'Identitas Browser', icon: 'fingerprint', type: 'page',
    desc: 'Ubah user agent, platform, dan info perangkat yang terlihat oleh JavaScript halaman',
    kw: 'user agent ua identitas browser perangkat samar palsu platform',
    render(page) {
      const status = h('div', { class: 'muted' });
      const ua = area({ rows: 3, placeholder: 'User agent kustom' });
      const pf = input({ placeholder: 'Platform, misalnya Win32' });
      const upd = () => { status.textContent = idP ? 'Identitas dipalsukan: ' + idName : 'Identitas asli sedang dipakai'; };
      page.append(note('Hanya mengubah apa yang dibaca oleh JavaScript di halaman. Header yang dikirim browser ke server tidak berubah. Halaman perlu dimuat ulang oleh Anda bila ingin memicu deteksi ulang.'),
        h('div', { class: 'card' }, h('h3', { text: 'Pilih identitas' }), h('div', { class: 'chips' }, UA_PRESETS.map(([n, o]) => h('button', { type: 'button', class: 'chip', text: n, onclick: () => { applyIdentity(o, n); upd(); showToast('Identitas: ' + n); } }))),
          h('div', { class: 'row' }, btn('Kembalikan identitas asli', () => { applyIdentity(null); setBadge('identitas', ''); upd(); showToast('Identitas dikembalikan'); }, 'sm bad')), status),
        h('div', { class: 'card' }, h('h3', { text: 'Kustom' }), field('User agent', ua), field('Platform', pf),
          btn('Terapkan', () => { if (!ua.value.trim()) { showToast('Isi user agent dulu'); return; } applyIdentity({ ua: ua.value.trim(), platform: pf.value.trim() || 'Win32', vendor: '' }, 'Kustom'); upd(); showToast('Identitas kustom diterapkan'); }, 'sm pri')),
        sub('Saat ini terlihat oleh halaman'), kvTable([['userAgent', navigator.userAgent], ['platform', navigator.platform], ['hardwareConcurrency', navigator.hardwareConcurrency], ['language', navigator.language]]));
      upd();
    }
  });

  // --- Audit keamanan ---
  reg({
    id: 'audit', cat: 'privasi', name: 'Audit Keamanan Halaman', short: 'Audit Keamanan', icon: 'lock', type: 'page',
    desc: 'Periksa HTTPS, konten campuran, form, skrip luar, cookie, dan data sensitif di penyimpanan',
    kw: 'audit keamanan security https mixed content form cookie token skrip iframe',
    render(page) {
      const rows = [];
      const add = (st, title, detail) => rows.push([st, title, detail]);
      const https = location.protocol === 'https:';
      add(https ? 'ok' : 'bad', 'Koneksi HTTPS', https ? 'Halaman memakai HTTPS.' : 'Halaman memakai ' + location.protocol + ' sehingga data bisa disadap.');
      const res = performance.getEntriesByType('resource').map((r) => r.name);
      const mixed = https ? res.filter((u) => u.startsWith('http://')) : [];
      add(mixed.length ? 'bad' : 'ok', 'Konten campuran', mixed.length ? mixed.length + ' sumber daya dimuat lewat HTTP, contoh: ' + mixed[0] : 'Tidak ada sumber daya HTTP di halaman HTTPS.');
      const pw = Array.from(document.querySelectorAll('input[type=password]')).filter((x) => !inHost(x));
      add(pw.length && !https ? 'bad' : 'ok', 'Kolom password', pw.length ? pw.length + ' kolom password' + (https ? ' (di halaman HTTPS)' : ' di halaman yang tidak aman') : 'Tidak ada kolom password.');
      const badForms = Array.from(document.forms).filter((f) => !inHost(f) && /^http:/i.test(f.action || '') && https);
      add(badForms.length ? 'bad' : 'ok', 'Form', badForms.length ? badForms.length + ' form mengirim data lewat HTTP.' : document.forms.length + ' form, tidak ada yang mengirim lewat HTTP.');
      const ext = Array.from(document.scripts).filter((s) => { try { return s.src && new URL(s.src).origin !== location.origin; } catch (e) { return false; } });
      const noSri = ext.filter((s) => !s.integrity);
      add(noSri.length ? 'warn' : 'ok', 'Skrip dari domain lain', ext.length + ' skrip luar, ' + noSri.length + ' tanpa pengecekan integritas (SRI).');
      const fr = Array.from(document.querySelectorAll('iframe')).filter((f) => { try { return !inHost(f) && f.src && new URL(f.src).origin !== location.origin && !f.hasAttribute('sandbox'); } catch (e) { return false; } });
      add(fr.length ? 'warn' : 'ok', 'Iframe dari domain lain', fr.length ? fr.length + ' iframe tanpa atribut sandbox.' : 'Tidak ada iframe luar tanpa sandbox.');
      const tb = Array.from(document.querySelectorAll('a[target=_blank]')).filter((a) => !inHost(a) && !/noopener|noreferrer/.test(a.rel || ''));
      add(tb.length ? 'warn' : 'ok', 'Tautan tab baru', tb.length ? tb.length + ' tautan target=_blank tanpa rel=noopener.' : 'Semua tautan tab baru aman.');
      const cookies = document.cookie ? document.cookie.split(';').length : 0;
      add(cookies ? 'warn' : 'ok', 'Cookie yang bisa dibaca skrip', cookies ? cookies + ' cookie tanpa HttpOnly, bisa dicuri skrip lain bila ada celah XSS.' : 'Tidak ada cookie yang terbaca skrip.');
      const sens = [];
      [localStorage, sessionStorage].forEach((s, i) => { try { Object.keys(s).forEach((k) => { if (k.startsWith(OWN_PREFIX)) return; const v = s.getItem(k) || ''; if (/(token|secret|passw|apikey|api_key|auth|session|jwt|bearer)/i.test(k) || /^eyJ[\w-]+\.[\w-]+\./.test(v)) sens.push((i ? 'session: ' : 'local: ') + k); }); } catch (e) {} });
      add(sens.length ? 'warn' : 'ok', 'Data sensitif di penyimpanan', sens.length ? sens.length + ' key tampak sensitif: ' + sens.slice(0, 6).join(', ') : 'Tidak ada key yang tampak seperti token atau rahasia.');
      const bad = rows.filter((r) => r[0] === 'bad').length, warn = rows.filter((r) => r[0] === 'warn').length;
      page.append(h('div', { class: 'card' }, h('h3', { text: bad ? 'Ada masalah serius' : warn ? 'Ada hal yang perlu diperhatikan' : 'Tidak ada masalah yang terdeteksi' }), h('div', { class: 'muted', text: `${bad} masalah, ${warn} peringatan, ${rows.length - bad - warn} aman. Pemeriksaan ini hanya dari sisi halaman, header keamanan server tidak bisa dibaca di sini.` })),
        h('div', { class: 'list' }, rows.map(([st, t, d]) => h('div', { class: 'item wrap' }, pill(st === 'ok' ? 'aman' : st === 'warn' ? 'perhatian' : 'bahaya', st), h('div', { class: 'main' }, h('div', { class: 't1', style: { whiteSpace: 'normal' }, text: t }), h('div', { class: 't2', text: d }))))));
    }
  });


  // ============================================================
  //  ALAT TAMBAHAN
  // ============================================================

  // --- Kecepatan waktu halaman ---
  const spd = { s: 1, on: false, p: null, realNow: null, realDate: null, bReal: 0, bVirt: 0, dReal: 0, dVirt: 0 };
  function setSpeed(s) {
    s = Math.max(0.05, Math.min(20, +s || 1));
    if (s === 1) { if (spd.p) { spd.p.restore(); spd.p = null; } spd.on = false; spd.s = 1; setBadge('kecepatan', ''); return; }
    if (!spd.on) {
      spd.realNow = performance.now.bind(performance);
      spd.realDate = Date.now.bind(Date);
      spd.bReal = spd.bVirt = spd.realNow();
      spd.dReal = spd.dVirt = spd.realDate();
      spd.s = 1;
      const vnow = () => spd.bVirt + (spd.realNow() - spd.bReal) * spd.s;
      const vdate = () => spd.dVirt + (spd.realDate() - spd.dReal) * spd.s;
      const p = patcher();
      spd.p = p;
      p.method(Performance.prototype, 'now', () => function () { return vnow(); });
      p.method(Date, 'now', () => function () { return vdate(); });
      p.value(window, 'setTimeout', (orig) => function (fn, ms) { const a = Array.from(arguments); a[1] = (+ms || 0) / spd.s; return orig.apply(window, a); });
      p.value(window, 'setInterval', (orig) => function (fn, ms) { const a = Array.from(arguments); a[1] = (+ms || 0) / spd.s; return orig.apply(window, a); });
      p.value(window, 'requestAnimationFrame', (orig) => function (cb) { return orig.call(window, () => cb(vnow())); });
      spd.on = true;
    } else {
      const rn = spd.realNow(), dn = spd.realDate();
      spd.bVirt += (rn - spd.bReal) * spd.s; spd.bReal = rn;
      spd.dVirt += (dn - spd.dReal) * spd.s; spd.dReal = dn;
    }
    spd.s = s;
    setBadge('kecepatan', s + 'x');
  }
  onCleanup(() => { if (spd.p) { spd.p.restore(); spd.p = null; } });
  reg({
    id: 'kecepatan', cat: 'alat', name: 'Kecepatan Waktu Halaman', short: 'Kecepatan Waktu', icon: 'speed', type: 'page',
    desc: 'Percepat atau perlambat waktu di halaman (timer, animasi, dan game berbasis waktu)',
    kw: 'kecepatan waktu speed timer game cepat lambat slow motion',
    render(page) {
      const st = h('div', { class: 'muted' });
      const num = input({ type: 'number', step: 'any', min: 0.05, max: 20, placeholder: 'contoh: 2.5', value: spd.s !== 1 ? spd.s : '' });
      const upd = () => { st.textContent = spd.on ? `Kecepatan sekarang ${spd.s}x` : 'Kecepatan normal (1x)'; };
      const go = (v) => { setSpeed(v); upd(); showToast(v === 1 ? 'Waktu kembali normal' : 'Waktu berjalan ' + v + 'x'); };
      page.append(note('Mengubah setTimeout, setInterval, requestAnimationFrame, performance.now, dan Date.now. Hanya timer yang dibuat setelah fitur ini aktif yang terpengaruh, jadi mulai ulang game atau animasinya bila perlu. Server tidak ikut berubah.'),
        h('div', { class: 'card' }, h('h3', { text: 'Pilih kecepatan' }),
          h('div', { class: 'chips' }, [0.25, 0.5, 1, 2, 3, 5, 10].map((v) => h('button', { type: 'button', class: 'chip', text: v + 'x', onclick: () => go(v) }))),
          h('div', { class: 'row nw' }, num, btn('Terapkan', () => { const v = parseFloat(num.value); if (isFinite(v) && v > 0) go(v); else showToast('Isi angka lebih dari 0'); }, 'sm pri')), st));
      upd();
    }
  });

  // --- Pantau dan kunci nilai variabel ---
  const watches = [];
  let lockTimer = null;
  const evalExpr = (ex) => (0, eval)('(' + ex + '\n)');
  const assignExpr = (ex, valSrc) => (0, eval)(`${ex} = (${valSrc}\n)`);
  function syncLock() {
    const any = watches.some((w) => w.locked);
    if (any && !lockTimer) lockTimer = setInterval(() => watches.forEach((w) => { if (w.locked) { try { assignExpr(w.expr, w.lockSrc); } catch (e) {} } }), 100);
    else if (!any && lockTimer) { clearInterval(lockTimer); lockTimer = null; }
    setBadge('pantau-var', watches.filter((w) => w.locked).length ? watches.filter((w) => w.locked).length + ' kunci' : '');
  }
  onCleanup(() => { if (lockTimer) clearInterval(lockTimer); });
  reg({
    id: 'pantau-var', cat: 'kode', name: 'Pantau dan Kunci Nilai', short: 'Pantau Nilai', icon: 'watch', type: 'page',
    desc: 'Pantau nilai variabel atau ekspresi secara langsung, ubah, atau kunci agar tidak berubah',
    kw: 'watch pantau variabel nilai kunci lock skor hp nyawa ekspresi',
    render(page) {
      const ex = input({ placeholder: 'contoh: score atau gameState.hp' });
      const list = h('div', { class: 'list' });
      let timer = null;
      const live = new Map();
      function readAll() { watches.forEach((w) => { const el = live.get(w); if (!el) return; try { el.textContent = formatVal(evalExpr(w.expr)).replace(/\s+/g, ' ').slice(0, 120); el.className = 't2 mono ok'; } catch (e) { el.textContent = 'Tidak bisa dibaca: ' + e.message; el.className = 't2 mono bad'; } }); }
      function draw() {
        live.clear();
        list.replaceChildren();
        if (!watches.length) list.append(empty('Belum ada yang dipantau. Tambahkan nama variabel di atas.'));
        watches.forEach((w, i) => {
          const val = h('div', { class: 't2 mono', style: { whiteSpace: 'normal', wordBreak: 'break-all' } });
          live.set(w, val);
          const nv = input({ placeholder: 'nilai baru, misalnya 999' });
          list.append(h('div', { class: 'card' },
            h('div', { class: 'row between' }, h('b', { class: 'mono', text: w.expr }), w.locked ? pill('terkunci ke ' + w.lockSrc.slice(0, 20), 'warn') : null), val,
            h('div', { class: 'row nw' }, nv, btn('Ubah', () => { try { assignExpr(w.expr, nv.value); readAll(); showToast('Nilai diubah'); } catch (e) { showToast('Gagal: ' + e.message); } }, 'sm ok')),
            h('div', { class: 'row' },
              btn(w.locked ? 'Buka kunci' : 'Kunci nilai sekarang', () => {
                if (w.locked) { w.locked = false; } else {
                  try { const v = evalExpr(w.expr); if (!['number', 'string', 'boolean'].includes(typeof v)) { showToast('Hanya angka, teks, atau benar/salah yang bisa dikunci'); return; } w.lockSrc = JSON.stringify(v); w.locked = true; } catch (e) { showToast('Gagal: ' + e.message); return; }
                }
                syncLock(); draw(); readAll();
              }, 'sm'),
              btn('Hapus', () => { watches.splice(i, 1); syncLock(); draw(); }, 'sm bad'))));
        });
        readAll();
      }
      const add = () => { const v = ex.value.trim(); if (!v) return; watches.push({ expr: v, locked: false, lockSrc: '' }); ex.value = ''; draw(); };
      ex.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
      page.append(note('Nilai diperbarui setiap setengah detik. Kunci menulis ulang nilai tiap 0,1 detik, berguna untuk menguji game atau halaman buatan sendiri.'),
        h('div', { class: 'row nw' }, ex, btnI('plus', 'Tambah', add, 'pri')), list);
      draw();
      timer = setInterval(readAll, 500);
      return () => clearInterval(timer);
    }
  });

  // --- Auto klik ---
  const ac = { timer: null, n: 0, el: null, ms: 250 };
  function acStop() { if (ac.timer) { clearInterval(ac.timer); ac.timer = null; } setBadge('autoklik', ''); }
  function acTick() {
    const el = ac.el;
    if (!el || !el.isConnected) { acStop(); showToast('Auto klik berhenti: elemen tidak ada lagi'); return; }
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((t) => {
      const C = t.startsWith('pointer') && window.PointerEvent ? PointerEvent : MouseEvent;
      el.dispatchEvent(new C(t, { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 }));
    });
    ac.n++;
    setBadge('autoklik', ac.n > 999 ? '999+' : ac.n);
  }
  onCleanup(acStop);
  reg({
    id: 'autoklik', cat: 'alat', name: 'Auto Klik Elemen', short: 'Auto Klik', icon: 'mouse', type: 'page',
    desc: 'Klik otomatis sebuah elemen berulang kali dengan jeda yang Anda tentukan',
    kw: 'auto klik click otomatis ulang tombol idle game',
    render(page) {
      const info = h('div', { class: 'card' });
      const stat = h('div', { class: 'muted' });
      let ms = ac.ms;
      const draw = () => {
        info.replaceChildren(h('h3', { text: 'Elemen target' }), h('div', { class: 'mono', style: { wordBreak: 'break-all' }, text: ac.el && ac.el.isConnected ? elLabel(ac.el) : 'Belum dipilih' }),
          h('div', { class: 'row' }, btnI('target', 'Pilih dari halaman', () => startPick('autoklik'), 'sm'),
            btn('Pakai elemen terpilih', () => { if (selectedEl && selectedEl.isConnected) { ac.el = selectedEl; draw(); } else showToast('Belum ada elemen terpilih di alat Pilih dan Ubah Elemen'); }, 'sm')));
        stat.textContent = ac.timer ? `Berjalan, ${ac.n} klik` : `Berhenti, ${ac.n} klik tercatat`;
      };
      const tick = setInterval(() => { stat.textContent = ac.timer ? `Berjalan, ${ac.n} klik` : `Berhenti, ${ac.n} klik tercatat`; }, 300);
      page.append(info,
        h('div', { class: 'card' }, h('h3', { text: 'Jeda antar klik' }), chipRow([[50, '50 ms'], [100, '100 ms'], [250, '250 ms'], [500, '500 ms'], [1000, '1 detik']], ms, (v) => { ms = ac.ms = v; if (ac.timer) { acStop(); ac.timer = setInterval(acTick, ms); } }, 'chips')),
        h('div', { class: 'row' },
          btnI('play', 'Mulai', () => { if (!ac.el || !ac.el.isConnected) { showToast('Pilih elemen target dulu'); return; } acStop(); ac.n = 0; ac.timer = setInterval(acTick, ms); showToast('Auto klik dimulai'); }, 'pri'),
          btnI('pause', 'Berhenti', () => { acStop(); showToast('Auto klik berhenti'); }, 'bad')), stat);
      draw();
      return () => clearInterval(tick);
    }
  });

  // --- Saklar tambahan ---
  reg({
    id: 'mode-baca', cat: 'tampilan', name: 'Mode Baca', short: 'Mode Baca', icon: 'book', type: 'toggle',
    desc: 'Sembunyikan menu, sidebar, dan pengganggu lalu tampilkan teks dengan huruf besar yang nyaman dibaca',
    kw: 'baca reader artikel bersih fokus teks',
    apply(on) {
      if (on) addPageStyle('mode-baca', 'body{max-width:46em!important;margin:0 auto!important;padding:1em!important;font:1.12em/1.75 Georgia,"Times New Roman",serif!important;background:#fbf8f1!important;color:#222!important}header,footer,nav,aside,[role=banner],[role=navigation],[role=complementary],.sidebar,[class*=cookie],[id*=cookie],[class*=popup],[class*=banner],[class*=newsletter]{display:none!important}img,video,iframe{max-width:100%!important;height:auto!important}a{color:#0a58ca!important}');
      else removePageStyle('mode-baca');
    }
  });
  let zoomMeta = null, zoomOld = null;
  reg({
    id: 'zoom-paksa', cat: 'tampilan', name: 'Paksa Bisa Dicubit (Zoom)', short: 'Paksa Zoom', icon: 'zoom', type: 'toggle',
    desc: 'Aktifkan zoom dengan cubit jari di situs yang melarang zoom',
    kw: 'zoom cubit pinch viewport perbesar',
    apply(on) {
      if (on) {
        zoomMeta = document.querySelector('meta[name=viewport]');
        if (zoomMeta) zoomOld = zoomMeta.getAttribute('content');
        else { zoomMeta = document.createElement('meta'); zoomMeta.name = 'viewport'; zoomMeta.id = '__edge_vp'; (document.head || document.documentElement).appendChild(zoomMeta); zoomOld = null; }
        zoomMeta.setAttribute('content', 'width=device-width, initial-scale=1, minimum-scale=0.5, maximum-scale=10, user-scalable=yes');
        addPageStyle('zoom-paksa', 'html,body{touch-action:manipulation pinch-zoom!important}');
      } else if (zoomMeta) {
        if (zoomOld === null) zoomMeta.remove(); else zoomMeta.setAttribute('content', zoomOld);
        zoomMeta = null;
        removePageStyle('zoom-paksa');
      }
    }
  });
  onCleanup(() => { if (zoomMeta) { if (zoomOld === null) zoomMeta.remove(); else zoomMeta.setAttribute('content', zoomOld); } });

  reg({
    id: 'q-pipet', cat: 'alat', name: 'Pipet Warna', short: 'Pipet Warna', icon: 'dropper', type: 'action',
    desc: 'Ambil kode warna dari titik mana pun di layar lalu salin otomatis (butuh browser yang mendukung)',
    kw: 'pipet warna eyedropper color picker hex',
    run() {
      if (!window.EyeDropper) { showToast('Browser ini belum mendukung pipet warna', 3200); return; }
      setOpen(false);
      new EyeDropper().open().then((r) => { setOpen(true); copyText(r.sRGBHex); }).catch(() => setOpen(true));
    }
  });

  // --- Halaman Fitur Lainnya ---
  reg({
    id: 'lainnya', cat: 'atur', name: 'Fitur Lainnya', short: 'Fitur Lainnya', icon: 'grid', type: 'page', wide: true,
    desc: 'Semua fitur lain, dikelompokkan per kategori', sub: 'Menu tambahan',
    kw: 'lainnya semua fitur daftar lengkap',
    render(page) {
      let cat = 'all';
      const q = input({ type: 'search', placeholder: 'Cari di fitur lainnya...' });
      const box = h('div', {});
      const pool = TOOLS.filter((t) => !MAIN_IDS.has(t.id));
      const draw = () => {
        dropTiles(box);
        box.replaceChildren();
        const f = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        let any = false;
        CATS.forEach((c) => {
          if (cat !== 'all' && cat !== c.id) return;
          const ts = pool.filter((t) => t.cat === c.id && (!f.length || f.every((w) => (t.name + ' ' + t.desc + ' ' + (t.kw || '')).toLowerCase().includes(w))));
          if (!ts.length) return;
          any = true;
          box.append(gridSection(c.name, c.icon, c.desc, ts));
        });
        if (!any) box.append(empty('Tidak ada fitur yang cocok.'));
        refreshHome();
      };
      q.oninput = debounce(draw, 120);
      page.append(h('div', { class: 'muted', text: pool.length + ' fitur tambahan. Ketuk untuk membuka, tahan lama untuk membaca penjelasan.' }), q,
        chipRow([['all', 'Semua'], ...CATS.filter((c) => pool.some((t) => t.cat === c.id)).map((c) => [c.id, c.short])], 'all', (v) => { cat = v; draw(); }, 'chips'), box);
      draw();
      return () => dropTiles(box);
    }
  });


  // ============================================================
  //  CATATAN (banyak note, disimpan di IndexedDB)
  // ============================================================
  const fmtDate = (t) => new Date(t).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const noteState = { openId: null };
  reg({
    id: 'catatan', cat: 'alat', name: 'Catatan', short: 'Catatan', icon: 'bookmark', type: 'page', float: true, fw: 340, fh: 480,
    desc: 'Buat banyak catatan dan isi di dalamnya, tersimpan di IndexedDB dan bisa dibuka sebagai jendela melayang',
    kw: 'catatan note memo tulis simpan notes buku harian',
    render(page, ctx) {
      const root0 = h('div', { class: 'col', style: { minHeight: '0', flex: '1' } });
      page.append(root0);
      let alive = true, saveT = null;
      const flushRef = { fn: null };
      async function showList() {
        if (flushRef.fn) await flushRef.fn();
        noteState.openId = null;
        root0.replaceChildren(h('div', { class: 'muted', text: 'Memuat catatan...' }));
        let notes = [];
        try { notes = await notesAll(); } catch (e) { root0.replaceChildren(note('Catatan tidak bisa dibuka: ' + e.message, true)); return; }
        if (!alive) return;
        const q = input({ type: 'search', placeholder: 'Cari catatan...' });
        const list = h('div', { class: 'list' });
        const draw = () => {
          const f = q.value.trim().toLowerCase();
          const items = notes.filter((n) => !f || (n.title + ' ' + n.body).toLowerCase().includes(f));
          list.replaceChildren();
          if (!items.length) list.append(empty(notes.length ? 'Tidak ada catatan yang cocok.' : 'Belum ada catatan. Tekan Catatan baru.'));
          items.forEach((n) => list.append(h('button', { type: 'button', class: 'item', onclick: () => showEditor(n.id) },
            ic(n.pinned ? 'bookmark' : 'file'), h('div', { class: 'main' }, h('div', { class: 't1', text: n.title || '(tanpa judul)' }), h('div', { class: 't2', text: (n.body || '').replace(/\s+/g, ' ').slice(0, 70) || '(kosong)' })),
            h('span', { class: 'muted', style: { fontSize: '.75em', flex: 'none' }, text: fmtDate(n.updated) }))));
        };
        q.oninput = debounce(draw, 120);
        const imp = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } });
        imp.onchange = async () => {
          try {
            const arr = JSON.parse(await imp.files[0].text());
            const list2 = Array.isArray(arr) ? arr : arr.notes || [];
            let n = 0;
            for (const x of list2) { if (x && (x.title || x.body)) { await notePut({ id: noteId(), title: String(x.title || ''), body: String(x.body || ''), created: x.created || Date.now(), updated: x.updated || Date.now(), pinned: !!x.pinned }); n++; } }
            showToast(n + ' catatan diimpor'); showList();
          } catch (e) { showToast('Impor gagal: ' + e.message); }
          imp.value = '';
        };
        root0.replaceChildren(
          h('div', { class: 'row nw' }, q, btnI('plus', 'Baru', () => showEditor(null), 'pri')), list,
          h('div', { class: 'row' }, btnI('download', 'Ekspor semua', () => downloadText(JSON.stringify(notes.map((n) => ({ title: n.title, body: n.body, created: n.created, updated: n.updated, pinned: !!n.pinned })), null, 2), 'catatan.json', 'application/json'), 'sm'),
            btnI('upload', 'Impor', () => imp.click(), 'sm'), imp, h('span', { class: 'muted', text: notes.length + ' catatan' })),
          h('div', { class: 'muted', text: 'Catatan disimpan di IndexedDB situs ini. Ekspor untuk memindahkannya ke situs lain.' }));
        draw();
      }
      async function showEditor(id) {
        let n = id ? await noteGet(id) : null;
        if (!n) n = { id: noteId(), title: '', body: '', created: Date.now(), updated: Date.now(), pinned: false, fresh: true };
        noteState.openId = n.id;
        const title = input({ placeholder: 'Judul catatan', value: n.title, style: { fontWeight: '700' } });
        const body = area({ placeholder: 'Tulis isi catatan di sini...', value: n.body, style: { flex: '1', minHeight: '12em', fontSize: '.95em' } });
        const stat = h('span', { class: 'muted', text: n.fresh ? 'Belum disimpan' : 'Tersimpan ' + fmtDate(n.updated) });
        const count = h('span', { class: 'muted' });
        const upd = () => { count.textContent = body.value.length + ' karakter'; };
        let dirty = false;
        const save = async () => {
          clearTimeout(saveT);
          if (!dirty) return;
          dirty = false;
          if (n.fresh && !title.value.trim() && !body.value.trim()) return;
          n.title = title.value; n.body = body.value; n.updated = Date.now();
          const rec = { id: n.id, title: n.title, body: n.body, created: n.created, updated: n.updated, pinned: n.pinned };
          try { await notePut(rec); n.fresh = false; stat.textContent = 'Tersimpan ' + fmtDate(n.updated); } catch (e) { stat.textContent = 'Gagal menyimpan: ' + e.message; dirty = true; }
        };
        flushRef.fn = save;
        const mark = () => { dirty = true; stat.textContent = 'Menyimpan...'; upd(); clearTimeout(saveT); saveT = setTimeout(save, 700); };
        title.addEventListener('input', mark); body.addEventListener('input', mark);
        root0.replaceChildren(
          h('div', { class: 'row nw' }, btn('Kembali', async () => { await save(); flushRef.fn = null; showList(); }, 'sm'), h('div', { class: 'grow' }), stat),
          title, body,
          h('div', { class: 'row between' }, count,
            h('div', { class: 'row' },
              btn(n.pinned ? 'Lepas sematan' : 'Sematkan', async () => { n.pinned = !n.pinned; dirty = true; await save(); showEditor(n.id); }, 'sm'),
              btn('Salin', () => copyText((title.value ? title.value + '\n\n' : '') + body.value), 'sm'),
              btn('Unduh', () => downloadText((title.value ? title.value + '\n\n' : '') + body.value, (title.value.trim().replace(/[^\w-]+/g, '_') || 'catatan') + '.txt'), 'sm'),
              btn('Hapus', () => confirmBox({ title: 'Hapus catatan ini?', text: 'Catatan akan dihapus permanen.', yes: 'Hapus', danger: true, onYes: async () => { dirty = false; flushRef.fn = null; if (!n.fresh) await noteDel(n.id); showToast('Catatan dihapus'); showList(); } }), 'sm bad'))));
        upd();
        if (n.fresh) setTimeout(() => title.focus(), 80);
      }
      if (noteState.openId) showEditor(noteState.openId).catch(() => showList()); else showList();
      return () => { alive = false; clearTimeout(saveT); if (flushRef.fn) flushRef.fn(); };
    }
  });

  // ============================================================
  //  KALKULATOR DAN RUMUS MATEMATIKA
  // ============================================================
  function calcParse(src, deg) {
    const toks = [];
    const re = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z_][A-Za-z0-9_]*)|(\*\*|[-+*/^%!(),×÷−√]))/y;
    let m, pos = 0;
    src = String(src).replace(/\s+$/, '');
    while (pos < src.length) {
      re.lastIndex = pos;
      m = re.exec(src);
      if (!m) throw new Error('Karakter tidak dikenal: ' + src.slice(pos, pos + 1));
      pos = re.lastIndex;
      if (m[1] !== undefined) toks.push({ t: 'n', v: parseFloat(m[1]) });
      else if (m[2]) toks.push({ t: 'i', v: m[2].toLowerCase() });
      else toks.push({ t: 'o', v: m[3] === '×' ? '*' : m[3] === '÷' ? '/' : m[3] === '−' ? '-' : m[3] === '**' ? '^' : m[3] });
    }
    let i = 0;
    const toRad = (x) => (deg ? (x * Math.PI) / 180 : x), fromRad = (x) => (deg ? (x * 180) / Math.PI : x);
    const fact = (n) => { if (n < 0 || n !== Math.floor(n) || n > 170) throw new Error('Faktorial tidak valid'); let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; };
    const FN = { sin: (x) => Math.sin(toRad(x)), cos: (x) => Math.cos(toRad(x)), tan: (x) => Math.tan(toRad(x)), asin: (x) => fromRad(Math.asin(x)), acos: (x) => fromRad(Math.acos(x)), atan: (x) => fromRad(Math.atan(x)),
      ln: Math.log, log: Math.log10, log2: Math.log2, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round, fact, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
      pow: Math.pow, min: Math.min, max: Math.max, mod: (a, b) => a % b, gcd: (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; }, lcm: (a, b) => (a && b ? Math.abs(a * b) / FN.gcd(a, b) : 0) };
    const CONST = { pi: Math.PI, e: Math.E, ans: calcParse.ans || 0, tau: Math.PI * 2 };
    const peek = () => toks[i];
    const startsFactor = (t) => t && (t.t === 'n' || t.t === 'i' || (t.t === 'o' && (t.v === '(' || t.v === '√')));
    function expr() { let v = term(); while (peek() && peek().t === 'o' && (peek().v === '+' || peek().v === '-')) { const o = toks[i++].v; const r = term(); v = o === '+' ? v + r : v - r; } return v; }
    function term() {
      let v = power();
      for (;;) {
        const t = peek();
        if (t && t.t === 'o' && (t.v === '*' || t.v === '/')) { i++; const r = power(); v = t.v === '*' ? v * r : v / r; }
        else if (startsFactor(t)) v = v * power();
        else break;
      }
      return v;
    }
    function power() { const b = unary(); const t = peek(); if (t && t.t === 'o' && t.v === '^') { i++; return Math.pow(b, power()); } return b; }
    function unary() { const t = peek(); if (t && t.t === 'o' && (t.v === '-' || t.v === '+')) { i++; const v = unary(); return t.v === '-' ? -v : v; } return postfix(); }
    function postfix() {
      let v = primary();
      for (;;) { const t = peek(); if (t && t.t === 'o' && t.v === '!') { i++; v = fact(v); } else if (t && t.t === 'o' && t.v === '%') { i++; v = v / 100; } else break; }
      return v;
    }
    function primary() {
      const t = toks[i++];
      if (!t) throw new Error('Ekspresi belum lengkap');
      if (t.t === 'n') return t.v;
      if (t.t === 'o' && t.v === '(') { const v = expr(); if (!(peek() && peek().v === ')')) throw new Error('Kurung belum ditutup'); i++; return v; }
      if (t.t === 'o' && t.v === '√') return Math.sqrt(unary());
      if (t.t === 'i') {
        if (peek() && peek().v === '(' && FN[t.v]) {
          i++;
          const args = [];
          if (!(peek() && peek().v === ')')) { args.push(expr()); while (peek() && peek().v === ',') { i++; args.push(expr()); } }
          if (!(peek() && peek().v === ')')) throw new Error('Kurung belum ditutup');
          i++;
          return FN[t.v](...args);
        }
        if (t.v in CONST) return CONST[t.v];
        throw new Error('Tidak dikenal: ' + t.v);
      }
      throw new Error('Tanda tidak terduga: ' + t.v);
    }
    const out = expr();
    if (i < toks.length) throw new Error('Ekspresi tidak dapat dibaca penuh');
    return out;
  }
  const fmtNum = (x) => { if (!isFinite(x)) return String(x); const s = Number(x.toPrecision(13)).toString(); return s; };
  const calcState = { expr: '', hist: [], deg: true };
  reg({
    id: 'kalkulator', cat: 'alat', name: 'Kalkulator dan Rumus', short: 'Kalkulator', icon: 'hash', type: 'page', float: true, fw: 330, fh: 560,
    desc: 'Kalkulator ilmiah, konversi basis angka, dan rumus matematika, bisa melayang di atas halaman',
    kw: 'kalkulator matematika hitung math sin cos log akar persamaan kuadrat basis biner hex rumus',
    render(page) {
      let tab = 'hitung';
      const body = h('div', { class: 'col' });
      function tabHitung() {
        const ex = input({ placeholder: 'Ketik atau tekan tombol, mis. 2*(3+4)^2', value: calcState.expr, inputmode: 'text', style: { fontSize: '1.1em', fontFamily: 'ui-monospace,Menlo,monospace' } });
        const res = h('div', { class: 'mono', style: { fontSize: '1.5em', fontWeight: '700', textAlign: 'right', minHeight: '1.6em', color: 'var(--ac)', wordBreak: 'break-all' } });
        const preview = () => { calcState.expr = ex.value; if (!ex.value.trim()) { res.textContent = ''; res.style.color = 'var(--ac)'; return; } try { res.textContent = '= ' + fmtNum(calcParse(ex.value, calcState.deg)); res.style.color = 'var(--ac)'; } catch (e) { res.textContent = e.message; res.style.color = 'var(--mu)'; res.style.fontSize = '.9em'; } if (res.style.color !== 'var(--mu)') res.style.fontSize = '1.5em'; };
        const ins = (s) => { const p = ex.selectionStart == null ? ex.value.length : ex.selectionStart; ex.value = ex.value.slice(0, p) + s + ex.value.slice(ex.selectionEnd == null ? p : ex.selectionEnd); const np = p + s.length; ex.setSelectionRange(np, np); preview(); };
        const equals = () => { try { const v = calcParse(ex.value, calcState.deg); const s = fmtNum(v); calcState.hist.unshift({ e: ex.value, r: s }); calcState.hist = calcState.hist.slice(0, 30); calcParse.ans = v; ex.value = s; preview(); drawHist(); } catch (e) { showToast(e.message); } };
        const key = (label, fn, cls) => h('button', { type: 'button', class: 'btn ' + (cls || ''), style: { minHeight: '2.9em', padding: '0' }, onclick: () => { fn(); ex.focus(); } }, label);
        const k = (s, label) => key(label || s, () => ins(s));
        const sci = [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['ln', 'ln('], ['log', 'log('], ['√', '√('], ['x^', '^'], ['π', 'pi'], ['e', 'e'], ['!', '!'], ['(', '('], [')', ')']];
        const pad = [['7'], ['8'], ['9'], ['÷', '/'], ['C', null, 'bad'], ['4'], ['5'], ['6'], ['×', '*'], ['Hapus', null], ['1'], ['2'], ['3'], ['−', '-'], ['Ans', 'ans'], ['0'], ['.'], ['%'], ['+'], ['=', null, 'pri']];
        const histBox = h('div', { class: 'list' });
        function drawHist() { histBox.replaceChildren(...calcState.hist.slice(0, 8).map((x) => h('button', { type: 'button', class: 'item', onclick: () => { ex.value = x.e; preview(); } }, h('div', { class: 'main' }, h('div', { class: 't1 mono', text: x.e }), h('div', { class: 't2 mono', text: '= ' + x.r })), btn('Pakai', () => { ex.value = x.r; preview(); }, 'sm')))); }
        ex.addEventListener('input', preview);
        ex.addEventListener('keydown', (e) => { if (e.key === 'Enter') equals(); });
        body.replaceChildren(ex, res,
          h('div', { class: 'row between' }, chipRow([[true, 'Derajat'], [false, 'Radian']], calcState.deg, (v) => { calcState.deg = v; preview(); }, 'seg'), btn('Hapus riwayat', () => { calcState.hist = []; drawHist(); }, 'sm')),
          h('div', { class: 'grid', style: { display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: '.35em' } }, sci.map(([l, s]) => k(s, l))),
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '.35em' } }, pad.map(([l, s, c]) => {
            if (l === 'C') return key('C', () => { ex.value = ''; preview(); }, 'bad');
            if (l === 'Hapus') return key('Del', () => { const p = ex.selectionStart || ex.value.length; if (p > 0) { ex.value = ex.value.slice(0, p - 1) + ex.value.slice(p); ex.setSelectionRange(p - 1, p - 1); preview(); } });
            if (l === '=') return key('=', equals, 'pri');
            return k(s || l, l);
          })), histBox);
        drawHist(); preview();
      }
      function tabBasis() {
        const f = { dec: input({ placeholder: 'Desimal', inputmode: 'numeric' }), bin: input({ placeholder: 'Biner' }), oct: input({ placeholder: 'Oktal' }), hex: input({ placeholder: 'Heksadesimal' }) };
        const R = { dec: 10, bin: 2, oct: 8, hex: 16 };
        const upd = (src) => { const raw = f[src].value.trim(); if (!raw) { Object.keys(f).forEach((k2) => { if (k2 !== src) f[k2].value = ''; }); return; } const n = parseInt(raw, R[src]); Object.keys(f).forEach((k2) => { if (k2 !== src) f[k2].value = isNaN(n) ? 'tidak valid' : n.toString(R[k2]).toUpperCase(); }); };
        Object.keys(f).forEach((k2) => f[k2].addEventListener('input', () => upd(k2)));
        const un = h('select', {}, [['Panjang: m ke km', (x) => x / 1000], ['Panjang: km ke m', (x) => x * 1000], ['Panjang: cm ke inci', (x) => x / 2.54], ['Panjang: inci ke cm', (x) => x * 2.54], ['Massa: kg ke lb', (x) => x * 2.2046226], ['Massa: lb ke kg', (x) => x / 2.2046226], ['Suhu: C ke F', (x) => x * 9 / 5 + 32], ['Suhu: F ke C', (x) => (x - 32) * 5 / 9], ['Suhu: C ke K', (x) => x + 273.15], ['Kecepatan: km/jam ke m/s', (x) => x / 3.6], ['Kecepatan: m/s ke km/jam', (x) => x * 3.6]].map(([l], i) => h('option', { value: i, text: l })));
        const UF = [(x) => x / 1000, (x) => x * 1000, (x) => x / 2.54, (x) => x * 2.54, (x) => x * 2.2046226, (x) => x / 2.2046226, (x) => x * 9 / 5 + 32, (x) => (x - 32) * 5 / 9, (x) => x + 273.15, (x) => x / 3.6, (x) => x * 3.6];
        const ui = input({ type: 'number', step: 'any', placeholder: 'Nilai' }), uo = h('div', { class: 'mono', style: { fontSize: '1.2em', color: 'var(--ac)' } });
        const cu = () => { const v = parseFloat(ui.value); uo.textContent = isNaN(v) ? '' : '= ' + fmtNum(UF[+un.value](v)); };
        ui.addEventListener('input', cu); un.addEventListener('change', cu);
        body.replaceChildren(h('div', { class: 'card' }, h('h3', { text: 'Konversi basis angka' }), field('Desimal', f.dec), field('Biner', f.bin), field('Oktal', f.oct), field('Heksadesimal', f.hex)),
          h('div', { class: 'card' }, h('h3', { text: 'Konversi satuan' }), un, ui, uo));
      }
      function tabRumus() {
        const qa = input({ type: 'number', step: 'any', placeholder: 'a' }), qb = input({ type: 'number', step: 'any', placeholder: 'b' }), qc = input({ type: 'number', step: 'any', placeholder: 'c' });
        const qo = h('div', { class: 'mono', style: { whiteSpace: 'pre-wrap' } });
        const solve = () => {
          const a = parseFloat(qa.value), b = parseFloat(qb.value), c = parseFloat(qc.value);
          if ([a, b, c].some(isNaN)) { qo.textContent = 'Isi a, b, dan c.'; return; }
          if (a === 0) { qo.textContent = b === 0 ? 'Bukan persamaan.' : 'x = ' + fmtNum(-c / b); return; }
          const d = b * b - 4 * a * c;
          if (d > 0) qo.textContent = `Diskriminan = ${fmtNum(d)}\nx1 = ${fmtNum((-b + Math.sqrt(d)) / (2 * a))}\nx2 = ${fmtNum((-b - Math.sqrt(d)) / (2 * a))}`;
          else if (d === 0) qo.textContent = `Diskriminan = 0\nx = ${fmtNum(-b / (2 * a))}`;
          else qo.textContent = `Diskriminan = ${fmtNum(d)} (akar kompleks)\nx1 = ${fmtNum(-b / (2 * a))} + ${fmtNum(Math.sqrt(-d) / (2 * a))}i\nx2 = ${fmtNum(-b / (2 * a))} - ${fmtNum(Math.sqrt(-d) / (2 * a))}i`;
        };
        const nIn = input({ type: 'number', placeholder: 'Bilangan bulat positif' }), nOut = h('div', { class: 'mono', style: { whiteSpace: 'pre-wrap' } });
        const fac = () => { let n = parseInt(nIn.value, 10); if (!(n > 1)) { nOut.textContent = 'Isi bilangan lebih dari 1.'; return; } const o = n, fs2 = []; for (let p = 2; p * p <= n; p++) while (n % p === 0) { fs2.push(p); n /= p; } if (n > 1) fs2.push(n); nOut.textContent = `${o} = ${fs2.join(' x ')}${fs2.length === 1 ? ' (bilangan prima)' : ''}`; };
        const pa = input({ type: 'number', step: 'any', placeholder: 'Nilai' }), pb = input({ type: 'number', step: 'any', placeholder: 'Persen (%)' }), po = h('div', { class: 'mono', style: { whiteSpace: 'pre-wrap' } });
        const per = () => { const v = parseFloat(pa.value), p = parseFloat(pb.value); if (isNaN(v) || isNaN(p)) { po.textContent = ''; return; } po.textContent = `${fmtNum(p)}% dari ${fmtNum(v)} = ${fmtNum(v * p / 100)}\n${fmtNum(v)} + ${fmtNum(p)}% = ${fmtNum(v * (1 + p / 100))}\n${fmtNum(v)} - ${fmtNum(p)}% = ${fmtNum(v * (1 - p / 100))}`; };
        [qa, qb, qc].forEach((e) => e.addEventListener('input', solve)); nIn.addEventListener('input', fac); [pa, pb].forEach((e) => e.addEventListener('input', per));
        body.replaceChildren(h('div', { class: 'card' }, h('h3', { text: 'Persamaan kuadrat (ax2 + bx + c = 0)' }), h('div', { class: 'row nw' }, qa, qb, qc), qo),
          h('div', { class: 'card' }, h('h3', { text: 'Faktor prima' }), nIn, nOut), h('div', { class: 'card' }, h('h3', { text: 'Persentase' }), h('div', { class: 'row nw' }, pa, pb), po));
      }
      const draw = () => { if (tab === 'hitung') tabHitung(); else if (tab === 'basis') tabBasis(); else tabRumus(); };
      page.append(seg([['hitung', 'Hitung'], ['basis', 'Konversi'], ['rumus', 'Rumus']], tab, (v) => { tab = v; draw(); }), body);
      draw();
    }
  });

  // ============================================================
  //  TERJEMAH
  // ============================================================
  const LANGS = [['auto', 'Deteksi otomatis'], ['id', 'Indonesia'], ['en', 'Inggris'], ['ms', 'Melayu'], ['jv', 'Jawa'], ['su', 'Sunda'], ['ja', 'Jepang'], ['ko', 'Korea'], ['zh-CN', 'Mandarin'], ['ar', 'Arab'], ['hi', 'Hindi'], ['es', 'Spanyol'], ['fr', 'Prancis'], ['de', 'Jerman'], ['ru', 'Rusia'], ['pt', 'Portugis'], ['it', 'Italia'], ['nl', 'Belanda'], ['tr', 'Turki'], ['th', 'Thai'], ['vi', 'Vietnam']];
  const trState = { from: 'auto', to: 'id', text: '', out: '' };
  async function translateText(text, from, to) {
    // 1) mesin di perangkat (Chrome/Edge terbaru), teks tidak dikirim ke server
    try {
      if (window.Translator && from !== 'auto') {
        const av = await window.Translator.availability({ sourceLanguage: from, targetLanguage: to });
        if (av === 'available' || av === 'readily') { const tr = await window.Translator.create({ sourceLanguage: from, targetLanguage: to }); return { text: await tr.translate(text), engine: 'di perangkat (teks tidak dikirim)' }; }
      }
    } catch (e) {}
    const errs = [];
    try {
      const r = await origFetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(from)}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(text)}`);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      return { text: j[0].map((x) => x[0]).join(''), engine: 'Google Translate', detected: j[2] };
    } catch (e) { errs.push('Google: ' + e.message); }
    try {
      const r = await origFetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=${encodeURIComponent(from === 'auto' ? 'Autodetect' : from)}|${encodeURIComponent(to)}`);
      const j = await r.json();
      if (j && j.responseData && j.responseData.translatedText) return { text: j.responseData.translatedText, engine: 'MyMemory' + (text.length > 480 ? ' (dibatasi 480 karakter)' : '') };
      throw new Error('tidak ada hasil');
    } catch (e) { errs.push('MyMemory: ' + e.message); }
    throw new Error(errs.join('; '));
  }
  reg({
    id: 'terjemah', cat: 'alat', name: 'Terjemah', short: 'Terjemah', icon: 'globe', type: 'page', float: true, fw: 340, fh: 520,
    desc: 'Terjemahkan teks atau teks terpilih di halaman antar banyak bahasa, bisa melayang di atas halaman',
    kw: 'terjemah translate bahasa inggris indonesia kamus translator',
    render(page) {
      const opts = (sel) => LANGS.filter(([c]) => sel === 'from' || c !== 'auto').map(([c, n]) => h('option', { value: c, text: n }));
      const from = h('select', {}, opts('from')), to = h('select', {}, opts('to'));
      from.value = trState.from; to.value = trState.to;
      const src = area({ rows: 5, placeholder: 'Tulis atau tempel teks di sini', value: trState.text });
      const out = h('div', { class: 'card mono', style: { whiteSpace: 'pre-wrap', minHeight: '6em', fontFamily: 'inherit', fontSize: '1em', userSelect: 'text', WebkitUserSelect: 'text' }, text: trState.out });
      const stat = h('div', { class: 'muted' });
      const go = async () => {
        const text = src.value.trim();
        trState.from = from.value; trState.to = to.value; trState.text = src.value;
        if (!text) { showToast('Isi teks dulu'); return; }
        stat.textContent = 'Menerjemahkan...';
        try {
          const r = await translateText(text, from.value, to.value);
          out.textContent = trState.out = r.text;
          stat.textContent = 'Mesin: ' + r.engine + (r.detected ? ', bahasa asal: ' + r.detected : '');
        } catch (e) {
          out.textContent = '';
          stat.textContent = 'Gagal: ' + e.message + '. Situs ini mungkin memblokir permintaan keluar atau koneksi bermasalah.';
        }
      };
      const swap = () => { if (from.value === 'auto') { showToast('Pilih bahasa asal dulu untuk menukar'); return; } const f = from.value; from.value = to.value; to.value = f; src.value = trState.out || src.value; trState.out = ''; out.textContent = ''; };
      page.append(
        h('div', { class: 'row nw' }, from, btn('Tukar', swap, 'sm'), to),
        src,
        h('div', { class: 'row' }, btnI('send', 'Terjemahkan', go, 'pri'),
          btn('Teks terpilih', () => { const s = String(getSelection ? getSelection() : '').trim(); if (s) { src.value = s; go(); } else showToast('Belum ada teks yang dipilih di halaman'); }, 'sm'),
          btn('Tempel', async () => { try { src.value = await navigator.clipboard.readText(); } catch (e) { showToast('Tidak bisa membaca clipboard'); } }, 'sm'),
          btn('Hapus', () => { src.value = ''; out.textContent = ''; trState.out = ''; stat.textContent = ''; }, 'sm')),
        out, stat,
        h('div', { class: 'row' }, btnI('copy', 'Salin hasil', () => out.textContent && copyText(out.textContent), 'sm'),
          btn('Bacakan', () => { try { const u = new SpeechSynthesisUtterance(out.textContent); u.lang = to.value === 'zh-CN' ? 'zh-CN' : to.value; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { showToast('Pembacaan suara tidak didukung'); } }, 'sm'),
          btn('Buka di Google Translate', () => openUrl(`https://translate.google.com/?sl=${from.value}&tl=${to.value}&text=${encodeURIComponent(src.value)}&op=translate`), 'sm')),
        note('Teks dikirim ke layanan terjemahan (Google atau MyMemory) kecuali browser menyediakan mesin di perangkat. Jangan menerjemahkan data rahasia.'));
    }
  });


  // ============================================================
  //  PENAMPIL BERKAS (UI kendali buatan sendiri, bukan bawaan browser)
  // ============================================================
  const mmss = (s) => { if (!isFinite(s)) return '0:00'; s = Math.max(0, s | 0); const m = (s / 60) | 0, ss = s % 60, hh = (m / 60) | 0; return hh ? `${hh}:${String(m % 60).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`; };
  function slider(onChange) {
    const fill = h('div', { class: 'sk-f' }), buf = h('div', { class: 'sk-b' }), knob = h('div', { class: 'sk-k' });
    const el = h('div', { class: 'sk', role: 'slider' }, h('div', { class: 'sk-t' }, buf, fill), knob);
    let drag = false;
    const fromX = (x) => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, (x - r.left) / Math.max(1, r.width))); };
    el.addEventListener('pointerdown', (e) => { drag = true; try { el.setPointerCapture(e.pointerId); } catch (er) {} onChange(fromX(e.clientX)); });
    el.addEventListener('pointermove', (e) => { if (drag) onChange(fromX(e.clientX)); });
    ['pointerup', 'pointercancel'].forEach((ev) => el.addEventListener(ev, () => { drag = false; }));
    el.set = (p, b) => { fill.style.width = p * 100 + '%'; knob.style.left = p * 100 + '%'; if (b != null) buf.style.width = b * 100 + '%'; };
    return el;
  }
  function makePlayer(url, kind) {
    const media = h(kind === 'video' ? 'video' : 'audio', { playsinline: true, preload: 'metadata' });
    media.src = url;
    const wrap = h('div', { class: 'pl' });
    const stage = h('div', { class: 'pl-stage' });
    if (kind === 'video') stage.append(media);
    else { media.style.display = 'none'; stage.append(h('div', { class: 'pl-art' }, ic('music')), media); }
    const seek = slider((f) => { if (media.duration) media.currentTime = f * media.duration; upd(); });
    const time = h('span', { class: 'pl-time', text: '0:00 / 0:00' });
    function upd() {
      const d = media.duration || 0, t = media.currentTime || 0;
      let b = 0;
      try { if (media.buffered.length && d) b = media.buffered.end(media.buffered.length - 1) / d; } catch (e) {}
      seek.set(d ? t / d : 0, b);
      time.textContent = mmss(t) + ' / ' + mmss(d);
    }
    ['timeupdate', 'durationchange', 'progress', 'loadedmetadata', 'seeked'].forEach((ev) => media.addEventListener(ev, upd));
    const playBtn = h('button', { type: 'button', class: 'ibtn big', 'aria-label': 'Putar atau jeda' });
    const setPlay = () => playBtn.replaceChildren(ic(media.paused ? 'play' : 'pause'));
    playBtn.onclick = () => { if (media.paused) media.play().catch((e) => showToast('Tidak bisa memutar: ' + e.message)); else media.pause(); };
    ['play', 'pause', 'ended'].forEach((ev) => media.addEventListener(ev, setPlay));
    setPlay();
    const volBar = slider((f) => { media.volume = f; media.muted = f === 0; });
    volBar.classList.add('vol');
    const muteBtn = h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Bisukan' });
    const setVol = () => { muteBtn.replaceChildren(ic(media.muted || media.volume === 0 ? 'mute' : 'volume')); volBar.set(media.muted ? 0 : media.volume); };
    muteBtn.onclick = () => { media.muted = !media.muted; };
    media.addEventListener('volumechange', setVol);
    setVol();
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const spd2 = btn('1x', () => { const i = (speeds.indexOf(media.playbackRate) + 1) % speeds.length; media.playbackRate = speeds[i]; spd2.textContent = speeds[i] + 'x'; }, 'sm');
    const loop = h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Ulangi', onclick: () => { media.loop = !media.loop; loop.style.color = media.loop ? 'var(--ac)' : ''; loop.style.borderColor = media.loop ? 'var(--ac)' : ''; } }, ic('repeat'));
    const skip = (d) => h('button', { type: 'button', class: 'ibtn', 'aria-label': d < 0 ? 'Mundur 10 detik' : 'Maju 10 detik', onclick: () => { media.currentTime = Math.max(0, Math.min(media.duration || 0, media.currentTime + d)); } }, ic(d < 0 ? 'rewind' : 'forward'));
    const row1 = h('div', { class: 'pl-r' }, skip(-10), playBtn, skip(10));
    const row2 = h('div', { class: 'pl-r' }, muteBtn, volBar, spd2, loop,
      kind === 'video' ? h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Layar penuh', onclick: () => { if (document.fullscreenElement) document.exitFullscreen(); else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => showToast('Layar penuh tidak didukung')); } }, ic('fullscreen')) : null);
    if (kind === 'video') stage.addEventListener('click', () => playBtn.click());
    media.addEventListener('error', () => { time.textContent = 'Tidak bisa diputar (format tidak didukung browser)'; });
    wrap.append(stage, seek, h('div', { class: 'pl-r' }, time), row1, row2);
    return wrap;
  }
  function makeImageViewer(url) {
    const box = h('div', { class: 'iv' });
    const img = h('img', { alt: '', draggable: 'false' });
    box.append(img);
    let s = 1, x = 0, y = 0;
    const apply = () => { img.style.transform = `translate(${x}px,${y}px) scale(${s})`; };
    const fit = () => { const r = box.getBoundingClientRect(), w = img.naturalWidth, hh = img.naturalHeight; if (!w) return; s = Math.min(r.width / w, r.height / hh, 1); x = (r.width - w * s) / 2; y = (r.height - hh * s) / 2; apply(); };
    const zoomAt = (f, px, py) => { const ns = Math.max(0.05, Math.min(30, s * f)); x = px - (px - x) * (ns / s); y = py - (py - y) * (ns / s); s = ns; apply(); };
    const center = () => { const r = box.getBoundingClientRect(); return [r.width / 2, r.height / 2]; };
    img.onload = fit;
    img.src = url;
    const ptrs = new Map();
    let pd = 0, pm = null;
    box.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); try { box.setPointerCapture(e.pointerId); } catch (er) {} if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    box.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId);
      if (!p) return;
      if (ptrs.size === 1) { x += e.clientX - p[0]; y += e.clientY - p[1]; apply(); }
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const r = box.getBoundingClientRect();
        if (pd) zoomAt(d / pd, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
        pd = d;
      }
    });
    ['pointerup', 'pointercancel'].forEach((ev) => box.addEventListener(ev, (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pd = 0; }));
    box.addEventListener('wheel', (e) => { e.preventDefault(); const r = box.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    let lastTap = 0;
    box.addEventListener('pointerup', (e) => { const now = Date.now(); if (now - lastTap < 300) { const r = box.getBoundingClientRect(); if (s < 1.5 * Math.min(r.width / (img.naturalWidth || 1), 1)) zoomAt(2.5, e.clientX - r.left, e.clientY - r.top); else fit(); } lastTap = now; });
    const bar = h('div', { class: 'row', style: { justifyContent: 'center' } },
      btn('Perkecil', () => zoomAt(1 / 1.3, ...center()), 'sm'), btn('Perbesar', () => zoomAt(1.3, ...center()), 'sm'),
      btn('Pas layar', fit, 'sm'), btn('100%', () => { const [cx, cy] = center(); s = 1; x = cx - img.naturalWidth / 2; y = cy - img.naturalHeight / 2; apply(); }, 'sm'));
    const info = h('div', { class: 'muted', style: { textAlign: 'center' } });
    img.addEventListener('load', () => { info.textContent = img.naturalWidth + ' x ' + img.naturalHeight + ' piksel. Cubit atau ketuk dua kali untuk zoom, geser untuk memindahkan.'; });
    return h('div', { class: 'col' }, box, bar, info);
  }
  function downloadBlob(blob, name) { const u = mkBlobUrl(blob); triggerDownload(u, name); showToast('Mengunduh: ' + name); }

  async function openViewer(rec, onChange) {
    const k = kindOf(rec);
    const blobUrl = () => mkBlobUrl(rec.data);
    const actions = [{ label: 'Unduh', fn: () => downloadBlob(rec.data, rec.name) }];
    if (k === 'image') openSheet({ title: rec.name, sub: fmtBytes(rec.size), actions, sections: [{ name: 'Gambar', build: (c) => c.append(makeImageViewer(blobUrl())) }] });
    else if (k === 'video' || k === 'audio') { const u = blobUrl(); openSheet({ title: rec.name, sub: fmtBytes(rec.size), actions, sections: [{ name: 'Pemutar', build: (c) => c.append(makePlayer(u, k)) }], onClose: () => URL.revokeObjectURL(u) }); }
    else if (k === 'pdf') openSheet({ title: rec.name, sub: fmtBytes(rec.size), actions: actions.concat([{ label: 'Buka di tab baru', fn: () => openUrl(blobUrl()) }]), sections: [{ name: 'PDF', build: (c) => c.append(note('Tampilan PDF memakai penampil bawaan browser. Jika kosong, gunakan Buka di tab baru atau Unduh.'), h('iframe', { src: blobUrl(), style: { width: '100%', height: '60vh', border: '1px solid var(--line)', borderRadius: '.6em', background: '#fff' } })) }] });
    else if (k === 'zip') openZipViewer(rec, onChange);
    else if (k === 'text' || k === 'html') openEditor(rec, onChange);
    else openSheet({ title: rec.name, sub: fmtBytes(rec.size), actions: actions.concat([{ label: 'Buka sebagai teks', fn: () => openEditor(rec, onChange) }]), sections: [{ name: 'Info', build: (c) => c.append(note('Jenis berkas ini belum bisa ditampilkan. Anda bisa mengunduhnya atau membukanya sebagai teks.'), kvTable([['Nama', rec.name], ['Jenis', rec.mime || '-'], ['Ukuran', fmtBytes(rec.size)], ['Diubah', new Date(rec.mtime).toLocaleString('id-ID')]])) }] });
  }

  // --- Editor teks / kode ---
  async function openEditor(rec, onChange) {
    if (rec.size > 3 * 1048576) { showToast('Berkas terlalu besar untuk diedit (lebih dari 3 MB)'); return; }
    let text = '';
    try { text = await rec.data.text(); } catch (e) { showToast('Gagal membaca berkas'); return; }
    const ta = area({ class: 'ed', value: text, wrap: 'off' });
    ta.classList.add('ed');
    let dirty = false, fs = 0.85, wrapOn = false, saved = false;
    const stat = h('span', { class: 'muted', text: 'Tidak ada perubahan' });
    const pos = h('span', { class: 'muted' });
    const upd = () => { const v = ta.value, p = ta.selectionStart || 0; const before = v.slice(0, p); pos.textContent = `Baris ${before.split('\n').length}, kolom ${p - before.lastIndexOf('\n')}  |  ${v.split('\n').length} baris`; };
    const save = async () => { try { await fsWrite(rec.path, ta.value, rec.mime); dirty = false; saved = true; stat.textContent = 'Tersimpan ' + new Date().toLocaleTimeString('id-ID', { hour12: false }); if (onChange) onChange(); } catch (e) { showToast('Gagal menyimpan: ' + e.message); } };
    ta.addEventListener('input', () => { dirty = true; stat.textContent = 'Belum disimpan'; upd(); });
    ['keyup', 'click'].forEach((ev) => ta.addEventListener(ev, upd));
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart, en = ta.selectionEnd; ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(en); ta.setSelectionRange(s + 2, s + 2); dirty = true; upd(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
    });
    const find = input({ placeholder: 'Cari' }), repl = input({ placeholder: 'Ganti dengan' });
    const findNext = () => { const q = find.value; if (!q) return; const from = (ta.selectionEnd || 0); let i = ta.value.indexOf(q, from); if (i < 0) i = ta.value.indexOf(q); if (i < 0) { showToast('Tidak ditemukan'); return; } ta.focus(); ta.setSelectionRange(i, i + q.length); const lines = ta.value.slice(0, i).split('\n').length; ta.scrollTop = Math.max(0, (lines - 4) * fs * 16 * 1.55); upd(); };
    const replAll = () => { const q = find.value; if (!q) return; const n = ta.value.split(q).length - 1; ta.value = ta.value.split(q).join(repl.value); dirty = true; stat.textContent = n + ' diganti, belum disimpan'; };
    const k = kindOf(rec);
    const bar = h('div', { class: 'row' },
      btnI('check', 'Simpan', save, 'sm ok'),
      k === 'html' ? btnI('play', 'Jalankan', async () => { await save(); runHtml(rec.path); }, 'sm pri') : null,
      btn('A-', () => { fs = Math.max(0.6, fs - 0.1); ta.style.fontSize = fs + 'em'; }, 'sm'), btn('A+', () => { fs = Math.min(1.6, fs + 0.1); ta.style.fontSize = fs + 'em'; }, 'sm'),
      btn('Bungkus', () => { wrapOn = !wrapOn; ta.classList.toggle('wrap', wrapOn); }, 'sm'),
      extOf(rec.name) === 'json' ? btn('Rapikan JSON', () => { try { ta.value = JSON.stringify(JSON.parse(ta.value), null, 2); dirty = true; upd(); } catch (e) { showToast('JSON tidak valid: ' + e.message); } }, 'sm') : null,
      btn('Salin', () => copyText(ta.value), 'sm'));
    openSheet({
      title: rec.name, sub: rec.path,
      sections: [{ name: 'Editor', build: (c) => { c.style.height = '100%'; c.append(bar, h('div', { class: 'row nw' }, find, btn('Cari', findNext, 'sm'), repl, btn('Ganti semua', replAll, 'sm')), ta, h('div', { class: 'row between' }, pos, stat)); setTimeout(upd, 30); } }],
      onClose: () => { if (dirty) { fsWrite(rec.path, ta.value, rec.mime).then(() => { showToast('Perubahan disimpan otomatis'); if (onChange) onChange(); }).catch(() => showToast('Gagal menyimpan perubahan')); } else if (saved && onChange) onChange(); }
    });
  }

  // --- Penampil ZIP ---
  async function openZipViewer(rec, onChange) {
    let entries;
    try { entries = await zipRead(await rec.data.arrayBuffer()); } catch (e) { showToast('ZIP tidak bisa dibuka: ' + e.message); return; }
    const sel = new Set();
    const list = h('div', { class: 'list' });
    const prog = h('div', { class: 'pbar', hidden: true }, h('div', {}));
    const st = h('div', { class: 'muted' });
    const total = entries.filter((e) => !e.dir).reduce((s, e) => s + e.size, 0);
    const draw = () => {
      list.replaceChildren();
      entries.slice(0, 500).forEach((en) => list.append(h('button', { type: 'button', class: 'item', onclick: () => { if (en.dir) return; if (sel.has(en)) sel.delete(en); else sel.add(en); draw(); } },
        h('span', { class: 'fm-chk' + (sel.has(en) ? ' on' : '') }, ic('check')), ic(en.dir ? 'folder' : 'file'),
        h('div', { class: 'main' }, h('div', { class: 't1 mono', text: en.path }), h('div', { class: 't2', text: en.dir ? 'folder' : fmtBytes(en.size) })),
        en.dir ? null : btn('Lihat', async (ev) => { ev.stopPropagation(); try { const d = await en.data(); const ext = extOf(en.path); const blob = new Blob([d], { type: mimeOf(en.path) }); if (TEXT_EXT.has(ext) && d.length < 400000) openSheet({ title: en.path, sections: [{ name: 'Isi', build: (c) => c.append(extOf(en.path) === 'js' ? jsBlock(new TextDecoder().decode(d)) : codeBlock(new TextDecoder().decode(d))) }] }); else downloadBlob(blob, baseOf(en.path)); } catch (e) { showToast('Gagal: ' + e.message); } }, 'sm'))));
      if (entries.length > 500) list.append(h('div', { class: 'muted', text: '... ' + (entries.length - 500) + ' entri lagi tidak ditampilkan' }));
      st.textContent = `${entries.length} entri, total ${fmtBytes(total)}, ${sel.size} dipilih`;
    };
    async function extract(items, destDir) {
      prog.hidden = false;
      try {
        let i = 0;
        for (const en of items) {
          const p = joinPath(destDir, en.path);
          if (en.dir) await fsMkdirs(p);
          else { await fsWrite(p, new Blob([await en.data()], { type: mimeOf(en.path) })); }
          i++;
          prog.firstChild.style.width = (i / items.length) * 100 + '%';
        }
        showToast(`${items.length} entri diekstrak ke ${destDir}`);
        if (onChange) onChange();
      } catch (e) { showToast('Ekstrak gagal: ' + e.message); }
      prog.hidden = true;
    }
    const dirOfZip = parentOf(rec.path);
    const stem = rec.name.replace(/\.zip$/i, '');
    openSheet({
      title: rec.name, sub: fmtBytes(rec.size) + ' (ZIP)',
      actions: [
        { label: 'Ekstrak semua ke folder baru', cls: 'ok', fn: async () => { const nm = await fsUniqueName(dirOfZip, stem); await extract(entries, joinPath(dirOfZip, nm)); } },
        { label: 'Ekstrak semua di sini', fn: () => extract(entries, dirOfZip) },
        { label: 'Ekstrak terpilih', fn: () => { if (!sel.size) { showToast('Pilih entri dulu'); return; } extract([...sel], dirOfZip); } },
        { label: 'Pilih semua', fn: () => { entries.filter((e) => !e.dir).forEach((e) => sel.add(e)); draw(); } }
      ],
      sections: [{ name: 'Isi ZIP', build: (c) => c.append(st, prog, list) }]
    });
    draw();
  }

  // --- Penjalan HTML (halaman dari berkas virtual) ---
  const runnerState = { ok: false };
  async function buildRunnable(path) {
    const rec = await fsGet(path);
    if (!rec) throw new Error('Berkas tidak ditemukan');
    const html = await rec.data.text();
    const root = '/' + (path.split('/').filter(Boolean).length > 1 ? path.split('/').filter(Boolean)[0] : '');
    const projectRoot = root === '/' ? '/' : root;
    const all = (await fsAllUnder(projectRoot)).filter((r) => r.type === 'file').slice(0, 3000);
    const blobOf = {};
    const map = {};
    all.forEach((r) => { blobOf[r.path] = r; if (!/\.css$/i.test(r.path)) { map[r.path] = mkBlobUrl(r.data); } if (/\.html?$/i.test(r.path)) map['__html__' + r.path] = 1; });
    const resolve = (ref, dir) => {
      if (!ref || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref)) return null;
      let p = ref.split('#')[0].split('?')[0];
      try { p = decodeURIComponent(p); } catch (e) {}
      return normPath(p.startsWith('/') ? p : (dir === '/' ? '' : dir) + '/' + p);
    };
    const cssCache = {};
    async function cssUrl(p, depth) {
      if (cssCache[p]) return cssCache[p];
      const r = blobOf[p];
      if (!r) return null;
      let text = await r.data.text();
      const d = parentOf(p);
      text = text.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, ref) => { const t = resolve(ref, d); return t && map[t] ? `url("${map[t]}")` : m; });
      if (depth < 3) {
        const imports = [...text.matchAll(/@import\s+(?:url\()?['"]?([^'")\s;]+)['"]?\)?\s*;/g)];
        for (const im of imports) { const t = resolve(im[1], d); if (t && /\.css$/i.test(t)) { const u = await cssUrl(t, depth + 1); if (u) text = text.replace(im[0], `@import url("${u}");`); } }
      }
      return (cssCache[p] = mkBlobUrl(new Blob([text], { type: 'text/css' })));
    }
    for (const r of all) if (/\.css$/i.test(r.path)) { const u = await cssUrl(r.path, 0); if (u) map[r.path] = u; }
    const dir = parentOf(path);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    for (const el of doc.querySelectorAll('script[src],img[src],source[src],audio[src],video[src],track[src],iframe[src],embed[src],input[src]')) { const t = resolve(el.getAttribute('src'), dir); if (t && map[t]) el.setAttribute('src', map[t]); }
    for (const el of doc.querySelectorAll('link[href]')) { const t = resolve(el.getAttribute('href'), dir); if (t && map[t]) el.setAttribute('href', map[t]); }
    for (const el of doc.querySelectorAll('video[poster]')) { const t = resolve(el.getAttribute('poster'), dir); if (t && map[t]) el.setAttribute('poster', map[t]); }
    const fixCss = (txt) => txt.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, ref) => { const t = resolve(ref, dir); return t && map[t] ? `url("${map[t]}")` : m; });
    doc.querySelectorAll('style').forEach((st) => { st.textContent = fixCss(st.textContent); });
    doc.querySelectorAll('[style]').forEach((el) => { el.setAttribute('style', fixCss(el.getAttribute('style'))); });
    const shim = `(function(M,B){function norm(p){var o=[];p.split('/').forEach(function(s){if(!s||s==='.')return;if(s==='..')o.pop();else o.push(s)});return '/'+o.join('/')}
function res(u){try{u=String(u);if(/^(?:[a-z][a-z0-9+.-]*:|\\/\\/)/i.test(u))return u;var p=u.split('#')[0].split('?')[0];try{p=decodeURIComponent(p)}catch(e){}var f=norm(p.charAt(0)==='/'?p:B+'/'+p);return M[f]||u}catch(e){return u}}
var of=window.fetch;window.fetch=function(i,n){try{if(typeof i==='string')i=res(i)}catch(e){}return of.call(this,i,n)};
var xo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){arguments[1]=res(u);return xo.apply(this,arguments)};
function acc(P,n){var d=Object.getOwnPropertyDescriptor(P,n);if(!d||!d.set)return;Object.defineProperty(P,n,{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,res(v))}})}
acc(HTMLImageElement.prototype,'src');acc(HTMLMediaElement.prototype,'src');acc(HTMLScriptElement.prototype,'src');acc(HTMLLinkElement.prototype,'href');acc(HTMLSourceElement.prototype,'src');acc(HTMLIFrameElement.prototype,'src');
var sa=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){if(typeof n==='string'&&(n==='src'||n==='href'||n==='poster'))v=res(v);return sa.call(this,n,v)};
var A=window.Audio;window.Audio=function(u){return u===undefined?new A():new A(res(u))};window.Audio.prototype=A.prototype;
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href');if(!h||h.charAt(0)==='#'||/^(?:[a-z][a-z0-9+.-]*:|\\/\\/)/i.test(h))return;var p=h.split('#')[0].split('?')[0];var f=norm(p.charAt(0)==='/'?p:B+'/'+p);if(/\\.html?$/i.test(f)&&M['__html__'+f]){e.preventDefault();parent.postMessage({edgeRun:f},'*')}},true);
})(${JSON.stringify(map).replace(/</g, '\\u003c')},${JSON.stringify(dir)});`;
    const sc = doc.createElement('script');
    sc.textContent = shim;
    if (!doc.head) doc.documentElement.insertBefore(doc.createElement('head'), doc.body);
    doc.head.insertBefore(sc, doc.head.firstChild);
    const out = '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    return { blob: new Blob([out], { type: 'text/html' }), count: all.length };
  }
  function runHtml(path) {
    const go = () => {
      const id = 'run:' + path;
      closeFloat(id);
      openFloat({
        id, title: baseOf(path), icon: 'play', w: Math.min(innerWidth - 16, 420), h: Math.min(innerHeight - 90, 640),
        render(body, ctx) {
          body.style.padding = '0'; body.style.gap = '0';
          let frame = null, cur = path, iso = false;
          const info = h('span', { class: 'muted', style: { fontSize: '.78em' } });
          const holder = h('div', { style: { flex: '1', minHeight: '0', background: '#fff', position: 'relative' } });
          async function load(p) {
            cur = p;
            info.textContent = 'Menyiapkan ' + baseOf(p) + '...';
            try {
              const r = await buildRunnable(p);
              if (frame) frame.remove();
              frame = h('iframe', { style: { position: 'absolute', inset: '0', width: '100%', height: '100%', border: '0', background: '#fff' } });
              frame.setAttribute('allow', 'fullscreen; autoplay; gamepad; pointer-lock; clipboard-write');
              frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock allow-downloads' + (iso ? '' : ' allow-same-origin'));
              holder.append(frame);
              const u = mkBlobUrl(r.blob);
              frame.src = u;
              ctx.win.runUrl = u;
              info.textContent = baseOf(p) + ' (' + r.count + ' berkas proyek)' + (iso ? ', terisolasi' : '');
            } catch (e) { info.textContent = 'Gagal: ' + e.message; }
          }
          const msg = (e) => { if (frame && e.source === frame.contentWindow && e.data && typeof e.data.edgeRun === 'string') load(e.data.edgeRun); };
          ownFns.add(msg);
          window.addEventListener('message', msg);
          const bar = h('div', { class: 'row nw', style: { padding: '.4em .5em', background: 'var(--bg3)', borderBottom: '1px solid var(--line)', overflowX: 'auto' } },
            btn('Muat ulang', () => load(cur), 'sm'), btn('Penuh', () => ctx.win.el.classList.toggle('max'), 'sm'),
            btn('Isolasi', () => { iso = !iso; load(cur); }, 'sm'), btn('Tab baru', () => ctx.win.runUrl && openUrl(ctx.win.runUrl), 'sm'), info);
          body.append(bar, holder);
          load(path);
          return () => { window.removeEventListener('message', msg); if (frame) frame.remove(); };
        }
      });
      setOpen(false);
    };
    if (runnerState.ok) go();
    else confirmBox({ title: 'Jalankan halaman ini?', text: 'Kode di dalam halaman ini berjalan satu asal (origin) dengan situs yang sedang Anda buka, sehingga bisa membaca penyimpanan situs. Jalankan hanya berkas yang Anda percaya. Tombol Isolasi memisahkannya.', yes: 'Jalankan', onYes: () => { runnerState.ok = true; go(); } });
  }


  // ============================================================
  //  PENGELOLA BERKAS (disimpan di IndexedDB)
  // ============================================================
  const fmState = { cwd: '/', clip: null, sel: new Set(), selMode: false, view: 'list', sort: 'name', all: false };
  const KIND_ICON = { dir: 'folder', image: 'image', video: 'film', audio: 'music', text: 'file', html: 'code', zip: 'archive', pdf: 'file', other: 'file' };
  const HTML_TEMPLATE = '<!DOCTYPE html>\n<html lang="id">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Halaman baru</title>\n  <style>\n    body { font-family: system-ui, sans-serif; margin: 2rem; }\n  </style>\n</head>\n<body>\n  <h1>Halo dunia</h1>\n  <script>\n    console.log("Halaman berjalan");\n  <\/script>\n</body>\n</html>\n';

  reg({
    id: 'berkas', cat: 'alat', name: 'Pengelola Berkas', short: 'Berkas', icon: 'folder', type: 'page', fit: true,
    desc: 'Simpan, atur, edit, dan jalankan berkas di IndexedDB: video, audio, gambar, HTML, dan ZIP',
    kw: 'berkas file manager storage manager folder impor zip kompres ekstrak edit html video audio gambar indexeddb',
    render(page) {
      let recs = [], q = '', alive = true, busy = false;
      const thumbs = [];
      const crumb = h('div', { class: 'fm-crumb' });
      const list = h('div', { class: 'scroll' });
      const usage = h('div', { class: 'muted' });
      const selbar = h('div', { class: 'selbar', hidden: true });
      const clipBtn = btn('', () => pasteHere(), 'sm ok');
      const search = input({ type: 'search', placeholder: 'Cari nama berkas...' });
      const fi = h('input', { type: 'file', multiple: true, style: { display: 'none' } });
      const fd = h('input', { type: 'file', multiple: true, style: { display: 'none' } });
      fd.setAttribute('webkitdirectory', '');
      const prog = h('div', { class: 'pbar', hidden: true }, h('div', {}));
      const progT = h('div', { class: 'muted', hidden: true });
      const setProg = (i, n, label) => { prog.hidden = progT.hidden = i >= n; prog.firstChild.style.width = (n ? (i / n) * 100 : 0) + '%'; progT.textContent = `${label || 'Memproses'} ${i} dari ${n}`; };
      const guard2 = async (fn) => { if (busy) { showToast('Masih ada proses berjalan'); return; } busy = true; try { await fn(); } catch (e) { showToast('Gagal: ' + e.message); } busy = false; setProg(1, 1); };

      function drawCrumb() {
        crumb.replaceChildren(btn('Berkas', () => go('/')));
        let cur = '';
        fmState.cwd.split('/').filter(Boolean).forEach((s) => { cur += '/' + s; const p = cur; crumb.append(h('span', { class: 'muted', text: '/' }), btn(s, () => go(p))); });
        crumb.scrollLeft = crumb.scrollWidth;
      }
      function go(p) { fmState.cwd = p; fmState.sel.clear(); fmState.selMode = false; search.value = ''; q = ''; refresh(); }
      async function refresh() {
        drawCrumb();
        try {
          if (fmState.all && q) recs = (await fsAllUnder('/')).filter((r) => r.name.toLowerCase().includes(q));
          else recs = await fsList(fmState.cwd);
        } catch (e) { list.replaceChildren(note('Penyimpanan tidak bisa dibuka: ' + e.message, true)); return; }
        if (!alive) return;
        draw();
        fsUsage().then(async (u) => { let quota = ''; try { const e = await navigator.storage.estimate(); quota = ` dari ${fmtBytes(e.quota)} kuota situs`; } catch (er) {} if (alive) usage.textContent = `${u.files} berkas, ${u.dirs} folder, ${fmtBytes(u.total)} terpakai${quota}`; }).catch(() => {});
      }
      const sorted = () => {
        const a = recs.slice();
        if (q && !fmState.all) return a.filter((r) => r.name.toLowerCase().includes(q));
        if (fmState.sort === 'new') a.sort((x, y) => (x.type === y.type ? y.mtime - x.mtime : x.type === 'dir' ? -1 : 1));
        else if (fmState.sort === 'size') a.sort((x, y) => (x.type === y.type ? (y.size || 0) - (x.size || 0) : x.type === 'dir' ? -1 : 1));
        return a;
      };
      function toggleSel(r, forceOn) { fmState.selMode = true; if (fmState.sel.has(r.path) && !forceOn) fmState.sel.delete(r.path); else fmState.sel.add(r.path); if (!fmState.sel.size) fmState.selMode = false; draw(); }
      function onTap(r) { if (fmState.selMode) toggleSel(r); else if (r.type === 'dir') go(r.path); else openViewer(r, refresh); }
      function draw() {
        thumbs.splice(0).forEach((u) => URL.revokeObjectURL(u));
        const items = sorted();
        list.replaceChildren();
        clipBtn.hidden = !fmState.clip;
        if (fmState.clip) clipBtn.textContent = `Tempel ${fmState.clip.paths.length} item (${fmState.clip.cut ? 'pindah' : 'salin'})`;
        if (!items.length) list.append(empty(q ? 'Tidak ada berkas yang cocok.' : 'Folder ini kosong. Gunakan Impor, Folder baru, atau File baru.'));
        const chk = (on) => h('span', { class: 'fm-chk' + (on ? ' on' : '') }, ic('check'));
        if (fmState.view === 'grid') {
          const g = h('div', { class: 'fm-grid' });
          items.forEach((r, i) => {
            const k = kindOf(r), on = fmState.sel.has(r.path);
            const th = h('div', { class: 'th' });
            if (k === 'image' && thumbs.length < 60) { const u = URL.createObjectURL(r.data); thumbs.push(u); th.append(h('img', { src: u, alt: '' })); } else th.append(ic(KIND_ICON[k]));
            const card = h('div', { class: 'fm-card' + (on ? ' sel' : ''), onclick: () => onTap(r) }, fmState.selMode ? chk(on) : null, th, h('b', { text: r.name }), h('span', { class: 'muted', style: { fontSize: '.7em' }, text: r.type === 'dir' ? 'folder' : fmtBytes(r.size) }));
            card.addEventListener('contextmenu', (e) => { e.preventDefault(); toggleSel(r, true); });
            card.append(h('button', { type: 'button', class: 'ibtn', style: { position: 'absolute', top: '.3em', right: '.3em', width: '2em', height: '2em', background: 'rgba(0,0,0,.45)' }, 'aria-label': 'Menu', onclick: (e) => { e.stopPropagation(); itemMenu(r); } }, ic('more')));
            g.append(card);
          });
          list.append(g);
        } else {
          const l = h('div', { class: 'list' });
          items.slice(0, 600).forEach((r) => {
            const k = kindOf(r), on = fmState.sel.has(r.path);
            const row = h('div', { class: 'item', style: { cursor: 'pointer', borderColor: on ? 'var(--ac)' : '' }, onclick: () => onTap(r) },
              fmState.selMode ? chk(on) : null, ic(KIND_ICON[k]),
              h('div', { class: 'main' }, h('div', { class: 't1', text: r.name }), h('div', { class: 't2', text: (r.type === 'dir' ? 'folder' : fmtBytes(r.size)) + '  |  ' + fmtDate(r.mtime) + (fmState.all && q ? '  |  ' + parentOf(r.path) : '') })),
              h('button', { type: 'button', class: 'ibtn', style: { width: '2.4em', height: '2.4em' }, 'aria-label': 'Menu', onclick: (e) => { e.stopPropagation(); itemMenu(r); } }, ic('more')));
            row.addEventListener('contextmenu', (e) => { e.preventDefault(); toggleSel(r, true); });
            l.append(row);
          });
          if (items.length > 600) l.append(h('div', { class: 'muted', text: '... ' + (items.length - 600) + ' item lagi, gunakan pencarian' }));
          list.append(l);
        }
        drawSelbar();
      }
      function drawSelbar() {
        selbar.hidden = !fmState.selMode;
        if (!fmState.selMode) return;
        const paths = [...fmState.sel];
        selbar.replaceChildren(h('b', { text: paths.length + ' dipilih' }),
          btn('Semua', () => { sorted().forEach((r) => fmState.sel.add(r.path)); draw(); }, 'sm'),
          btnI('copy', 'Salin', () => { fmState.clip = { paths, cut: false }; fmState.selMode = false; fmState.sel.clear(); draw(); showToast('Disalin, buka folder tujuan lalu Tempel'); }, 'sm'),
          btnI('scissors', 'Potong', () => { fmState.clip = { paths, cut: true }; fmState.selMode = false; fmState.sel.clear(); draw(); showToast('Dipotong, buka folder tujuan lalu Tempel'); }, 'sm'),
          btnI('archive', 'ZIP', () => zipSelection(paths), 'sm'),
          btnI('trash', 'Hapus', () => deletePaths(paths), 'sm bad'),
          btn('Batal', () => { fmState.selMode = false; fmState.sel.clear(); draw(); }, 'sm'));
      }
      function deletePaths(paths) {
        confirmBox({ title: `Hapus ${paths.length} item?`, text: paths.length === 1 ? baseOf(paths[0]) + ' akan dihapus permanen beserta isinya.' : 'Item terpilih akan dihapus permanen beserta isinya.', yes: 'Hapus', danger: true,
          onYes: () => guard2(async () => { await fsDelete(paths); fmState.sel.clear(); fmState.selMode = false; showToast('Dihapus'); await refresh(); }) });
      }
      async function pasteHere() {
        const c = fmState.clip;
        if (!c) return;
        await guard2(async () => { await fsTransfer(c.paths, fmState.cwd, !c.cut); if (c.cut) fmState.clip = null; showToast(c.cut ? 'Dipindahkan' : 'Disalin'); await refresh(); });
      }
      async function collectZip(paths) {
        const entries = [];
        for (const p of paths) {
          const base = parentOf(p);
          const recs2 = await fsAllUnder(p);
          recs2.forEach((r) => { const rel = r.path.slice(base === '/' ? 1 : base.length + 1); entries.push({ path: rel, dir: r.type === 'dir', data: r.data }); });
        }
        return entries;
      }
      function zipSelection(paths) {
        promptBox({ title: 'Kompres jadi ZIP', label: 'Nama arsip', value: (paths.length === 1 ? baseOf(paths[0]) : 'arsip') + '.zip', yes: 'Buat ZIP', onOk: (v) => guard2(async () => {
          let nm = v.trim() || 'arsip.zip';
          if (!/\.zip$/i.test(nm)) nm += '.zip';
          const blob = await zipBuild(await collectZip(paths), (i, n) => setProg(i, n, 'Mengompres'));
          nm = await fsUniqueName(fmState.cwd, nm);
          await fsWrite(joinPath(fmState.cwd, nm), blob, 'application/zip');
          fmState.selMode = false; fmState.sel.clear();
          showToast('ZIP dibuat: ' + nm + ' (' + fmtBytes(blob.size) + ')');
          await refresh();
        }) });
      }
      async function importFiles(files) {
        const arr = Array.from(files);
        if (!arr.length) return;
        await guard2(async () => {
          let i = 0;
          for (const f of arr) {
            const rel = f.webkitRelativePath;
            let path;
            if (rel) path = joinPath(fmState.cwd, rel);
            else path = joinPath(fmState.cwd, await fsUniqueName(fmState.cwd, f.name));
            await fsWrite(path, f, f.type || mimeOf(f.name));
            setProg(++i, arr.length, 'Mengimpor');
          }
          showToast(arr.length + ' berkas diimpor');
          await refresh();
        });
      }
      fi.onchange = () => { importFiles(fi.files); fi.value = ''; };
      fd.onchange = () => { importFiles(fd.files); fd.value = ''; };
      const newFolder = () => promptBox({ title: 'Folder baru', label: 'Nama folder', value: 'Folder baru', yes: 'Buat', onOk: (v) => guard2(async () => { const n = v.trim().replace(/\//g, ''); if (!n) return; const p = joinPath(fmState.cwd, await fsUniqueName(fmState.cwd, n)); await fsMkdirs(p); await refresh(); }) });
      const newFile = () => promptBox({ title: 'File baru', label: 'Nama file (misalnya catatan.txt atau index.html)', value: 'baru.txt', yes: 'Buat', onOk: (v) => guard2(async () => { const n = v.trim().replace(/\//g, ''); if (!n) return; const nm = await fsUniqueName(fmState.cwd, n); const p = joinPath(fmState.cwd, nm); await fsWrite(p, extOf(nm) === 'html' ? HTML_TEMPLATE : '', mimeOf(nm)); await refresh(); const rec = await fsGet(p); if (rec) openViewer(rec, refresh); }) });

      function itemMenu(r) {
        const k = kindOf(r);
        const acts = [];
        const add = (icon, label, fn, cls) => acts.push({ icon, label, fn, cls });
        add('eye', r.type === 'dir' ? 'Buka folder' : 'Buka', () => onTap(Object.assign({}, r)));
        if (k === 'html') add('play', 'Jalankan halaman HTML', () => runHtml(r.path));
        if (r.type === 'file' && k !== 'text' && k !== 'html') add('edit', 'Buka sebagai teks', () => openEditor(r, refresh));
        if (r.type === 'file' && (k === 'text' || k === 'html')) add('edit', 'Edit isi', () => openEditor(r, refresh));
        add('edit', 'Ganti nama', () => promptBox({ title: 'Ganti nama', label: 'Nama baru', value: r.name, yes: 'Ganti', onOk: (v) => guard2(async () => { await fsRename(r.path, v); await refresh(); showToast('Nama diganti'); }) }));
        add('copy', 'Salin', () => { fmState.clip = { paths: [r.path], cut: false }; draw(); showToast('Disalin, buka folder tujuan lalu Tempel'); });
        add('scissors', 'Potong', () => { fmState.clip = { paths: [r.path], cut: true }; draw(); showToast('Dipotong, buka folder tujuan lalu Tempel'); });
        add('layers', 'Duplikat', () => guard2(async () => { await fsTransfer([r.path], parentOf(r.path), true); await refresh(); showToast('Diduplikat'); }));
        if (r.type === 'file') add('download', 'Unduh', () => downloadBlob(r.data, r.name));
        add('archive', r.type === 'dir' ? 'Unduh folder sebagai ZIP' : 'Kompres jadi ZIP', () => (r.type === 'dir' ? guard2(async () => { const blob = await zipBuild(await collectZip([r.path]), (i, n) => setProg(i, n, 'Mengompres')); downloadBlob(blob, r.name + '.zip'); }) : zipSelection([r.path])));
        if (r.type === 'dir') add('archive', 'Simpan folder sebagai ZIP di sini', () => zipSelection([r.path]));
        add('info', 'Info', () => openSheet({ title: r.name, sections: [{ name: 'Info', build: (c) => c.append(kvTable([['Nama', r.name], ['Lokasi', r.path], ['Jenis', r.type === 'dir' ? 'folder' : r.mime || '-'], ['Ukuran', r.type === 'dir' ? '-' : fmtBytes(r.size)], ['Diubah', new Date(r.mtime).toLocaleString('id-ID')]])) }] }));
        add('trash', 'Hapus', () => deletePaths([r.path]), 'bad');
        add('check', 'Pilih beberapa', () => toggleSel(r, true));
        openSheet({ title: r.name, sub: r.type === 'dir' ? 'folder' : fmtBytes(r.size), sections: [{ name: 'Menu', build: (c) => c.append(h('div', { class: 'list' }, acts.map((a) => h('button', { type: 'button', class: 'item', onclick: () => { closeSheet(); setTimeout(a.fn, 120); } }, ic(a.icon), h('div', { class: 'main' }, h('div', { class: 't1' + (a.cls ? ' bad' : ''), text: a.label }))))))}] });
      }

      search.addEventListener('input', debounce(async () => { q = search.value.trim().toLowerCase(); await refresh(); }, 150));
      list.addEventListener('dragover', (e) => { e.preventDefault(); });
      list.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) importFiles(e.dataTransfer.files); });
      const allChip = h('button', { type: 'button', class: 'chip' + (fmState.all ? ' on' : ''), text: 'Cari di semua folder', onclick: () => { fmState.all = !fmState.all; allChip.classList.toggle('on', fmState.all); refresh(); } });
      page.append(crumb,
        h('div', { class: 'row' },
          btnI('plus', 'Folder', newFolder, 'sm'), btnI('file', 'File', newFile, 'sm'), btnI('upload', 'Impor', () => fi.click(), 'sm pri'), btn('Impor folder', () => fd.click(), 'sm'),
          btn('Pilih', () => { fmState.selMode = !fmState.selMode; if (!fmState.selMode) fmState.sel.clear(); draw(); }, 'sm'),
          btn('Tampilan', () => { fmState.view = fmState.view === 'list' ? 'grid' : 'list'; draw(); }, 'sm'), clipBtn, fi, fd),
        h('div', { class: 'row nw' }, search),
        h('div', { class: 'row' }, chipRow([['name', 'Nama'], ['new', 'Terbaru'], ['size', 'Ukuran']], fmState.sort, (v) => { fmState.sort = v; draw(); }, 'chips'), allChip),
        selbar, prog, progT, list, usage);
      refresh();
      return () => { alive = false; thumbs.splice(0).forEach((u) => URL.revokeObjectURL(u)); };
    }
  });


  // ============================================================
  //  PENGUNDUH FILE WEB (ke ZIP, atau ke Pengelola Berkas)
  // ============================================================
  const dlState = { items: [], custom: '', flat: false, proxy: false, toFs: false, inline: true, mainMode: 'src' };
  function hashStr(s) { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0; return x.toString(36); }
  function dlCat(url, hint) {
    const t = guessType(url, '', hint);
    if (/^(script)$/.test(t)) return 'js';
    if (t === 'style') return 'css';
    if (t === 'image') return 'gambar';
    if (['video', 'audio'].includes(t)) return 'media';
    if (t === 'font') return 'font';
    if (t === 'html') return 'html';
    return 'lain';
  }
  function dlPath(url, cat, used, flat) {
    let u;
    try { u = new URL(url); } catch (e) { return 'berkas-' + hashStr(url); }
    let path = decodeURIComponent(u.pathname);
    if (path.endsWith('/') || path === '') path += 'index';
    let name = path.replace(/^\/+/, '').replace(/[<>:"|?*\\]/g, '_');
    const last = name.split('/').pop();
    if (!/\.[A-Za-z0-9]{1,6}$/.test(last)) name += cat === 'html' ? '.html' : cat === 'css' ? '.css' : cat === 'js' ? '.js' : '';
    if (u.search) name = name.replace(/(\.[A-Za-z0-9]{1,6})?$/, (m) => '_' + hashStr(u.search) + (m || ''));
    let full = flat ? name.split('/').pop() : u.hostname + '/' + name;
    let n = 1;
    const base = full;
    while (used.has(full)) { n++; full = base.replace(/(\.[A-Za-z0-9]{1,6})?$/, (m) => '_' + n + (m || '')); }
    used.add(full);
    return full;
  }
  function scanDownloads() {
    const map = new Map();
    const add = (url, cat, label, text) => { if (!url && text == null) return; const key = url || label; if (map.has(key)) return; map.set(key, { url, cat, label: label || shortUrl(url), text: text != null ? text : null, on: true }); };
    add(location.href, 'html', 'Halaman utama');
    try { collectSources().forEach((s) => { if (s.url && /^https?:/i.test(s.url)) add(abs(s.url), dlCat(s.url, s.tag), shortUrl(s.url)); else if (s.text != null && dlState.inline) add(null, s.tag === 'style' ? 'css' : 'js', s.label, s.text); }); } catch (e) {}
    performance.getEntriesByType('resource').forEach((r) => { if (/^https?:/i.test(r.name)) add(r.name, dlCat(r.name, r.initiatorType), shortUrl(r.name)); });
    dlState.items = [...map.values()];
  }
  reg({
    id: 'unduh', cat: 'sumber', name: 'Unduh Seluruh File Web', short: 'Unduh Web', icon: 'download', type: 'page',
    desc: 'Unduh semua file halaman ini (HTML, JS, CSS, gambar, font) menjadi ZIP, atau unduh daftar URL kustom',
    kw: 'unduh download semua file website situs zip simpan salin halaman html css js gambar url kustom',
    render(page) {
      let filter = 'all';
      const list = h('div', { class: 'list' });
      const cnt = h('div', { class: 'muted' });
      const prog = h('div', { class: 'pbar', hidden: true }, h('div', {}));
      const progT = h('div', { class: 'muted', hidden: true });
      const fails = h('div', { class: 'col' });
      const custom = area({ rows: 4, placeholder: 'Satu URL per baris, misalnya:\nhttps://contoh.com/gambar.png\nhttps://contoh.com/data.json', value: dlState.custom });
      const CATN = { html: 'HTML', js: 'JS', css: 'CSS', gambar: 'Gambar', media: 'Media', font: 'Font', lain: 'Lainnya' };
      function counts() { const c = { all: dlState.items.length }; dlState.items.forEach((i) => { c[i.cat] = (c[i.cat] || 0) + 1; }); return c; }
      const chipsHolder = h('div', {});
      function drawChips() { const c = counts(); chipsHolder.replaceChildren(chipRow([['all', 'Semua ' + c.all]].concat(Object.keys(CATN).filter((k) => c[k]).map((k) => [k, CATN[k] + ' ' + c[k]])), filter, (v) => { filter = v; draw(); }, 'chips')); }
      function draw() {
        const items = dlState.items.filter((i) => filter === 'all' || i.cat === filter);
        const on = dlState.items.filter((i) => i.on).length;
        cnt.textContent = `${on} dari ${dlState.items.length} file dipilih`;
        list.replaceChildren();
        items.slice(0, 400).forEach((it) => list.append(h('button', { type: 'button', class: 'item wrap', onclick: () => { it.on = !it.on; draw(); } },
          h('span', { class: 'fm-chk' + (it.on ? ' on' : '') }, ic('check')), pill(CATN[it.cat], ''), h('div', { class: 'main' }, h('div', { class: 't1 mono', text: it.label })))));
        if (items.length > 400) list.append(h('div', { class: 'muted', text: '... ' + (items.length - 400) + ' file lagi, pakai filter jenis' }));
      }
      function scan() { scanDownloads(); drawChips(); draw(); }
      function addCustom() {
        dlState.custom = custom.value;
        const urls = custom.value.split('\n').map((s) => s.trim()).filter(Boolean);
        let n = 0;
        urls.forEach((u) => { const a = abs(/^[a-z]+:\/\//i.test(u) ? u : 'https://' + u); if (!dlState.items.some((i) => i.url === a)) { dlState.items.push({ url: a, cat: dlCat(a), label: shortUrl(a), text: null, on: true, custom: true }); n++; } });
        showToast(n + ' URL ditambahkan'); drawChips(); draw();
      }
      async function fetchOne(it) {
        const same = (() => { try { return new URL(it.url).origin === location.origin; } catch (e) { return false; } })();
        const tryFetch = async (u) => { const r = await origFetch(u, { credentials: same ? 'include' : 'omit' }); if (!r.ok) throw new Error('HTTP ' + r.status); return new Uint8Array(await r.arrayBuffer()); };
        try { return await tryFetch(it.url); }
        catch (e) {
          if (dlState.proxy && cfg.proxy) return await tryFetch(cfg.proxy + encodeURIComponent(it.url));
          throw new Error(same ? e.message : 'diblokir CORS atau jaringan (' + e.message + ')');
        }
      }
      let running = false;
      async function start() {
        if (running) return;
        const chosen = dlState.items.filter((i) => i.on);
        if (!chosen.length) { showToast('Pilih minimal satu file'); return; }
        running = true; fails.replaceChildren(); prog.hidden = progT.hidden = false;
        const used = new Set(), entries = [], failed = [];
        let done = 0;
        const upd = () => { prog.firstChild.style.width = (done / chosen.length) * 100 + '%'; progT.textContent = `Mengunduh ${done} dari ${chosen.length}`; };
        upd();
        const queue = chosen.slice();
        const worker = async () => {
          while (queue.length) {
            const it = queue.shift();
            try {
              let data;
              if (it.text != null) data = it.text;
              else if (it.url === location.href && dlState.mainMode === 'dom') { const cl = document.documentElement.cloneNode(true); cl.querySelectorAll('[id^="__edge_"]').forEach((n) => n.remove()); data = '<!DOCTYPE html>\n' + cl.outerHTML; }
              else data = await fetchOne(it);
              const path = it.url ? dlPath(it.url, it.cat, used, dlState.flat) : 'inline/' + (it.label.replace(/[^\w.-]+/g, '_') || 'inline') + (it.cat === 'css' ? '.css' : '.js');
              entries.push({ path, data });
            } catch (e) { failed.push({ it, err: e.message }); }
            done++; upd();
          }
        };
        await Promise.all([worker(), worker(), worker(), worker()]);
        if (!entries.length) { running = false; prog.hidden = progT.hidden = true; fails.append(note('Semua file gagal diunduh. Biasanya karena CORS pada domain lain. Isi awalan proxy CORS di Web Viewer lalu aktifkan opsi proxy di bawah.', true)); }
        else {
          progT.textContent = 'Mengemas ZIP...';
          try {
            if (failed.length) entries.push({ path: '_gagal.txt', data: failed.map((f) => f.it.url + '  ->  ' + f.err).join('\n') });
            const blob = await zipBuild(entries, (i, n) => { prog.firstChild.style.width = (i / n) * 100 + '%'; });
            const host = location.hostname.replace(/[^\w.-]+/g, '_') || 'situs';
            const name = `web-${host}-${new Date().toISOString().slice(0, 10)}.zip`;
            if (dlState.toFs) { const dir = '/unduhan/' + host; for (const en of entries) await fsWrite(joinPath(dir, en.path), new Blob([en.data]), mimeOf(en.path)); showToast('Disimpan ke Pengelola Berkas: ' + dir); }
            downloadBlob(blob, name);
          } catch (e) { fails.append(note('Gagal mengemas: ' + e.message, true)); }
          running = false; prog.hidden = progT.hidden = true;
        }
        if (failed.length) {
          fails.append(h('b', { text: failed.length + ' file gagal diunduh' }));
          failed.slice(0, 40).forEach((f) => fails.append(h('div', { class: 'item wrap' }, h('div', { class: 'main' }, h('div', { class: 't1 mono', text: f.it.label }), h('div', { class: 't2', text: f.err })), btn('Buka', () => openUrl(f.it.url), 'sm'))));
        }
      }
      const opt = (label, key, desc) => switchRow(label, !!dlState[key], (v) => { dlState[key] = v; }, desc);
      page.append(
        note('Mengunduh file milik situs ini dan domain lain yang dipakai halaman. File dari domain lain hanya bisa diambil bila server mengizinkan (CORS). Hasilnya dibungkus menjadi satu ZIP.'),
        h('div', { class: 'row' }, btnI('refresh', 'Pindai ulang', scan, 'sm'), btn('Pilih semua', () => { dlState.items.filter((i) => filter === 'all' || i.cat === filter).forEach((i) => { i.on = true; }); draw(); }, 'sm'), btn('Kosongkan pilihan', () => { dlState.items.filter((i) => filter === 'all' || i.cat === filter).forEach((i) => { i.on = false; }); draw(); }, 'sm')),
        chipsHolder, cnt, list,
        h('div', { class: 'card' }, h('h3', { text: 'URL kustom' }), custom, btn('Tambahkan ke daftar', addCustom, 'sm pri')),
        h('div', { class: 'card' }, h('h3', { text: 'Pilihan' }),
          opt('Struktur datar (tanpa folder domain)', 'flat'),
          opt('Pakai proxy CORS bila gagal', 'proxy', cfg.proxy ? 'Awalan proxy: ' + cfg.proxy : 'Awalan proxy belum diisi (atur di Web Viewer)'),
          opt('Simpan juga ke Pengelola Berkas', 'toFs', 'Disalin ke folder /unduhan/nama-situs'),
          h('div', { class: 'muted', text: 'HTML utama diambil dari:' }), chipRow([['src', 'Sumber asli'], ['dom', 'Kondisi sekarang (DOM)']], dlState.mainMode, (v) => { dlState.mainMode = v; }, 'seg')),
        btnI('download', 'Unduh yang dipilih sebagai ZIP', start, 'pri full'), prog, progT, fails);
      if (dlState.items.length) { drawChips(); draw(); } else scan();
    }
  });


  // ============================================================
  //  PENGATURAN
  // ============================================================
  const ACCENTS = [['#5eead4', 'Tosca'], ['#60a5fa', 'Biru'], ['#a78bfa', 'Ungu'], ['#f472b6', 'Merah muda'], ['#fbbf24', 'Kuning'], ['#4ade80', 'Hijau']];
  reg({
    id: 'pengaturan', cat: 'atur', name: 'Pengaturan Tampilan', icon: 'gear', type: 'page',
    desc: 'Ukuran tulisan, warna aksen, transparansi, animasi, dan posisi tombol peluncur',
    kw: 'pengaturan setting ukuran font warna aksen animasi transparansi tombol',
    render(page) {
      const scaleRow = chipRow([[90, 'Kecil'], [100, 'Normal'], [115, 'Besar'], [130, 'Sangat besar']], cfg.scale, (v) => { cfg.scale = v; saveCfg(); applyCfg(); }, 'chips');
      const colsRow = chipRow([[2, '2 kolom'], [3, '3 kolom'], [4, '4 kolom']], cfg.cols, (v) => { cfg.cols = v; saveCfg(); applyCfg(); }, 'chips');
      const sw = h('div', { class: 'row' }, ACCENTS.map(([c, n]) => h('button', {
        type: 'button', 'aria-label': n, title: n, class: 'ibtn', style: { background: c, borderColor: cfg.accent === c ? '#fff' : 'transparent', borderWidth: '3px' },
        onclick: () => { cfg.accent = c; saveCfg(); applyCfg(); Array.from(sw.children).forEach((b, i) => { b.style.borderColor = ACCENTS[i][0] === c ? '#fff' : 'transparent'; }); }
      })));
      const op = input({ type: 'range', min: 80, max: 100, step: 1, value: cfg.opacity });
      const opv = h('span', { class: 'muted', text: cfg.opacity + '%' });
      op.oninput = () => { cfg.opacity = +op.value; opv.textContent = cfg.opacity + '%'; applyCfg(); };
      op.onchange = saveCfg;
      page.append(
        note('Tema DevTools selalu gelap. Semua pengaturan disimpan di perangkat ini.'),
        h('div', { class: 'card' }, h('h3', { text: 'Ukuran tampilan' }), scaleRow),
        h('div', { class: 'card' }, h('h3', { text: 'Jumlah kolom menu' }), colsRow, h('div', { class: 'muted', text: 'Dengan 2 kolom, penjelasan singkat tiap ikon ikut ditampilkan.' })),
        h('div', { class: 'card' }, h('h3', { text: 'Warna aksen' }), sw),
        h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h3', { text: 'Transparansi panel' }), opv), op, h('div', { class: 'muted', text: 'Nilai lebih kecil membuat halaman di belakang panel sedikit terlihat.' })),
        switchRow('Animasi', cfg.anim, (v) => { cfg.anim = v; saveCfg(); applyCfg(); }, 'Matikan agar perpindahan menu langsung tanpa efek gerak'),
        h('div', { class: 'card' }, h('h3', { text: 'Tombol peluncur' }), h('div', { class: 'muted', text: 'Saat DevTools disembunyikan, tombol bulat muncul di tepi layar. Geser tombol itu untuk memindahkannya.' }),
          h('div', { class: 'row' }, btn('Pindah ke kiri', () => { cfg.lx = 0; saveCfg(); placeLauncher(); }, 'sm'), btn('Pindah ke kanan', () => { cfg.lx = 1; saveCfg(); placeLauncher(); }, 'sm'), btn('Tengah layar', () => { cfg.ly = 0.5; saveCfg(); placeLauncher(); }, 'sm'))),
        btn('Kembalikan pengaturan awal', () => confirmBox({ title: 'Kembalikan pengaturan awal?', text: 'Ukuran, warna, transparansi, animasi, dan posisi tombol akan dikembalikan.', yes: 'Kembalikan', onYes: () => { Object.assign(cfg, { scale: 100, accent: '#5eead4', anim: true, opacity: 97, lx: 0.94, ly: 0.5, cols: 3 }); saveCfg(); applyCfg(); goHome(); showToast('Pengaturan dikembalikan'); } })),
        sub('Tentang'),
        kvTable([['Nama', 'Edge DevTools v6'], ['Jumlah alat', TOOLS.length + ' alat dalam ' + CATS.length + ' kategori'], ['Cara menutup', 'Tombol turun di pojok atas untuk menyembunyikan, tombol power untuk menutup permanen']]));
    }
  });
  reg({
    id: 'tutup', cat: 'atur', name: 'Tutup Permanen', icon: 'power', type: 'action', danger: true,
    desc: 'Hapus DevTools sepenuhnya dari halaman ini. Jalankan script lagi untuk membukanya',
    confirm: 'Seluruh tampilan Edge DevTools akan dihapus dari halaman ini, semua saklar dimatikan, dan semua hook dikembalikan seperti semula. Untuk membukanya lagi, jalankan script ini sekali lagi.',
    kw: 'tutup keluar hapus permanen matikan exit close',
    run() { setTimeout(() => { try { window.__edgeDT_cleanup(); } catch (e) {} }, 50); }
  });

  // ============================================================
  //  MULAI
  // ============================================================
  const SHORT = { cari: 'Cari Elemen', htmlhal: 'HTML Halaman', 'pantau-dom': 'Pantau DOM', window: 'Variabel Global', snippet: 'Snippet', impor: 'Impor Skrip', req: 'Kirim Request', offline: 'Mode Offline',
    src: 'Daftar Sumber', links: 'Daftar Tautan', idb: 'IndexedDB', cache: 'Cache dan SW', 'hapus-data': 'Hapus Data Situs', outline: 'Garis Layout', freeze: 'Bekukan Animasi', 'hide-media': 'Sembunyi Gambar',
    'hl-links': 'Sorot Tautan', scroll: 'Paksa Gulir', dark: 'Mode Gelap', 'no-css': 'Matikan CSS', 'reveal-pass': 'Lihat Password', fps: 'Meter FPS', taps: 'Titik Sentuh', 'no-popup': 'Blokir Popup',
    device: 'Info Perangkat', perf: 'Performa', forms: 'Form dan Input', meta: 'Meta dan SEO', warna: 'Palet Warna', font: 'Font Halaman', izin: 'Status Izin', konversi: 'Konverter',
    'q-reload': 'Muat Ulang', 'q-top': 'Ke Atas', 'q-bottom': 'Ke Bawah', 'q-text': 'Salin Teks', 'q-url': 'Salin Alamat', 'q-pause': 'Jeda Media', 'q-full': 'Layar Penuh', 'q-print': 'Cetak atau PDF', tutup: 'Tutup Permanen',
    elemen: 'Elemen', listener: 'Listener', konsol: 'Konsol', vars: 'Variabel', net: 'Request', web: 'Web Viewer', media: 'Media', storage: 'Storage', 'edit-teks': 'Edit Teks', unlock: 'Buka Kunci', 'hide-fixed': 'Sembunyi Melayang', pengaturan: 'Pengaturan' };
  Object.entries(SHORT).forEach(([id, s]) => { const tl = toolById(id); if (tl && !tl.short) tl.short = s; });
  window.__edgeDT = { alat: (id) => { setOpen(true); openTool(id); }, buka: () => setOpen(true), sembunyikan: () => setOpen(false), tutup: () => window.__edgeDT_cleanup() };
  onCleanup(() => { delete window.__edgeDT; });
  applyCfg();
  showBrand();
  renderHomeList();
  updateNetBadge();
  const siteProf = profileFor(location.hostname);
  setOpen(!(cfg.autoPriv || siteProf));
  // Terapkan perlindungan privasi yang diminta aktif otomatis
  if (cfg.autoPriv && Array.isArray(cfg.autoOn)) cfg.autoOn.forEach((id) => { try { setToggle(id, true, true); } catch (e) {} });
  if (siteProf) applyProfile(siteProf);
  };
  if (document.documentElement) __main();
  else { const __mo = new MutationObserver(() => { if (document.documentElement) { __mo.disconnect(); __main(); } }); __mo.observe(document, { childList: true }); }
})();
