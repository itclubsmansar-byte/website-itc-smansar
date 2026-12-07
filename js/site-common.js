/**
 * js/site-common.js
 * Script interaktivitas global, Theme Toggle, Navigasi Mobile, Real-Time CMS Hydration,
 * Galeri, FAQ, Counter Statistik, dan Form Pendaftaran Terverifikasi (tanpa `no-cors`).
 */

import { APP_CONFIG, isAppsScriptConfigured } from './app-config.js';
import { sanitizeSafeUrl, subscribePublicCMS } from './firebase-service.js';

// ==============================================================
// 1. DARK / LIGHT MODE THEME TOGGLE (Preferensi UI Saja)
// ==============================================================
function initThemeToggle() {
  const themeToggleBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const savedTheme = localStorage.getItem('theme') || 'dark';

  document.documentElement.setAttribute('data-theme', savedTheme);
  if (themeIcon) themeIcon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
  if (themeToggleBtn) {
    themeToggleBtn.setAttribute('aria-pressed', String(savedTheme === 'light'));
    themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      if (themeIcon) themeIcon.textContent = next === 'dark' ? '☀️' : '🌙';
      themeToggleBtn.setAttribute('aria-pressed', String(next === 'light'));
    });
  }
}

// ==============================================================
// 2. NAVIGASI MOBILE, ESCAPE, BACKDROP, & SCROLLSPY
// ==============================================================
function initNavigation() {
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  const allNavLinks = document.querySelectorAll('.nav-links a');
  const header = document.getElementById('header');

  const closeMenu = () => {
    if (!navLinks || !menuToggle) return;
    navLinks.classList.remove('active');
    menuToggle.classList.remove('active');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Buka Menu Navigasi');
  };

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = navLinks.classList.toggle('active');
      menuToggle.classList.toggle('active', isOpen);
      menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      menuToggle.setAttribute('aria-label', isOpen ? 'Tutup Menu Navigasi' : 'Buka Menu Navigasi');
    });

    document.addEventListener('click', (e) => {
      if (navLinks.classList.contains('active') && !navLinks.contains(e.target) && !menuToggle.contains(e.target)) {
        closeMenu();
      }
    });
  }

  allNavLinks.forEach((link) => {
    link.addEventListener('click', () => {
      closeMenu();
      const href = link.getAttribute('href') || '';
      if (href.startsWith('#')) {
        allNavLinks.forEach((l) => l.classList.remove('active'));
        link.classList.add('active');
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMenu();
      const videoModal = document.getElementById('videoModal');
      if (videoModal && videoModal.classList.contains('active')) {
        closeVideoModal();
      }
    }
  });

  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 40) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }

      const sections = document.querySelectorAll('section[id]');
      let currentSec = '';
      sections.forEach((sec) => {
        if (window.scrollY >= sec.offsetTop - 130) {
          currentSec = sec.getAttribute('id');
        }
      });

      if (currentSec) {
        allNavLinks.forEach((link) => {
          const href = link.getAttribute('href');
          if (href === `#${currentSec}`) {
            allNavLinks.forEach((l) => l.classList.remove('active'));
            link.classList.add('active');
          }
        });
      }
    }, { passive: true });
  }
}

// ==============================================================
// 3. VIDEO MODAL & TABS (VISI / MISI / NILAI UTAMA)
// ==============================================================
let activeVideoUrl = 'https://www.youtube.com/embed/3vJFCgbov8s?autoplay=1&rel=0';
let lastCmsState = null;
let selectedArchivePeriodId = 'current';

function normalizeVideoEmbedUrl(rawUrl) {
  const safe = sanitizeSafeUrl(rawUrl, 'https://www.youtube.com/embed/3vJFCgbov8s?autoplay=1&rel=0');
  try {
    const parsed = new URL(safe);
    if ((parsed.hostname === 'www.youtube.com' || parsed.hostname === 'youtube.com') && parsed.pathname === '/watch') {
      const vid = parsed.searchParams.get('v');
      if (vid && /^[a-zA-Z0-9_-]{6,20}$/.test(vid)) {
        return `https://www.youtube.com/embed/${vid}?autoplay=1&rel=0`;
      }
    }
    if (parsed.hostname === 'youtu.be') {
      const vid = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (vid && /^[a-zA-Z0-9_-]{6,20}$/.test(vid)) {
        return `https://www.youtube.com/embed/${vid}?autoplay=1&rel=0`;
      }
    }
  } catch (_) {}
  return safe;
}

function openVideoModal() {
  const videoModal = document.getElementById('videoModal');
  const videoPlayerBox = document.getElementById('videoPlayerBox');
  if (!videoModal || !videoPlayerBox) return;

  const iframe = document.createElement('iframe');
  iframe.width = '100%';
  iframe.height = '100%';
  iframe.src = normalizeVideoEmbedUrl(activeVideoUrl);
  iframe.title = 'Video Profil ITC SMAN 1 Rengasdengklok';
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.allowFullscreen = true;
  iframe.style.border = 'none';

  videoPlayerBox.replaceChildren(iframe);
  videoModal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeVideoModal() {
  const videoModal = document.getElementById('videoModal');
  const videoPlayerBox = document.getElementById('videoPlayerBox');
  if (!videoModal) return;
  videoModal.classList.remove('active');
  if (videoPlayerBox) videoPlayerBox.replaceChildren();
  document.body.style.overflow = '';
}

function initModalsAndTabs() {
  const videoModal = document.getElementById('videoModal');
  const openVideoBtn = document.getElementById('openVideoBtn');
  const closeVideoBtn = document.getElementById('closeVideoBtn');

  if (openVideoBtn) openVideoBtn.addEventListener('click', openVideoModal);
  if (closeVideoBtn) closeVideoBtn.addEventListener('click', closeVideoModal);
  if (videoModal) {
    videoModal.addEventListener('click', (e) => {
      if (e.target === videoModal) closeVideoModal();
    });
  }

  // Expose untuk fallback handler lama jika ada
  window.openVideoModal = openVideoModal;
  window.closeVideoModal = closeVideoModal;

  const activateTab = (targetBtn, tabId) => {
    const tabs = document.querySelectorAll('.tab-content');
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabs.forEach((tab) => tab.classList.remove('active'));
    tabBtns.forEach((btn) => {
      btn.classList.remove('active');
      btn.setAttribute('aria-selected', 'false');
    });
    const target = document.getElementById(tabId);
    if (target) target.classList.add('active');
    if (targetBtn) {
      targetBtn.classList.add('active');
      targetBtn.setAttribute('aria-selected', 'true');
    }
  };

  document.querySelectorAll('.about-tabs .tab-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activateTab(btn, btn.getAttribute('data-tab'));
    });
  });

  window.switchTab = function switchTab(event, tabId) {
    activateTab(event && event.currentTarget ? event.currentTarget : null, tabId);
  };
}

// ==============================================================
// 4. COUNTER ANIMATION, GALERI FILTER, & FAQ ACCORDION
// ==============================================================
let activeGalleryCategory = 'all';

function applyGalleryFilter(category) {
  activeGalleryCategory = category || 'all';
  const showAll = activeGalleryCategory === 'semua' || activeGalleryCategory === 'all';
  const items = document.querySelectorAll('#galleryGrid .gallery-item');
  items.forEach((item) => {
    const itemCat = item.getAttribute('data-category');
    if (showAll || itemCat === activeGalleryCategory) {
      item.style.display = 'flex';
    } else {
      item.style.display = 'none';
    }
  });
}

function initGalleryFilter() {
  const btns = document.querySelectorAll('.gallery-filter .filter-btn');
  btns.forEach((btn) => {
    if (btn.hasAttribute('data-filter')) {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        applyGalleryFilter(btn.getAttribute('data-filter') || 'all');
      });
    }
  });

  window.filterGallery = function filterGallery(e, category) {
    btns.forEach((btn) => btn.classList.remove('active'));
    if (e && e.currentTarget) e.currentTarget.classList.add('active');
    applyGalleryFilter(category);
  };
}

function bindFaqAccordion() {
  const faqItems = document.querySelectorAll('#faqGrid .faq-item');
  faqItems.forEach((item) => {
    const question = item.querySelector('.faq-question');
    if (!question || question.dataset.bound === 'true') return;
    question.dataset.bound = 'true';
    question.addEventListener('click', () => {
      const activeItem = document.querySelector('#faqGrid .faq-item.active');
      if (activeItem && activeItem !== item) {
        activeItem.classList.remove('active');
        const activeAns = activeItem.querySelector('.faq-answer');
        if (activeAns) activeAns.style.maxHeight = '0';
      }
      item.classList.toggle('active');
      const answer = item.querySelector('.faq-answer');
      if (answer) {
        answer.style.maxHeight = item.classList.contains('active') ? `${answer.scrollHeight}px` : '0';
      }
    });
  });
}

function initStatCounters() {
  const counters = document.querySelectorAll('.counter');
  if (!counters.length) return;
  let animated = false;

  const startCounters = () => {
    if (animated) return;
    animated = true;
    counters.forEach((counter) => {
      const target = parseInt(counter.getAttribute('data-target') || '0', 10);
      if (isNaN(target) || target <= 0) {
        counter.textContent = '0';
        return;
      }
      let current = 0;
      const steps = 32;
      const inc = target / steps;
      const timer = setInterval(() => {
        current += inc;
        if (current >= target) {
          counter.textContent = `${target}+`;
          clearInterval(timer);
        } else {
          counter.textContent = String(Math.floor(current));
        }
      }, 30);
    });
  };

  const banner = document.querySelector('.stats-banner');
  if (banner && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        startCounters();
        obs.disconnect();
      }
    }, { threshold: 0.35 });
    obs.observe(banner);
  } else {
    startCounters();
  }
}

// ==============================================================
// 5. RENDERING AMAN DATA DINAMIS FIRESTORE KE DOM (TEXTCONTENT)
// ==============================================================
function createAvatarNode(photoUrl, fallbackInitials, cssClass = 'person-avatar') {
  const wrap = document.createElement('div');
  wrap.className = cssClass;
  const safeSrc = sanitizeSafeUrl(photoUrl);
  if (safeSrc) {
    const img = document.createElement('img');
    img.src = safeSrc;
    img.alt = fallbackInitials;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.onerror = () => {
      wrap.replaceChildren();
      const span = document.createElement('span');
      span.textContent = fallbackInitials.slice(0, 2).toUpperCase() || 'IT';
      wrap.appendChild(span);
    };
    wrap.appendChild(img);
  } else {
    const span = document.createElement('span');
    span.textContent = fallbackInitials.slice(0, 2).toUpperCase() || 'IT';
    wrap.appendChild(span);
  }
  return wrap;
}

function getInitials(name) {
  const clean = String(name || '').trim();
  if (!clean || clean === '-') return '--';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function renderStructureList(membersToShow) {
  const bphGrid = document.getElementById('bphStructureGrid');
  const divLeadsGrid = document.getElementById('divLeadsStructureGrid');
  if (!bphGrid || !divLeadsGrid || !Array.isArray(membersToShow)) return;

  const activeMembers = membersToShow
    .filter((m) => m && m.active !== false)
    .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));

  const bphMembers = activeMembers.filter((m) => m.group === 'bph');
  if (bphMembers.length > 0) {
    const fragment = document.createDocumentFragment();
    bphMembers.forEach((m) => {
      const card = document.createElement('article');
      card.className = 'structure-card';

      const avatar = createAvatarNode(m.photoUrl, getInitials(m.name), 'struct-avatar');

      const body = document.createElement('div');
      body.className = 'struct-card-body';

      const tag = document.createElement('span');
      tag.className = 'struct-role-tag';
      tag.textContent = m.role || 'Pengurus';

      const nameH4 = document.createElement('h4');
      nameH4.textContent = m.name || '-';

      const sub = document.createElement('p');
      sub.textContent = m.subtitle || `${m.role || 'Pengurus'} ITC`;

      body.append(tag, nameH4, sub);
      card.append(avatar, body);
      fragment.appendChild(card);
    });
    bphGrid.replaceChildren(fragment);
  }

  const divisions = [
    { key: 'programming', title: 'Divisi Programming' },
    { key: 'office', title: 'Divisi Office Professional' },
    { key: 'desain', title: 'Divisi Desain Grafis & UI/UX' }
  ];

  const divFrag = document.createDocumentFragment();
  divisions.forEach((div) => {
    const members = activeMembers.filter((m) => m.group === div.key);
    const card = document.createElement('article');
    card.className = 'structure-card div-lead-card';

    const badge = document.createElement('span');
    badge.className = 'struct-div-badge';
    badge.textContent = div.title;
    card.appendChild(badge);

    const list = document.createElement('div');
    list.className = 'div-lead-list';

    if (members.length === 0) {
      const emptyP = document.createElement('p');
      emptyP.className = 'muted-text';
      emptyP.textContent = 'Belum ada pengurus divisi ditetapkan.';
      list.appendChild(emptyP);
    } else {
      members.forEach((m) => {
        const item = document.createElement('div');
        item.className = 'lead-member-row';

        const miniAvatar = createAvatarNode(m.photoUrl, getInitials(m.name), 'lead-mini-avatar');
        const info = document.createElement('div');
        info.className = 'lead-member-info';

        const roleEl = document.createElement('span');
        roleEl.className = 'lead-role-label';
        roleEl.textContent = m.role || 'Pengurus Divisi';

        const nameEl = document.createElement('h4');
        nameEl.textContent = m.name || '-';

        info.append(roleEl, nameEl);
        item.append(miniAvatar, info);
        list.appendChild(item);
      });
    }

    card.appendChild(list);
    divFrag.appendChild(card);
  });
  divLeadsGrid.replaceChildren(divFrag);
}

function renderDynamicCMS(cms) {
  lastCmsState = cms;

  // A. Global Announcement Banner
  const annBar = document.getElementById('globalAnnouncementBar');
  const annText = document.getElementById('globalAnnouncementText');
  const annLink = document.getElementById('globalAnnouncementLink');
  if (annBar && annText) {
    if (cms.identity.announcementEnabled && cms.identity.announcementText) {
      annBar.hidden = false;
      annText.textContent = cms.identity.announcementText;
      if (annLink) {
        const safeHref = sanitizeSafeUrl(cms.identity.announcementLink, '#pendaftaran');
        annLink.href = safeHref || '#pendaftaran';
        annLink.hidden = !cms.identity.announcementLink;
      }
    } else {
      annBar.hidden = true;
    }
  }

  // B. Identitas Website (Logo ITC, Logo Sekolah, Nama Organisasi, Periode Aktif)
  const safeItcLogo = sanitizeSafeUrl(cms.identity.itcLogoUrl, 'assets/itc_official_logo.svg');
  document.querySelectorAll('[data-cms="itc-logo"]').forEach((img) => {
    if (img.tagName === 'IMG' && img.getAttribute('src') !== safeItcLogo) {
      img.src = safeItcLogo;
    }
  });

  const safeSchoolLogo = sanitizeSafeUrl(cms.identity.schoolLogoUrl, 'assets/sman1_rengasdengklok_logo.jpg');
  document.querySelectorAll('[data-cms="school-logo"]').forEach((img) => {
    if (img.tagName === 'IMG' && safeSchoolLogo && img.getAttribute('src') !== safeSchoolLogo) {
      img.src = safeSchoolLogo;
    }
  });

  const schoolLogoWrap = document.getElementById('schoolLogoBadge');
  if (schoolLogoWrap) {
    schoolLogoWrap.hidden = !safeSchoolLogo;
  }

  const periodBadge = document.getElementById('activePeriodBadge');
  if (periodBadge && cms.identity.activePeriod) {
    periodBadge.textContent = `Periode Kepengurusan ${cms.identity.activePeriod}`;
  }

  const orgNameEl = document.getElementById('cmsOrgName');
  if (orgNameEl && cms.identity.orgName) {
    orgNameEl.textContent = cms.identity.orgName;
  }

  // Hero & Tentang Dinamis
  const setTextById = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  };
  setTextById('cmsHeroBadge', cms.identity.heroBadge);
  setTextById('cmsHeroTitle1', cms.identity.heroTitleLine1);
  setTextById('cmsHeroTitle2', cms.identity.heroTitleLine2);
  setTextById('cmsHeroDesc', cms.identity.orgDescription);

  setTextById('cmsAboutSubtitle', cms.webContent?.aboutSubtitle);
  setTextById('cmsAboutDesc', cms.webContent?.aboutDescription);
  setTextById('cmsVisionText', cms.webContent?.vision);

  const missionList = document.getElementById('cmsMissionList');
  if (missionList && Array.isArray(cms.webContent?.missions) && cms.webContent.missions.length > 0) {
    const frag = document.createDocumentFragment();
    cms.webContent.missions.forEach((mText) => {
      const li = document.createElement('li');
      li.textContent = mText;
      frag.appendChild(li);
    });
    missionList.replaceChildren(frag);
  }

  const valuesList = document.getElementById('cmsValuesList');
  if (valuesList && Array.isArray(cms.webContent?.values) && cms.webContent.values.length > 0) {
    const frag = document.createDocumentFragment();
    cms.webContent.values.forEach((vText) => {
      const li = document.createElement('li');
      const idx = String(vText).indexOf(':');
      if (idx > 0) {
        const strong = document.createElement('strong');
        strong.textContent = `${vText.slice(0, idx + 1)} `;
        li.append(strong, document.createTextNode(vText.slice(idx + 1).trim()));
      } else {
        li.textContent = vText;
      }
      frag.appendChild(li);
    });
    valuesList.replaceChildren(frag);
  }

  if (cms.webContent?.videoUrl) {
    activeVideoUrl = cms.webContent.videoUrl;
  }

  // Statistik Banner Dinamis
  const statsBanner = document.getElementById('statsBanner');
  if (statsBanner && Array.isArray(cms.webContent?.stats) && cms.webContent.stats.length > 0) {
    const statIcons = ['⊞', '👥', '✦', '📅'];
    const frag = document.createDocumentFragment();
    cms.webContent.stats.forEach((st, idx) => {
      const item = document.createElement('div');
      item.className = 'stat-item';

      const iconBox = document.createElement('span');
      iconBox.className = 'stat-icon-box';
      iconBox.setAttribute('aria-hidden', 'true');
      iconBox.textContent = statIcons[idx % statIcons.length];

      const meta = document.createElement('div');
      meta.className = 'stat-meta';

      const valEl = document.createElement('p');
      valEl.className = 'stat-number counter';
      valEl.setAttribute('data-target', String(st.value || 0));
      valEl.textContent = `${st.value || 0}+`;

      const p = document.createElement('p');
      p.className = 'stat-label';
      p.textContent = st.label || '';

      meta.append(valEl, p);
      item.append(iconBox, meta);
      frag.appendChild(item);
    });
    statsBanner.replaceChildren(frag);
  }

  // C. Pihak Sekolah (Pembina & Kepala Sekolah)
  const advisorNameEl = document.getElementById('name-pembina');
  const advisorRoleEl = document.getElementById('role-pembina');
  const advisorAvatarEl = document.getElementById('avatar-pembina');
  const footerPembinaEl = document.getElementById('footerPembinaName');
  if (advisorNameEl && cms.schoolProfile?.advisor) {
    advisorNameEl.textContent = cms.schoolProfile.advisor.name || 'Yakub, S.Kom.';
    if (advisorRoleEl) advisorRoleEl.textContent = cms.schoolProfile.advisor.role || 'Pembina Ekstrakurikuler ITC';
    if (footerPembinaEl) footerPembinaEl.textContent = cms.schoolProfile.advisor.name || 'Yakub, S.Kom.';
    if (advisorAvatarEl) {
      advisorAvatarEl.replaceChildren(
        createAvatarNode(cms.schoolProfile.advisor.photoUrl, getInitials(cms.schoolProfile.advisor.name || 'YK'), 'school-person-avatar')
      );
    }
  }

  const principalCard = document.getElementById('principalProfileCard');
  const principalNameEl = document.getElementById('name-kepsek');
  const principalRoleEl = document.getElementById('role-kepsek');
  const principalAvatarEl = document.getElementById('avatar-kepsek');
  if (principalNameEl && cms.schoolProfile?.principal) {
    const hasName = Boolean(cms.schoolProfile.principal.name && cms.schoolProfile.principal.name.trim());
    principalNameEl.textContent = hasName ? cms.schoolProfile.principal.name : 'Diatur oleh Admin';
    if (principalRoleEl) principalRoleEl.textContent = cms.schoolProfile.principal.role || 'Kepala Sekolah SMAN 1 Rengasdengklok';
    if (principalAvatarEl) {
      principalAvatarEl.replaceChildren(
        createAvatarNode(cms.schoolProfile.principal.photoUrl, getInitials(cms.schoolProfile.principal.name || 'KS'), 'school-person-avatar')
      );
    }
    if (principalCard) principalCard.classList.toggle('is-placeholder', !hasName);
  }

  // D. Struktur Kepengurusan Dinamis + Pemilih Arsip Periode untuk Pengunjung
  const periodSelectWrap = document.getElementById('publicPeriodSelectorWrap');
  const periodSelect = document.getElementById('publicPeriodSelect');
  const periods = Array.isArray(cms.periods) ? cms.periods : [];
  if (periodSelectWrap && periodSelect) {
    if (periods.length > 0) {
      periodSelectWrap.hidden = false;
      const optFrag = document.createDocumentFragment();
      const activeOpt = document.createElement('option');
      activeOpt.value = 'current';
      activeOpt.textContent = `Periode Aktif (${cms.identity.activePeriod || '2026/2027'})`;
      optFrag.appendChild(activeOpt);

      periods.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `Arsip ${p.periodName || p.id}`;
        optFrag.appendChild(opt);
      });
      periodSelect.replaceChildren(optFrag);
      periodSelect.value = periods.some((p) => p.id === selectedArchivePeriodId) ? selectedArchivePeriodId : 'current';
    } else {
      periodSelectWrap.hidden = true;
    }
  }

  if (selectedArchivePeriodId !== 'current') {
    const chosen = periods.find((p) => p.id === selectedArchivePeriodId);
    renderStructureList(chosen?.members || cms.structure);
  } else {
    renderStructureList(cms.structure);
  }

  // E. Link Grup WhatsApp Divisi & Status Pendaftaran
  if (cms.identity.waLinks) {
    const waProg = document.getElementById('waLinkProgramming');
    const waOffice = document.getElementById('waLinkOffice');
    const waDesain = document.getElementById('waLinkDesain');
    if (waProg && cms.identity.waLinks.programming) waProg.href = sanitizeSafeUrl(cms.identity.waLinks.programming, waProg.href);
    if (waOffice && cms.identity.waLinks.office) waOffice.href = sanitizeSafeUrl(cms.identity.waLinks.office, waOffice.href);
    if (waDesain && cms.identity.waLinks.desain) waDesain.href = sanitizeSafeUrl(cms.identity.waLinks.desain, waDesain.href);
  }

  const regBadgeText = document.getElementById('regBadgeText');
  if (regBadgeText && cms.identity.recruitmentBadge) {
    regBadgeText.textContent = cms.identity.recruitmentBadge;
  }

  const regClosedNotice = document.getElementById('regClosedNotice');
  const regForm = document.getElementById('registrationForm');
  if (regClosedNotice && regForm) {
    const isOpen = cms.identity.recruitmentOpen !== false;
    regClosedNotice.hidden = isOpen;
    regForm.hidden = !isOpen;
  }

  // F. Galeri Kegiatan Dinamis
  const galleryGrid = document.getElementById('galleryGrid');
  if (galleryGrid && Array.isArray(cms.webContent?.gallery)) {
    const visibleItems = cms.webContent.gallery.filter((g) => g && g.visible !== false);
    if (visibleItems.length > 0) {
      const frag = document.createDocumentFragment();
      visibleItems.forEach((g) => {
        const card = document.createElement('article');
        card.className = 'gallery-item';
        card.setAttribute('data-category', g.category || 'programming');

        const imgBox = document.createElement('div');
        imgBox.className = 'gallery-img-box';

        const tag = document.createElement('span');
        tag.className = 'gallery-tag';
        tag.textContent = g.tag || g.category || 'Kegiatan';

        const img = document.createElement('img');
        img.src = sanitizeSafeUrl(g.imageUrl, 'assets/itc_official_logo.svg');
        img.alt = g.alt || g.title || 'Dokumentasi Kegiatan ITC';
        img.width = 600;
        img.height = 450;
        img.loading = 'lazy';
        img.decoding = 'async';

        imgBox.append(tag, img);

        const info = document.createElement('div');
        info.className = 'gallery-info';
        const title = document.createElement('h3');
        title.textContent = g.title || '';
        const desc = document.createElement('p');
        desc.textContent = g.description || '';
        info.append(title, desc);

        card.append(imgBox, info);
        frag.appendChild(card);
      });
      galleryGrid.replaceChildren(frag);
      applyGalleryFilter(activeGalleryCategory);
    }
  }

  // G. FAQ Dinamis
  const faqGrid = document.getElementById('faqGrid');
  if (faqGrid && Array.isArray(cms.webContent?.faq) && cms.webContent.faq.length > 0) {
    const frag = document.createDocumentFragment();
    cms.webContent.faq.forEach((item) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'faq-item';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'faq-question';

      const qSpan = document.createElement('span');
      qSpan.textContent = item.q || '';

      const iconSpan = document.createElement('span');
      iconSpan.className = 'faq-icon';
      iconSpan.textContent = '+';

      btn.append(qSpan, iconSpan);

      const ansWrap = document.createElement('div');
      ansWrap.className = 'faq-answer';
      const ansP = document.createElement('p');
      ansP.textContent = item.a || '';
      ansWrap.appendChild(ansP);

      wrapper.append(btn, ansWrap);
      frag.appendChild(wrapper);
    });
    faqGrid.replaceChildren(frag);
    bindFaqAccordion();
  }
}

// ==============================================================
// 6. FORMULIR PENDAFTARAN (TANPA `no-cors`, VALIDASI KETAT)
// ==============================================================
function sanitizeSpreadsheetInput(str) {
  if (!str || typeof str !== 'string') return '';
  const trimmed = str.trim();
  return /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
}

function initRegistrationForm() {
  const regForm = document.getElementById('registrationForm');
  if (!regForm) return;

  const regSubmitBtn = document.getElementById('submitBtn');
  const regBtnText = document.getElementById('btnText');
  const regBtnLoading = document.getElementById('btnLoading');
  const regAlertSuccess = document.getElementById('alertSuccess');
  const regAlertError = document.getElementById('alertError');

  const showError = (title, message) => {
    if (!regAlertError) return;
    if (regAlertSuccess) regAlertSuccess.style.display = 'none';
    const strong = regAlertError.querySelector('strong');
    const span = regAlertError.querySelector('span');
    if (strong) strong.textContent = title;
    if (span) span.textContent = message;
    regAlertError.hidden = false;
    regAlertError.style.display = 'flex';
    regAlertError.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  let isSubmitting = false;

  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    // 1. Honeypot
    const honeypot = document.getElementById('website_url_confirm');
    if (honeypot && honeypot.value.trim() !== '') {
      regForm.reset();
      if (regAlertSuccess) regAlertSuccess.style.display = 'flex';
      return;
    }

    // 2. Rate Limit (60 detik)
    const COOLDOWN_MS = 60000;
    const lastSubmit = Number(localStorage.getItem('itc_reg_last_submit') || '0');
    const now = Date.now();
    if (lastSubmit && (now - lastSubmit) < COOLDOWN_MS) {
      const waitSec = Math.ceil((COOLDOWN_MS - (now - lastSubmit)) / 1000);
      showError('Mohon Menunggu', `Anda baru saja mengirim pendaftaran. Harap tunggu ${waitSec} detik sebelum mencoba kembali.`);
      return;
    }

    // 3. Validasi Input
    const nama = (document.getElementById('inputNama')?.value || '').trim();
    const nis = (document.getElementById('inputNIS')?.value || '').trim();
    const kelas = document.getElementById('selectKelas')?.value || '';
    const email = (document.getElementById('inputEmail')?.value || '').trim();
    const wa = (document.getElementById('inputWA')?.value || '').trim();
    const divisi = document.getElementById('selectDivisi')?.value || '';
    const alasan = (document.getElementById('textareaAlasan')?.value || '').trim();

    if (!nama || !nis || !kelas || !email || !wa || !divisi || !alasan) {
      showError('Data Belum Lengkap', 'Seluruh kolom bertanda bintang (*) wajib diisi.');
      return;
    }
    if (nama.length < 3 || nama.length > 100) {
      showError('Nama Tidak Valid', 'Nama lengkap harus antara 3 hingga 100 karakter.');
      return;
    }
    if (!/^[0-9]{4,15}$/.test(nis)) {
      showError('NIS/NISN Tidak Valid', 'Masukkan nomor NIS/NISN berupa angka (4-15 digit).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showError('Email Tidak Valid', 'Masukkan alamat email aktif yang benar.');
      return;
    }
    if (!/^(\+62|62|0)8[1-9][0-9]{7,11}$/.test(wa)) {
      showError('Nomor WhatsApp Tidak Valid', 'Gunakan format nomor Indonesia yang valid (misal: 081234567890 atau +6281234567890).');
      document.getElementById('inputWA')?.focus();
      return;
    }
    if (alasan.length < 10 || alasan.length > 1000) {
      showError('Alasan Belum Memadai', 'Ceritakan alasan bergabung Anda antara 10 hingga 1.000 karakter.');
      return;
    }

    // 4. Cek Endpoint Google Apps Script (Jangan pernah memalsukan sukses!)
    if (!isAppsScriptConfigured()) {
      showError(
        'Server Pendaftaran Belum Dikonfigurasi',
        `Endpoint Google Apps Script belum dipasang di js/app-config.js. Hubungi pengurus melalui ${APP_CONFIG.officialEmail} atau tautan grup WhatsApp divisi di atas.`
      );
      return;
    }

    // 5. Kirim Request Nyata (CORS Simple Request dengan text/plain agar respons JSON dapat dibaca)
    isSubmitting = true;
    if (regAlertSuccess) regAlertSuccess.style.display = 'none';
    if (regAlertError) regAlertError.style.display = 'none';
    if (regSubmitBtn) regSubmitBtn.disabled = true;
    if (regBtnText) regBtnText.style.display = 'none';
    if (regBtnLoading) regBtnLoading.style.display = 'inline-flex';

    const abortCtrl = new AbortController();
    const timeoutId = setTimeout(() => abortCtrl.abort(), 18000);

    try {
      const payload = {
        action: 'daftar',
        nama: sanitizeSpreadsheetInput(nama),
        nis: nis,
        kelas: sanitizeSpreadsheetInput(kelas),
        email: sanitizeSpreadsheetInput(email),
        whatsapp: wa,
        divisi: sanitizeSpreadsheetInput(divisi),
        motivasi: sanitizeSpreadsheetInput(alasan),
        website_url_confirm: ''
      };

      const response = await fetch(APP_CONFIG.appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: abortCtrl.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      if (result.status !== 'success') {
        throw new Error(result.message || 'Server menolak data pendaftaran.');
      }

      localStorage.setItem('itc_reg_last_submit', String(Date.now()));
      regForm.reset();

      if (regAlertSuccess) {
        const msgEl = regAlertSuccess.querySelector('span');
        const idText = result.data?.idPendaftaran ? ` (ID: ${result.data.idPendaftaran})` : '';
        if (msgEl) {
          msgEl.textContent = `${result.message || 'Data pendaftaran Anda telah tersimpan di server.'}${idText}`;
        }
        regAlertSuccess.style.display = 'flex';
        regAlertSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        showError('Waktu Koneksi Habis', 'Permintaan melebihi batas 18 detik. Periksa koneksi internet Anda dan coba lagi.');
      } else {
        showError('Gagal Mengirim Pendaftaran', err.message || 'Terjadi gangguan jaringan atau konfigurasi server.');
      }
    } finally {
      isSubmitting = false;
      if (regSubmitBtn) regSubmitBtn.disabled = false;
      if (regBtnText) regBtnText.style.display = 'inline-flex';
      if (regBtnLoading) regBtnLoading.style.display = 'none';
      if (window.lucide) window.lucide.createIcons();
    }
  });
}

// ==============================================================
// 7. FILTER BLOG (KHUSUS HALAMAN BLOG)
// ==============================================================
function initBlogFilter() {
  const blogGrid = document.getElementById('blogGrid');
  if (!blogGrid) return;

  let currentCategory = 'semua';

  const applyFilterAndSearch = () => {
    const query = (document.getElementById('searchInput')?.value || '').trim().toLowerCase();
    const cards = document.querySelectorAll('#blogGrid .blog-card');
    const emptyState = document.getElementById('emptyState');
    let visibleCount = 0;

    cards.forEach((card) => {
      const cat = card.getAttribute('data-category');
      const title = (card.getAttribute('data-title') || '').toLowerCase();
      const show = (currentCategory === 'semua' || cat === currentCategory) && (!query || title.includes(query));
      card.style.display = show ? 'flex' : 'none';
      if (show) visibleCount++;
    });

    if (emptyState) emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
  };

  window.filterArticles = function filterArticles(category) {
    currentCategory = category;
    document.querySelectorAll('.blog-filter-bar .filter-btn').forEach((btn) => btn.classList.remove('active'));
    const map = { semua: 'btnSemua', programming: 'btnProg', office: 'btnOffice', desain: 'btnDesain' };
    document.getElementById(map[category])?.classList.add('active');
    applyFilterAndSearch();
  };

  window.searchArticles = applyFilterAndSearch;
  window.resetFilter = () => {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.value = '';
    window.filterArticles('semua');
  };
}

// ==============================================================
// 8. BOOTSTRAP UTAMA
// ==============================================================
document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initNavigation();
  initModalsAndTabs();
  initGalleryFilter();
  bindFaqAccordion();
  initStatCounters();
  initRegistrationForm();
  initBlogFilter();

  // Jalankan real-time sync di semua halaman agar logo, banner, & identitas selalu sinkron
  subscribePublicCMS((cmsState) => {
    renderDynamicCMS(cmsState);
  });

  const periodSelect = document.getElementById('publicPeriodSelect');
  if (periodSelect) {
    periodSelect.addEventListener('change', (e) => {
      selectedArchivePeriodId = e.target.value;
      if (lastCmsState) renderDynamicCMS(lastCmsState);
    });
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
});
