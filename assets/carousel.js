// Customer quotes: one at a time. Moves on by itself every 8 seconds, from the moment the page loads (MT-39).
// The small pause button must stay: accessibility rules (WCAG 2.2.2) require a way to stop moving text.
// For visitors who asked their device to reduce motion, the quotes change without sliding (tour.css).
(function () {
  var carousel = document.getElementById('featuredCarousel');
  if (!carousel) return;
  var slides = carousel.querySelectorAll('.testimonial-slide');
  var count = carousel.querySelector('.carousel-count');
  var pause = carousel.querySelector('.carousel-pause');
  var current = 0, timer = null, hovering = false;
  var playing = true;
  function show(n) {
    slides[current].classList.remove('active', 'slide-from-right', 'slide-from-left');
    var direction = n > current ? 'slide-from-right' : 'slide-from-left';
    current = (n + slides.length) % slides.length;
    slides[current].classList.add('active', direction);
    slides.forEach(function (s, i) { s.setAttribute('aria-hidden', i !== current); });
    count.textContent = carousel.dataset.count.replace('{current}', current + 1).replace('{total}', slides.length);
  }
  function schedule() {
    clearInterval(timer);
    if (playing && !hovering) timer = setInterval(function () { show(current + 1); }, 8000);
    // The button shows an icon; screen readers get the word.
    pause.setAttribute('aria-label', playing ? carousel.dataset.pause : carousel.dataset.play);
    pause.firstElementChild.textContent = playing ? '❚❚' : '▶';
  }
  carousel.querySelector('.carousel-prev').addEventListener('click', function () { show(current - 1); schedule(); });
  carousel.querySelector('.carousel-next').addEventListener('click', function () { show(current + 1); schedule(); });
  pause.addEventListener('click', function () { playing = !playing; schedule(); });
  // Resting a mouse on the quotes holds them. A finger tap must not: on a phone nothing would start them again.
  carousel.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
  carousel.addEventListener('pointerleave', function () { hovering = false; schedule(); });
  slides.forEach(function (s, i) { s.setAttribute('aria-hidden', i !== 0); });
  schedule();
})();
