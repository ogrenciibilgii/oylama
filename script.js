(() => {
  const config = window.ANKET_CONFIG || {};
  const SCRIPT_URL = (config.GOOGLE_SCRIPT_URL || "").trim();
  const IS_CONNECTED = /^https:\/\/script\.google\.com\//.test(SCRIPT_URL);
  const STORAGE_KEY = "ayin_ogrencisi_yerel_kayitlar_v1";
  const VOTED_FLAG_KEY = "ayin_ogrencisi_oy_verildi_v1";

  const state = {
    step: 0,
    studentName: "",
    nomineeName: "",
    reasonText: "",
    isSubmitting: false
  };

  // DOM Elemanları
  const periodLabel = document.getElementById("periodLabel");
  const siteTitle = document.getElementById("siteTitle");
  const siteSubtitle = document.getElementById("siteSubtitle");
  const stepper = document.getElementById("stepper");
  const stepIndicators = Array.from(document.querySelectorAll("[data-step-indicator]"));

  const panels = {
    0: document.getElementById("step0"),
    1: document.getElementById("step1"),
    2: document.getElementById("step2"),
    done: document.getElementById("stepDone"),
    locked: document.getElementById("stepLocked")
  };

  const studentNameInput = document.getElementById("studentName");
  const nomineeNameInput = document.getElementById("nomineeName");
  const reasonTextInput = document.getElementById("reasonText");

  const errorStep0 = document.getElementById("errorStep0");
  const errorStep1 = document.getElementById("errorStep1");
  const errorStep2 = document.getElementById("errorStep2");

  const greetingName = document.getElementById("greetingName");
  const selectedNomineeLabel = document.getElementById("selectedNomineeLabel");
  const charCounter = document.getElementById("charCounter");

  const startBtn = document.getElementById("startBtn");
  const submitBtn = document.getElementById("submitBtn");
  const backFromStep2 = document.getElementById("backFromStep2");
  const restartBtn = document.getElementById("restartBtn");

  const doneTitle = document.getElementById("doneTitle");
  const doneSubtitle = document.getElementById("doneSubtitle");
  const demoNotice = document.getElementById("demoNotice");
  const summaryStudent = document.getElementById("summaryStudent");
  const summaryNominee = document.getElementById("summaryNominee");
  const summaryReason = document.getElementById("summaryReason");

  const connectionStatus = document.getElementById("connectionStatus");
  const openLocalModalBtn = document.getElementById("openLocalModalBtn");
  const localCountLabel = document.getElementById("localCountLabel");
  const localModal = document.getElementById("localModal");
  const closeLocalModalBtn = document.getElementById("closeLocalModalBtn");
  const localTableBody = document.getElementById("localTableBody");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const clearLocalBtn = document.getElementById("clearLocalBtn");

  // Yardımcı Fonksiyonlar
  function getCurrentPeriodLabel() {
    if (config.PERIOD_LABEL && config.PERIOD_LABEL.trim()) {
      return config.PERIOD_LABEL.trim();
    }
    const formatted = new Intl.DateTimeFormat("tr-TR", {
      month: "long",
      year: "numeric"
    }).format(new Date());
    return formatted.charAt(0).toLocaleUpperCase("tr-TR") + formatted.slice(1);
  }

  function cleanText(value) {
    return (value || "").replace(/\s+/g, " ").trim();
  }

  function firstWord(name) {
    return cleanText(name).split(" ")[0] || name;
  }

  function formatDateTR(date) {
    return new Intl.DateTimeFormat("tr-TR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).format(date);
  }

  function getLocalRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalRecord(record) {
    try {
      const records = getLocalRecords();
      records.push(record);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Depolama dolu veya kapalıysa sessizce geç
    }
  }

  function refreshFooter() {
    connectionStatus.textContent = IS_CONNECTED
      ? "Cevaplar Google E-Tablolar'a aktarılır."
      : "Önizleme modu · Google E-Tablolar bağlantısı bekleniyor";

    const records = getLocalRecords();
    const shouldShow = config.SHOW_LOCAL_EXPORT !== false && records.length > 0;
    openLocalModalBtn.hidden = !shouldShow;
    localCountLabel.textContent = `Bu cihazdaki kayıtlar (${records.length})`;
  }

  function clearError(input, errorEl) {
    input.classList.remove("is-invalid");
    errorEl.textContent = "";
  }

  function showError(input, errorEl, message) {
    input.classList.add("is-invalid");
    errorEl.textContent = message;
    input.focus();
  }

  function updateStepper(target) {
    if (typeof target === "number") {
      stepper.classList.remove("is-hidden");
      stepIndicators.forEach((el, idx) => {
        el.classList.toggle("is-active", idx === target);
        el.classList.toggle("is-completed", idx < target);
      });
    } else {
      stepper.classList.add("is-hidden");
    }
  }

  function goToPanel(target) {
    state.step = target;
    Object.values(panels).forEach((panel) => panel.classList.remove("is-active"));
    panels[target].classList.add("is-active");
    updateStepper(target);

    if (target === 0) {
      studentNameInput.focus();
    } else if (target === 1) {
      nomineeNameInput.focus();
    } else if (target === 2) {
      reasonTextInput.focus();
    }
  }

  function escapeCsvCell(value) {
    let text = String(value ?? "");
    // Excel formül enjeksiyonuna karşı koruma
    if (/^[=+\-@\t\r]/.test(text)) {
      text = `'${text}`;
    }
    return `"${text.replace(/"/g, '""')}"`;
  }

  function downloadExcelCsv() {
    const records = getLocalRecords();
    if (!records.length) return;

    const headers = ["Tarih / Saat", "Öğrenci Adı", "Ayın Öğrencisi Adayı", "Seçme Nedeni"];
    const rows = records.map((r) => [
      escapeCsvCell(r.timestamp),
      escapeCsvCell(r.studentName),
      escapeCsvCell(r.nomineeName),
      escapeCsvCell(r.reason)
    ].join(";"));

    // Türkçe Excel'in sütunları ve Türkçe karakterleri doğru açması için UTF-8 BOM + ";" ayıracı
    const csvContent = "\uFEFF" + [headers.map(escapeCsvCell).join(";"), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `ayin-ogrencisi-cevaplar-${dateStamp}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function renderLocalTable() {
    const records = getLocalRecords();
    localTableBody.innerHTML = "";
    records.forEach((r) => {
      const tr = document.createElement("tr");
      [r.timestamp, r.studentName, r.nomineeName, r.reason].forEach((val) => {
        const td = document.createElement("td");
        td.textContent = val || "";
        tr.appendChild(td);
      });
      localTableBody.appendChild(tr);
    });
  }

  function normalizeName(name) {
    return String(name || "")
      .trim()
      .replace(/\s+/g, " ")
      .replace(/[İIı]/g, "i")
      .replace(/[Çç]/g, "c")
      .replace(/[Ğğ]/g, "g")
      .replace(/[Öö]/g, "o")
      .replace(/[Şş]/g, "s")
      .replace(/[Üü]/g, "u")
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, "");
  }

  function hasLocalVotedByName(name) {
    const target = normalizeName(name);
    if (!target) return false;
    return getLocalRecords().some((r) => normalizeName(r.studentName) === target);
  }

  async function checkIfNameVoted(name) {
    if (!IS_CONNECTED) {
      return hasLocalVotedByName(name);
    }

    const url = `${SCRIPT_URL}?action=check&name=${encodeURIComponent(name)}&_t=${Date.now()}`;
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow"
    });
    if (!response.ok) {
      throw new Error("Sunucu kontrol hatası");
    }
    const result = await response.json();
    return Boolean(result && result.alreadyVoted);
  }

  async function sendToGoogleSheets(payload) {
    // text/plain Content-Type CORS preflight (OPTIONS) isteğini önler ve
    // yanıttaki JSON'u okumamıza (mükerrer isim uyarısı göstermemize) izin verir.
    const response = await fetch(SCRIPT_URL, {
      method: "POST",
      redirect: "follow",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error("Sunucu yanıt vermedi");
    }
    return await response.json();
  }

  function setChecking(loading) {
    state.isSubmitting = loading;
    startBtn.disabled = loading;
    studentNameInput.disabled = loading;
    startBtn.classList.toggle("is-loading", loading);
    startBtn.querySelector(".btn-label").textContent = loading
      ? "Kontrol ediliyor..."
      : "Onayla ve Ankete Başla";
  }

  function setSubmitting(loading) {
    state.isSubmitting = loading;
    submitBtn.disabled = loading;
    backFromStep2.disabled = loading;
    reasonTextInput.disabled = loading;
    submitBtn.classList.toggle("is-loading", loading);
    const label = submitBtn.querySelector(".btn-label");
    label.textContent = loading ? "Gönderiliyor..." : "Onayla ve Gönder";
  }

  function resetSurvey() {
    state.studentName = "";
    state.nomineeName = "";
    state.reasonText = "";
    studentNameInput.value = "";
    nomineeNameInput.value = "";
    reasonTextInput.value = "";
    charCounter.textContent = "0 / 500";
    clearError(studentNameInput, errorStep0);
    clearError(nomineeNameInput, errorStep1);
    clearError(reasonTextInput, errorStep2);
    goToPanel(0);
  }

  // Başlatma
  periodLabel.textContent = getCurrentPeriodLabel();
  if (config.SITE_TITLE) {
    siteTitle.textContent = config.SITE_TITLE;
    document.title = config.SITE_TITLE;
  }
  if (config.SITE_SUBTITLE) {
    siteSubtitle.textContent = config.SITE_SUBTITLE;
  }

  // Hata temizleme
  studentNameInput.addEventListener("input", () => clearError(studentNameInput, errorStep0));
  nomineeNameInput.addEventListener("input", () => clearError(nomineeNameInput, errorStep1));
  reasonTextInput.addEventListener("input", () => {
    clearError(reasonTextInput, errorStep2);
    charCounter.textContent = `${reasonTextInput.value.length} / 500`;
  });

  // Geri butonları
  document.querySelectorAll("[data-back]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = Number(btn.getAttribute("data-back"));
      goToPanel(target);
    });
  });

  // Adım 0 -> İsim Onayı & Mükerrer İsim Kontrolü
  panels[0].addEventListener("submit", async (e) => {
    e.preventDefault();
    if (state.isSubmitting) return;

    const name = cleanText(studentNameInput.value);
    if (name.length < 2) {
      showError(studentNameInput, errorStep0, "Lütfen kendi adını ve soyadını yaz.");
      return;
    }

    setChecking(true);
    try {
      const alreadyVoted = await checkIfNameVoted(name);
      if (alreadyVoted) {
        showError(
          studentNameInput,
          errorStep0,
          "Bu isimle daha önce oy kullanılmış. Her öğrenci yalnızca 1 kez oy kullanabilir."
        );
        return;
      }

      state.studentName = name;
      greetingName.textContent = firstWord(name);
      goToPanel(1);
    } catch {
      showError(
        studentNameInput,
        errorStep0,
        "İsim kontrolü yapılırken bağlantı hatası oluştu. İnternetini kontrol edip tekrar dene."
      );
    } finally {
      setChecking(false);
    }
  });

  // Adım 1 -> Soru 1 Onayı
  panels[1].addEventListener("submit", (e) => {
    e.preventDefault();
    const nominee = cleanText(nomineeNameInput.value);
    if (nominee.length < 2) {
      showError(nomineeNameInput, errorStep1, "Lütfen ayın öğrencisi olarak seçtiğin arkadaşının adını yaz.");
      return;
    }
    state.nomineeName = nominee;
    selectedNomineeLabel.textContent = nominee;
    goToPanel(2);
  });

  // Adım 2 -> Soru 2 Onayı & Gönderim
  panels[2].addEventListener("submit", async (e) => {
    e.preventDefault();
    if (state.isSubmitting) return;

    const reason = reasonTextInput.value.trim();
    if (reason.length < 5) {
      showError(reasonTextInput, errorStep2, "Lütfen nedenini en az birkaç kelimeyle açıkla.");
      return;
    }

    state.reasonText = reason;
    const payload = {
      timestamp: formatDateTR(new Date()),
      period: getCurrentPeriodLabel(),
      studentName: state.studentName,
      nomineeName: state.nomineeName,
      reason: state.reasonText
    };

    setSubmitting(true);
    try {
      if (IS_CONNECTED) {
        const result = await sendToGoogleSheets(payload);
        if (!result || !result.ok) {
          if (result && result.code === "DUPLICATE_NAME") {
            showError(
              reasonTextInput,
              errorStep2,
              "Bu isimle daha önce oy kullanılmış. Her öğrenci yalnızca 1 kez oy kullanabilir."
            );
          } else {
            showError(
              reasonTextInput,
              errorStep2,
              (result && result.error) || "Oy kaydedilirken bir hata oluştu."
            );
          }
          return;
        }
      } else if (hasLocalVotedByName(payload.studentName)) {
        showError(
          reasonTextInput,
          errorStep2,
          "Bu isimle daha önce oy kullanılmış. Her öğrenci yalnızca 1 kez oy kullanabilir."
        );
        return;
      }

      saveLocalRecord(payload);

      if (config.SINGLE_VOTE_PER_DEVICE) {
        try {
          localStorage.setItem(VOTED_FLAG_KEY, "1");
        } catch {
          // Sessiz geç
        }
      }

      summaryStudent.textContent = payload.studentName;
      summaryNominee.textContent = payload.nomineeName;
      summaryReason.textContent = payload.reason;
      doneTitle.textContent = `Teşekkürler, ${firstWord(payload.studentName)}!`;
      doneSubtitle.textContent = IS_CONNECTED
        ? "Cevabın başarıyla kaydedildi ve tabloya aktarıldı."
        : "Cevabın kaydedildi. Katılımın için teşekkür ederiz.";
      demoNotice.hidden = IS_CONNECTED;
      restartBtn.hidden = Boolean(config.SINGLE_VOTE_PER_DEVICE);

      refreshFooter();
      goToPanel("done");
    } catch {
      showError(
        reasonTextInput,
        errorStep2,
        "Bağlantı sırasında bir sorun oluştu. İnternetini kontrol edip tekrar dene."
      );
    } finally {
      setSubmitting(false);
    }
  });

  restartBtn.addEventListener("click", resetSurvey);

  // Yerel Kayıtlar Modalı
  openLocalModalBtn.addEventListener("click", () => {
    renderLocalTable();
    localModal.hidden = false;
  });

  function closeModal() {
    localModal.hidden = true;
  }

  closeLocalModalBtn.addEventListener("click", closeModal);
  localModal.addEventListener("click", (e) => {
    if (e.target === localModal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !localModal.hidden) closeModal();
  });

  exportCsvBtn.addEventListener("click", downloadExcelCsv);

  clearLocalBtn.addEventListener("click", () => {
    if (!confirm("Bu cihazda saklanan test/yerel kayıtlar silinsin mi?")) return;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(VOTED_FLAG_KEY);
    closeModal();
    refreshFooter();
  });

  // İlk açılış kontrolü
  refreshFooter();
  if (config.SINGLE_VOTE_PER_DEVICE && localStorage.getItem(VOTED_FLAG_KEY) === "1") {
    goToPanel("locked");
  } else {
    goToPanel(0);
  }
})();
