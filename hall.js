(() => {
  const hall = document.getElementById('hallOfFame');
  if (!hall) return;

  const songs = [
    { title:'Starboy', artist:'The Weeknd', icon:'✦', query:'The Weeknd Starboy official audio' },
    { title:'Timeless', artist:'The Weeknd ft. Playboi Carti', icon:'◉', query:'The Weeknd Timeless official audio' },
    { title:'Separuh Nafas', artist:'Dewa 19', icon:'♫', query:'Dewa 19 Separuh Nafas official audio' },
    { title:'Kangen', artist:'Dewa 19', icon:'♡', query:'Dewa 19 Kangen official audio' },
    { title:'Aku Milikmu', artist:'Dewa 19', icon:'✧', query:'Dewa 19 Aku Milikmu official audio' },
    { title:"Sweet Child O' Mine", artist:"Guns N' Roses", icon:'✺', query:"Guns N Roses Sweet Child O Mine official video" },
    { title:'Dear God', artist:'Avenged Sevenfold', icon:'✝', query:'Avenged Sevenfold Dear God official audio' },
    { title:'Berubah', artist:'Tenxi', icon:'◈', query:'Tenxi Berubah official audio' },
    { title:'Mejikuhibiniu', artist:'Tenxi', icon:'✿', query:'Tenxi Mejikuhibiniu official audio' }
  ];

  const games = [
    { title:'Mobile Legends', subtitle:'MOBA', icon:'⚔', note:'A world of teamwork, strategy, and competition.' },
    { title:'Roblox', subtitle:'Sandbox / User-created worlds', icon:'◇', note:'Endless experiences made by players.' },
    { title:'Minecraft', subtitle:'Sandbox / Survival', icon:'▦', note:'Build, explore, and create your own world.' },
    { title:'eFootball', subtitle:'Football simulation', icon:'⚽', note:'The beautiful game, one match at a time.' },
    { title:'God Hand', subtitle:'Action / Beat ’em up', icon:'拳', note:'A cult-classic action adventure.' },
    { title:'God of War 2', subtitle:'Action / Adventure', icon:'⚔', note:'A mythological journey full of challenges.' },
    { title:'The Warriors', subtitle:'Action / Beat ’em up', icon:'◆', note:'A street-gang action game with a memorable story.' },
    { title:'GTA San Andreas', subtitle:'Open-world / Action', icon:'🚘', note:'Explore a huge open world and its stories.' }
  ];

  // Foto: gambar/musik1.jpg ... musik9.jpg dan gambar/game1.jpg ... game8.jpg (urutan sama seperti daftar)
  songs.forEach((x, i) => x.img = 'gambar/musik' + (i + 1) + '.jpg');
  games.forEach((x, i) => x.img = 'gambar/game' + (i + 1) + '.jpg');
  const movies = [
    { icon: '🎬', title: 'Interstellar', subtitle: 'Sci-Fi · Christopher Nolan', note: 'Satu dari film favoritku.' },
    { icon: '🎬', title: 'IT', subtitle: 'Horror', note: 'Satu dari film favoritku.' },
    { icon: '🎬', title: 'Dilan 1990', subtitle: 'Romance', note: 'Satu dari film favoritku.' },
    { icon: '🎬', title: 'Spiderman Across Spider-Verse', subtitle: 'Animation · Superhero', note: 'Satu dari film favoritku.' },
    { icon: '🎬', title: 'Toy Story 4', subtitle: 'Animation · Pixar', note: 'Satu dari film favoritku.' }
  ];
  movies.forEach((x, i) => x.img = 'gambar/film' + (i + 1) + '.jpg');
  window.hofData = { music: songs, games: games, movies: movies };

  const screens = {
    home: document.getElementById('hofHome'),
    music: document.getElementById('hofMusic'),
    games: document.getElementById('hofGames'),
    detail: document.getElementById('hofDetail')
  };
  let currentRoom = 'home';

  function showScreen(name) {
    Object.entries(screens).forEach(([key, el]) => {
      if (el) el.classList.toggle('active', key === name);
    });
  }

  function openHall() {
    hall.style.display = 'block';
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => hall.classList.add('hof-visible'));
    currentRoom = 'home';
    showScreen('home');
  }

  // Dipanggil setelah Web3Forms mengonfirmasi ucapan berhasil dikirim.
  window.openBirthdayHallOfFame = openHall;

  // Pakai foto kalau ada, kalau belum ada tetap tampil ikon
  function makeArt(item) {
    const el = document.createElement('span');
    el.className = 'hof-card-art';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = item.icon;
    const im = new Image();
    im.onload = () => { el.textContent = ''; el.style.backgroundImage = "url('" + item.img + "')"; el.classList.add('has-img'); };
    im.src = item.img;
    return el;
  }

  function setHolo(item) {
    const card = document.getElementById('holoCard');
    card.dataset.src = item.img;
    card.style.backgroundImage = '';
    card.classList.remove('has-img');
    document.getElementById('holoIcon').textContent = item.icon;
    const im = new Image();
    im.onload = () => {
      if (card.dataset.src !== item.img) return;
      card.style.backgroundImage = "url('" + item.img + "')";
      card.classList.add('has-img');
    };
    im.src = item.img;
  }

  function makeCard(item, type, index) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'hof-card';
    card.innerHTML = '<strong></strong><small></small>';
    card.prepend(makeArt(item));
    card.querySelector('strong').textContent = item.title;
    card.querySelector('small').textContent = type === 'music' ? item.artist : item.subtitle;
    card.addEventListener('click', () => showDetail(item, type));
    card.style.setProperty('--tilt', `${index % 2 ? -5 : 5}deg`);
    return card;
  }


  function showDetail(item, type) {
    currentRoom = type;
    setHolo(item);
    document.getElementById('hofPanelTitle').textContent = item.title;
    document.getElementById('hofPanelSubtitle').textContent = type === 'music' ? item.artist : item.subtitle;
    const actions = document.getElementById('hofPanelActions');
    actions.replaceChildren();

    if (type === 'music') {
      const link = document.createElement('a');
      link.className = 'hof-action';
      link.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(item.query);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Find audio on YouTube';
      actions.appendChild(link);
      document.getElementById('hofPanelNote').textContent =
        'Pilih audio yang sesuai di YouTube. Pemutaran langsung pada panel hologram akan ditambahkan setelah sumber lagu dan bagian yang dipilih ditentukan.';
    } else {
      document.getElementById('hofPanelNote').textContent = item.note;
    }
    showScreen('detail');
  }

  hall.querySelectorAll('[data-room]').forEach(button => {
    button.addEventListener('click', () => {
      currentRoom = button.dataset.room;
      showScreen(currentRoom);
    });
  });

  hall.querySelectorAll('[data-back]').forEach(button => {
    button.addEventListener('click', () => {
      const destination = button.dataset.back === 'room' ? currentRoom : 'home';
      showScreen(destination);
    });
  });

  // Drag mouse dan swipe sentuh untuk menggeser koleksi hologram.
  hall.querySelectorAll('.hof-carousel-wrap').forEach(scroller => {
    let down = false, startX = 0, startScroll = 0, moved = 0;
    scroller.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      down = true; moved = 0;
      startX = event.clientX;
      startScroll = scroller.scrollLeft;
      scroller.classList.add('dragging');
    });
    scroller.addEventListener('pointermove', event => {
      if (!down) return;
      moved = Math.max(moved, Math.abs(event.clientX - startX));
      scroller.scrollLeft = startScroll - (event.clientX - startX);
    });
    const stop = () => {
      down = false;
      scroller.classList.remove('dragging');
    };
    scroller.addEventListener('pointerup', stop);
    scroller.addEventListener('pointercancel', stop);
    scroller.addEventListener('click', e => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
    scroller.addEventListener('pointerleave', stop);
  });
})();

// Tutup Hall of Fame: tombol TUTUP atau tombol Esc di halaman utamanya
  (function () {
    const hall = document.getElementById('hallOfFame');
    function tutup() {
      hall.classList.remove('hof-visible');
      if (window.hofFarewell) window.hofFarewell.show();
      document.body.style.overflow = '';
      setTimeout(function () { hall.style.display = 'none'; }, 750);
    }
    document.getElementById('hofClose').addEventListener('click', tutup);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && hall.classList.contains('hof-visible') && document.getElementById('hofHome').classList.contains('active')) tutup();
    });
  })();

// Jalan pintas buat ngetes: buka index.html#hall untuk langsung masuk Hall of Fame
window.addEventListener('load', function () {
  if (location.hash === '#hall' && window.openBirthdayHallOfFame) setTimeout(window.openBirthdayHallOfFame, 400);
});
