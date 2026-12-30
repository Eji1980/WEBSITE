/* PAGE FRAME, the moving parts (goes with page-frame.css; see PAGE-FORMAT.md). Load it with "defer". No page texts in here.
   1. Sticky join bar: <div class="sticky" data-hide-with="#form">…<a class="btn" href="#…">…</a></div>
      Shows once the reader is past the hero (#hero), and also while the hero's button is below the visible part of the
      screen, for example under the cookie banner. Hides while the element in data-hide-with is on screen.
   2. Film: <video data-film muted autoplay playsinline controls …> starts by itself without sound and plays once (not if the visitor
      has asked for reduced motion). The .sound button next to it starts it from the beginning with sound, then disappears.
      If the film hasn't started yet, the button only turns the sound on, and shows a loading sign until the film plays.
      With data-pause-for="#form" the film pauses when the reader clicks a button that leads there or starts to fill it in.
      Two versions of a film: instead of src and poster, give data-tall + data-tall-poster (4:5, for phones up to 600px
      wide) and data-wide + data-wide-poster (16:9, for tablets and computers). Only the one that fits is loaded.
      If the 16:9 film can't be loaded, the 4:5 film is shown whole in the frame instead. */
(function () {
  var bar = document.querySelector('.sticky'), hero = document.getElementById('hero');
  if (bar && hero) {
    var link = bar.querySelector('a'), heroBtn = hero.querySelector('.under .btn');
    var target = document.querySelector(bar.getAttribute('data-hide-with'));
    var root = document.documentElement;
    var update = function () {
      var cookie = parseFloat(getComputedStyle(root).getPropertyValue('--cookie-h')) || 0;
      var visible = window.innerHeight - cookie;
      var past = hero.getBoundingClientRect().bottom <= 0;
      var below = heroBtn && heroBtn.getBoundingClientRect().bottom > visible;
      var t = target && target.getBoundingClientRect();
      var on = !!(past || below) && !(t && t.top < visible && t.bottom > 0);
      bar.classList.toggle('on', on);
      bar.setAttribute('aria-hidden', String(!on));
      link.tabIndex = on ? 0 : -1;
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['style'] }); // cookie banner comes or goes
    update();
  }

  document.querySelectorAll('video[data-film]').forEach(function (film) {
    var sound = film.parentElement.querySelector('.sound');
    var started = false, wanted = false, left = false; // has the film begun to play; is it waiting to play with sound; has the reader gone on to the form
    var done = function () { if (sound) { sound.remove(); sound = null; } };
    var waiting = function (on) {
      wanted = on;
      if (sound) { sound.classList.toggle('loading', on); sound.disabled = on; }
    };
    if (sound) sound.addEventListener('click', function () {
      // Already playing: stop first, so no sound slips out from the middle of the film before it is back at the beginning
      if (started) { film.pause(); film.currentTime = 0; }
      waiting(true);
      started = left = false;
      film.muted = false;
      film.volume = 1;
      var p = film.play();
      film.focus({ preventScroll: true });
      if (p) p.catch(function (e) { if (e && e.name !== 'AbortError') waiting(false); }); // didn't work: the button comes back
    });
    // Sound is on and the film is playing (with the button or with the film's own controls): the button isn't needed any more
    var check = function () { if (started && !film.paused && !film.muted && film.volume > 0) done(); };
    film.addEventListener('playing', function () { started = true; check(); });
    film.addEventListener('volumechange', check);
    // The page is closed or hidden while the film plays with sound: stop it. Instagram's and Facebook's own browser on the
    // phone can keep a closed page alive, so the voice goes on. Some phones don't tell the page that it was closed, so the
    // film also stops when the screen hasn't been drawn for a second and a half. It never starts again by itself.
    var hush = function () { if (!film.paused && !film.muted) { film.autoplay = false; film.pause(); } };
    document.addEventListener('visibilitychange', function () { if (document.hidden) hush(); });
    window.addEventListener('pagehide', hush);
    document.addEventListener('freeze', hush);
    var drawn = 0, watch = null, frame = 0;
    var tick = function () { drawn = Date.now(); frame = requestAnimationFrame(tick); };
    var unwatch = function () { clearInterval(watch); watch = null; cancelAnimationFrame(frame); };
    var rewatch = function () {
      unwatch();
      if (film.paused || film.muted) return;
      tick();
      watch = setInterval(function () { if (Date.now() - drawn > 1500) hush(); }, 500);
    };
    ['playing', 'volumechange', 'pause', 'ended'].forEach(function (n) { film.addEventListener(n, rewatch); });
    var form = film.getAttribute('data-pause-for') && document.querySelector(film.getAttribute('data-pause-for'));
    if (form) {
      var leave = function () { left = true; film.autoplay = false; film.pause(); waiting(false); };
      form.addEventListener('input', leave);
      document.querySelectorAll('a.btn[href^="#"]').forEach(function (a) {
        var to = document.querySelector(a.getAttribute('href'));
        if (to && to.contains(form)) a.addEventListener('click', leave);
      });
    }
    var start = function () {
      if (left) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { film.autoplay = false; if (!wanted) film.muted = false; return; }
      if (!wanted) film.muted = true;
      var p = film.play();
      // Not allowed to start by itself (for example a phone saving battery): leave it ready, with sound, for a tap
      if (p) p.catch(function (e) {
        if (film.paused && e && e.name === 'NotAllowedError' && !wanted) { film.autoplay = false; film.muted = false; }
      });
    };
    var tall = film.getAttribute('data-tall'), wide = film.getAttribute('data-wide');
    // Before the film gets its address: silent (or phones won't let it start by itself), and still for reduced motion
    film.muted = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) film.autoplay = false;
    if (tall && wide) {
      var use = function (which) {
        film.poster = film.getAttribute('data-' + which + '-poster');
        film.src = film.getAttribute('data-' + which);
      };
      if (window.matchMedia('(min-width: 601px)').matches) {
        film.addEventListener('error', function () { use('tall'); start(); }, { once: true });
        use('wide');
      } else use('tall');
    }
    start();
  });
})();
