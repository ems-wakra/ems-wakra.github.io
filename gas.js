/* EMSW Pick-Up: runs the app pages outside Apps Script, behind the EMS staff login page.
   - Staff enter their @emsw.sch.qa email once; this device remembers it.
   - google.script.run is replaced with web requests that carry that email
     (the server accepts only @emsw.sch.qa and logs it as "Marked by").
   Requests are sent without Google cookies, so phones signed in to several Google
   accounts never hit the "/u/1/ ... file cannot be opened" error. */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbyvV__pLqUMPxumH4jal8gzJlOthDgPCVIdE5KYGF0izABsfO4mRihhbRU3piiGwBXyFA/exec';
  var DOMAIN = 'emsw.sch.qa';
  var KEY = 'emsw_staff';
  var SITE = location.origin + location.pathname.replace(/[^/]*$/, '');

  var ready = new Promise(function (res) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', res); else res();
  });

  /* ---------- staff email (remembered on this device) ---------- */
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.email && RX.test(s.email) ? s : null; } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  var RX = /^[a-z0-9._%+-]+@emsw\.sch\.qa$/i;

  var staff = load();
  var waiters = [];
  function whenSignedIn() {
    if (staff) return Promise.resolve(staff);
    return new Promise(function (res) { waiters.push(res); ready.then(showGate); });
  }
  function signedIn(s) {
    staff = s; save(s); hideGate();
    var w = waiters; waiters = []; w.forEach(function (f) { f(s); });
    document.dispatchEvent(new CustomEvent('emsw-signed-in', { detail: s }));
  }
  window.emswStaff = function () { return staff; };
  window.emswSignOut = function () { clear(); staff = null; location.reload(); };

  /* ---------- requests ---------- */
  function post(body) {
    return fetch(API, {
      method: 'POST', credentials: 'omit', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) throw new Error('Server error ' + res.status);
      return res.json();
    });
  }

  function send(fn, args) {
    if (fn === 'getLinks') return Promise.resolve({ base: SITE, launcher: SITE });
    return whenSignedIn().then(function (s) {
      return post({ fn: fn, args: args, u: s.email });
    }).then(function (j) {
      if (j && j.err === 'AUTH') { clear(); staff = null; return send(fn, args); }
      if (!j || !j.ok) throw new Error((j && j.err) || 'Server error');
      return j.r;
    });
  }
  function call(fn, args) { return ready.then(function () { return send(fn, args); }); }

  /* ---------- EMS login page ---------- */
  var gate;
  function css() {
    var st = document.createElement('style');
    st.textContent =
      '#emswGate{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;' +
      'background:radial-gradient(1200px 600px at 50% -10%,#0f6a3a 0%,#062a17 55%,#03180d 100%);color:#f3f1e8;font:16px/1.5 Montserrat,"Segoe UI",Arial,sans-serif;text-align:center}' +
      '#emswGate .box{width:100%;max-width:400px}' +
      '#emswGate .crest{width:96px;height:96px;border-radius:24px;box-shadow:0 10px 30px rgba(0,0,0,.45);margin-bottom:18px}' +
      '#emswGate h1{font:700 30px/1.15 "Playfair Display",Georgia,serif;margin:0;color:#fff}' +
      '#emswGate .sub{letter-spacing:.32em;color:#d6b25e;font-size:12px;margin:8px 0 26px;text-transform:uppercase}' +
      '#emswGate .card{background:rgba(3,24,13,.55);border:1px solid rgba(214,178,94,.35);border-radius:20px;padding:22px 18px}' +
      '#emswGate .card b{color:#f0d78f}' +
      '#emswGate input{width:100%;box-sizing:border-box;margin:16px 0 12px;padding:14px 16px;border-radius:14px;border:1px solid rgba(214,178,94,.55);background:#03180d;color:#fff;font:16px Montserrat,Arial,sans-serif;text-align:center}' +
      '#emswGate input:focus{outline:2px solid #d6b25e}' +
      '#emswGate button{width:100%;min-height:50px;border:0;border-radius:99px;background:linear-gradient(180deg,#f0d78f,#d6b25e);color:#03180d;font:700 16px Montserrat,Arial,sans-serif;cursor:pointer}' +
      '#emswGate .err{display:none;margin-top:12px;background:rgba(192,57,43,.18);border:1px solid rgba(192,57,43,.6);color:#ffd9d3;border-radius:12px;padding:10px 12px;font-size:14px}' +
      '#emswGate .note{font-size:13px;color:#a9c4b3;margin-top:12px}' +
      '#emswGate .foot{margin-top:22px;font-size:12px;color:#7fa08d}';
    document.head.appendChild(st);
  }

  function showGate() {
    if (staff || gate) return;
    css();
    gate = document.createElement('div');
    gate.id = 'emswGate';
    gate.innerHTML =
      '<div class="box"><img class="crest" src="icon-192.png" alt="EMS">' +
      '<h1>Student Pick-Up</h1><div class="sub">EMS Al Wakra · Staff</div>' +
      '<form class="card" id="emswForm" autocomplete="on"><div>Enter your <b>EMS school email</b></div>' +
      '<input id="emswEmail" type="email" inputmode="email" autocomplete="email" placeholder="name@' + DOMAIN + '" required>' +
      '<button type="submit">Continue</button>' +
      '<div class="err" id="emswErr"></div>' +
      '<div class="note">You only need to do this once on each device.</div></form>' +
      '<div class="foot">For EMS Al Wakra staff only</div></div>';
    document.body.appendChild(gate);
    var f = document.getElementById('emswForm'), inp = document.getElementById('emswEmail'), err = document.getElementById('emswErr');
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var v = String(inp.value || '').trim().toLowerCase();
      if (!RX.test(v)) {
        err.innerHTML = 'Please use your school email ending in <b>@' + DOMAIN + '</b>.';
        err.style.display = 'block'; inp.focus(); return;
      }
      signedIn({ email: v, since: Date.now() });
    };
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 300);
  }
  function hideGate() { if (gate) { gate.remove(); gate = null; } }

  /* Show the EMS login page straight away when this device hasn't signed in yet. */
  if (!staff) ready.then(showGate);

  /* ---------- google.script.* replacement ---------- */
  function runner(ok, fail, user) {
    return new Proxy({}, {
      get: function (_, name) {
        if (name === 'withSuccessHandler') return function (f) { return runner(f, fail, user); };
        if (name === 'withFailureHandler') return function (f) { return runner(ok, f, user); };
        if (name === 'withUserObject') return function (u) { return runner(ok, fail, u); };
        return function () {
          var args = Array.prototype.slice.call(arguments);
          call(name, args).then(function (r) { if (ok) ok(r, user); },
            function (e) { if (fail) fail(e, user); else console.error(name, e); });
        };
      }
    });
  }

  function params() {
    var p = {}, ps = {};
    new URLSearchParams(location.search).forEach(function (v, k) { p[k] = v; (ps[k] = ps[k] || []).push(v); });
    return { parameter: p, parameters: ps, hash: location.hash.replace(/^#/, '') };
  }

  window.google = window.google || {};
  window.google.script = {
    run: runner(null, null, undefined),
    url: { getLocation: function (cb) { ready.then(function () { cb(params()); }); } },
    history: {
      replace: function (state, query) {
        var q = new URLSearchParams(query || {}).toString();
        history.replaceState(state, '', location.pathname + (q ? '?' + q : ''));
      },
      push: function (state, query) {
        var q = new URLSearchParams(query || {}).toString();
        history.pushState(state, '', location.pathname + (q ? '?' + q : ''));
      },
      setChangeHandler: function () {}
    },
    host: { close: function () {}, setHeight: function () {}, setWidth: function () {} }
  };
})();
