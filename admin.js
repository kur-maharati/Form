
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

