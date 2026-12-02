/* EMSW Pick-Up: runs the app pages outside Apps Script.
   Replaces google.script.run with plain web requests to the Apps Script API.
   Requests are sent without Google cookies, so a browser signed in to several
   Google accounts never hits the "/u/1/ ... file cannot be opened" error. */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbyvV__pLqUMPxumH4jal8gzJlOthDgPCVIdE5KYGF0izABsfO4mRihhbRU3piiGwBXyFA/exec';
  var SITE = location.origin + location.pathname.replace(/[^/]*$/, '');

  var ready = new Promise(function (res) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', res); else res();
  });

  function call(fn, args) {
    return ready.then(function () { return send(fn, args); });
  }

  function send(fn, args) {
    if (fn === 'getLinks') return Promise.resolve({ base: SITE, launcher: SITE });
    return fetch(API, {
      method: 'POST',
      credentials: 'omit',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args })
    }).then(function (res) {
      if (!res.ok) throw new Error('Server error ' + res.status);
      return res.json();
    }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.err) || 'Server error');
      return j.r;
    });
  }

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
