/* PAGE FRAME, the moving parts (goes with page-frame.css; see PAGE-FORMAT.md). Load it with "defer". No page texts in here.
   1. Sticky join bar: <div class="sticky" data-hide-with="#form">…<a class="btn" href="#…">…</a></div>
      Shows once the reader is past the hero (#hero), and also while the hero's button is below the visible part of the
      screen, for example under the cookie banner. Hides while the element in data-hide-with is on screen.
   2. Film: <video data-film controls playsinline …> starts by itself without sound and plays once (not if the visitor
      has asked for reduced motion). The .sound button next to it starts it from the beginning with sound, then disappears.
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
    var done = function () { if (sound) { sound.remove(); sound = null; } };
    if (sound) sound.addEventListener('click', function () {
      film.muted = false;
      film.volume = 1;
      film.currentTime = 0;
      var p = film.play();
      film.focus({ preventScroll: true });
      if (p) p.catch(function () {});
      done();
    });
    // Sound switched on with the film's own controls: the button isn't needed any more
    var check = function () { if (!film.paused && !film.muted && film.volume > 0) done(); };
    film.addEventListener('volumechange', check);
    film.addEventListener('play', check);
    var start = function () {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      film.muted = true;
      var started = film.play();
      // Not allowed to start by itself (for example a phone saving battery): leave it ready, with sound, for a tap
      if (started) started.catch(function (e) { if (film.paused && e && e.name === 'NotAllowedError') film.muted = false; });
    };
    var tall = film.getAttribute('data-tall'), wide = film.getAttribute('data-wide');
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
