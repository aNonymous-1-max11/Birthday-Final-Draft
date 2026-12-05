if (window.Lenis) new Lenis({ autoRaf: true, syncTouch: true });

// Tombol Start Journey: scroll ke foto pertama
  document.getElementById('startJourney').addEventListener('click', function () {
    var f = document.querySelector('section.babak');
    if (f) f.scrollIntoView({ behavior: 'smooth' });
  });
