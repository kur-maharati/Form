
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
            <button
              type="button"
              class="print-all-button"
              data-form-id="${escapeHTML(form.formId)}"
              data-form-title="${escapeHTML(form.title)}"
            >
              Cetak Semua Pengisi
            </button>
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

  // ===================================================
  // MEMBANGUN DOKUMEN CETAK
  // ===================================================

  function buildPrintDocument(formTitle, formId, responses) {
    const pages = responses.map((response, index) => {
      const answers = (response.answers || []).map(
        (item, answerIndex) => `
          <div class="answer-item">
            <div class="question">
              ${answerIndex + 1}. ${escapeHTML(item.question)}
            </div>
            <div class="answer">
              ${escapeHTML(item.answer || "-").replace(/\n/g, "<br>")}
            </div>
          </div>
        `
      ).join("");

      const signatureURL = safeImageURL(
        response.signatureUrl
      );

      const signatureHTML = signatureURL
        ? `
          <div class="signature-section">
            <div class="signature-label">Tanda Tangan Pengisi:</div>
            <img
              class="signature-image"
              src="${signatureURL}"
              alt="Tanda tangan ${escapeHTML(response.name)}"
            >
          </div>
        `
        : `
          <div class="signature-section">
            <div class="signature-label">Tanda Tangan Pengisi:</div>
            <div class="no-signature">Tidak tersedia</div>
          </div>
        `;

      return `
        <section class="response-page">
          <header class="document-header">
            <div class="school-name">
              SMK MAHARATI
            </div>
            <div class="school-subtitle">
              DOKUMEN RESPONS FORMULIR DIGITAL
            </div>
            <div class="header-line"></div>
          </header>

          <div class="document-title">
            ${escapeHTML(formTitle)}
          </div>

          <div class="document-meta">
            <div><strong>ID Formulir:</strong> ${escapeHTML(formId)}</div>
            <div><strong>Pengisi ke:</strong> ${index + 1} dari ${responses.length}</div>
          </div>

          <div class="respondent-info">
            <div class="info-row">
              <span>Nama Pengisi</span>
              <strong>${escapeHTML(response.name || "-")}</strong>
            </div>
            <div class="info-row">
              <span>Waktu Pengisian</span>
              <strong>${escapeHTML(response.submittedAt || "-")}</strong>
            </div>
          </div>

          <div class="answers-title">JAWABAN PENGISI</div>

          <div class="answers-list">
            ${answers || '<p>Tidak ada jawaban.</p>'}
          </div>

          ${signatureHTML}

          <footer class="document-footer">
            Dokumen ini dicetak dari Formulir Digital SMK Maharati.
          </footer>
        </section>
      `;
    }).join("");

    return `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Cetak Respons - ${escapeHTML(formTitle)}</title>

        <style>
          @page {
            size: A4 portrait;
            margin: 15mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            font-size: 11pt;
            color: #111;
          }

          .response-page {
            position: relative;
            min-height: 267mm;
            page-break-after: always;
            break-after: page;
            display: flex;
            flex-direction: column;
          }

          .response-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          .document-header {
            text-align: center;
            margin-bottom: 18px;
          }

          .school-name {
            font-size: 19pt;
            font-weight: bold;
            letter-spacing: 1px;
          }

          .school-subtitle {
            font-size: 9pt;
            margin-top: 4px;
            letter-spacing: 1px;
          }

          .header-line {
            border-top: 3px solid #111;
            border-bottom: 1px solid #111;
            height: 5px;
            margin-top: 10px;
          }

          .document-title {
            text-align: center;
            font-size: 14pt;
            font-weight: bold;
            margin: 12px 0 18px;
            text-transform: uppercase;
          }

          .document-meta {
            font-size: 9pt;
            color: #444;
            margin-bottom: 16px;
          }

          .document-meta div {
            margin-bottom: 4px;
          }

          .respondent-info {
            border: 1px solid #999;
            padding: 10px 12px;
            margin-bottom: 18px;
          }

          .info-row {
            display: grid;
            grid-template-columns: 145px 1fr;
            gap: 8px;
            margin: 5px 0;
          }

          .answers-title {
            font-weight: bold;
            font-size: 11pt;
            border-bottom: 1px solid #555;
            padding-bottom: 7px;
            margin-bottom: 12px;
          }

          .answer-item {
            margin-bottom: 14px;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .question {
            font-weight: bold;
            margin-bottom: 5px;
            line-height: 1.4;
          }

          .answer {
            padding-left: 15px;
            line-height: 1.5;
            overflow-wrap: anywhere;
          }

          .signature-section {
            margin-top: 25px;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .signature-label {
            font-weight: bold;
            margin-bottom: 8px;
          }

          .signature-image {
            display: block;
            max-width: 180px;
            max-height: 90px;
            object-fit: contain;
          }

          .no-signature {
            font-style: italic;
            color: #666;
          }

          .document-footer {
            margin-top: auto;
            padding-top: 15px;
            text-align: center;
            font-size: 8pt;
            color: #666;
          }

          @media screen {
            body {
              background: #e8e8e8;
            }

            .response-page {
              width: 210mm;
              min-height: 297mm;
              margin: 15px auto;
              padding: 15mm;
              background: white;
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
  // EVENT TOMBOL CETAK
  // ===================================================

  formList.addEventListener("click", event => {
    const button = event.target.closest(
      ".print-all-button"
    );

    if (!button) return;

    const formId = button.dataset.formId;
    const formTitle = button.dataset.formTitle;

    if (!formId) {
      alert("ID formulir tidak ditemukan.");
      return;
    }

    printAllResponses(formId, formTitle, button);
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
