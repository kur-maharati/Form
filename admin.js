
/**
 * =====================================================
 * FORMULIR DIGITAL SMK MAHARATI
 * ADMIN.JS
 * =====================================================
 */

(() => {
  "use strict";

  const SESSION_KEY = "maharati_admin_session";

  const loginPage = document.getElementById("loginPage");
  const dashboardPage = document.getElementById("dashboardPage");
  const loginForm = document.getElementById("loginForm");
  const passwordInput = document.getElementById("adminPassword");
  const loginButton = document.getElementById("loginButton");
  const loginError = document.getElementById("loginError");
  const logoutButton = document.getElementById("logoutButton");
  const refreshButton = document.getElementById("refreshButton");
  const formList = document.getElementById("formList");
  // ===================================================
// ELEMEN MODAL PENGATURAN
// ===================================================

const formSettingsModal = document.getElementById("formSettingsModal");
const settingsFormTitle = document.getElementById("settingsFormTitle");
const settingsFormId = document.getElementById("settingsFormId");

const printTitleInput = document.getElementById("printTitle");
const printSubtitleInput = document.getElementById("printSubtitle");

const nameModeSelect = document.getElementById("nameMode");
const useNameDropdownCheckbox = document.getElementById("useNameDropdown");
const nameDropdownSettings = document.getElementById("nameDropdownSettings");
const nameOptionsInput = document.getElementById("nameOptions");
const removeUsedNamesCheckbox = document.getElementById("removeUsedNames");

const signatureModeSelect = document.getElementById("signatureMode");

const settingsMessage = document.getElementById("settingsMessage");
const saveSettingsButton = document.getElementById("saveSettingsButton");
const closeSettingsButton = document.getElementById("closeSettingsButton");
const cancelSettingsButton = document.getElementById("cancelSettingsButton");

  let sessionToken = null;

  // ===================================================
  // UTILITAS
  // ===================================================

  function showLogin() {
    loginPage.classList.remove("hidden");
    dashboardPage.classList.add("hidden");
    passwordInput.value = "";
    loginError.textContent = "";
  }

  function showDashboard() {
    loginPage.classList.add("hidden");
    dashboardPage.classList.remove("hidden");
  }

  function saveSession(token, expiresIn) {
    const session = {
      token: token,
      expiresAt: Date.now() + expiresIn * 1000
    };

    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify(session)
    );

    sessionToken = token;
  }

  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
    sessionToken = null;
  }

  function getSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);

      if (!raw) return null;

      const session = JSON.parse(raw);

      if (
        !session.token ||
        !session.expiresAt ||
        Date.now() >= session.expiresAt
      ) {
        clearSession();
        return null;
      }

      return session;

    } catch (error) {
      clearSession();
      return null;
    }
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[character]
    );
  }

  
function safeImageURL(value) {
  const url = String(value || "").trim();

  // Mendukung gambar PNG dari Google Drive
  // yang dikirim backend dalam format Base64.
  if (
    /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(url)
  ) {
    return url;
  }

  // Tetap mendukung URL gambar HTTPS/HTTP.
  if (/^https?:\/\//i.test(url)) {
    return escapeHTML(url);
  }

  return "";
}


  // ===================================================
  // LOGIN
  // ===================================================

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const password = passwordInput.value;

    if (!password) {
      loginError.textContent = "Password wajib diisi.";
      return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Memeriksa...";
    loginError.textContent = "";

    try {
      const result = await MaharatiAPI.loginAdmin(password);

      if (!result.token || !result.expiresIn) {
        throw new Error("Respons login tidak valid.");
      }

      saveSession(result.token, result.expiresIn);

      passwordInput.value = "";

      showDashboard();

      await loadDashboard();

    } catch (error) {
      loginError.textContent =
        error.message || "Login gagal. Silakan coba kembali.";

    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Masuk ke Dashboard";
    }
  });

  // ===================================================
  // MEMUAT DASHBOARD
  // ===================================================

  async function loadDashboard() {
    if (!sessionToken) {
      clearSession();
      showLogin();
      return;
    }

    formList.innerHTML =
      '<div class="loading">Memuat data dashboard...</div>';

    try {
      const data = await MaharatiAPI.getAdminData(
        sessionToken
      );

      document.getElementById("totalForms").textContent =
        data.totalForms ?? 0;

      document.getElementById("totalQuestions").textContent =
        data.totalQuestions ?? 0;

      document.getElementById("totalResponses").textContent =
        data.totalResponses ?? 0;

      renderForms(data.forms || []);

    } catch (error) {
      clearSession();
      showLogin();

      loginError.textContent =
        "Sesi berakhir atau gagal mengambil data. Silakan login kembali.";
    }
  }


  // ===================================================
  // MENAMPILKAN DAFTAR FORMULIR
  // ===================================================

  function renderForms(forms) {
    if (!forms.length) {
      formList.innerHTML = `
        <div class="empty-state">
          Belum ada formulir yang dibuat.
        </div>
      `;
      return;
    }

    const rows = forms.map((form, index) => {
      const statusClass = form.active
        ? "status-active"
        : "status-inactive";

      const statusText = form.active
        ? "Aktif"
        : "Tidak Aktif";

      return `
        <tr>
          <td>${index + 1}</td>
          <td>
            <strong>${escapeHTML(form.title)}</strong>
            <br>
            <small>${escapeHTML(form.formId)}</small>
          </td>
          <td>${form.questionCount ?? 0}</td>
          <td>${form.responseCount ?? 0}</td>
          <td>
            <span class="status-badge ${statusClass}">
              ${statusText}
            </span>
          </td>
          <td>${escapeHTML(form.createdAt || "-")}</td>
          <td>
            <div class="form-action-buttons">

              <button
                type="button"
                class="settings-button"
                data-form-id="${escapeHTML(form.formId)}"
                data-form-title="${escapeHTML(form.title)}"
              >
                Pengaturan
              </button>

              <button
                type="button"
                class="print-all-button"
                data-form-id="${escapeHTML(form.formId)}"
                data-form-title="${escapeHTML(form.title)}"
              >
                Cetak Semua Pengisi
              </button>

            </div>
          </td>
        </tr>
      `;
    }).join("");

    formList.innerHTML = `
      <div class="form-table-wrapper">
        <table class="form-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Nama Formulir</th>
              <th>Pertanyaan</th>
              <th>Respons</th>
              <th>Status</th>
              <th>Dibuat</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  }

  
  // ===================================================
  // PENGATURAN FORMULIR
  // ===================================================

  // Menampilkan pesan pada modal
  function showSettingsMessage(message, isError = false) {
    settingsMessage.textContent = message;
    settingsMessage.classList.remove("hidden");

    settingsMessage.style.color = isError
      ? "#dc2626"
      : "#15803d";
  }

  // Menghapus pesan modal
  function hideSettingsMessage() {
    settingsMessage.textContent = "";
    settingsMessage.classList.add("hidden");
  }

  // Mengatur tampilan dropdown nama
  function updateNameDropdownVisibility() {
    const enabled =
      useNameDropdownCheckbox.checked &&
      nameModeSelect.value !== "hidden";

    nameDropdownSettings.classList.toggle(
      "hidden",
      !enabled
    );
  }

  // Menutup modal
  function closeSettingsModal() {
    formSettingsModal.classList.add("hidden");
    hideSettingsMessage();
  }

  // Membuka modal dan mengambil pengaturan dari backend
  async function openSettingsModal(formId, formTitle, button) {
    if (!sessionToken) {
      alert("Sesi admin tidak ditemukan. Silakan login kembali.");
      return;
    }

    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "Memuat...";

    hideSettingsMessage();

    try {
      const result = await MaharatiAPI.getFormSettings(
        formId,
        sessionToken
      );

      const settings = result.settings || {};

      // Identitas formulir
      settingsFormId.value = formId;

      settingsFormTitle.textContent =
        formTitle + " (" + formId + ")";

      // Judul dan subjudul cetak
      printTitleInput.value =
        settings.printTitle || "";

      printSubtitleInput.value =
        settings.printSubtitle || "";

      // Pengaturan nama
      nameModeSelect.value =
        settings.nameMode || "required";

      useNameDropdownCheckbox.checked =
        settings.useNameDropdown === true;

      nameOptionsInput.value =
        settings.nameOptions || "";

      removeUsedNamesCheckbox.checked =
        settings.removeUsedNames !== false;

      // Pengaturan tanda tangan
      signatureModeSelect.value =
        settings.signatureMode || "required";

      updateNameDropdownVisibility();

      // Tampilkan modal
      formSettingsModal.classList.remove("hidden");

    } catch (error) {
      alert(
        "Gagal mengambil pengaturan: " +
        (error.message || "Terjadi kesalahan.")
      );

    } finally {
      button.disabled = false;
      button.textContent = originalText;
    }
  }

  // ===================================================
  // MENYIMPAN PENGATURAN FORMULIR
  // ===================================================

  async function saveSettings() {
    const formId = settingsFormId.value;

    if (!formId) {
      showSettingsMessage(
        "ID formulir tidak ditemukan.",
        true
      );
      return;
    }

    const settings = {
      printTitle: printTitleInput.value.trim(),
      printSubtitle: printSubtitleInput.value.trim(),

      nameMode: nameModeSelect.value,

      useNameDropdown:
        useNameDropdownCheckbox.checked,

      nameOptions:
        nameOptionsInput.value,

      removeUsedNames:
        removeUsedNamesCheckbox.checked,

      signatureMode:
        signatureModeSelect.value
    };

    if (
      settings.useNameDropdown &&
      settings.nameMode === "hidden"
    ) {
      showSettingsMessage(
        "Dropdown nama tidak dapat digunakan jika nama disembunyikan.",
        true
      );
      return;
    }

    saveSettingsButton.disabled = true;
    saveSettingsButton.textContent = "Menyimpan...";

    hideSettingsMessage();

    try {
      await MaharatiAPI.saveFormSettings(
        formId,
        settings,
        sessionToken
      );

      showSettingsMessage(
        "Pengaturan berhasil disimpan."
      );

    } catch (error) {
      showSettingsMessage(
        "Gagal menyimpan: " +
        (error.message || "Terjadi kesalahan."),
        true
      );

    } finally {
      saveSettingsButton.disabled = false;
      saveSettingsButton.textContent =
        "Simpan Pengaturan";
    }
  }

  // ===================================================
  // EVENT MODAL PENGATURAN
  // ===================================================

  // Perubahan mode nama
  nameModeSelect.addEventListener("change", () => {
    updateNameDropdownVisibility();
  });

  // Aktif/nonaktif dropdown nama
  useNameDropdownCheckbox.addEventListener("change", () => {
    updateNameDropdownVisibility();
  });

  // Tombol simpan
  saveSettingsButton.addEventListener(
    "click",
    saveSettings
  );

  // Tombol tutup
  closeSettingsButton.addEventListener(
    "click",
    closeSettingsModal
  );

  // Tombol batal
  cancelSettingsButton.addEventListener(
    "click",
    closeSettingsModal
  );

  // ===================================================
  // CETAK SEMUA PENGISI
  // ===================================================

  async function printAllResponses(formId, formTitle, button) {
    if (!sessionToken) {
      alert("Sesi admin tidak ditemukan. Silakan login kembali.");
      return;
    }

    // Buka jendela cetak langsung dari interaksi tombol
    // agar tidak terblokir oleh browser.
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert(
        "Jendela cetak diblokir browser. Izinkan pop-up untuk situs ini, lalu coba kembali."
      );
      return;
    }

    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "Mengambil data...";

    printWindow.document.open();
    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8">
        <title>Menyiapkan Dokumen Cetak</title>
      </head>
      <body style="font-family:Arial,sans-serif;padding:30px">
        <h3>Menyiapkan dokumen cetak...</h3>
        <p>Mohon tunggu, sistem sedang mengambil seluruh respons.</p>
      </body>
      </html>
    `);
    printWindow.document.close();

    try {
      const result = await MaharatiAPI.getFormResponses(
        formId,
        sessionToken
      );

      const responses = result.responses || [];

      if (!responses.length) {
        printWindow.close();
        alert("Belum ada respons untuk formulir ini.");
        return;
      }

      const documentHTML = buildPrintDocument(
        result.formTitle || formTitle,
        result.formId || formId,
        responses
      );

      printWindow.document.open();
      printWindow.document.write(documentHTML);
      printWindow.document.close();

      // Cetak setelah seluruh gambar tanda tangan selesai dimuat
      const images = Array.from(
        printWindow.document.images
      );

      await Promise.all(
        images.map(image => {
          if (image.complete) return Promise.resolve();

          return new Promise(resolve => {
            image.onload = resolve;
            image.onerror = resolve;
          });
        })
      );

      printWindow.focus();

      setTimeout(() => {
        printWindow.print();
      }, 500);

    } catch (error) {
      printWindow.close();

      alert(
        "Gagal mengambil data respons: " +
        (error.message || "Terjadi kesalahan.")
      );

    } finally {
      button.disabled = false;
      button.textContent = originalText;
    }
  }



function buildPrintDocument(formTitle, formId, responses) {
  const logoURL =
    "https://kur-maharati.github.io/Form/logo-maharati.webp";

  const isoURL =
    "https://kur-maharati.github.io/Form/logo-iso.webp";

  const pages = responses.map((response, index) => {

    // IDENTITAS RESPONDEN
    const details = [
      ["Nama Responden", response.name || "-"],
      ["Formulir", formTitle || "-"],
      ["ID Respons", response.responseId || "-"],
      ["Waktu Pengiriman", response.submittedAt || "-"]
    ];

    const detailHTML = details.map(([label, value]) => `
      <div class="receipt-row">
        <strong>${escapeHTML(label)}:</strong>
        <span>${escapeHTML(value)}</span>
      </div>
    `).join("");

    // PERTANYAAN DAN JAWABAN
    const answersHTML = (response.answers || [])
      .map((item, answerIndex) => `
        <div class="receipt-answer-item">
          <p class="receipt-question">
            ${answerIndex + 1}. ${escapeHTML(item.question)}
          </p>

          <p class="receipt-answer">${escapeHTML(
            item.answer || "-"
          )}</p>
        </div>
      `).join("");

    // TANDA TANGAN
    const signatureURL = safeImageURL(response.signatureUrl);

    const signatureHTML = signatureURL
      ? `
        <div class="receipt-signature-block">
          <p class="receipt-maker-title">Pembuat,</p>

          <img
            src="${signatureURL}"
            alt="Tanda tangan ${escapeHTML(response.name)}"
            class="receipt-signature-image"
          >

          <p class="receipt-maker-name">
            ${escapeHTML(response.name || "-")}
          </p>
        </div>
      `
      : `
        <div class="receipt-signature-block">
          <p class="receipt-maker-title">Pembuat,</p>
          <div class="signature-placeholder"></div>
          <p class="receipt-maker-name">
            ${escapeHTML(response.name || "-")}
          </p>
        </div>
      `;

    return `
      <section class="response-page">

        <!-- KOP SURAT -->
        <div class="print-letterhead">

          <div class="letterhead-logo-left">
            <img src="${logoURL}" alt="Logo SMK Maharati">
          </div>

          <div class="letterhead-identity">
            <h2>SMK MAHARATI</h2>

            <p>
              Desa Buhut Jaya RT 05, Kec. Kapuas Tengah,
              Kab. Kapuas, Provinsi Kalimantan Tengah
            </p>

            <p>
              Email: smkmaharati@binaharatipama.com
              &nbsp;&nbsp; Instagram: @smk_maharati
              Youtube: SMK Maharati
            </p>
          </div>

          <div class="letterhead-logo-right">
            <img src="${isoURL}" alt="Logo ISO">
          </div>

        </div>

        <!-- GARIS GANDA -->
        <div class="print-letterhead-line"></div>

        <!-- JUDUL -->
        <div class="print-document-title">
          <h2>BUKTI PENGISIAN FORMULIR</h2>
          <h3>FORMULIR DIGITAL SMK MAHARATI</h3>
        </div>

        <!-- IDENTITAS RESPONDEN -->
        <div class="receipt-content">

          <div class="receipt-details">
            ${detailHTML}
          </div>

          <!-- DAFTAR PERTANYAAN -->
          <h3 class="receipt-answer-heading">
            DAFTAR PERTANYAAN DAN JAWABAN
          </h3>

          ${answersHTML || "<p>Tidak ada jawaban.</p>"}

          <!-- TANDA TANGAN -->
          ${signatureHTML}

        </div>

      </section>
    `;
  }).join("");

  return `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <title>Bukti Pengisian - ${escapeHTML(formTitle)}</title>

      <style>
        @page {
          size: A4 portrait;
          margin: 5mm 15mm 15mm 15mm;
        }

        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          padding: 0;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 10.5pt;
          color: #000;
          background: #fff;
        }

        .response-page {
          width: 100%;
          min-height: 267mm;
          display: flex;
          flex-direction: column;
          page-break-after: always;
          break-after: page;
        }

        .response-page:last-child {
          page-break-after: auto;
          break-after: auto;
        }

        /* KOP SURAT */

        .print-letterhead {
          display: grid;
          grid-template-columns: 85px 1fr 105px;
          align-items: center;
          gap: 10px;
          width: 100%;
          min-height: 65px;
        }

        .letterhead-logo-left,
        .letterhead-logo-right {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .letterhead-logo-left img {
          width: 65px;
          height: 65px;
          object-fit: contain;
        }

        .letterhead-logo-right img {
          width: 90px;
          max-height: 65px;
          object-fit: contain;
        }

        .letterhead-identity {
          text-align: center;
        }

        .letterhead-identity h2 {
          font-size: 11pt;
          font-weight: bold;
          color: #16834A;
          margin: 0 0 3px;
        }

        .letterhead-identity p {
          font-size: 5.5pt;
          line-height: 1.3;
          margin: 1px 0;
        }

        /* GARIS GANDA KOP */

        .print-letterhead-line {
          width: 100%;
          height: 5px;
          border-top: 3px solid #000;
          border-bottom: 1px solid #000;
          margin-top: 5px;
          margin-bottom: 12px;
        }

        /* JUDUL DOKUMEN */

        .print-document-title {
          text-align: center;
          margin-bottom: 12px;
        }

        .print-document-title h2 {
          font-size: 11pt;
          color: #16834A;
          font-weight: bold;
          margin: 0 0 4px;
        }

        .print-document-title h3 {
          font-size: 8.5pt;
          color: #17365D;
          font-weight: bold;
          margin: 0;
        }

        /* IDENTITAS */

        .receipt-content {
          width: 100%;
          color: #000;
          font-size: 8pt;
          line-height: 1.4;
        }

        .receipt-details {
          width: 100%;
        }

        .receipt-row {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 4px;
          min-height: 21px;
          padding: 5px 0;
          border-bottom: 1px solid #B8B8B8;
          text-align: center;
        }

        .receipt-row strong {
          font-weight: bold;
        }

        /* JUDUL PERTANYAAN */

        .receipt-answer-heading {
          margin-top: 12px;
          margin-bottom: 0;
          padding: 8px 0;
          font-size: 9pt;
          font-weight: bold;
          color: #17365D;
          border-top: 3px solid #17365D;
          border-bottom: 1px solid #777;
        }

        /* PERTANYAAN DAN JAWABAN */

        .receipt-answer-item {
          padding: 12px 0;
          border-bottom: 1px solid #B8B8B8;
          break-inside: avoid;
          page-break-inside: avoid;
        }

        .receipt-question {
          font-size: 8pt;
          font-weight: bold;
          color: #243247;
          margin: 0 0 10px;
        }

        .receipt-answer {
          font-size: 8pt;
          color: #243247;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          padding-left: 10px;
          margin: 0;
        }

        /* TANDA TANGAN */

        .receipt-signature-block {
          width: 100px;
          margin: 10px 0 0 auto;
          text-align: left;
          break-inside: avoid;
          page-break-inside: avoid;
          border-top: 2px solid #000;
          padding-top: 5px;
        }

        .receipt-maker-title {
          font-size: 8pt;
          margin: 0 0 2px;
        }

        .receipt-signature-image {
          display: block;
          width: 100px;
          height: 65px;
          object-fit: contain;
          object-position: left center;
        }

        .signature-placeholder {
          height: 65px;
        }

        .receipt-maker-name {
          font-size: 8pt;
          font-weight: bold;
          text-decoration: underline;
          margin: 2px 0 0;
        }

        @media screen {
          body {
            background: #e8e8e8;
          }

          .response-page {
            width: 210mm;
            min-height: 297mm;
            margin: 15px auto;
            padding: 5mm 15mm 15mm;
            background: #fff;
            box-shadow: 0 1px 5px rgba(0,0,0,.15);
          }
        }

        @media print {
          .response-page {
            min-height: 267mm;
            margin: 0;
            padding: 0;
            box-shadow: none;
          }
        }
      </style>
    </head>

    <body>
      ${pages}
    </body>
    </html>
  `;
}



 
  // ===================================================
  // EVENT TOMBOL AKSI FORMULIR
  // ===================================================

  formList.addEventListener("click", event => {

    // TOMBOL PENGATURAN
    const settingsButton = event.target.closest(
      ".settings-button"
    );

    if (settingsButton) {
      const formId = settingsButton.dataset.formId;
      const formTitle = settingsButton.dataset.formTitle;

      if (!formId) {
        alert("ID formulir tidak ditemukan.");
        return;
      }

      openSettingsModal(
        formId,
        formTitle,
        settingsButton
      );

      return;
    }

    // TOMBOL CETAK SEMUA PENGISI
    const printButton = event.target.closest(
      ".print-all-button"
    );

    if (printButton) {
      const formId = printButton.dataset.formId;
      const formTitle = printButton.dataset.formTitle;

      if (!formId) {
        alert("ID formulir tidak ditemukan.");
        return;
      }

      printAllResponses(
        formId,
        formTitle,
        printButton
      );
    }

  });

  // ===================================================
  // MUAT ULANG
  // ===================================================

  refreshButton.addEventListener("click", async () => {
    refreshButton.disabled = true;
    refreshButton.textContent = "Memuat...";

    await loadDashboard();

    refreshButton.disabled = false;
    refreshButton.textContent = "Muat Ulang";
  });

  // ===================================================
  // LOGOUT
  // ===================================================

  logoutButton.addEventListener("click", () => {
    clearSession();
    showLogin();
  });

  // ===================================================
  // TOMBOL BUAT FORMULIR
  // ===================================================

  document.getElementById("addFormButton")
    .addEventListener("click", () => {
      alert(
        "Fitur pembuatan formulir akan diaktifkan pada tahap berikutnya."
      );
    });

  // ===================================================
  // PEMERIKSAAN SESI SAAT HALAMAN DIBUKA
  // ===================================================

  async function initialize() {
    const session = getSession();

    if (!session) {
      showLogin();
      return;
    }

    sessionToken = session.token;
    showDashboard();

    await loadDashboard();
  }

  initialize();

})();
