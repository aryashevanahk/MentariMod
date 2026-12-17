
// Buat interval yang terus memeriksa dan mengganti elemen dekoratif
const intervalId = setInterval(() => {
  // Ganti gambar PersonLearn (Sembunyikan)
  const personLearnImage = document.querySelector('img[src*="PersonLearn-DbY26Ht3.png"]');
  if (personLearnImage) {
    personLearnImage.style.display = "none";
  }

  // Ganti Konten "Selamat Datang" & "Panduan" dengan Info Mentari Mod
  const welcomeText = document.querySelector(".MuiTypography-h4");
  if (welcomeText && welcomeText.innerText.includes("Selamat Datang")) {
    welcomeText.innerHTML = "Mentari Mod v2.0 Sunset <span style='font-size:14px; font-weight:500; display:block; margin-top:5px; color:#d4af37;'>The Ultimate Learning Assistant</span>";
  }

  const welcomeSub = document.querySelector(".MuiTypography-subtitle1");
  if (welcomeSub && welcomeSub.innerText.includes("Silakan masuk")) {
    welcomeSub.innerHTML = `Ekstensi ini dirancang untuk meningkatkan pengalaman belajar Anda di portal MENTARI UNPAM dengan fitur cerdas dan antarmuka premium.`;
  }

  // Sembunyikan panduan bawaan agar tidak berantakan
  const guideLinks = document.querySelectorAll(".MuiTypography-caption");
  guideLinks.forEach(link => {
    if (link && (link.innerText.includes("Panduan Penggunaan") || link.innerText.includes("Mahasiswa login") || link.innerText.includes("Dosen login"))) {
      link.style.display = "none";
    }
  });

  // Ganti logo Mentari
  const mentariLogo = document.querySelector('img[src*="MentariLogo-DfuWb4z9.png"]');
  if (mentariLogo) {
    mentariLogo.src = "https://github.com/user-attachments/assets/bc206a62-4b37-4064-a1af-872e7a157463";
    mentariLogo.style.width = "auto";
  }

  // Ganti background
  const bgImage = document.querySelector('img[src*="Background-Dt75uuh7.jpg"]');
  if (bgImage) {
    bgImage.src = chrome.runtime.getURL("src/assets/background.png");
    bgImage.style.width = "100%";
    bgImage.style.height = "100%";
    bgImage.style.objectFit = "cover";
    bgImage.style.objectPosition = "center";
  }

  // Tambahkan Info Author & Sosmed - Posisi Floating Kiri Bawah
  const loginForm = document.querySelector('form');
  if (loginForm && !document.getElementById('mentari-info-floating')) {
    const infoFloating = document.createElement('div');
    infoFloating.id = 'mentari-info-floating';
    infoFloating.style.cssText = `
      position: fixed;
      bottom: 25px;
      left: 25px;
      width: 280px;
      padding: 18px;
      background: rgba(230, 232, 235, 0.8);
      backdrop-filter: blur(15px);
      border-radius: 12px;
      border: 1px solid rgba(212, 175, 55, 0.3);
      box-shadow: 0 10px 30px rgba(0,0,0,0.1);
      z-index: 9999;
      transition: all 0.3s ease;
    `;
    infoFloating.innerHTML = `
      <div style="font-size:11px; color:#4a4d51; display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="opacity:0.6; font-weight:700; text-transform:uppercase; letter-spacing:1px;">Project</span>
          <span style="color:#1a1c1e; font-weight:800;">Mentari Mod v1.0.0</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="opacity:0.6; font-weight:700; text-transform:uppercase; letter-spacing:1px;">Author</span>
          <span style="color:#d4af37; font-weight:800;"> <a href="https://github.com/aryashevanahk" target="_blank" style="color:#d4af37; text-decoration:none;">LoazGM</a></span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="opacity:0.6; font-weight:700; text-transform:uppercase; letter-spacing:1px;">Connect</span>
          <div style="display:flex; gap:14px;">
            <a href="https://instagram.com/loazgm_" target="_blank" style="color:#d4af37; text-decoration:none;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8A3.6 3.6 0 0 0 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6A3.6 3.6 0 0 0 16.4 4H7.6m4.4 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9m0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5m5.2-2.15c.41 0 .75.34.75.75s-.34.75-.75.75-.75-.34-.75-.75.34-.75.75-.75Z"/></svg>
            </a>
            <a href="https://www.facebook.com/profile.php?id=61576382006401" target="_blank" style="color:#d4af37; text-decoration:none;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7h-2.54v-2.9h2.54V9.82c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02Z"/></svg>
            </a>
            <a href="https://github.com/aryashevanahk" target="_blank" style="color:#d4af37; text-decoration:none;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.69 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.4.2 2.44.1 2.69.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5A10 10 0 0 0 22 12 10 10 0 0 0 12 2Z"/></svg>
            </a>
          </div>
        </div>
      </div>
      <style>
        @media (max-width: 900px) {
          #mentari-info-floating { display: none !important; }
        }
      </style>
    `;
    document.body.appendChild(infoFloating);
  }

  // Hapus info top lama (jika ada) saat memindahkan posisi
  const oldTop = document.getElementById('mentari-info-top');
  if (oldTop) oldTop.remove();

  // Hapus footer info lama jika masih ada agar tidak duplikat
  const oldFooter = document.getElementById('mentari-info-footer');
  if (oldFooter) oldFooter.remove();

  // Fix line height pada teks info
  const h5Element = document.querySelector(".MuiTypography-root.MuiTypography-h5");
  if (h5Element) {
    h5Element.style.lineHeight = "0.334";
  }
}, 100);

console.log("Mentari Mod Home Redesign Active");

console.log("Mentari Mod Home Redesign Active");
