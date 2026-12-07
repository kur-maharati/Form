
/**
 * =====================================================
 * FORMULIR DIGITAL SMK MAHARATI
 * APP.JS
 * HALAMAN RESPONDEN
 * =====================================================
 */

(() => {
  "use strict";

  // ===================================================
  // 1. ELEMEN HALAMAN
  // ===================================================

  const loadingForm = document.getElementById("loadingForm");
  const formError = document.getElementById("formError");
  const respondentForm = document.getElementById("respondentForm");

  const formTitle = document.getElementById("formTitle");
  const formDescription = document.getElementById("formDescription");
  const questionContainer = document.getElementById("questionContainer");

  const submitButton = document.getElementById("submitButton");
  const submitMessage = document.getElementById("submitMessage");

  // ===================================================
  // 2. MENGAMBIL ID FORMULIR DARI URL
  // ===================================================

  const urlParams = new URLSearchParams(window.location.search);
  const formId = urlParams.get("form");

  // ===================================================
  // 3. MENAMPILKAN PESAN
  // ===================================================

  function showError(message) {
    loadingForm.classList.add("hidden");
    respondentForm.classList.add("hidden");

    formError.textContent = message;
    formError.classList.remove("hidden");
    formError.classList.add("error");
  }

  // ===================================================
  // 4. MENGAMBIL DATA FORMULIR DENGAN JSONP
  // ===================================================

  function getPublicForm(id) {
    return new Promise((resolve, reject) => {

      const callbackName =
        "maharatiFormCallback_" +
        Date.now() +
        "_" +
        Math.random().toString(36).slice(2);

      const script = document.createElement("script");

      const url = new URL(APP_CONFIG.API_URL);

      url.searchParams.set("action", "publicForm");
      url.searchParams.set("form", id);
      url.searchParams.set("callback", callbackName);

      let finished = false;

      const timeout = setTimeout(() => {
        finish(new Error("Koneksi formulir mengalami timeout."));
      }, 20000);

      function cleanup() {
        clearTimeout(timeout);
        script.remove();
        delete window[callbackName];
      }

      function finish(error, result) {
        if (finished) return;

        finished = true;
        cleanup();

        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }

      window[callbackName] = function(data) {
        finish(null, data);
      };

      script.src = url.toString();

      script.onerror = function() {
        finish(
          new Error("Gagal mengambil data formulir dari server.")
        );
      };

      document.head.appendChild(script);
    });
  }

  // ===================================================
  // 5. MEMBUAT ELEMEN HTML
  // ===================================================

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined && text !== null) {
      element.textContent = text;
    }

    return element;
  }

  // ===================================================
  // 6. MENAMPILKAN PERTANYAAN URAIAN
  // ===================================================

  function renderEssay(question, index) {

    const wrapper = createElement("div", "form-group");

    const inputId = "question_" + index;

    const label = createElement(
      "label",
      "",
      question.question
    );

    label.htmlFor = inputId;

    if (question.required) {
      const required = createElement(
        "span",
        "required-mark",
        " *"
      );

      label.appendChild(required);
    }

    const textarea = document.createElement("textarea");

    textarea.id = inputId;
    textarea.name = question.questionId;
    textarea.dataset.questionId = question.questionId;
    textarea.dataset.type = question.type;
    textarea.placeholder = "Tuliskan jawaban Anda...";
    textarea.rows = 5;
    textarea.required = Boolean(question.required);

    wrapper.appendChild(label);
    wrapper.appendChild(textarea);

    if (question.minWords > 0) {
      const note = createElement(
        "p",
        "muted",
        "Minimal " + question.minWords + " kata."
      );

      note.style.marginTop = "7px";
      wrapper.appendChild(note);
    }

    return wrapper;
  }

  // ===================================================
  // 7. MENAMPILKAN PILIHAN GANDA
  // ===================================================

  function renderMultipleChoice(question, index) {

    const wrapper = createElement("div", "form-group");

    const label = createElement(
      "label",
      "",
      question.question
    );

    if (question.required) {
      label.appendChild(
        createElement("span", "required-mark", " *")
      );
    }

    const choiceList = createElement("div", "choice-list");

    (question.options || []).forEach((option, optionIndex) => {

      const choice = createElement("label", "choice-item");

      const input = document.createElement("input");

      input.type = "radio";
      input.name = question.questionId;
      input.value = option;
      input.dataset.questionId = question.questionId;
      input.dataset.type = question.type;
      input.required = Boolean(question.required);

      const text = createElement("span", "", option);

      choice.appendChild(input);
      choice.appendChild(text);

      choiceList.appendChild(choice);
    });

    wrapper.appendChild(label);
    wrapper.appendChild(choiceList);

    return wrapper;
  }

  // ===================================================
  // 8. MENAMPILKAN KOTAK CENTANG
  // ===================================================

  function renderCheckbox(question, index) {

    const wrapper = createElement("div", "form-group");

    const label = createElement(
      "label",
      "",
      question.question
    );

    if (question.required) {
      label.appendChild(
        createElement("span", "required-mark", " *")
      );
    }

    const choiceList = createElement("div", "choice-list");

    (question.options || []).forEach(option => {

      const choice = createElement("label", "choice-item");

      const input = document.createElement("input");

      input.type = "checkbox";
      input.name = question.questionId;
      input.value = option;
      input.dataset.questionId = question.questionId;
      input.dataset.type = question.type;

      const text = createElement("span", "", option);

      choice.appendChild(input);
      choice.appendChild(text);

      choiceList.appendChild(choice);
    });

    wrapper.appendChild(label);
    wrapper.appendChild(choiceList);

    return wrapper;
  }

  // ===================================================
  // 9. MENAMPILKAN DROPDOWN
  // ===================================================

  function renderDropdown(question, index) {

    const wrapper = createElement("div", "form-group");

    const label = createElement(
      "label",
      "",
      question.question
    );

    const select = document.createElement("select");

    select.name = question.questionId;
    select.dataset.questionId = question.questionId;
    select.dataset.type = question.type;
    select.required = Boolean(question.required);

    const placeholder = document.createElement("option");

    placeholder.value = "";
    placeholder.textContent = "Pilih jawaban...";
    placeholder.disabled = true;
    placeholder.selected = true;

    select.appendChild(placeholder);

    (question.options || []).forEach(option => {

      const item = document.createElement("option");

      item.value = option;
      item.textContent = option;

      select.appendChild(item);
    });

    if (question.required) {
      label.appendChild(
        createElement("span", "required-mark", " *")
      );
    }

    wrapper.appendChild(label);
    wrapper.appendChild(select);

    return wrapper;
  }

  // ===================================================
  // 10. MEMILIH JENIS PERTANYAAN
  // ===================================================

  function renderQuestion(question, index) {

    switch (question.type) {

      case "Uraian":
        return renderEssay(question, index);

      case "Pilihan ganda":
        return renderMultipleChoice(question, index);

      case "Kotak centang":
        return renderCheckbox(question, index);

      case "Dropdown":
        return renderDropdown(question, index);

      default:
        console.warn(
          "Jenis pertanyaan belum dikenali:",
          question.type
        );

        return createElement(
          "div",
          "form-group",
          "Jenis pertanyaan tidak didukung: " + question.type
        );
    }
  }

  // ===================================================
  // 11. MENAMPILKAN SELURUH FORMULIR
  // ===================================================

  function renderForm(data) {

    if (!data || !data.success || !data.form) {
      throw new Error(
        data?.message || "Data formulir tidak ditemukan."
      );
    }

    const form = data.form;
    const questions = data.questions || [];

    formTitle.textContent = form.title || "Formulir Digital";

    formDescription.textContent =
      form.description || "";

    document.title =
      (form.title || "Formulir Digital") + " - SMK Maharati";

    questionContainer.innerHTML = "";

    if (!questions.length) {
      questionContainer.appendChild(
        createElement(
          "div",
          "empty-state",
          "Belum ada pertanyaan pada formulir ini."
        )
      );
    } else {

      questions.forEach((question, index) => {

        const questionElement = renderQuestion(
          question,
          index + 1
        );

        questionContainer.appendChild(questionElement);

      });

    }

    loadingForm.classList.add("hidden");
    formError.classList.add("hidden");

    respondentForm.classList.remove("hidden");

    // Pengiriman jawaban akan diaktifkan pada tahap berikutnya.
    submitButton.disabled = true;
    submitButton.textContent = "Pengiriman Disiapkan";

    submitMessage.textContent =
      "Fitur pengiriman jawaban akan diaktifkan pada tahap berikutnya.";

    submitMessage.classList.remove("hidden");
  }

  // ===================================================
  // 12. INISIALISASI HALAMAN
  // ===================================================

  async function initialize() {

    if (!formId) {
      showError(
        "ID formulir tidak ditemukan. Periksa tautan yang Anda buka."
      );
      return;
    }

    try {

      const data = await getPublicForm(formId);

      renderForm(data);

    } catch (error) {

      console.error("Kesalahan memuat formulir:", error);

      showError(
        error.message ||
        "Terjadi kesalahan saat memuat formulir."
      );

    }
  }

  // ===================================================
  // 13. MENCEGAH PENGIRIMAN SEBELUM FITUR DIAKTIFKAN
  // ===================================================

  respondentForm.addEventListener("submit", event => {
    event.preventDefault();
  });

  // ===================================================
  // JALANKAN APLIKASI
  // ===================================================

  initialize();

})();

