const form = document.getElementById('form');
const info = document.getElementById('info');
const tombol = document.getElementById('tombol');

form.onsubmit = async function (e) {
  e.preventDefault();
  if (!form.nama.value.trim() || !form.doa.value.trim()) { info.textContent = 'Isi nama dan doanya dulu ya.'; return; }
  tombol.disabled = true;
  tombol.textContent = 'Mengirim...';
  try {
    const res = await fetch('https://api.web3forms.com/submit', { method:'POST', body:new FormData(form) });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || '');
    if (window.hofOnce) hofOnce.mark('doa');
    form.remove();
    info.textContent = 'Doamu terkirim. Makasih banyak! ✨';
    setTimeout(() => window.openBirthdayHallOfFame?.(), 1100);
  } catch (err) {
    info.textContent = 'Gagal terkirim. ' + (err.message || 'Cek internet, lalu coba lagi.');
    tombol.disabled = false;
    tombol.textContent = 'Kirim doa';
  }
};

// HP ini sudah pernah mengirim doa: form dikunci, tapi tetap bisa masuk Hall of Fame
if (window.hofOnce && hofOnce.has('doa')) {
  form.remove();
  info.textContent = 'Doamu sudah terkirim dari HP ini. Makasih banyak! ✨';
  const b = document.createElement('button'); b.type = 'button'; b.id = 'tombol'; b.textContent = 'Masuk Hall of Fame';
  b.onclick = () => window.openBirthdayHallOfFame?.(); info.after(b);
}
