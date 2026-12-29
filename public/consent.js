/* Cookie consent + Meta pixel (used by /party and /party/thanks).
   Each page sets window.EJI_PIXEL = {id:'…', events:['PageView', …]} before loading this file.
   Nothing is sent to Meta until the visitor clicks "Accept": Meta's script (fbevents.js) is only loaded then.
   The choice is remembered in localStorage ("eji-cookie-consent": "granted" or "denied"), so /party/thanks knows it too. */
(function () {
  var KEY = 'eji-cookie-consent';
  var cfg = window.EJI_PIXEL || {};
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  // Meta's standard fbq queue, without loading Meta's script yet
  if (!window.fbq) {
    var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n;
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
  }
  window.fbq('consent', 'revoke'); // before init: no data until consent

  // An event is a name ('PageView') or {name, params, once}: params go with it (e.g. Purchase value),
  // once is a key that makes it fire only once per visit (remembered in sessionStorage),
  // or once per person when "ever" is set too (remembered in localStorage).
  function fire(ev) {
    if (typeof ev === 'string') { window.fbq('track', ev); return; }
    if (ev.once) {
      try {
        var memory = ev.ever ? localStorage : sessionStorage;
        if (memory.getItem(ev.once)) return;
        memory.setItem(ev.once, '1');
      } catch (e) {}
    }
    if (ev.params) window.fbq('track', ev.name, ev.params); else window.fbq('track', ev.name);
  }
  // For an event that is only known after the page has loaded (e.g. a checked payment): sent now if the visitor
  // has accepted, otherwise it waits for "Accept". Without consent it is never sent.
  window.EJI_TRACK = function (ev) { if (started) fire(ev); else (cfg.events = cfg.events || []).push(ev); };

  var started = false;
  function start() {
    if (started || !cfg.id) return;
    started = true;
    window.fbq('init', cfg.id);
    (cfg.events || []).forEach(fire);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    // Meta's script holds every queued command after 'revoke' until 'grant' is called on the loaded script,
    // so grant only once it has loaded (a queued grant stays stuck behind the revoke).
    s.onload = function () { window.fbq('consent', 'grant'); };
    document.head.appendChild(s);
  }

  var choice = get();
  if (choice === 'granted') { start(); return; }
  if (choice === 'denied') return;

  // No choice yet: show the banner
  var css =
    '.cookie{position:fixed;left:0;right:0;bottom:0;z-index:20;background:#fffdfa;color:#16245a;border-top:1px solid #e4e0da;box-shadow:0 -8px 24px rgba(14,25,64,.12);' +
    'display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px 20px;padding:14px 16px;font:15px/1.5 Inter,system-ui,sans-serif}' +
    '.cookie p{margin:0;max-width:520px}.cookie a{color:#16245a;text-decoration:underline}' +
    '.cookie .cb{display:flex;gap:10px}' +
    '.cookie button{min-width:120px;font:600 15px/1 Inter,sans-serif;padding:13px 20px;border-radius:999px;cursor:pointer;border:1.5px solid #9c4a2a}' +
    '.cookie .yes{background:#9c4a2a;color:#fff}.cookie .yes:hover{background:#a9532f;border-color:#a9532f}' +
    '.cookie .no{background:#fffdfa;color:#9c4a2a}.cookie .no:hover{background:#f8ece4}' +
    '.cookie button:focus-visible{outline:3px solid #f3c9a8;outline-offset:2px}' +
    '@media(max-width:600px){.cookie{text-align:center;padding:12px 14px 14px}.cookie .cb{width:100%}.cookie button{flex:1;min-width:0}}' +
    'body{padding-bottom:var(--cookie-h,0px)}';

  function show() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    var b = document.createElement('div');
    b.className = 'cookie';
    b.setAttribute('role', 'region');
    b.setAttribute('aria-label', 'Cookies');
    b.innerHTML =
      '<p>I use cookies from Meta to see which of my ads bring people here. Is that OK? <a href="/privacy">Privacy</a></p>' +
      '<div class="cb"><button type="button" class="yes">Accept</button><button type="button" class="no">No thanks</button></div>';
    document.body.appendChild(b);
    var root = document.documentElement;
    function fit() { root.style.setProperty('--cookie-h', b.offsetHeight + 'px'); }
    fit();
    window.addEventListener('resize', fit);
    function done(v) {
      set(v);
      window.removeEventListener('resize', fit);
      b.remove();
      root.style.setProperty('--cookie-h', '0px');
      if (v === 'granted') start();
    }
    b.querySelector('.yes').addEventListener('click', function () { done('granted'); });
    b.querySelector('.no').addEventListener('click', function () { done('denied'); });
  }
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
