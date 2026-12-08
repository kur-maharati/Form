
/**
 * API CLIENT
 * FORMULIR DIGITAL SMK MAHARATI
 */

const MaharatiAPI = (() => {

  /**
   * Mengirim data POST melalui iframe.
   */
  function post(payload) {
    return new Promise((resolve, reject) => {
      const frameName =
        "api_frame_" + Date.now() + "_" +
        Math.random().toString(36).slice(2);

      const iframe = document.createElement("iframe");
      iframe.name = frameName;
      iframe.style.display = "none";

      const form = document.createElement("form");
      form.method = "POST";
      form.action = APP_CONFIG.API_URL;
      form.target = frameName;
      form.style.display = "none";

      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "payload";
      input.value = JSON.stringify(payload);

      form.appendChild(input);
      document.body.appendChild(iframe);
      document.body.appendChild(form);

      let finished = false;

      const timeout = setTimeout(() => {
        finish(new Error("Koneksi API mengalami timeout."));
      }, 30000);

      function cleanup() {
        clearTimeout(timeout);
        window.removeEventListener("message", onMessage);
        form.remove();
        iframe.remove();
      }

      function finish(error, result) {
        if (finished) return;
        finished = true;
        cleanup();

        if (error) reject(error);
        else resolve(result);
      }

      
function onMessage(event) {
  console.log("[API] Pesan masuk:", event.origin, event.data);

  const trustedOrigin =
    event.origin === "https://script.google.com" ||
    event.origin.endsWith(".googleusercontent.com");

  console.log("[API] Origin dipercaya:", trustedOrigin);

  if (!trustedOrigin) return;

  const data = event.data;

  console.log("[API] Format success:", data?.success);

  if (!data || typeof data.success !== "boolean") {
    console.warn("[API] Format respons tidak valid.");
    return;
  }

  if (!data.success) {
    finish(new Error(data.message || "Permintaan gagal."));
    return;
  }

  console.log("[API] Respons diteruskan ke admin.js:", data.data);

  finish(null, data.data);
}


      window.addEventListener("message", onMessage);

      document.body.appendChild(form);
      form.submit();
    });
  }

  /**
   * Menguji koneksi backend.
   */
  async function ping() {
    const url = APP_CONFIG.API_URL + "?action=ping";

    const response = await fetch(url);
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.message || "Backend tidak aktif.");
    }

    return data;
  }

  /**
   * Login admin.
   */
  async function loginAdmin(password) {
    return post({
      action: "loginAdmin",
      password: password
    });
  }

  /**
   * Mengambil data dashboard.
   */
  async function getAdminData(token) {
    return post({
      action: "getAdminData",
      token: token
    });
  }
  /**
 * Mengambil seluruh respons dari satu formulir.
 */
async function getFormResponses(formId, token) {
  return post({
    action: "getFormResponses",
    formId: formId,
    token: token
  });
}

  
  /**
   * Mengambil pengaturan satu formulir.
   */
  async function getFormSettings(formId, token) {
    return post({
      action: "getFormSettings",
      formId: formId,
      token: token
    });
  }

  /**
   * Menyimpan pengaturan satu formulir.
   */
  async function saveFormSettings(formId, settings, token) {
    return post({
      action: "saveFormSettings",
      formId: formId,
      settings: settings,
      token: token
    });
  }

   /**
   * Mengirim jawaban formulir responden.
   */
  async function submitResponse(payload) {
    return post({
      ...payload,
      action: "submitResponse"
    });
  }


return {
  ping,
  loginAdmin,
  getAdminData,
  getFormResponses,
  getFormSettings,
  saveFormSettings,
  submitResponse
};

})();
