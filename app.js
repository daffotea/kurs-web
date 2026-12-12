// ===== Daftar mata uang (urutan sama dengan kolom CSV) =====
var MATA_UANG = [
  { kode: 'USD', nama: 'Dolar Amerika',   i: 2 },
  { kode: 'EUR', nama: 'Euro',            i: 3 },
  { kode: 'JPY', nama: 'Yen Jepang',      i: 5 },
  { kode: 'SGD', nama: 'Dolar Singapura', i: 4 },
  { kode: 'KRW', nama: 'Won Korea',       i: 6 },
  { kode: 'KWD', nama: 'Dinar Kuwait',    i: 7 },
  { kode: 'CNY', nama: 'Yuan China',      i: 8 }
];
var BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
var INTERVAL_MS = 10000;   // cek data baru tiap 10 detik

var data = [], diperbarui = '', pilihan = 'USD', rentang = 0, terakhirCek = 0, berhasil = true;

function $(s) { return document.querySelector(s); }
function fmt(v) { return v.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function rp(v) { return v == null ? '-' : 'Rp ' + fmt(v); }
function tglPendek(t) { var p = t.split('-'); return parseInt(p[2], 10) + ' ' + BULAN[parseInt(p[1], 10) - 1]; }
function cari(kode) { return MATA_UANG.filter(function (m) { return m.kode === kode; })[0]; }

// Seri nilai satu mata uang: [{tgl, jam, v}]
function seri(kode) {
  var i = cari(kode).i;
  return data.filter(function (r) { return r[i] != null; })
             .map(function (r) { return { tgl: r[0], jam: r[1], v: r[i] }; });
}

// Perubahan terhadap hari sebelumnya
function perubahan(kode) {
  var s = seri(kode);
  if (s.length < 2) return { arah: 0, pct: 0 };
  var akhir = s[s.length - 1].v, sebelum = s[s.length - 2].v;
  if (akhir === sebelum) return { arah: 0, pct: 0 };
  return { arah: akhir > sebelum ? 1 : -1, pct: Math.abs((akhir - sebelum) / sebelum * 100) };
}
function deltaHtml(kode, kecil) {
  var p = perubahan(kode);
  var kls = p.arah > 0 ? 'naik' : p.arah < 0 ? 'turun' : 'datar';
  var ikon = p.arah > 0 ? '▲' : p.arah < 0 ? '▼' : '●';
  var teks = p.arah === 0 ? 'sama seperti kemarin' : 'dari hari sebelumnya';
  return '<span class="' + kls + '">' + ikon + ' ' + fmt(p.pct) + '%</span>' + (kecil ? '' : '<small>' + teks + '</small>');
}

// ===== Bagian-bagian halaman =====
function gambarKartu() {
  var html = '';
  ['USD', 'EUR', 'JPY', 'SGD'].forEach(function (k) {
    var m = cari(k), s = seri(k), akhir = s.length ? s[s.length - 1].v : null;
    html += '<div class="kartu' + (k === pilihan ? ' pilih' : '') + '" data-k="' + k + '">' +
      '<div class="kartu-atas"><span>' + m.nama + '</span><span class="pill">' + k + ' / IDR</span></div>' +
      '<div class="nilai">' + rp(akhir) + '</div><div class="delta">' + deltaHtml(k) + '</div></div>';
  });
  $('#kartu').innerHTML = html;
}

function gambarPopuler() {
  var html = '';
  MATA_UANG.forEach(function (m) {
    var s = seri(m.kode), akhir = s.length ? s[s.length - 1].v : null;
    html += '<div class="baris' + (m.kode === pilihan ? ' pilih' : '') + '" data-k="' + m.kode + '">' +
      '<div class="avatar">' + m.kode.slice(0, 2) + '</div>' +
      '<div class="info"><b>' + m.kode + ' / IDR</b><small>' + m.nama + '</small></div>' +
      '<div class="kanan"><b>' + rp(akhir) + '</b><small>' + deltaHtml(m.kode, true) + '</small></div></div>';
  });
  $('#populer').innerHTML = html;
}

function gambarTabel() {
  var html = '';
  data.slice(-10).reverse().forEach(function (r) {
    html += '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td>';
    for (var i = 2; i <= 8; i++) html += '<td>' + (r[i] == null ? '-' : fmt(r[i])) + '</td>';
    html += '</tr>';
  });
  $('#tabel-body').innerHTML = html || '<tr><td colspan="9">Belum ada data</td></tr>';
}

function titikGrafik() {
  var s = seri(pilihan);
  return rentang > 0 ? s.slice(-rentang) : s;
}

function gambarGrafik() {
  var wrap = $('#grafik-wrap'), s = titikGrafik();
  var semua = seri(pilihan);
  $('#nilai-besar').textContent = semua.length ? rp(semua[semua.length - 1].v) : '-';
  $('#delta-besar').innerHTML = deltaHtml(pilihan, true);

  if (!s.length) {
    wrap.innerHTML = '<div class="kosong">Belum ada data.<br>Jalankan ./scripts/kurs.sh lalu ./scripts/buat_web.sh</div>';
    $('#stat').innerHTML = ''; return;
  }

  var W = wrap.clientWidth || 600, H = 300, L = 70, R = 16, T = 16, B = 34;
  var nilai = s.map(function (p) { return p.v; });
  var mn = Math.min.apply(null, nilai), mx = Math.max.apply(null, nilai);
  var pad = (mx > mn) ? (mx - mn) * 0.12 : mx * 0.005;
  var lo = mn - pad, hi = mx + pad;
  function X(i) { return s.length > 1 ? L + i * (W - L - R) / (s.length - 1) : (L + W - R) / 2; }
  function Y(v) { return T + (hi - v) / (hi - lo) * (H - T - B); }

  var g = '<svg width="' + W + '" height="' + H + '"><defs><linearGradient id="isi" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#2f7de1" stop-opacity=".25"/><stop offset="1" stop-color="#2f7de1" stop-opacity="0"/></linearGradient></defs>';
  for (var k = 0; k < 4; k++) {            // garis bantu + label sumbu Y
    var v = hi - k * (hi - lo) / 3, y = Y(v);
    g += '<line class="g-garis" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>' +
         '<text class="g-label" x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + v.toLocaleString('id-ID', { maximumFractionDigits: 0 }) + '</text>';
  }
  var pts = s.map(function (p, i) { return X(i).toFixed(1) + ',' + Y(p.v).toFixed(1); });
  var lastX = X(s.length - 1), lastY = Y(s[s.length - 1].v);
  if (s.length > 1) {
    g += '<polygon fill="url(#isi)" points="' + X(0) + ',' + (H - B) + ' ' + pts.join(' ') + ' ' + lastX + ',' + (H - B) + '"/>' +
         '<polyline class="g-tren" points="' + pts.join(' ') + '"/>';
  }
  // label sumbu X: awal, tengah, akhir
  [0, Math.floor((s.length - 1) / 2), s.length - 1].filter(function (v, i, a) { return a.indexOf(v) === i; }).forEach(function (i, n, arr) {
    var anchor = arr.length === 1 ? 'middle' : (n === 0 ? 'start' : (n === arr.length - 1 ? 'end' : 'middle'));
    g += '<text class="g-label" x="' + X(i) + '" y="' + (H - 10) + '" text-anchor="' + anchor + '">' + tglPendek(s[i].tgl) + '</text>';
  });
  g += '<line class="g-kursor" id="kursor" y1="' + T + '" y2="' + (H - B) + '" style="display:none"/>' +
       '<circle class="g-titik-hover" id="tHover" r="5" style="display:none"/>' +
       '<circle class="g-titik-akhir" cx="' + lastX + '" cy="' + lastY + '" r="6"/></svg><div class="tip" id="tip" style="display:none"></div>';
  wrap.innerHTML = g;

  // tooltip saat kursor/jari digeser
  var svg = wrap.querySelector('svg'), tip = $('#tip'), kursor = $('#kursor'), th = $('#tHover');
  function geser(e) {
    var rect = svg.getBoundingClientRect(), cx = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    var idx = s.length > 1 ? Math.round((cx - L) / (W - L - R) * (s.length - 1)) : 0;
    idx = Math.max(0, Math.min(s.length - 1, idx));
    var x = X(idx), y = Y(s[idx].v);
    kursor.setAttribute('x1', x); kursor.setAttribute('x2', x); kursor.style.display = '';
    th.setAttribute('cx', x); th.setAttribute('cy', y); th.style.display = '';
    tip.innerHTML = rp(s[idx].v) + '<small>' + tglPendek(s[idx].tgl) + ' · update ' + s[idx].jam + '</small>';
    tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.style.display = '';
  }
  function sembunyi() { tip.style.display = kursor.style.display = th.style.display = 'none'; }
  svg.addEventListener('mousemove', geser); svg.addEventListener('mouseleave', sembunyi);
  svg.addEventListener('touchmove', geser); svg.addEventListener('touchend', sembunyi);

  $('#stat').innerHTML =
    '<div><small>Terendah</small><b>' + rp(mn) + '</b></div>' +
    '<div><small>Tertinggi</small><b>' + rp(mx) + '</b></div>' +
    '<div><small>Rata-rata</small><b>' + rp(nilai.reduce(function (a, b) { return a + b; }, 0) / nilai.length) + '</b></div>' +
    '<div><small>Jumlah hari</small><b>' + nilai.length + '</b></div>';
}

function gambarSemua() { gambarKartu(); gambarPopuler(); gambarGrafik(); gambarTabel(); }

// ===== Status "live" =====
function perbaruiStatus() {
  var detik = Math.round((Date.now() - terakhirCek) / 1000);
  var chip = document.querySelector('.chip.live');
  chip.classList.toggle('mati', !berhasil);
  chip.lastChild.textContent = berhasil ? 'Live' : 'Terputus';
  chip.title = berhasil ? 'Data: ' + diperbarui + ' (dicek ' + detik + ' dtk lalu)' : 'Gagal membaca data.json';
}

// ===== Ambil data.json (polling realtime) =====
function muat() {
  fetch('data.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      berhasil = true; terakhirCek = Date.now();
      if (j.diperbarui !== diperbarui) { diperbarui = j.diperbarui; data = j.data; gambarSemua(); }
      perbaruiStatus();
    })
    .catch(function () { berhasil = false; terakhirCek = Date.now(); perbaruiStatus(); if (!data.length) gambarSemua(); });
}

// ===== Interaksi =====
function pilihMata(k) { pilihan = k; $('#pilih').value = k; gambarKartu(); gambarPopuler(); gambarGrafik(); }

document.addEventListener('DOMContentLoaded', function () {
  var d = new Date();
  $('#tanggal').textContent = d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  $('#pilih').innerHTML = MATA_UANG.map(function (m) { return '<option value="' + m.kode + '">' + m.kode + ' / IDR</option>'; }).join('');
  $('#pilih').addEventListener('change', function (e) { pilihMata(e.target.value); });
  $('#kartu').addEventListener('click', function (e) { var el = e.target.closest('.kartu'); if (el) pilihMata(el.dataset.k); });
  $('#populer').addEventListener('click', function (e) { var el = e.target.closest('.baris'); if (el) pilihMata(el.dataset.k); });
  $('#rentang').addEventListener('click', function (e) {
    if (e.target.tagName !== 'BUTTON') return;
    rentang = parseInt(e.target.dataset.n, 10);
    Array.prototype.forEach.call($('#rentang').children, function (b) { b.classList.toggle('aktif', b === e.target); });
    gambarGrafik();
  });
  document.querySelectorAll('.sidebar nav a').forEach(function (a) {
    a.addEventListener('click', function () {
      document.querySelectorAll('.sidebar nav a').forEach(function (x) { x.classList.remove('aktif'); });
      a.classList.add('aktif');
    });
  });
  window.addEventListener('resize', gambarGrafik);
  muat();
  setInterval(muat, INTERVAL_MS);
  setInterval(perbaruiStatus, 1000);
});
