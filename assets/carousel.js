// Moving content: the customer quotes (one at a time) and the client logos strip.
// Both move by themselves from the moment the page loads (MT-39). Each has a small pause button that must stay:
// accessibility rules (WCAG 2.2.2) require a way to stop content that moves for more than a few seconds.
// The button shows an icon; screen readers get the word, from data-pause and data-play.
(function () {
  function showState(button, holder, playing) {
    button.setAttribute('aria-label', playing ? holder.dataset.pause : holder.dataset.play);
    button.firstElementChild.textContent = playing ? '❚❚' : '▶';
  }

  document.querySelectorAll('.testimonial-carousel').forEach(function (carousel) {
    var slides = carousel.querySelectorAll('.testimonial-slide');
    var dots = carousel.querySelectorAll('.carousel-dot');
    var count = carousel.querySelector('.carousel-count');
    var pause = carousel.querySelector('.carousel-pause');
    var interval = Number(carousel.dataset.interval) || 8000;
    var current = 0, timer = null, hovering = false, playing = true;

    function show(n) {
      var direction = n > current ? 'slide-from-right' : 'slide-from-left';
      slides[current].classList.remove('active', 'slide-from-right', 'slide-from-left');
      if (dots.length) dots[current].classList.remove('active');
      current = (n + slides.length) % slides.length;
      slides[current].classList.add('active', direction);
      if (dots.length) dots[current].classList.add('active');
      slides.forEach(function (s, i) { s.setAttribute('aria-hidden', i !== current); });
      if (count) count.textContent = carousel.dataset.count.replace('{current}', current + 1).replace('{total}', slides.length);
    }
    function schedule() {
      clearInterval(timer);
      if (playing && !hovering) timer = setInterval(function () { show(current + 1); }, interval);
      showState(pause, carousel, playing);
    }

    carousel.querySelector('.carousel-prev').addEventListener('click', function () { show(current - 1); schedule(); });
    carousel.querySelector('.carousel-next').addEventListener('click', function () { show(current + 1); schedule(); });
    dots.forEach(function (dot, i) { dot.addEventListener('click', function () { show(i); schedule(); }); });
    pause.addEventListener('click', function () { playing = !playing; schedule(); });
    // Resting a mouse on the quotes holds them. A finger tap must not: on a phone nothing would start them again.
    carousel.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
    carousel.addEventListener('pointerleave', function () { hovering = false; schedule(); });
    slides.forEach(function (s, i) { s.setAttribute('aria-hidden', i !== 0); });
    schedule();
  });

  // The logos move by CSS; the button only freezes the animation.
  document.querySelectorAll('.marquee-controls').forEach(function (controls) {
    var marquee = controls.previousElementSibling;
    var button = controls.querySelector('.carousel-pause');
    button.addEventListener('click', function () {
      showState(button, controls, !marquee.classList.toggle('paused'));
    });
  });
})();
