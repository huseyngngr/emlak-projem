/* ==============================================
   İLAN DETAY - ilan-detay.js
   URL'den id oku → statik veriyi çek → sayfayı doldur
   ============================================== */

'use strict';

/* ── API VE YARDIMCI FONKSİYONLAR ── */
const API_BASE = (
  window.location.protocol === 'file:' ||
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1'
) ? 'http://localhost:5000/api' : '/api';


async function loadSimilarListings(currentId, category) {
  const container = document.getElementById('similarList');
  if (!container) return;

  try {
    const resp = await fetch(`${API_BASE}/listings?category=${encodeURIComponent(category)}`);
    if (!resp.ok) return;
    const json = await resp.json();
    let similar = (json.data || []).filter(l => l.Id !== currentId).slice(0, 3);

    // Eğer aynı kategoride yeterli ilan yoksa rastgele diğerlerini al
    if (similar.length === 0) {
      const respAll = await fetch(`${API_BASE}/listings`);
      const jsonAll = await respAll.json();
      similar = (jsonAll.data || []).filter(l => l.Id !== currentId).slice(0, 3);
    }

    container.innerHTML = similar.map(s => {
      const priceStr = s.Price ? '₺ ' + s.Price.toLocaleString('tr-TR') : '—';
      const pNote = s.PriceNote ? ' ' + s.PriceNote : '';
      const img = s.Images ? s.Images.split(',')[0] : 'images/listing-daire.png';
      return `
      <a href="ilan-detay.html?id=${s.Id}" class="similar-card">
        <img src="${img}" alt="${s.Title}" class="similar-card-img" loading="lazy" />
        <div class="similar-card-info">
          <div class="similar-card-title">${s.Title}</div>
          <div class="similar-card-price">${priceStr}${pNote}</div>
          <div class="similar-card-loc">📍 ${s.City} / ${s.District || ''}</div>
        </div>
      </a>`;
    }).join('');
  } catch (e) {
    console.warn('Benzer ilanlar çekilemedi', e);
  }
}

/* ── NAVİGASYON ── */
const navbar2 = document.getElementById('navbar');
const scrollTopBtn = document.getElementById('scrollTop');

window.addEventListener('scroll', () => {
  if (navbar2) navbar2.classList.toggle('scrolled', window.scrollY > 60);
  if (scrollTopBtn) scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
}, { passive: true });

const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');
if (hamburger) {
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    navLinks.classList.toggle('open');
  });
}
if (scrollTopBtn) {
  scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ── SAYFA DOLDURMA ── */
function getIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return parseInt(params.get('id'), 10) || 1;
}

function specRow(icon, value, label) {
  if (!value || value === '—') return '';
  return `
    <div class="detail-spec">
      <span class="detail-spec-icon">${icon}</span>
      <span class="detail-spec-value">${value}</span>
      <span class="detail-spec-label">${label}</span>
    </div>`;
}

function renderPage(listing) {
  // <title>
  document.title = `${listing.title} | Pusula Gayrimenkul`;
  document.getElementById('breadcrumbTitle').textContent = listing.title;

  // Gallery
  const mainImg = document.getElementById('mainImg');
  mainImg.src = listing.images[0];
  mainImg.alt = listing.title;

  const badge = document.getElementById('galleryBadge');
  badge.textContent = listing.type;
  badge.className = `gallery__badge ${listing.type === 'Satılık' ? 'satilik' : 'kiralik'}`;

  // Thumbnails
  const thumbsEl = document.getElementById('thumbs');
  listing.images.forEach((src, i) => {
    const img = document.createElement('img');
    img.src = src;
    img.alt = `Görsel ${i + 1}`;
    img.className = 'gallery__thumb' + (i === 0 ? ' active' : '');
    img.addEventListener('click', () => {
      mainImg.src = src;
      thumbsEl.querySelectorAll('.gallery__thumb').forEach(t => t.classList.remove('active'));
      img.classList.add('active');
    });
    thumbsEl.appendChild(img);
  });

  // Fav button
  const favBtn = document.getElementById('favBtn');
  favBtn.addEventListener('click', () => {
    favBtn.classList.toggle('active');
    favBtn.textContent = favBtn.classList.contains('active') ? '♥' : '♡';
  });

  // Title, location, price
  document.getElementById('detailTitle').textContent = listing.title;
  document.getElementById('locationText').textContent = `${listing.city} / ${listing.district}`;
  document.getElementById('detailPrice').textContent = listing.price;
  document.getElementById('detailPriceNote').textContent = listing.priceNote;

  // Specs
  document.getElementById('detailSpecs').innerHTML = [
    specRow('📐', listing.m2 + ' m²', 'Alan'),
    specRow('🛏', listing.rooms, 'Oda'),
    specRow('🧱', listing.floor, 'Kat'),
    specRow('🚿', listing.bathrooms, 'Banyo'),
    specRow('🏗', listing.age, 'Bina Yaşı'),
    specRow('🏷', listing.type, 'Tür'),
  ].join('');

  // Description
  document.getElementById('detailDesc').textContent = listing.desc;

  // Features
  document.getElementById('detailFeatures').innerHTML = listing.features
    .map(f => `<div class="detail-feature-item">${f}</div>`)
    .join('');

  // Similar listings dinamik çekiliyor
  loadSimilarListings(listing.id, listing.category);
}

// ===== HELPER: loadSimilarListings =====
async function loadSimilarListings(currentId, category) {
  const container = document.getElementById('similarList');
  if (!container) return;
  try {
    const res = await fetch(`${API_BASE}/listings`);
    if (!res.ok) throw new Error();
    const result = await res.json();
    const all = result.data || [];
    // Aynı kategorideki diğer 3 ilanı al
    const similar = all.filter(l => l.Id !== currentId && l.Category === category).slice(0, 3);

    if (similar.length === 0) {
      container.innerHTML = '<p style="color:#64748b;font-size:14px;">Benzer ilan bulunamadı.</p>';
      return;
    }

    container.innerHTML = similar.map(s => {
      const icon = s.Type === 'Satılık' ? 'fa-building' : 'fa-house';
      const color = s.Type === 'Satılık' ? '#3b82f6' : '#f59e0b';
      const priceText = s.Type === 'Kiralık' ? s.Price + '/ay' : s.Price;
      const parsedImages = s.Images ? JSON.parse(s.Images) : ['images/listing-daire.png'];
      const img = parsedImages[0];

      return `
        <a href="ilan-detay.html?id=${s.Id}" class="similar-card">
          <img src="${img}" alt="İlan" class="similar-card__img" />
          <div class="similar-card__content">
            <h4 class="similar-card__title">${s.Title}</h4>
            <div class="similar-card__price">${priceText}</div>
          </div>
        </a>
      `;
    }).join('');

  } catch (err) {
    container.innerHTML = '<p style="color:#64748b;font-size:14px;">Benzer ilanlar yüklenirken bir hata oluştu.</p>';
  }
}

/* ── INIT ── */
async function initDetailedPage() {
  const id = getIdFromUrl();
  try {
    const resp = await fetch(`${API_BASE}/listings/${id}`);
    if (!resp.ok) throw new Error('İlan bulunamadı');
    const json = await resp.json();
    const data = json.data;

    // Harita ve render için property dönüşümü
    const priceStr = data.Price ? '₺ ' + data.Price.toLocaleString('tr-TR') : '—';
    const mappedListing = {
      id: data.Id,
      title: data.Title,
      type: data.ListingType || data.Type || '',
      category: data.Category || '',
      city: data.City || '',
      district: data.District || '',
      price: priceStr,
      priceNote: data.PriceNote ? ' ' + data.PriceNote : '',
      m2: data.M2 || '',
      rooms: data.Rooms || '—',
      floor: data.Floor || '—',
      bathrooms: data.Bathrooms || '—',
      age: data.BuildingAge || '—',
      images: data.Images ? data.Images.split(',') : ['images/listing-daire.png'],
      desc: data.Description || '',
      features: data.Features ? data.Features.split(',') : [],
      mapQuery: data.Location || `${data.City} ${data.District || ''}`
    };

    renderPage(mappedListing);
  } catch (err) {
    console.error('İlan detayı alınamadı:', err);
    // Hata durumunda ekrana bilgi bas
    const container = document.querySelector('.container:nth-of-type(2)');
    if (container) {
      container.innerHTML = `
        <div style="text-align:center; padding: 100px 20px;">
          <h2>⚠️ İlan Bulunamadı</h2>
          <p>Aradığınız ilan yayından kaldırılmış veya taşınmış olabilir.</p>
          <a href="index.html" class="btn btn--navy mt-4" style="margin-top:24px;display:inline-block">Ana Sayfaya Dön</a>
        </div>
      `;
    }
  }
}

initDetailedPage();

/* ============================================================
   LIGHTBOX — Tam Ekran Görsel İzleme
   ============================================================ */
(function initLightbox() {
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightboxImg');
  const lbClose = document.getElementById('lightboxClose');
  const lbPrev = document.getElementById('lightboxPrev');
  const lbNext = document.getElementById('lightboxNext');
  const lbCount = document.getElementById('lightboxCounter');
  if (!lb || !lbImg) return;

  let images = [];  // tüm URL'ler
  let current = 0;

  function show(idx) {
    if (!images.length) return;
    current = (idx + images.length) % images.length;
    lbImg.src = images[current];
    lbCount.textContent = `${current + 1} / ${images.length}`;
    // tek resimse ok butonlarını gizle
    lbPrev.style.display = images.length > 1 ? '' : 'none';
    lbNext.style.display = images.length > 1 ? '' : 'none';
  }

  function open(idx) {
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    show(idx);
  }

  function close() {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    lbImg.src = '';
  }

  // Galeri resimlerini topla (mainImg + thumbs)
  function collectImages() {
    const mainImg = document.getElementById('mainImg');
    const thumbs = document.querySelectorAll('#thumbs .gallery__thumb');
    if (thumbs.length > 0) {
      images = Array.from(thumbs).map(t => t.src);
    } else if (mainImg && mainImg.src) {
      images = [mainImg.src];
    }
  }

  // Ana görsele tıklama
  document.getElementById('gallery')?.addEventListener('click', (e) => {
    const mainImg = document.getElementById('mainImg');
    if (!mainImg) return;
    // thumb'a tıklandıysa o indeksi bul
    if (e.target.classList.contains('gallery__thumb')) {
      collectImages();
      const idx = Array.from(document.querySelectorAll('#thumbs .gallery__thumb')).indexOf(e.target);
      open(idx >= 0 ? idx : 0);
      return;
    }
    // ana görsele tıklandıysa mevcut aktif indeksi bul
    if (e.target === mainImg || e.target.classList.contains('gallery__main')) {
      collectImages();
      const activeSrc = mainImg.src;
      const idx = images.findIndex(src => src === activeSrc);
      open(idx >= 0 ? idx : 0);
    }
  });

  // Navigasyon
  lbPrev.addEventListener('click', (e) => { e.stopPropagation(); show(current - 1); });
  lbNext.addEventListener('click', (e) => { e.stopPropagation(); show(current + 1); });

  // Kapat
  lbClose.addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });

  // Klavye
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
})();
