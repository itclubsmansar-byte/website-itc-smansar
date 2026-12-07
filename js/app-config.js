/**
 * js/app-config.js
 * Konfigurasi terpusat Website & Admin Dashboard ITC SMAN 1 Rengasdengklok.
 *
 * PETUNJUK KONFIGURASI PEMILIK PROYEK:
 * 1. Lengkapi objek `firebase` dari Firebase Console -> Project Settings -> Your apps (Web App).
 *    Kunci Web Firebase aman di sisi klien; keamanan data dilindungi oleh Firestore & Storage Rules.
 * 2. Lengkapi `appsScriptUrl` dengan URL `/exec` hasil deploy Google Apps Script Web App
 *    dari folder `google-apps-script/`.
 * 3. JANGAN pernah menaruh private key Admin SDK (`serviceAccountKey.json`), password admin,
 *    atau secret server di file frontend ini.
 */

export const APP_CONFIG = {
  // Isi dari Firebase Console (Project: itc-project-50691)
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "itc-project-50691",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  },

  // Isi dengan URL Web App Google Apps Script (/exec) setelah deployment dari akun resmi
  appsScriptUrl: "",

  // Informasi resmi organisasi
  officialEmail: "itclub.smansar@gmail.com",
  spreadsheetId: "1bkFXH7A2DEfXgnLwPVG2m5S-ZTNOO54DIpucnX4S54Q",
  websiteUrl: "https://itc-sman1-rengasdengklok.web.app"
};

/**
 * Memeriksa apakah konfigurasi Firebase Web SDK sudah diisi lengkap oleh pemilik proyek.
 */
export function isFirebaseConfigured() {
  const fb = APP_CONFIG.firebase;
  return Boolean(
    fb &&
    fb.apiKey && !fb.apiKey.includes("PASTE_") &&
    fb.authDomain &&
    fb.projectId &&
    fb.appId
  );
}

/**
 * Memeriksa apakah URL Google Apps Script Web App sudah dikonfigurasi dengan format valid.
 */
export function isAppsScriptConfigured() {
  const url = String(APP_CONFIG.appsScriptUrl || "").trim();
  return (
    url.startsWith("https://script.google.com/macros/s/") &&
    url.endsWith("/exec")
  );
}

/**
 * Data bawaan (fallback statis) sesuai isi repositori resmi ITC SMAN 1 Rengasdengklok.
 * Digunakan saat jaringan lambat atau sebelum database Firestore diinisialisasi.
 */
export const DEFAULT_CMS_DATA = {
  identity: {
    orgName: "ITC SMAN 1 Rengasdengklok",
    orgFullName: "Information Technology Club",
    heroBadge: "Ekstrakurikuler Teknologi Terdepan",
    heroTitleLine1: "Eksplorasi Teknologi,",
    heroTitleLine2: "Wujudkan Generasi Digital",
    orgTagline: "Eksplorasi Teknologi, Wujudkan Generasi Digital",
    orgDescription: "Kembangkan keterampilan masa depan di Information Technology Club (ITC) SMA Negeri 1 Rengasdengklok. Belajar programming, desain grafis, dan administrasi digital secara hands-on.",
    schoolName: "SMA Negeri 1 Rengasdengklok",
    activePeriod: "2026/2027",
    itcLogoUrl: "assets/itc_official_logo.svg",
    schoolLogoUrl: "assets/sman1_rengasdengklok_logo.jpg",
    announcementEnabled: false,
    announcementText: "",
    announcementLink: "#pendaftaran",
    recruitmentOpen: true,
    recruitmentBadge: "OPEN RECRUITMENT 2026/2027",
    waLinks: {
      programming: "https://chat.whatsapp.com/E7uLdcaaXvP9DrygL6bOog?s=cl&p=a&ilr=0",
      office: "https://chat.whatsapp.com/JYUbUYHmOCMDsbPFCXxwRq?s=cl&p=a&ilr=0",
      desain: "https://chat.whatsapp.com/E4e7mAHr1EkDv8hDcljDxx?s=cl&p=a&ilr=0"
    },
    emailAutomation: {
      instant_reply_enabled: true,
      inbox_bot_enabled: true,
      bot_cooldown_hours: 6
    }
  },

  schoolProfile: {
    advisor: {
      name: "Yakub, S.Kom.",
      role: "Pembina Ekstrakurikuler ITC",
      photoUrl: ""
    },
    principal: {
      name: "",
      role: "Kepala Sekolah SMAN 1 Rengasdengklok",
      photoUrl: ""
    },
    npsn: "20237379",
    accreditation: "Akreditasi A",
    schoolUrl: "http://sman1rengasdengklok.sch.id"
  },

  structure: [
    { id: "bph-ketua", group: "bph", role: "Ketua Umum", name: "JIDAN HAIKAL AKBAR", photoUrl: "", active: true, order: 1 },
    { id: "bph-wakil", group: "bph", role: "Wakil Ketua", name: "DAVINA AGNI ALIYANTI DARMAWAN", photoUrl: "", active: true, order: 2 },
    { id: "bph-sekretaris", group: "bph", role: "Sekretaris", name: "REIVANO", photoUrl: "", active: true, order: 3 },
    { id: "bph-bendahara", group: "bph", role: "Bendahara", name: "DAVINA AGNI ALIYANTI DARMAWAN", photoUrl: "", active: true, order: 4 },
    { id: "prog-ketua", group: "programming", role: "Ketua Divisi", name: "AISYA SOPIYA RANI", photoUrl: "", active: true, order: 5 },
    { id: "prog-wakil", group: "programming", role: "Wakil Ketua Divisi", name: "-", photoUrl: "", active: true, order: 6 },
    { id: "office-ketua", group: "office", role: "Ketua Divisi", name: "KARINA DETIA RAHMAN", photoUrl: "", active: true, order: 7 },
    { id: "office-wakil", group: "office", role: "Wakil Ketua Divisi", name: "RESA APRILIA", photoUrl: "", active: true, order: 8 },
    { id: "desain-ketua", group: "desain", role: "Ketua Divisi", name: "REIVANO FERNALTA", photoUrl: "", active: true, order: 9 },
    { id: "desain-wakil", group: "desain", role: "Wakil Ketua Divisi", name: "-", photoUrl: "", active: true, order: 10 }
  ],

  webContent: {
    aboutSubtitle: "Membangun Skill Teknologi Praktis Sejak Bangku Sekolah",
    aboutDescription: "ITC SMAN 1 Rengasdengklok adalah komunitas belajar yang dirancang khusus untuk memfasilitasi siswa-siswi mengeksplorasi dunia software development, desain grafis, dan produktivitas perkantoran profesional.",
    vision: "Menjadi pusat inovasi dan wadah terdepan bagi siswa dalam memahami, mengembangkan, dan memanfaatkan teknologi informasi untuk memberikan dampak positif bagi lingkungan sekolah dan masyarakat.",
    missions: [
      "Menyelenggarakan pelatihan IT terstruktur & up-to-date setiap minggu.",
      "Mengembangkan kreativitas melalui project-based learning yang nyata.",
      "Mempersiapkan anggota mengikuti kompetisi IT tingkat daerah maupun nasional.",
      "Menciptakan ekosistem kolaborasi yang suportif dan inklusif."
    ],
    values: [
      "Kolaboratif: Belajar bersama tanpa membeda-bedakan kemampuan awal.",
      "Praktis: Mengutamakan praktik langsung (Hands-on Lab) daripada sekadar teori.",
      "Adaptif: Selalu memperbarui kurikulum belajar sesuai perkembangan industri."
    ],
    videoUrl: "https://www.youtube.com/embed/3vJFCgbov8s?autoplay=1&rel=0",
    stats: [
      { id: "stat-divisi", label: "Divisi Spesialisasi", value: 3 },
      { id: "stat-alumni", label: "Alumni Sukses", value: 150 },
      { id: "stat-karya", label: "Penghargaan & Karya", value: 15 }
    ],
    gallery: [
      {
        id: "gal-1",
        category: "programming",
        tag: "Programming",
        title: "Pembuatan Landing Page Modern",
        description: "Latihan kolaboratif membuat situs web profil interaktif dari nol menggunakan HTML5, CSS3 & JavaScript.",
        imageUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80",
        alt: "Praktik penulisan kode website interaktif menggunakan HTML, CSS, dan JavaScript di sesi lab",
        visible: true
      },
      {
        id: "gal-2",
        category: "desain",
        tag: "Desain Grafis",
        title: "Workshop UI/UX Figma",
        description: "Mengulik cara membuat mockup wireframe aplikasi mobile dan desain antarmuka yang user-friendly.",
        imageUrl: "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=600&q=80",
        alt: "Sesi praktik desain antarmuka dan wireframe aplikasi menggunakan Figma",
        visible: true
      },
      {
        id: "gal-3",
        category: "office",
        tag: "Office",
        title: "Simulasi Spreadsheet & Analisis Data",
        description: "Pengolahan rumus data kompleks (VLOOKUP, INDEX MATCH, IF Nested) untuk laporan efisien.",
        imageUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80",
        alt: "Pengolahan data laporan dan formula spreadsheet Excel pada komputer lab",
        visible: true
      }
    ],
    faq: [
      {
        id: "faq-1",
        q: "Apakah harus punya laptop pribadi untuk bergabung?",
        a: "Tidak harus. SMAN 1 Rengasdengklok memiliki fasilitas Lab Komputer yang dapat kita gunakan saat sesi ekstrakurikuler berlangsung secara bergantian. Namun, memiliki laptop pribadi tentu sangat disarankan untuk latihan mandiri di rumah.",
        bot_keywords: "laptop, komputer, pc, fasilitas, syarat",
        bot_enabled: true
      },
      {
        id: "faq-2",
        q: "Saya pemula sekali, apakah bisa ikut?",
        a: "Sangat bisa! Kurikulum pembelajaran kami rancang khusus dari nol (dasar). Kami akan membimbing Anda mengenal tools dasar hingga siap mengerjakan proyek mandiri.",
        bot_keywords: "pemula, nol, dasar, belum bisa, baru belajar",
        bot_enabled: true
      },
      {
        id: "faq-3",
        q: "Kapan jadwal kumpul ekstrakurikuler ITC?",
        a: "Jadwal rutin kumpul dilaksanakan seminggu sekali pada hari Rabu dan Kamis setelah jam pulang sekolah, bertempat di Lab Komputer SMAN 1 Rengasdengklok.",
        bot_keywords: "jadwal, kumpul, hari, jam, rabu, kamis, kapan",
        bot_enabled: true
      }
    ]
  }
};
