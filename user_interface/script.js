/* ============================================================
   PUSULA GAYRİMENKUL – script.js
   ============================================================ */

'use strict';

/* ── API BAĞLANTISI ── */
const API_BASE = (
  window.location.protocol === 'file:' ||
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1'
) ? 'http://localhost:5000/api' : '/api';

/* ── SÜRE SEMBOLLERİ ── */
const TYPE_ICONS = {
  daire: '🏢', dukkan: '🏪', ofis: '🏢', arsa: '🌿', tarla: '🌾'
};

/* ── İLAN KARTINI HTML OLARAK OLUŞTUR ── */
function buildCard(ilan) {
  // API'den gelen alan adları: Type (Satılık/Kiralık), Category (Daire/Dükkan/...)
  const listingType = (ilan.Type || ilan.ListingType || '').trim();
  const propType = (ilan.Category || ilan.PropertyType || '').trim();

  // Filtre eşleştirme: Türkçe karakterleri normalize et (dükkan→dukkan, satılık→satilik)
  function normalize(s) {
    return s.toLowerCase()
      .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ş/g, 's')
      .replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u');
  }
  const typeNorm = normalize(listingType);  // satilik / kiralik
  const catNorm = normalize(propType);     // daire / dukkan / ofis / arsa / tarla
  const dataType = `${typeNorm} ${catNorm}`.trim();

  const isSatilik = typeNorm === 'satilik';
  const badgeClass = isSatilik ? 'card__badge--satilik' : 'card__badge--kiralik';
  const badgeText = isSatilik ? 'Satılık' : 'Kiralık';
  const btnClass = ilan.IsFeatured ? 'btn--gold' : 'btn--navy';
  const featuredTag = ilan.IsFeatured ? '<span class="card__featured-tag">⭐ Öne Çıkan</span>' : '';
  const featuredCardClass = ilan.IsFeatured ? ' card--featured' : '';

  const typeIcon = TYPE_ICONS[catNorm] || '🏠';
  const location = [ilan.City, ilan.District].filter(Boolean).join(' / ') || ilan.Location || '';

  // Fiyat: PriceNote varsa (Kat Karşılığı vb.) onu göster
  const priceNote = (ilan.PriceNote || '').trim();
  let price, pricePeriod;
  if (priceNote) {
    price = `<span style="color:#f59e0b;font-size:.9em;font-weight:700;">${priceNote}</span>`;
    pricePeriod = '';
  } else {
    price = typeof ilan.Price === 'number'
      ? '₺ ' + ilan.Price.toLocaleString('tr-TR')
      : (ilan.Price || '—');
    pricePeriod = !isSatilik ? '<span class="card__price-period">/ay</span>' : '';
  }

  // Özellikler
  const specs = [];
  if (ilan.Rooms) specs.push(`🛏 ${ilan.Rooms}`);
  if (ilan.Bathrooms) specs.push(`🚿 ${ilan.Bathrooms} Banyo`);
  const m2 = ilan.M2 || ilan.Area;
  if (m2) specs.push(`📐 ${m2} m²`);
  if (ilan.Floor) specs.push(`🏗 ${ilan.Floor}`);
  const specsHtml = specs.map(s => `<span>${s}</span>`).join('');

  // Resim — Images alanı virgülle ayrılmış URL listesi olabilir
  const imagesRaw = ilan.Images || ilan.ImageUrl || '';
  const imgSrc = imagesRaw
    ? imagesRaw.split(',')[0].trim()
    : 'images/listing-daire.png';

  return `
    <article class="card${featuredCardClass}" data-type="${dataType}" data-id="${ilan.Id}">
      <div class="card__img-wrap">
        <img src="${imgSrc}" alt="${ilan.Title || ''}" class="card__img" loading="lazy"
          onerror="this.src='images/listing-daire.png'" />
        <span class="card__badge ${badgeClass}">${badgeText}</span>
        ${featuredTag}
        <button class="card__fav" aria-label="Favorilere ekle">♡</button>
      </div>
      <div class="card__body">
        <div class="card__meta">
          <span class="card__type">${typeIcon} ${propType}</span>
          <span class="card__loc">📍 ${location}</span>
        </div>
        <h3 class="card__title">${ilan.Title || ''}</h3>
        <div class="card__specs">${specsHtml}</div>
        <div class="card__footer">
          <div class="card__price">${price}${pricePeriod}</div>
          <a href="ilan-detay.html?id=${ilan.Id}" class="btn ${btnClass} btn--sm">Detayları Gör</a>
        </div>
      </div>
    </article>`;
}

/* ── İLANLARI API'DEN YÜKLE ── */
async function loadListings() {
  const grid = document.getElementById('listingsGrid');
  const loading = document.getElementById('listingsLoading');
  const errorEl = document.getElementById('listingsError');

  if (!grid) return;

  try {
    const resp = await fetch(`${API_BASE}/listings`);
    if (!resp.ok) throw new Error('API error');
    const json = await resp.json();
    const ilanlar = json.data || [];

    if (loading) loading.style.display = 'none';

    if (!ilanlar.length) {
      grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--gray-600)">Henüz ilan bulunmuyor.</p>';
      return;
    }

    grid.innerHTML = ilanlar.map(buildCard).join('');

    // Favori butonları
    grid.querySelectorAll('.card__fav').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.classList.toggle('active');
        btn.textContent = btn.classList.contains('active') ? '♥' : '♡';
      });
    });

    // Fade-up animasyonu
    const newCards = grid.querySelectorAll('.card');
    newCards.forEach(el => el.classList.add('fade-up'));
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => entry.target.classList.add('visible'), i * 80);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    newCards.forEach(el => obs.observe(el));

    // Filter butonlarını yeniden bağla
    bindFilters();

  } catch (err) {
    console.warn('API\'den ilan alınamadı:', err.message);
    if (loading) loading.style.display = 'none';
    if (errorEl) errorEl.style.display = 'block';
  }
}

/* ── FİLTRE BUTONLARINI BAĞLA ── */
function bindFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.card[data-type]');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      cards.forEach(card => {
        const types = card.dataset.type || '';
        const show = filter === 'all' || types.includes(filter);
        card.style.transition = 'opacity .3s, transform .3s';
        if (show) {
          card.style.opacity = '1';
          card.style.transform = '';
          card.style.display = '';
        } else {
          card.style.opacity = '0';
          card.style.transform = 'scale(.95)';
          setTimeout(() => { if (!types.includes(filter)) card.style.display = 'none'; }, 300);
        }
      });
    });
  });
}

/* Sayfa yüklenince ilanları getir */
loadListings();

/* ── HERO SEARCH BUTONU ── */
document.addEventListener('DOMContentLoaded', () => {
  const searchBtn = document.getElementById('searchBtn');
  if (!searchBtn) return;

  searchBtn.addEventListener('click', () => {
    // Filtre değerlerini oku
    const ilVal = (document.getElementById('il')?.value || '').trim().toLowerCase();
    const tipVal = (document.getElementById('tip')?.value || '').trim().toLowerCase();
    const minRaw = (document.getElementById('minFiyat')?.value || '').replace(/[^0-9]/g, '');
    const maxRaw = (document.getElementById('maxFiyat')?.value || '').replace(/[^0-9]/g, '');
    const minFiyat = minRaw ? parseInt(minRaw) : 0;
    const maxFiyat = maxRaw ? parseInt(maxRaw) : Infinity;

    // İlanlar bölümüne smooth scroll
    const ilanlarSection = document.getElementById('ilanlar');
    if (ilanlarSection) {
      ilanlarSection.scrollIntoView({ behavior: 'smooth' });
    }

    // Tüm buton filtrelerini sıfırla (Tümü active yap)
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
    if (allBtn) allBtn.classList.add('active');

    // Kartları filtrele
    const cards = document.querySelectorAll('.card[data-type]');
    let acikCount = 0;
    cards.forEach(card => {
      // Konum eşleşmesi
      const locEl = card.querySelector('.card__loc');
      const locTxt = (locEl?.textContent || '').toLowerCase();
      const ilMatch = !ilVal || locTxt.includes(ilVal.split('/')[0].trim()) || locTxt.includes(ilVal);

      // Tür eşleşmesi (data-type'ta normalize edilmiş veriler var)
      const typeTxt = (card.dataset.type || '').toLowerCase();
      const tipMatch = !tipVal || typeTxt.includes(tipVal);

      // Fiyat eşleşmesi
      const priceEl = card.querySelector('.card__price');
      const priceTxt = (priceEl?.textContent || '').replace(/[^0-9]/g, '');
      const priceNum = priceTxt ? parseInt(priceTxt) : 0;
      const fiyatMatch = priceNum >= minFiyat && priceNum <= maxFiyat;

      const show = ilMatch && tipMatch && fiyatMatch;
      card.style.transition = 'opacity .3s, transform .3s';
      if (show) {
        card.style.opacity = '1';
        card.style.transform = '';
        card.style.display = '';
        acikCount++;
      } else {
        card.style.opacity = '0';
        card.style.transform = 'scale(.95)';
        setTimeout(() => { card.style.display = 'none'; }, 300);
      }
    });

    // Hiç sonuç yoksa mesaj göster
    const grid = document.getElementById('listingsGrid');
    const noResultEl = document.getElementById('noResult');
    if (noResultEl) noResultEl.remove();
    if (acikCount === 0 && grid) {
      const msg = document.createElement('p');
      msg.id = 'noResult';
      msg.style.cssText = 'grid-column:1/-1;text-align:center;color:var(--gray-600);padding:40px 0;font-size:1rem;';
      msg.textContent = '🔍 Arama kriterlerinize uygun ilan bulunamadı.';
      grid.appendChild(msg);
    }
  });
});



/* ── NAVBAR SCROLL ── */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
  scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
}, { passive: true });

/* ── HAMBURGER MENU ── */
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');

hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  navLinks.classList.toggle('open');
});

// Close on link click
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    navLinks.classList.remove('open');
  });
});

/* ── SMOOTH SCROLL ── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const offset = 80;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ── SCROLL TO TOP ── */
const scrollTopBtn = document.getElementById('scrollTop');
scrollTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ── FADE-UP ANIMATIONS (Intersection Observer) ── */
const fadeEls = document.querySelectorAll(
  '.card, .service-card, .testimonial-card, .about__stat-card, .contact__detail'
);
fadeEls.forEach(el => el.classList.add('fade-up'));

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      setTimeout(() => entry.target.classList.add('visible'), i * 80);
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

fadeEls.forEach(el => observer.observe(el));

/* ── COUNTER ANIMATION ── */
function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  if (isNaN(target)) return;
  const duration = 1800;
  const step = target / (duration / 16);
  let current = 0;
  const timer = setInterval(() => {
    current += step;
    if (current >= target) {
      el.textContent = target;
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(current);
    }
  }, 16);
}

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateCounter(entry.target);
      counterObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('.about__stat-num[data-target]').forEach(el => {
  counterObserver.observe(el);
});

/* ── LISTING FILTERS ── */
const filterBtns = document.querySelectorAll('.filter-btn');
const cards = document.querySelectorAll('.card[data-type]');

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const filter = btn.dataset.filter;
    cards.forEach(card => {
      const types = card.dataset.type || '';
      const show = filter === 'all' || types.includes(filter);
      card.style.transition = 'opacity .3s, transform .3s';
      if (show) {
        card.style.opacity = '1';
        card.style.transform = '';
        card.style.display = '';
      } else {
        card.style.opacity = '0';
        card.style.transform = 'scale(.95)';
        setTimeout(() => { if (!types.includes(filter)) card.style.display = 'none'; }, 300);
      }
    });
  });
});

/* ── FAVORITE BUTTON ── */
document.querySelectorAll('.card__fav').forEach(btn => {
  btn.addEventListener('click', () => {
    btn.classList.toggle('active');
    btn.textContent = btn.classList.contains('active') ? '♥' : '♡';
  });
});

/* ── TESTIMONIALS SLIDER ── */
const track = document.getElementById('testimonialsTrack');
const dotsEl = document.getElementById('testimonialsDots');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');

const slides = track ? Array.from(track.children) : [];
let current = 0;
let autoSlide;

function getSlidesPerView() {
  if (window.innerWidth < 768) return 1;
  if (window.innerWidth < 1024) return 2;
  return 3;
}

function buildDots() {
  if (!dotsEl) return;
  dotsEl.innerHTML = '';
  const count = Math.ceil(slides.length / getSlidesPerView());
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('button');
    dot.className = 'testimonials__dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', `Yorum ${i + 1}`);
    dot.addEventListener('click', () => goTo(i));
    dotsEl.appendChild(dot);
  }
}

function goTo(index) {
  const perView = getSlidesPerView();
  const maxIndex = Math.ceil(slides.length / perView) - 1;
  current = Math.max(0, Math.min(index, maxIndex));

  const cardWidth = slides[0] ? slides[0].offsetWidth + 28 : 0;
  track.style.transform = `translateX(-${current * perView * cardWidth}px)`;

  dotsEl.querySelectorAll('.testimonials__dot').forEach((dot, i) => {
    dot.classList.toggle('active', i === current);
  });
}

function next() {
  const perView = getSlidesPerView();
  const maxIndex = Math.ceil(slides.length / perView) - 1;
  goTo(current >= maxIndex ? 0 : current + 1);
}

function prev() {
  const perView = getSlidesPerView();
  const maxIndex = Math.ceil(slides.length / perView) - 1;
  goTo(current <= 0 ? maxIndex : current - 1);
}

if (slides.length) {
  buildDots();
  if (nextBtn) nextBtn.addEventListener('click', () => { next(); resetAuto(); });
  if (prevBtn) prevBtn.addEventListener('click', () => { prev(); resetAuto(); });

  function resetAuto() {
    clearInterval(autoSlide);
    autoSlide = setInterval(next, 5000);
  }
  resetAuto();

  window.addEventListener('resize', () => {
    buildDots();
    goTo(0);
  });
}

/* ── SEARCH BUTTON ── */
const searchBtn = document.getElementById('searchBtn');
if (searchBtn) {
  searchBtn.addEventListener('click', () => {
    const il = document.getElementById('il').value;
    const tip = document.getElementById('tip').value;
    const minFiyat = document.getElementById('minFiyat').value;
    const maxFiyat = document.getElementById('maxFiyat').value;

    // Scroll to listings
    const listingsSection = document.getElementById('ilanlar');
    if (listingsSection) {
      const top = listingsSection.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
    }

    // Apply filter if type selected
    if (tip) {
      const tipMap = {
        'Daire': 'daire',
        'Villa': 'villa',
        'Arsa': 'arsa',
        'Ofis': 'ofis'
      };
      const filterKey = tipMap[tip];
      if (filterKey) {
        filterBtns.forEach(b => b.classList.remove('active'));
        const matchBtn = document.querySelector(`.filter-btn[data-filter="${filterKey}"]`);
        if (matchBtn) {
          matchBtn.classList.add('active');
          matchBtn.click();
        }
      }
    }

    // Animate button
    searchBtn.textContent = '✓ İlanlar Listeleniyor...';
    setTimeout(() => {
      searchBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg> İlanları Listele`;
    }, 2000);
  });
}


/* ── PHONE INPUT MASK ── */
const phoneInput = document.getElementById('telefon');
if (phoneInput) {
  phoneInput.addEventListener('input', e => {
    let val = e.target.value.replace(/\D/g, '');
    if (val.length > 11) val = val.slice(0, 11);
    let formatted = '';
    if (val.length > 0) formatted = '0 (' + val.slice(1, 4);
    if (val.length >= 4) formatted += ') ' + val.slice(4, 7);
    if (val.length >= 7) formatted += ' ' + val.slice(7, 9);
    if (val.length >= 9) formatted += ' ' + val.slice(9, 11);
    e.target.value = formatted;
  });
}

/* ── NAVBAR ACTIVE LINK ON SCROLL ── */
const sections = document.querySelectorAll('section[id]');
const navAnchors = document.querySelectorAll('.navbar__links a[href^="#"]');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navAnchors.forEach(a => {
        a.style.color = '';
        if (a.getAttribute('href') === '#' + entry.target.id) {
          a.style.color = 'var(--gold)';
        }
      });
    }
  });
}, { threshold: 0.4 });

sections.forEach(s => sectionObserver.observe(s));


// Add spin keyframe dynamically
const spinStyle = document.createElement('style');
spinStyle.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
document.head.appendChild(spinStyle);


/* ── TESTİMONİAL SLIDER ── */

(function () {
  const slider = document.getElementById('testimonialsSlider');
  const track = document.getElementById('testimonialsTrack');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const dotsEl = document.getElementById('testimonialsDots');
  if (!track || !prevBtn || !nextBtn || !slider) return;

  const cards = Array.from(track.children);
  const total = cards.length;
  const visible = 3;
  const gap = 20; // px — style.css ile aynı
  const maxIdx = Math.max(0, total - visible);
  let current = 0;

  // Kart genişliğini slider gerçek genişliğine göre dinamik hesapla
  function setCardWidths() {
    const sliderW = slider.offsetWidth;
    const cardW = Math.floor((sliderW - gap * (visible - 1)) / visible);
    cards.forEach(c => {
      c.style.minWidth = cardW + 'px';
      c.style.maxWidth = cardW + 'px';
    });
    goTo(current, false); // mevcut konumu koru
  }

  // Noktaları oluştur
  if (dotsEl) {
    dotsEl.innerHTML = '';
    for (let i = 0; i <= maxIdx; i++) {
      const dot = document.createElement('button');
      dot.className = 'testimonials__dot' + (i === 0 ? ' active' : '');
      dot.addEventListener('click', () => goTo(i));
      dotsEl.appendChild(dot);
    }
  }

  function goTo(idx, animate = true) {
    current = Math.max(0, Math.min(idx, maxIdx));
    const cardW = cards[0] ? cards[0].offsetWidth : 0;
    const offset = current * (cardW + gap);
    track.style.transition = animate ? 'transform .45s cubic-bezier(.4,0,.2,1)' : 'none';
    track.style.transform = `translateX(-${offset}px)`;
    if (dotsEl) {
      dotsEl.querySelectorAll('.testimonials__dot').forEach((d, i) =>
        d.classList.toggle('active', i === current)
      );
    }
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === maxIdx;
  }

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));

  document.addEventListener('keydown', (e) => {
    const sec = document.getElementById('yorumlar');
    if (!sec) return;
    const rect = sec.getBoundingClientRect();
    if (rect.top > window.innerHeight || rect.bottom < 0) return;
    if (e.key === 'ArrowLeft') goTo(current - 1);
    if (e.key === 'ArrowRight') goTo(current + 1);
  });

  window.addEventListener('resize', setCardWidths);
  setCardWidths(); // ilk yükleme
})();


