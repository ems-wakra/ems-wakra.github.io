/* EMSW Pick-Up: one-tap "Save as app".
   Android / Chromebook / laptop (Chrome, Edge, Samsung Internet): opens the browser's own Install pop-up.
   iPhone / iPad: Apple doesn't allow this, so it shows an arrow to Safari's Share button.
   Inside WhatsApp / Instagram etc.: asks to open the link in the phone's browser first. */
(function () {
  var deferred = null;
  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)|GSA\//i.test(ua);
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function () { deferred = null; hideButtons(); toast('✓ Saved to your home screen'); });

  function hideButtons() {
    document.querySelectorAll('[onclick*="openSave"], #install').forEach(function (b) { b.style.display = 'none'; });
  }
  if (standalone) document.addEventListener('DOMContentLoaded', hideButtons);

  function toast(msg) {
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#d6b25e;color:#03180d;font:700 15px Montserrat,sans-serif;padding:12px 20px;border-radius:99px;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.4)';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500);
  }

  function overlay(html) {
    var o = document.createElement('div');
    o.id = 'iosHint';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:99999;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:0 18px 22px;font:16px/1.45 Montserrat,"Segoe UI",sans-serif;color:#f3f1e8;text-align:center';
    o.innerHTML = html;
    o.onclick = function () { o.remove(); };
    document.body.appendChild(o);
  }

  /* Returns true when it handled the request itself. */
  window.tryInstall = function () {
    if (standalone) { toast('✓ Already saved as an app'); return true; }
    if (inApp) {
      overlay('<div style="background:#062a17;border:1px solid #d6b25e;border-radius:16px;padding:18px;max-width:420px;margin-bottom:40vh">' +
        '<div style="font-size:30px">↗</div><b style="color:#f0d78f">Open in your browser first</b><br>' +
        'Tap <b>⋮</b> or <b>⋯</b> at the top, choose <b>Open in Chrome</b> (or <b>Open in Safari</b>), then tap <b>📲 Save as app</b> again.' +
        '<div style="margin-top:10px;font-size:13px;color:#a9c4b3">Tap anywhere to close</div></div>');
      return true;
    }
    if (deferred) {
      var d = deferred; deferred = null;
      d.prompt();
      d.userChoice.then(function (c) { if (c.outcome === 'accepted') toast('✓ Saved to your home screen'); });
      return true;
    }
    if (isIOS) {
      overlay('<div style="background:#062a17;border:1px solid #d6b25e;border-radius:16px;padding:16px 18px;max-width:420px">' +
        '<b style="color:#f0d78f;font-size:17px">Save to your Home Screen</b><br>' +
        '1. Tap the <b>Share</b> button <span style="display:inline-block;border:1.5px solid #f0d78f;border-radius:6px;padding:0 6px">⬆</span> below<br>' +
        '2. Scroll and tap <b>Add to Home Screen</b><br>3. Tap <b>Add</b>' +
        '<div style="margin-top:8px;font-size:13px;color:#a9c4b3">Tap anywhere to close</div></div>' +
        '<div style="font-size:44px;line-height:1;margin-top:10px;color:#f0d78f;animation:emswBob 1s ease-in-out infinite">⬇</div>' +
        '<style>@keyframes emswBob{50%{transform:translateY(10px)}}</style>');
      return true;
    }
    return false; /* no install pop-up available: the page shows its step-by-step guide */
  };
})();
