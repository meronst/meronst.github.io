// Customer quotes: one at a time. Moves on by itself every 8 seconds; the visitor can stop it,
// and it stays still for visitors who asked their device to reduce motion.
(function () {
  var carousel = document.getElementById('featuredCarousel');
  if (!carousel) return;
  var slides = carousel.querySelectorAll('.testimonial-slide');
  var count = carousel.querySelector('.carousel-count');
  var pause = carousel.querySelector('.carousel-pause');
  var current = 0, timer = null, hovering = false;
  var playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    pause.textContent = playing ? carousel.dataset.pause : carousel.dataset.play;
  }
  carousel.querySelector('.carousel-prev').addEventListener('click', function () { show(current - 1); schedule(); });
  carousel.querySelector('.carousel-next').addEventListener('click', function () { show(current + 1); schedule(); });
  pause.addEventListener('click', function () { playing = !playing; schedule(); });
  carousel.addEventListener('mouseenter', function () { hovering = true; schedule(); });
  carousel.addEventListener('mouseleave', function () { hovering = false; schedule(); });
  slides.forEach(function (s, i) { s.setAttribute('aria-hidden', i !== 0); });
  schedule();
})();
