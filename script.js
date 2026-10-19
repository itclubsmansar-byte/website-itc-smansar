        // --- ADMIN AUTHENTICATION & INLINE EDITING LOGIC ---
        // Hashing SHA-256 async helper
        async function sha256Hash(str) {
            const buffer = new TextEncoder().encode(str);
            const digest = await crypto.subtle.digest('SHA-256', buffer);
            return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
        }

        // Hash SHA-256 dari email (itclub.smansar@gmail.com) dan password admin (itc1234)
        const ADMIN_EMAIL_HASH = "e5e5674323de2a1381adccad1828b262938a4b85aac79e2c564a82fcd8404428";
        const ADMIN_PASS_HASH = "28ba9b8d315d9c29415b3e7844b1a76c1b66ab5160b16c9f8acae93014b051e8";

        const editableRoles = [
            'ketua_itc', 'wakil_itc', 'sekretaris', 'bendahara',
            'ketua_prog', 'wakil_prog', 'ketua_office', 'wakil_office',
            'ketua_desain', 'wakil_desain', 'pembina'
        ];

        // Inisialisasi Data Kepengurusan dari LocalStorage atau Default
        function loadStructureData() {
            const savedData = localStorage.getItem('itc_structure_data');
            let data = savedData ? JSON.parse(savedData) : {};

            editableRoles.forEach(role => {
                const el = document.querySelector(`[data-role="${role}"]`);
                if (el && data[role]) {
                    el.innerText = data[role];
                }
            });
        }

        function checkAdminSession() {
            const isAdminLoggedIn = localStorage.getItem('itc_admin_auth') === 'true';
            const adminTopBar = document.getElementById('adminTopBar');
            const adminNavBtn = document.getElementById('adminNavBtn');

            if (isAdminLoggedIn) {
                document.body.classList.add('admin-active');
                if (adminTopBar) adminTopBar.style.display = 'block';
                if (adminNavBtn) {
                    adminNavBtn.innerText = '⚙️ Panel Admin';
                    adminNavBtn.onclick = () => window.location.hash = '#pengurus';
                }
                enableInlineEditing(true);
            } else {
                document.body.classList.remove('admin-active');
                if (adminTopBar) adminTopBar.style.display = 'none';
                if (adminNavBtn) {
                    adminNavBtn.innerText = '🔐 Login Admin';
                    adminNavBtn.onclick = openAdminModal;
                }
                enableInlineEditing(false);
            }
        }

        function enableInlineEditing(enable) {
            editableRoles.forEach(role => {
                const el = document.querySelector(`[data-role="${role}"]`);
                if (el) {
                    if (enable) {
                        el.contentEditable = "true";
                        el.classList.add('editable-active');
                        el.title = "Klik di sini untuk langsung mengedit nama";
                    } else {
                        el.contentEditable = "false";
                        el.classList.remove('editable-active');
                        el.removeAttribute('title');
                    }
                }
            });
        }

        function openAdminModal() {
            document.getElementById('adminModal').classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeAdminModal() {
            document.getElementById('adminModal').classList.remove('active');
            document.body.style.overflow = 'auto';
        }

        async function handleAdminLogin(e) {
            e.preventDefault();
            const email = document.getElementById('adminEmailInput').value.trim().toLowerCase();
            const password = document.getElementById('adminPasswordInput').value;

            const inputEmailHash = await sha256Hash(email);
            const inputPassHash = await sha256Hash(password);

            if (inputEmailHash === ADMIN_EMAIL_HASH && inputPassHash === ADMIN_PASS_HASH) {
                localStorage.setItem('itc_admin_auth', 'true');
                closeAdminModal();
                checkAdminSession();
                alert('✅ Login Berhasil! Anda sekarang berada dalam Mode Admin. Silakan klik teks nama pengurus di seksi Kepengurusan untuk mengedit secara langsung, lalu klik tombol "💾 Simpan Perubahan" di bagian atas.');
            } else {
                alert('❌ Email atau Password Admin salah! Mohon periksa kembali kredensial Anda.');
            }
        }

        function logoutAdmin() {
            if (confirm('Apakah Anda yakin ingin keluar dari Mode Admin?')) {
                localStorage.removeItem('itc_admin_auth');
                checkAdminSession();
                alert('🚪 Anda telah keluar dari Mode Admin.');
            }
        }

        function saveStructureChanges() {
            let data = {};
            editableRoles.forEach(role => {
                const el = document.querySelector(`[data-role="${role}"]`);
                if (el) {
                    data[role] = el.innerText.trim();
                }
            });

            localStorage.setItem('itc_structure_data', JSON.stringify(data));
            alert('🎉 Perubahan nama pengurus berhasil disimpan!');
        }

        // Jalankan saat dokumen dimuat
        document.addEventListener('DOMContentLoaded', () => {
            loadStructureData();
            checkAdminSession();
        });

        // --- 1. Navigasi & Mobile Hamburger Menu ---
        const menuToggle = document.getElementById('menuToggle');
        const navLinks = document.getElementById('navLinks');
        const allNavLinks = document.querySelectorAll('.nav-links a');

        menuToggle.addEventListener('click', () => {
            menuToggle.classList.toggle('active');
            navLinks.classList.toggle('active');
        });

        allNavLinks.forEach(link => {
            link.addEventListener('click', () => {
                menuToggle.classList.remove('active');
                navLinks.classList.remove('active');
                allNavLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');
            });
        });

        // Efek Bayangan Navbar saat Scroll
        window.addEventListener('scroll', () => {
            const header = document.getElementById('header');
            if (window.scrollY > 50) {
                header.style.boxShadow = 'var(--shadow-md)';
                header.style.padding = '0.3rem 0';
            } else {
                header.style.boxShadow = 'var(--shadow-sm)';
                header.style.padding = '0.8rem 0';
            }
        });

        // --- 2. Switchable Tabs (Visi, Misi, Nilai Utama) ---
        function switchTab(event, tabId) {
            const tabs = document.querySelectorAll('.tab-content');
            const tabBtns = document.querySelectorAll('.tab-btn');

            tabs.forEach(tab => tab.classList.remove('active'));
            tabBtns.forEach(btn => btn.classList.remove('active'));

            document.getElementById(tabId).classList.add('active');
            event.currentTarget.classList.add('active');
        }

        // --- 3. Modal & Player Video Profil ITC ---
        const videoModal = document.getElementById('videoModal');
        const adminModal = document.getElementById('adminModal');
        const videoPlayerBox = document.getElementById('videoPlayerBox');

        function openVideoModal() {
            videoPlayerBox.innerHTML = `
                <iframe width="100%" height="100%" src="https://www.youtube.com/embed/3vJFCgbov8s?autoplay=1&rel=0" title="Video Profil ITC SMAN 1 Rengasdengklok" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen style="border:none;"></iframe>
            `;
            videoModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeVideoModal() {
            videoModal.classList.remove('active');
            videoPlayerBox.innerHTML = '';
            document.body.style.overflow = 'auto';
        }

        videoModal.addEventListener('click', (e) => {
            if (e.target === videoModal) closeVideoModal();
        });

        if (adminModal) {
            adminModal.addEventListener('click', (e) => {
                if (e.target === adminModal) closeAdminModal();
            });
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (videoModal.classList.contains('active')) closeVideoModal();
                if (document.getElementById('adminModal').classList.contains('active')) closeAdminModal();
            }
        });

        // --- 4. Filter Galeri Kegiatan ---
        function filterGallery(e, category) {
            const items = document.querySelectorAll('.gallery-item');
            const btns = document.querySelectorAll('.filter-btn');

            btns.forEach(btn => btn.classList.remove('active'));
            e.currentTarget.classList.add('active');

            items.forEach(item => {
                const itemCat = item.getAttribute('data-category');
                if (category === 'semua' || itemCat === category) {
                    item.style.display = 'block';
                    item.style.animation = 'fadeIn 0.4s ease';
                } else {
                    item.style.display = 'none';
                }
            });
        }

        // --- 5. Animasi Counter Angka Statistik ---
        const counters = document.querySelectorAll('.counter');
        let counterAnimated = false;

        const startCounters = () => {
            if (counterAnimated) return;
            counterAnimated = true;

            counters.forEach(counter => {
                const target = parseInt(counter.getAttribute('data-target'));
                let current = 0;
                const duration = 1200;
                const steps = 40;
                const increment = target / steps;
                const stepTime = duration / steps;

                const timer = setInterval(() => {
                    current += increment;
                    if (current >= target) {
                        counter.innerText = target + "+";
                        clearInterval(timer);
                    } else {
                        counter.innerText = Math.floor(current);
                    }
                }, stepTime);
            });
        };

        const observerOptions = { threshold: 0.4 };
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if(entry.isIntersecting) {
                    startCounters();
                    obs.unobserve(entry.target);
                }
            });
        }, observerOptions);

        const statsSection = document.querySelector('.stats-banner');
        if (statsSection) {
            observer.observe(statsSection);
        }

        // --- 6. FAQ Accordion Fungsional ---
        const faqItems = document.querySelectorAll('.faq-item');
        faqItems.forEach(item => {
            const question = item.querySelector('.faq-question');
            question.addEventListener('click', () => {
                const activeItem = document.querySelector('.faq-item.active');
                if (activeItem && activeItem !== item) {
                    activeItem.classList.remove('active');
                    activeItem.querySelector('.faq-answer').style.maxHeight = '0';
                }

                item.classList.toggle('active');
                const answer = item.querySelector('.faq-answer');
                if (item.classList.contains('active')) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                } else {
                    answer.style.maxHeight = '0';
                }
            });
        });

        // --- 7. Dark Mode & Light Mode Switcher ---
        const themeToggleBtn = document.getElementById('themeToggle');
        const themeIcon = document.getElementById('themeIcon');

        const currentTheme = localStorage.getItem('theme') || 
            (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
            
        document.documentElement.setAttribute('data-theme', currentTheme);
        themeIcon.innerText = currentTheme === 'dark' ? '☀️' : '🌙';

        themeToggleBtn.addEventListener('click', () => {
            let theme = document.documentElement.getAttribute('data-theme');
            if (theme === 'dark') {
                document.documentElement.setAttribute('data-theme', 'light');
                localStorage.setItem('theme', 'light');
                themeIcon.innerText = '🌙';
            } else {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem('theme', 'dark');
                themeIcon.innerText = '☀️';
            }
        });