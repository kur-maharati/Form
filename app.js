
/**
 * APLIKASI RESPONDEN
 * FORMULIR DIGITAL SMK MAHARATI
 */

document.addEventListener("DOMContentLoaded", () => {
  const loadingForm = document.getElementById("loadingForm");
  const formError = document.getElementById("formError");
  const respondentForm = document.getElementById("respondentForm");
  const questionContainer = document.getElementById("questionContainer");

  const respondentName = document.getElementById("respondentName");
    const respondentNameDropdown = document.getElementById("respondentNameDropdown");
    const respondentNameGroup = document.getElementById("respondentNameGroup");
    const respondentIdentity = document.getElementById("respondentIdentity");
    const nameRequiredMark = document.getElementById("nameRequiredMark");
  const signatureCanvas = document.getElementById("signatureCanvas");
  const clearSignature = document.getElementById("clearSignature");
  const signatureError = document.getElementById("signatureError");

  const submitButton = document.getElementById("submitButton");
  const submitMessage = document.getElementById("submitMessage");

  const successPage = document.getElementById("successPage");
  const successMessage = document.getElementById("successMessage");
  const receiptInfo = document.getElementById("receiptInfo");
  const printReceipt = document.getElementById("printReceipt");

  let currentForm = null;
  let currentQuestions = [];
          let currentSettings = {
  nameMode: "required",
  useNameDropdown: false,
  signatureMode: "required"
};

let availableNames = [];
  let signatureData = "";
  let isDrawing = false;
  let hasSignature = false;

  const params = new URLSearchParams(window.location.search);
  const formId = params.get("form");

  // ==========================================
  // 1. FUNGSI UMUM
  // ==========================================

  function showError(message) {
    loadingForm.hidden = true;
    formError.hidden = false;
    formError.textContent = message;
  }

  function normalizeType(type) {
    return String(type || "")
      .toLowerCase()
      .trim();
  }

  function countWords(value) {
    const text = String(value || "").trim();

    if (!text) return 0;

    return text.split(/\s+/).length;
  }

  function getMinimumWords(question) {
    const value = Number(question.minWords);

    if (Number.isFinite(value) && value > 0) {
      return value;
    }

    return 500;
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined) {
      element.textContent = text;
    }

    return element;
  }

  // ==========================================
  // 2. MEMUAT DATA FORMULIR
  // ==========================================

  function loadPublicForm() {
    if (!formId) {
      showError("ID formulir tidak ditemukan. Periksa kembali tautan formulir.");
      return;
    }

    const callbackName =
      "maharatiFormCallback_" +
      Date.now() +
      "_" +
      Math.random().toString(36).slice(2);

    const script = document.createElement("script");

    const url = new URL(APP_CONFIG.API_URL);

    url.searchParams.set("action", "publicForm");
    url.searchParams.set("form", formId);
    url.searchParams.set("callback", callbackName);

    window[callbackName] = function (data) {
      delete window[callbackName];
      script.remove();

      if (!data || !data.success) {
        showError(
          data?.message || "Formulir tidak dapat dimuat."
        );
        return;
      }

     currentForm = data.form;

currentQuestions = Array.isArray(data.questions)
  ? data.questions
  : [];

// Membaca pengaturan formulir
currentSettings = data.settings || {
  nameMode: "required",
  useNameDropdown: false,
  signatureMode: "required"
};

// Membaca daftar nama yang tersedia
availableNames = Array.isArray(data.availableNames)
  ? data.availableNames
  : [];

renderForm();
    };

    script.onerror = function () {
      delete window[callbackName];
      script.remove();

      showError(
        "Gagal menghubungi server. Periksa koneksi internet Anda."
      );
    };

    script.src = url.toString();

    document.body.appendChild(script);
  }

  
function configureNameField() {
  const mode = currentSettings.nameMode || "required";
  const useDropdown = currentSettings.useNameDropdown === true;

  // Nama disembunyikan
  if (mode === "hidden") {
    respondentIdentity.classList.add("hidden");
    respondentName.required = false;
    respondentNameDropdown.required = false;
    return;
  }

  respondentIdentity.classList.remove("hidden");

  // Nama wajib atau opsional
  const isRequired = mode === "required";

  nameRequiredMark.classList.toggle("hidden", !isRequired);

  // Menggunakan dropdown
  if (useDropdown) {
    respondentName.classList.add("hidden");
    respondentName.disabled = true;
    respondentName.required = false;

    respondentNameDropdown.classList.remove("hidden");
    respondentNameDropdown.disabled = false;
    respondentNameDropdown.required = isRequired;

    respondentNameDropdown.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Pilih nama Anda...";
    placeholder.disabled = true;
    placeholder.selected = true;

    respondentNameDropdown.appendChild(placeholder);

    availableNames.forEach(name => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      respondentNameDropdown.appendChild(option);
    });

    if (availableNames.length === 0) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Tidak ada nama yang tersedia";
      option.disabled = true;
      respondentNameDropdown.appendChild(option);
    }

  } else {
    respondentName.classList.remove("hidden");
    respondentName.disabled = false;
    respondentName.required = isRequired;

    respondentNameDropdown.classList.add("hidden");
    respondentNameDropdown.disabled = true;
    respondentNameDropdown.required = false;
  }
}
  
function configureSignatureField() {
  const mode = currentSettings.signatureMode || "required";

  const signatureSection = signatureCanvas
    ? signatureCanvas.closest(".signature-section")
    : null;

  if (!signatureSection) return;

  // Tanda tangan disembunyikan
  if (mode === "hidden") {
    signatureSection.classList.add("hidden");
    return;
  }

  // Tanda tangan wajib atau opsional
  signatureSection.classList.remove("hidden");

  // Bersihkan pesan validasi sebelumnya
  if (signatureError) {
    signatureError.textContent = "";
  }
}


  // ==========================================
  // 3. MENAMPILKAN FORMULIR
  // ==========================================

  function renderForm() {
    if (!currentForm) {
      showError("Data formulir tidak tersedia.");
      return;
    }

    document.getElementById("formTitle").textContent =
      currentForm.title || "Formulir SMK Maharati";

    document.getElementById("formDescription").textContent =
      currentForm.description || "";
    configureNameField();
    configureSignatureField();

    

    questionContainer.innerHTML = "";

    currentQuestions.forEach((question, index) => {
      const group = createElement("div", "form-group");

      const label = createElement(
        "label",
        "question-label",
        (index + 1) + ". " + (question.question || "Pertanyaan")
      );

      if (question.required) {
        const required = createElement(
          "span",
          "required-mark",
          " *"
        );

        label.appendChild(required);
      }

      group.appendChild(label);

      const type = normalizeType(question.type);

      if (type === "uraian") {
        renderEssay(group, question);
      } else if (type === "pilihan ganda") {
        renderRadio(group, question);
      } else if (type === "kotak centang") {
        renderCheckbox(group, question);
      } else if (type === "dropdown") {
        renderDropdown(group, question);
      } else {
        group.appendChild(
          createElement(
            "p",
            "form-message",
            "Jenis pertanyaan belum didukung: " + question.type
          )
        );
      }

      questionContainer.appendChild(group);
    });

    loadingForm.hidden = true;
loadingForm.classList.add("hidden");

formError.hidden = true;
formError.classList.add("hidden");

respondentForm.hidden = false;
respondentForm.classList.remove("hidden");
  }

  // ==========================================
  // 4. PERTANYAAN URAIAN
  // ==========================================

  function renderEssay(group, question) {
    const textarea = document.createElement("textarea");

    textarea.className = "form-input";
    textarea.name = "question_" + question.questionId;
    textarea.rows = 5;
    textarea.required = !!question.required;
    textarea.dataset.questionId = question.questionId;
    textarea.dataset.type = "uraian";
    textarea.dataset.required = String(!!question.required);

    const minimum = getMinimumWords(question);

    textarea.placeholder =
      "Tuliskan jawaban Anda di sini...";

    group.appendChild(textarea);

    const hint = createElement(
      "small",
      "form-hint",
      "Minimal " + minimum + " kata."
    );

    group.appendChild(hint);
  }

  // ==========================================
  // 5. PERTANYAAN PILIHAN GANDA
  // ==========================================

  function renderRadio(group, question) {
    const list = createElement("div", "choice-list");

    const options = Array.isArray(question.options)
      ? question.options
      : [];

    options.forEach((option, index) => {
      const item = createElement("label", "choice-item");

      const input = document.createElement("input");

      input.type = "radio";
      input.name = "question_" + question.questionId;
      input.value = option;
      input.dataset.questionId = question.questionId;
      input.dataset.type = "radio";
      input.required = !!question.required;

      const text = createElement("span", "", option);

      item.appendChild(input);
      item.appendChild(text);
      list.appendChild(item);
    });

    group.appendChild(list);
  }

  // ==========================================
  // 6. PERTANYAAN KOTAK CENTANG
  // ==========================================

  function renderCheckbox(group, question) {
    const list = createElement("div", "choice-list");

    const options = Array.isArray(question.options)
      ? question.options
      : [];

    options.forEach((option) => {
      const item = createElement("label", "choice-item");

      const input = document.createElement("input");

      input.type = "checkbox";
      input.name = "question_" + question.questionId;
      input.value = option;
      input.dataset.questionId = question.questionId;
      input.dataset.type = "checkbox";

      const text = createElement("span", "", option);

      item.appendChild(input);
      item.appendChild(text);
      list.appendChild(item);
    });

    group.appendChild(list);
  }

  // ==========================================
  // 7. PERTANYAAN DROPDOWN
  // ==========================================

  function renderDropdown(group, question) {
    const select = document.createElement("select");

    select.className = "form-input";
    select.name = "question_" + question.questionId;
    select.dataset.questionId = question.questionId;
    select.dataset.type = "dropdown";
    select.required = !!question.required;

    const placeholder = document.createElement("option");

    placeholder.value = "";
    placeholder.textContent = "Pilih jawaban...";
    placeholder.disabled = true;
    placeholder.selected = true;

    select.appendChild(placeholder);

    const options = Array.isArray(question.options)
      ? question.options
      : [];

    options.forEach((option) => {
      const item = document.createElement("option");

      item.value = option;
      item.textContent = option;

      select.appendChild(item);
    });

    group.appendChild(select);
  }

  // ==========================================
  // 8. TANDA TANGAN DIGITAL
  // ==========================================

  if (signatureCanvas) {
    const ctx = signatureCanvas.getContext("2d");

    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#172554";

    function getPointerPosition(event) {
      const rect = signatureCanvas.getBoundingClientRect();

      return {
        x:
          (event.clientX - rect.left) *
          (signatureCanvas.width / rect.width),

        y:
          (event.clientY - rect.top) *
          (signatureCanvas.height / rect.height)
      };
    }

    signatureCanvas.addEventListener(
      "pointerdown",
      function (event) {
        event.preventDefault();

        isDrawing = true;
        hasSignature = true;

        signatureCanvas.setPointerCapture(event.pointerId);

        const position = getPointerPosition(event);

        ctx.beginPath();
        ctx.moveTo(position.x, position.y);
      }
    );

    signatureCanvas.addEventListener(
      "pointermove",
      function (event) {
        if (!isDrawing) return;

        event.preventDefault();

        const position = getPointerPosition(event);

        ctx.lineTo(position.x, position.y);
        ctx.stroke();
      }
    );

    function stopDrawing() {
      if (!isDrawing) return;

      isDrawing = false;
      ctx.closePath();
    }

    signatureCanvas.addEventListener(
      "pointerup",
      stopDrawing
    );

    signatureCanvas.addEventListener(
      "pointercancel",
      stopDrawing
    );

    signatureCanvas.addEventListener(
      "pointerleave",
      stopDrawing
    );

    if (clearSignature) {
      clearSignature.addEventListener("click", function () {
        ctx.clearRect(
          0,
          0,
          signatureCanvas.width,
          signatureCanvas.height
        );

        hasSignature = false;
        signatureData = "";

        if (signatureError) {
          signatureError.textContent = "";
        }
      });
    }
  }

  // ==========================================
  // 9. MENGAMBIL JAWABAN RESPONDEN
  // ==========================================

  function collectAnswers() {
    const answers = {};

    for (const question of currentQuestions) {
      const questionId = String(question.questionId);
      const type = normalizeType(question.type);
      const fieldName = "question_" + questionId;

      let answer = "";

      if (type === "uraian") {
        const field = respondentForm.elements[fieldName];

        answer = field ? field.value.trim() : "";

        if (answer && countWords(answer) < getMinimumWords(question)) {
          throw new Error(
            'Pertanyaan "' +
            question.question +
            '" harus dijawab minimal ' +
            getMinimumWords(question) +
            " kata. Saat ini baru " +
            countWords(answer) +
            " kata."
          );
        }
      }

      else if (type === "pilihan ganda") {
        const selected = respondentForm.querySelector(
          'input[name="' + fieldName + '"]:checked'
        );

        answer = selected ? selected.value : "";
      }

      else if (type === "kotak centang") {
        const selected = respondentForm.querySelectorAll(
          'input[name="' + fieldName + '"]:checked'
        );

        answer = Array.from(selected).map(
          (item) => item.value
        );
      }

      else if (type === "dropdown") {
        const field = respondentForm.elements[fieldName];

        answer = field ? field.value : "";
      }

      const isEmpty =
        Array.isArray(answer)
          ? answer.length === 0
          : String(answer).trim() === "";

      if (question.required && isEmpty) {
        throw new Error(
          'Pertanyaan "' +
          question.question +
          '" wajib diisi.'
        );
      }

      answers[questionId] = answer;
    }

    return answers;
  }

  // ==========================================
  // 10. MENGIRIM FORMULIR
  // ==========================================

  respondentForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    submitMessage.textContent = "";
    signatureError.textContent = "";


const name = currentSettings.nameMode === "hidden"
  ? ""
  : currentSettings.useNameDropdown
    ? respondentNameDropdown.value.trim()
    : respondentName.value.trim();

// Validasi nama hanya jika mode wajib
if (
  currentSettings.nameMode === "required" &&
  !name
) {
  if (currentSettings.useNameDropdown) {
    respondentNameDropdown.focus();
  } else {
    respondentName.focus();
  }

  submitMessage.textContent =
    "Nama lengkap wajib diisi.";

  return;
}


  
if (
  currentSettings.signatureMode === "required" &&
  !hasSignature
) {
  signatureError.textContent =
    "Silakan bubuhkan tanda tangan terlebih dahulu.";

  signatureCanvas.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  return;
}


    let answers;

    try {
      answers = collectAnswers();
    } catch (error) {
      submitMessage.textContent = error.message;
      return;
    }

    signatureData =
  currentSettings.signatureMode !== "hidden" && hasSignature
    ? signatureCanvas.toDataURL("image/png")
    : "";

    submitButton.disabled = true;
    submitButton.textContent = "Mengirim jawaban...";
    submitMessage.textContent = "Mohon tunggu, jawaban sedang dikirim.";

    try {
      const result = await MaharatiAPI.submitResponse({
        formId: formId,
        name: name,
        answers: answers,
        signature: signatureData
      });

      showSuccess(result, name, answers);

    } catch (error) {
      submitMessage.textContent =
        error.message ||
        "Terjadi kesalahan saat mengirim jawaban.";

      submitButton.disabled = false;
      submitButton.textContent = "Kirim Jawaban";
    }
  });

  // ==========================================
  // 11. HALAMAN BERHASIL DAN BUKTI PENGISIAN
  // ==========================================




function showSuccess(result, name, answers) {
  respondentForm.hidden = true;
  respondentForm.classList.add("hidden");

  successPage.hidden = false;
  successPage.classList.remove("hidden");

  successMessage.textContent =
    result?.message || "Jawaban Anda berhasil dikirim.";

  receiptInfo.innerHTML = "";
  // Mengatur judul dan subjudul bukti pengisian
document.getElementById("receiptPrintTitle").textContent =
  currentSettings.printTitle || "BUKTI PENGISIAN FORMULIR";

document.getElementById("receiptPrintSubtitle").textContent =
  currentSettings.printSubtitle || "FORMULIR DIGITAL SMK MAHARATI";

  // IDENTITAS RESPONDEN
 
const details = [];

if (currentSettings.nameMode !== "hidden" && name) {
  details.push(["Nama Responden", name]);
}

details.push(
  ["Formulir", currentForm.title || "-"],
  ["ID Respons", result?.responseId || "-"],
  [
    "Waktu Pengiriman",
    result?.submittedAt
      ? new Date(result.submittedAt).toLocaleString("id-ID")
      : new Date().toLocaleString("id-ID")
  ]
);


  details.forEach(([label, value]) => {
    const row = createElement("p", "receipt-row");
    const strong = createElement("strong", "", label + ": ");
    const span = createElement("span", "", value);

    row.appendChild(strong);
    row.appendChild(span);
    receiptInfo.appendChild(row);
  });

  // DAFTAR PERTANYAAN DAN JAWABAN
  const heading = createElement(
    "h3",
    "receipt-answer-heading",
    "DAFTAR PERTANYAAN DAN JAWABAN"
  );

  receiptInfo.appendChild(heading);

  currentQuestions.forEach((question, index) => {
    const questionId = String(question.questionId);
    const answer = answers?.[questionId];

    const item = createElement("div", "receipt-answer-item");

    const questionText = createElement(
      "p",
      "receipt-question",
      (index + 1) + ". " + question.question
    );

    const answerText = createElement(
      "p",
      "receipt-answer",
      Array.isArray(answer)
        ? (answer.length ? answer.join(", ") : "-")
        : (answer === undefined || answer === null || answer === ""
            ? "-"
            : String(answer))
    );

    item.appendChild(questionText);
    item.appendChild(answerText);

    receiptInfo.appendChild(item);
  });

  
  // ==========================================
  // TANDA TANGAN PEMBUAT
  // ==========================================

  
if (
  currentSettings.signatureMode !== "hidden" &&
  signatureData
) {
  const signatureBlock = createElement(
    "div",
    "receipt-signature-block"
  );

  const makerTitle = createElement(
    "p",
    "receipt-maker-title",
    "Pembuat,"
  );

  const signatureImage = document.createElement("img");

  signatureImage.src = signatureData;
  signatureImage.alt = "Tanda tangan pembuat";
  signatureImage.className = "receipt-signature-image";

  const makerName = createElement(
    "p",
    "receipt-maker-name",
    name
  );

  signatureBlock.appendChild(makerTitle);
  signatureBlock.appendChild(signatureImage);

  if (name) {
    signatureBlock.appendChild(makerName);
  }

  receiptInfo.appendChild(signatureBlock);
}



  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}




  // ==========================================
  // 12. CETAK BUKTI PENGISIAN
  // ==========================================

  if (printReceipt) {
    printReceipt.addEventListener("click", function () {
      window.print();
    });
  }

  // ==========================================
  // 13. MULAI APLIKASI
  // ==========================================

  loadPublicForm();
});
