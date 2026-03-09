/* =====================================================
   EMLAK PRO - ADMIN DASHBOARD JS
   Page switching, charts, data, interactions
===================================================== */

'use strict';

/* ── FİYAT FORMATLAMA: 230.111.000 ── */
function formatFiyat(input) {
  // Cursor pozisyonunu hesapla
  const cursorPos = input.selectionStart;
  const prevLen = input.value.length;

  // Sadece rakam bırak, sonra binlik nokta ekle
  const raw = input.value.replace(/\D/g, '');
  const formatted = raw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  input.value = formatted;

  // Cursor'u doğru yere taşı
  const diff = formatted.length - prevLen;
  input.setSelectionRange(cursorPos + diff, cursorPos + diff);
}


// ===== API & AUTH =====
const API_BASE = (
  window.location.protocol === 'file:' ||
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1'
) ? 'http://localhost:5000/api' : '/api';

function getToken() { return localStorage.getItem('emlak_admin_token'); }
function setToken(t) { if (t) localStorage.setItem('emlak_admin_token', t); }
function removeToken() { localStorage.removeItem('emlak_admin_token'); }

async function authGuard() {
  const token = getToken();
  if (!token) {
    window.location.href = 'login.html';
    return false;
  }
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Geçersiz token');
    return true;
  } catch (err) {
    removeToken();
    window.location.href = 'login.html';
    return false;
  }
}

async function fetchWithAuth(url, options = {}) {
  const token = getToken();
  const { isFormData, ...fetchOptions } = options;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  return fetch(url, { ...fetchOptions, headers });
}

async function loadListingsFromAPI() {
  try {
    const resp = await fetch(`${API_BASE}/listings`);
    if (!resp.ok) return;
    const data = await resp.json();
    // SQL Server kolonları büyük harfle geliyor
    const apiListings = (data.data || []).map(l => ({
      id: l.Id || l.id,
      title: l.Title || l.title,
      type: l.Type || l.type,
      price: l.PriceNote ? `₺${Number(l.Price).toLocaleString('tr-TR')}${l.PriceNote}` : `₺${Number(l.Price).toLocaleString('tr-TR')}`,
      status: (l.Status || 'active').toLowerCase(),
      date: l.CreatedAt ? new Date(l.CreatedAt).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
      icon: 'fa-building',
      color: '#3b82f6',
    }));
    if (apiListings.length) {
      listings.length = 0;
      listings.push(...apiListings);
      filteredListings = [...listings];
      renderListings();
    }
  } catch (_) { /* Backend yoksa statik veri kalır */ }
}



// ===== SAMPLE DATA =====
const listings = [];



// ===== STATE =====
let currentPage = 'ilanlar';
let currentListingsPage = 1;
const ITEMS_PER_PAGE = 6;
let filteredListings = [...listings];
let deleteTargetId = null;
let editingId = null; // Düzenleme modunda olan ilanın ID'si


// ===== DOM READY =====
document.addEventListener('DOMContentLoaded', async () => {
  const isAuth = await authGuard();
  if (!isAuth) return;

  initNavigation();
  initSidebarToggle();
  initStatCounters();

  // initCharts() KALDIRILDI

  renderListings();
  initListingsFilters();
  initFileUpload();
  initRadioOptions();
  initBtnLinks();
  // API'den veri yükle (backend yoksa statik veri gösterilir)
  await loadListingsFromAPI();
});

// ===== NAVIGATION =====
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item[data-page]');
  navItems.forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const page = item.dataset.page;
      navigateTo(page);
    });
  });
}

function navigateTo(page) {
  // Hide all pages
  document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));
  // Show target page
  const target = document.getElementById('page-' + page);
  if (target) {
    target.classList.remove('hidden');
    // Trigger animation
    target.style.animation = 'none';
    target.offsetHeight; // reflow
    target.style.animation = '';
  }

  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const activeNav = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (activeNav) activeNav.classList.add('active');

  // Update header title
  const titles = {
    dashboard: { title: 'Dashboard', breadcrumb: 'Ana Sayfa / Dashboard' },
    ilanlar: { title: 'İlanlar', breadcrumb: 'Ana Sayfa / İlanlar' },
    'ilan-ekle': { title: 'İlan Ekle', breadcrumb: 'Ana Sayfa / İlan Ekle' },
    ayarlar: { title: 'Ayarlar', breadcrumb: 'Ana Sayfa / Ayarlar' },
  };

  const info = titles[page] || { title: page, breadcrumb: '' };
  document.getElementById('pageTitle').textContent = info.title;
  document.getElementById('pageBreadcrumb').textContent = info.breadcrumb;

  currentPage = page;

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('mobile-open');
}

// ===== SIDEBAR TOGGLE =====
function initSidebarToggle() {
  const btn = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar');
  const wrapper = document.querySelector('.main-wrapper');

  btn.addEventListener('click', () => {
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      sidebar.classList.toggle('mobile-open');
    } else {
      sidebar.classList.toggle('collapsed');
      wrapper.classList.toggle('expanded');
    }
  });
}

// ===== STAT COUNTERS =====
function initStatCounters() {
  const counters = document.querySelectorAll('.stat-value[data-target]');
  counters.forEach(counter => {
    const target = parseInt(counter.dataset.target);
    let current = 0;
    const step = Math.ceil(target / 60);
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      counter.textContent = current.toLocaleString('tr-TR');
      if (current >= target) clearInterval(timer);
    }, 20);
  });
}

// Çizim (Chart) fonksiyonları artık gereksiz olduğu için kaldırıldı.

// ===== LISTINGS TABLE =====
function renderListings() {
  const tbody = document.getElementById('listingsBody');
  if (!tbody) return;

  const start = (currentListingsPage - 1) * ITEMS_PER_PAGE;
  const pageItems = filteredListings.slice(start, start + ITEMS_PER_PAGE);
  const totalPages = Math.ceil(filteredListings.length / ITEMS_PER_PAGE);

  tbody.innerHTML = pageItems.map((item, idx) => `
    <tr data-id="${item.id}">
      <td style="color:var(--gray-400);font-size:12px">${start + idx + 1}</td>
      <td>
        <div class="listing-title">
          <div class="listing-thumb" style="background:${item.color}20">
            <i class="fa-solid ${item.icon}" style="color:${item.color}"></i>
          </div>
          ${item.title}
        </div>
      </td>
      <td><span class="badge-type ${item.type === 'Satılık' ? 'satilik' : 'kiralik'}">${item.type}</span></td>
      <td class="price">${item.price}</td>
      <td>${statusBadge(item.status)}</td>
      <td class="date-col">${item.date}</td>
      <td>
        <div class="action-btns">
          <button class="action-btn edit" title="Düzenle" onclick="editListing(${item.id})">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="action-btn delete" title="Sil" onclick="openDeleteModal(${item.id})">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');

  document.getElementById('tableInfo').textContent = `Toplam ${filteredListings.length} ilan`;
  document.getElementById('pageNum').textContent = `${currentListingsPage} / ${totalPages || 1}`;
}

function statusBadge(status) {
  const map = { active: ['active', 'Aktif'], pending: ['pending', 'Beklemede'], passive: ['passive', 'Pasif'] };
  const [cls, label] = map[status] || ['passive', status];
  return `<span class="status-badge ${cls}">${label}</span>`;
}

function initListingsFilters() {
  const searchInput = document.getElementById('searchInput');
  const filterType = document.getElementById('filterType');
  const prevBtn = document.getElementById('prevPage');
  const nextBtn = document.getElementById('nextPage');

  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
  }
  if (filterType) {
    filterType.addEventListener('change', applyFilters);
  }
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (currentListingsPage > 1) { currentListingsPage--; renderListings(); }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      const totalPages = Math.ceil(filteredListings.length / ITEMS_PER_PAGE);
      if (currentListingsPage < totalPages) { currentListingsPage++; renderListings(); }
    });
  }
}

function applyFilters() {
  const query = (document.getElementById('searchInput')?.value || '').toLowerCase();
  const type = document.getElementById('filterType')?.value || '';
  filteredListings = listings.filter(item => {
    const matchSearch = item.title.toLowerCase().includes(query);
    const matchType = !type || item.type === type;
    return matchSearch && matchType;
  });
  currentListingsPage = 1;
  renderListings();
}

// ===== EDIT / DELETE =====
async function editListing(id) {
  // API'den tam veriyi çek
  let fullData = listings.find(l => l.id === id) || {};
  try {
    const resp = await fetchWithAuth(`${API_BASE}/listings/${id}`);
    if (resp.ok) {
      const d = await resp.json();
      fullData = d.data || d || fullData;
    }
  } catch (_) { /* Statik veriyi kullan */ }

  // Düzenleme modunu ayarla
  editingId = id;

  // Sayfayı aç
  navigateTo('ilan-ekle');

  // Form başlığını güncelle
  const hdr = document.querySelector('#page-ilan-ekle .section-header h3');
  if (hdr) hdr.textContent = 'İlanı Düzenle';

  // Kaydet butonunu güncelle
  const btn = document.querySelector('#page-ilan-ekle .btn-primary[onclick="submitForm()"]');
  if (btn) {
    btn.innerHTML = '<i class="fa-solid fa-pen"></i> Değişiklikleri Kaydet';
  }

  // Alanları doldur
  const get = (key, ...fallbacks) => {
    for (const k of [key, ...fallbacks]) if (fullData[k] !== undefined && fullData[k] !== null) return fullData[k];
    return '';
  };

  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
  setVal('ilanBaslik', get('Title', 'title'));
  setVal('ilanAciklama', get('Description', 'description'));
  setVal('ilanFiyat', get('Price', 'price')?.toString().replace(/[^0-9.]/g, ''));
  setVal('ilanMetrekare', get('M2', 'm2'));

  // Select alanları
  const setSelect = (id, val) => {
    const el = document.getElementById(id);
    if (!el || !val) return;
    const opt = [...el.options].find(o => o.value === val || o.text === val);
    if (opt) el.value = opt.value;
  };
  setSelect('ilanTur', get('Category', 'type'));
  setSelect('ilanKategori', get('Type', 'type'));
  setSelect('ilanSehir', get('City', 'city'));
  setSelect('ilanOda', get('Rooms', 'rooms'));
  setSelect('ilanBanyo', get('Bathrooms', 'bathrooms'));
  setSelect('ilanBinaYas', get('BuildingAge', 'buildingAge'));

  // Durum radio
  const status = get('Status', 'status');
  const radio = document.querySelector(`input[name="ilanDurum"][value="${status === 'active' ? 'aktif' : 'pasif'}"]`);
  if (radio) radio.checked = true;

  // Mevcut fotoğrafları göster
  const previews = document.getElementById('uploadedPreviews');
  if (previews) {
    previews.innerHTML = '';
    const imagesRaw = get('Images', 'images');
    const imgUrls = typeof imagesRaw === 'string'
      ? imagesRaw.split(',').map(s => s.trim()).filter(Boolean)
      : [];
    imgUrls.forEach(url => addPreviewItem(previews, url));

    if (imgUrls.length) {
      // Mevcut resimlerin URL'lerini saklamak için gizli input güncelle
      previews.dataset.existingImages = imgUrls.join(',');
    }
  }

  showToast('İlan düzenleme moduna alındı.');
}

function openDeleteModal(id) {
  deleteTargetId = id;
  document.getElementById('deleteModal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('deleteModal').classList.add('hidden');
  deleteTargetId = null;
}

async function confirmDelete() {
  if (deleteTargetId === null) return;
  const idx = listings.findIndex(l => l.id === deleteTargetId);
  if (idx === -1) { closeModal(); return; }
  const name = listings[idx].title;
  try {
    const resp = await fetchWithAuth(`${API_BASE}/listings/${deleteTargetId}`, { method: 'DELETE' });
    if (!resp.ok) throw new Error();
  } catch (_) { /* Backend yoksa sadece UI'dan sil */ }
  listings.splice(idx, 1);
  filteredListings = filteredListings.filter(l => l.id !== deleteTargetId);
  renderListings();
  showToast(`"${name}" başarıyla silindi.`);
  closeModal();
}

// Close modal on overlay click
document.getElementById('deleteModal')?.addEventListener('click', function (e) {
  if (e.target === this) closeModal();
});

// ===== FORM =====
async function submitForm() {
  const title = document.getElementById('ilanBaslik')?.value.trim();
  const desc = document.getElementById('ilanAciklama')?.value.trim();
  const price = (document.getElementById('ilanFiyat')?.value || '').replace(/\./g, '');
  const m2 = document.getElementById('ilanMetrekare')?.value;
  const type = document.getElementById('ilanTur')?.value;
  const cat = document.getElementById('ilanKategori')?.value;

  const fiyatTipi = document.getElementById('fiyatTipi')?.value || 'normal';
  const priceRequired = fiyatTipi === 'normal';

  if (!title || !desc || (priceRequired && !price) || !m2 || !type || !cat) {
    showToast('Lütfen zorunlu alanları doldurun!', 'error'); return;
  }

  const status = document.querySelector('input[name="ilanDurum"]:checked')?.value === 'aktif' ? 'active' : 'pending';

  // FormData ile gönder (resim dosyalarını taşır)
  const fd = new FormData();
  fd.append('Title', title);
  fd.append('Description', desc);
  // Fiyat Tipi: normal ise girilen fiyat, değilse PriceNote kaydedilir, Price=0 gönderilir.
  const fiyatTipiVal = document.getElementById('fiyatTipi')?.value || 'normal';
  if (fiyatTipiVal !== 'normal') {
    fd.append('Price', '0');
    fd.append('PriceNote', fiyatTipiVal);
  } else {
    fd.append('Price', price);
    fd.append('PriceNote', '');
  }
  fd.append('M2', m2);
  fd.append('Type', cat);
  fd.append('Category', type);
  fd.append('City', document.getElementById('ilanSehir')?.value || 'Elazığ');
  fd.append('Rooms', document.getElementById('ilanOda')?.value || '');
  fd.append('Bathrooms', document.getElementById('ilanBanyo')?.value || '');
  fd.append('BuildingAge', document.getElementById('ilanBinaYas')?.value || '');
  fd.append('Status', status);

  // Resimleri kapak seçimine göre sıralayıp FormData'ya ekle
  const fileInput = document.getElementById('fileInput');
  const previews = document.getElementById('uploadedPreviews');

  // DOM'daki sırayı ve hangisinin kapak olduğunu tespit et
  const domWraps = previews ? Array.from(previews.querySelectorAll('.preview-wrap')) : [];
  let coverSrc = null; // if src is blob/data url it's new, if http it's existing

  const coverWrap = domWraps.find(w => w.classList.contains('cover'));
  if (coverWrap) {
    const img = coverWrap.querySelector('.preview-img');
    if (img) coverSrc = img.src;
  }

  // formData'ya ekle
  if (fileInput?.files) {
    Array.from(fileInput.files).forEach(f => fd.append('images', f));
  }

  // Düzenleme modunda: panelde hâlâ görünen mevcut resimleri koru
  if (editingId !== null) {
    const remaining = [];
    domWraps.forEach(w => {
      const img = w.querySelector('.preview-img');
      if (img && img.src.startsWith('http')) {
        remaining.push(img.src);
      }
    });
    remaining.forEach(url => fd.append('keepImages', url));
  }

  // Kapak fotoğrafı belirle
  if (coverWrap) {
    const img = coverWrap.querySelector('.preview-img');
    if (img) {
      if (img.src.startsWith('http')) {
        // Eski bir fotoğraf kapak yapıldıysa url'sini gönder
        fd.append('coverImageUrl', img.src);
      } else {
        // Yeni bir fotoğraf kapak yapıldıysa dosya adını (addPreviewItem'da eklenmişti) gönder
        if (coverWrap.dataset.newFile === '1' && fileInput?.files?.length > 0) {
          // fileInput objelerinden adını direkt alamıyoruz çünkü previewWrap ile dosya eşleşmesi 
          // ad ile eşleşmiyordu. Fakat index'ine bakabiliriz. DOM'daki yeni resimler arasında kaçıncı?
          const allNewWraps = domWraps.filter(w => w.dataset.newFile === '1');
          const newIdx = allNewWraps.indexOf(coverWrap);
          if (newIdx !== -1) {
            fd.append('coverImageIndex', newIdx);
          }
        }
      }
    }
  }

  // ---- GÜNCELLEME MODU ----
  if (editingId !== null) {
    try {
      await fetchWithAuth(`${API_BASE}/listings/${editingId}`, { method: 'PUT', body: fd, isFormData: true });
    } catch (_) { }
    const idx = listings.findIndex(l => l.id === editingId);
    if (idx !== -1) {
      listings[idx] = {
        ...listings[idx], title, type: cat,
        price: `₺${parseInt(price).toLocaleString('tr-TR')}`,
        status,
      };
    }
    filteredListings = [...listings];
    resetForm();
    showToast('İlan başarıyla güncellendi!');
    setTimeout(() => navigateTo('ilanlar'), 1000);
    return;
  }

  // ---- YENİ İLAN MODU ----
  let newId = listings.length ? Math.max(...listings.map(l => l.id)) + 1 : 1;
  try {
    const resp = await fetchWithAuth(`${API_BASE}/listings`, { method: 'POST', body: fd, isFormData: true });
    if (resp.ok) { const d = await resp.json(); newId = d.data?.Id || newId; }
  } catch (_) { }

  listings.unshift({
    id: newId, title, type: cat,
    price: `₺${parseInt(price).toLocaleString('tr-TR')}`,
    status, icon: 'fa-building', color: '#3b82f6',
    date: new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }),
  });
  filteredListings = [...listings];
  resetForm();
  showToast('İlan başarıyla eklendi!');
  setTimeout(() => navigateTo('ilanlar'), 1000);
}

function resetForm() {
  document.getElementById('addListingForm')?.reset();
  document.getElementById('uploadedPreviews').innerHTML = '';
  // Fiyat tipi sıfırla
  const fiyatTipiEl = document.getElementById('fiyatTipi');
  if (fiyatTipiEl) fiyatTipiEl.value = 'normal';
  toggleFiyatAlani('normal');
  // Düzenleme modunu sıfırla
  editingId = null;
  const hdr = document.querySelector('#page-ilan-ekle .section-header h3');
  if (hdr) hdr.textContent = 'İlan Bilgileri';
  const btn = document.querySelector('#page-ilan-ekle .btn-primary[onclick="submitForm()"]');
  if (btn) btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> İlanı Kaydet';
}

/** Fiyat Tipi değişince fiyat input'unu aktif/pasif yap */
function toggleFiyatAlani(val) {
  const fiyatInput = document.getElementById('ilanFiyat');
  const req = document.getElementById('fiyatReq');
  if (!fiyatInput) return;
  if (val === 'normal') {
    fiyatInput.disabled = false;
    fiyatInput.placeholder = '0';
    if (req) req.style.display = '';
  } else {
    fiyatInput.disabled = true;
    fiyatInput.value = '';
    fiyatInput.placeholder = val; // Kat Karşılığı vb. göster
    if (req) req.style.display = 'none';
  }
}

/** Tarla / Arsa seçilince gereksiz alanları gizle */
function toggleArsaTarlaAlanlari(val) {
  const arsaTarla = val === 'Arsa' || val === 'Tarla';
  // Oda sayısı ve şehir satırındaki oda form-group'u gizle
  const odaGroup = document.getElementById('ilanOda')?.closest('.form-group');
  if (odaGroup) odaGroup.style.display = arsaTarla ? 'none' : '';
  // Bina Yaşı + Banyo satırını gizle
  const binaRow = document.getElementById('rowBinaYasBanyo');
  if (binaRow) binaRow.style.display = arsaTarla ? 'none' : '';
  // Değerleri sıfırla (gereksiz data gönderme)
  if (arsaTarla) {
    const oda = document.getElementById('ilanOda');
    if (oda) oda.value = '';
    const banyo = document.getElementById('ilanBanyo');
    if (banyo) banyo.value = '';
    const binaYas = document.getElementById('ilanBinaYas');
    if (binaYas) binaYas.value = '';
  }
}

// ===== FILE UPLOAD =====

/** Önizleme alanına bir fotoğraf wrap'i ekle */
function addPreviewItem(previewsEl, src, file = null) {
  const wrap = document.createElement('div');
  wrap.className = 'preview-wrap';
  if (file) wrap.dataset.newFile = '1'; // yeni yüklenen

  const img = document.createElement('img');
  img.src = src;
  img.className = 'preview-img';

  // Kapak Yap butonu
  const coverBtn = document.createElement('button');
  coverBtn.type = 'button';
  coverBtn.title = 'Kapak fotoğrafı yap';
  coverBtn.innerHTML = '⭐';
  coverBtn.style.cssText = 'position:absolute;bottom:-6px;left:-6px;width:22px;height:22px;border-radius:50%;background:#f59e0b;color:#fff;border:none;cursor:pointer;font-size:11px;display:flex;align-items:center;justify-content:center;padding:0;z-index:2;';
  coverBtn.onclick = () => setCover(previewsEl, wrap);

  // Sil butonu
  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.title = 'Bu fotoğrafı kaldır';
  delBtn.innerHTML = '✕';
  delBtn.style.cssText = 'position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#ef4444;color:#fff;border:none;cursor:pointer;font-size:11px;display:flex;align-items:center;justify-content:center;padding:0;z-index:2;';
  delBtn.onclick = () => {
    if (wrap.classList.contains('cover')) {
      // Kapak silindiyse sıradakine ver
      wrap.remove();
      const first = previewsEl.querySelector('.preview-wrap');
      if (first) setCover(previewsEl, first);
    } else {
      wrap.remove();
    }
  };

  wrap.appendChild(img);
  wrap.appendChild(coverBtn);
  wrap.appendChild(delBtn);
  previewsEl.appendChild(wrap);

  // İlk eklenen otomatik kapak olsun
  if (!previewsEl.querySelector('.preview-wrap.cover')) {
    setCover(previewsEl, wrap);
  }
}

/** Seçilen wrap'i kapak yap, diğerlerinden kaldır */
function setCover(previewsEl, selectedWrap) {
  previewsEl.querySelectorAll('.preview-wrap').forEach(w => {
    w.classList.remove('cover');
    const img = w.querySelector('.preview-img');
    if (img) img.style.outline = '';
    const star = w.querySelector('button[title="Kapak fotoğrafı yap"]');
    if (star) star.style.background = '#f59e0b';
  });
  selectedWrap.classList.add('cover');
  const img = selectedWrap.querySelector('.preview-img');
  if (img) img.style.outline = '3px solid #10b981';
  const star = selectedWrap.querySelector('button[title="Kapak fotoğrafı yap"]');
  if (star) star.style.background = '#10b981';
}

function initFileUpload() {
  const fileInput = document.getElementById('fileInput');
  const uploadArea = document.getElementById('uploadArea');

  if (!fileInput || !uploadArea) return;

  fileInput.addEventListener('change', () => {
    const previews = document.getElementById('uploadedPreviews');
    if (!previews) return;
    Array.from(fileInput.files).forEach(file => {
      const reader = new FileReader();
      reader.onload = e => addPreviewItem(previews, e.target.result, file);
      reader.readAsDataURL(file);
    });
  });

  // Drag & drop
  uploadArea.addEventListener('dragover', e => { e.preventDefault(); uploadArea.style.borderColor = '#3b82f6'; });
  uploadArea.addEventListener('dragleave', () => { uploadArea.style.borderColor = ''; });
  uploadArea.addEventListener('drop', e => {
    e.preventDefault();
    uploadArea.style.borderColor = '';
    const previews = document.getElementById('uploadedPreviews');
    if (!previews) return;
    const files = e.dataTransfer.files;
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = ev => addPreviewItem(previews, ev.target.result, file);
      reader.readAsDataURL(file);
    });
  });
}

// ===== RADIO OPTIONS =====
function initRadioOptions() {
  document.querySelectorAll('.radio-option').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.radio-option').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      opt.querySelector('input[type="radio"]').checked = true;
    });
  });
}

// ===== BTN LINKS (dashboard "Tümünü Gör") =====
function initBtnLinks() {
  document.querySelectorAll('[data-page]').forEach(el => {
    if (!el.classList.contains('nav-item')) {
      el.addEventListener('click', e => {
        e.preventDefault();
        navigateTo(el.dataset.page);
      });
    }
  });
}

// ===== TOAST =====
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  const icon = toast.querySelector('i');

  toastMsg.textContent = msg;
  icon.className = type === 'error' ? 'fa-solid fa-circle-exclamation' : 'fa-solid fa-circle-check';
  icon.style.color = type === 'error' ? '#ef4444' : '#10b981';

  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== NOTIFICATION BUTTON =====
document.getElementById('notifBtn')?.addEventListener('click', () => {
  showToast('4 yeni bildiriminiz var!');
});

// ===== ÇIKIŞ BUTONU =====
document.querySelector('.logout-btn')?.addEventListener('click', (e) => {
  e.preventDefault();
  removeToken();
  showToast('Başarıyla çıkış yapıldı.');
  setTimeout(() => location.reload(), 1000);
});

/* ── ŞİFRE DEĞİŞTİR ── */
async function changePassword() {
  const currentPw = document.getElementById('currentPassword')?.value.trim();
  const newPw = document.getElementById('newPassword')?.value.trim();
  const confirmPw = document.getElementById('confirmPassword')?.value.trim();

  if (!currentPw || !newPw || !confirmPw) {
    showToast('Lütfen tüm şifre alanlarını doldurun.', 'error');
    return;
  }
  if (newPw.length < 6) {
    showToast('Yeni şifre en az 6 karakter olmalıdır.', 'error');
    return;
  }
  if (newPw !== confirmPw) {
    showToast('Yeni şifreler eşleşmiyor.', 'error');
    return;
  }

  try {
    const resp = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw })
    });

    const data = await resp.json();

    if (resp.ok) {
      showToast('✅ Şifre başarıyla güncellendi!');
      // Alanları temizle
      document.getElementById('currentPassword').value = '';
      document.getElementById('newPassword').value = '';
      document.getElementById('confirmPassword').value = '';
    } else {
      showToast(data.error || 'Şifre güncellenemedi.', 'error');
    }
  } catch (err) {
    showToast('Sunucuya bağlanılamadı.', 'error');
  }
}


/* ── PROFİL GÜNCELLE ── */
async function updateProfile() {
  const name = document.getElementById('profileName')?.value.trim();
  const email = document.getElementById('profileEmail')?.value.trim();
  if (!name || !email) { showToast('Ad Soyad ve E-posta boş bırakılamaz.', 'error'); return; }
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) { showToast('Geçerli bir e-posta adresi girin.', 'error'); return; }
  try {
    const resp = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify({ name, email, phone: document.getElementById('profilePhone')?.value.trim() || '' })
    });
    const data = await resp.json();
    if (resp.ok) {
      showToast('✅ Profil başarıyla güncellendi!');
      const sidebar = document.querySelector('.sidebar-user__name');
      const avatar = document.getElementById('profileAvatar');
      if (sidebar) sidebar.textContent = data.name;
      if (avatar) { const p = data.name.trim().split(' '); avatar.textContent = (p[0][0] + (p[1]?.[0] || '')).toUpperCase(); }
    } else { showToast(data.error || 'Profil güncellenemedi.', 'error'); }
  } catch (err) { showToast('Sunucuya bağlanılamadı.', 'error'); }
}

/* ── PROFİLİ FORMA DOLDUR ── */
async function loadProfile() {
  try {
    const resp = await fetch(`${API_BASE}/auth/me`, { headers: { 'Authorization': `Bearer ${getToken()}` } });
    if (!resp.ok) return;
    const { user } = await resp.json();
    if (!user) return;
    const nameEl = document.getElementById('profileName');
    const emailEl = document.getElementById('profileEmail');
    const avatar = document.getElementById('profileAvatar');
    if (nameEl) nameEl.value = user.name || '';
    if (emailEl) emailEl.value = user.email || '';
    const phoneEl = document.getElementById('profilePhone');
    if (phoneEl) phoneEl.value = user.phone || '';
    if (avatar && user.name) { const p = user.name.trim().split(' '); avatar.textContent = (p[0][0] + (p[1]?.[0] || '')).toUpperCase(); }
  } catch (_) { }
}

document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', () => { if (link.dataset.section === 'ayarlar') setTimeout(loadProfile, 100); });
});
