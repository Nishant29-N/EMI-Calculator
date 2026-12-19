document.addEventListener("DOMContentLoaded", () => {
  const amountInput = document.getElementById("amount");
  const amountRange = document.getElementById("amountRange");
  const amountBadge = document.getElementById("amountBadge");

  const interestInput = document.getElementById("interest");
  const interestRange = document.getElementById("interestRange");
  const interestBadge = document.getElementById("interestBadge");

  const tenureInput = document.getElementById("loanTenure");
  const tenureRange = document.getElementById("tenureRange");
  const yearRadio = document.getElementById("year");
  const monthRadio = document.getElementById("month");

  const calculateBtn = document.getElementById("calculate");
  const clearBtn = document.getElementById("clear");
  const saveBtn = document.getElementById("save");
  const clearRecordsBtn = document.getElementById("clearRecords");
  const errorMsg = document.getElementById("errorMsg");

  const emiEl = document.getElementById("emi");
  const principalEl = document.getElementById("principalAmount");
  const totalInterestEl = document.getElementById("totalInterest");
  const totalPaymentEl = document.getElementById("totalPayment");
  const barPrincipal = document.getElementById("barPrincipal");
  const barInterest = document.getElementById("barInterest");
  const principalPctEl = document.getElementById("principalPct");
  const interestPctEl = document.getElementById("interestPct");

  const recordsList = document.getElementById("recordsList");
  const recordsCount = document.getElementById("recordsCount");
  const toastEl = document.getElementById("toast");

  const STORAGE_KEY = "emiRecordsV2";
  let lastResult = null;
  let toastTimer = null;

  const formatINR = (num) =>
    `₹ ${Math.round(num).toLocaleString("en-IN")}`;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2200);
  }

  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.remove("hidden");
  }

  function clearError() {
    errorMsg.textContent = "";
    errorMsg.classList.add("hidden");
  }

  function updateBadges() {
    const p = Number(amountInput.value) || 0;
    const r = Number(interestInput.value) || 0;
    amountBadge.textContent = `₹${p.toLocaleString("en-IN")}`;
    interestBadge.textContent = `${r}%`;
  }

  function calculateEMI() {
    const p = parseFloat(amountInput.value);
    const annualRate = parseFloat(interestInput.value);
    const tenureVal = parseFloat(tenureInput.value);
    const isYear = yearRadio.checked;

    if (!Number.isFinite(p) || p <= 0) {
      showError("Please enter a valid loan amount.");
      return null;
    }
    if (!Number.isFinite(annualRate) || annualRate < 0) {
      showError("Please enter a valid interest rate.");
      return null;
    }
    if (!Number.isFinite(tenureVal) || tenureVal <= 0) {
      showError("Please enter a valid loan tenure.");
      return null;
    }

    clearError();

    const n = isYear ? Math.round(tenureVal * 12) : Math.round(tenureVal);
    const r = annualRate / 12 / 100;

    let emi;
    if (r === 0) {
      emi = p / n;
    } else {
      const factor = Math.pow(1 + r, n);
      emi = (p * r * factor) / (factor - 1);
    }

    const totalPayment = emi * n;
    const totalInterest = totalPayment - p;
    const pPct = totalPayment > 0 ? Math.round((p / totalPayment) * 100) : 0;
    const iPct = 100 - pPct;

    emiEl.textContent = formatINR(emi);
    principalEl.textContent = formatINR(p);
    totalInterestEl.textContent = formatINR(totalInterest);
    totalPaymentEl.textContent = formatINR(totalPayment);

    barPrincipal.style.width = `${pPct}%`;
    barInterest.style.width = `${iPct}%`;
    principalPctEl.textContent = `${pPct}%`;
    interestPctEl.textContent = `${iPct}%`;

    lastResult = {
      id: Date.now(),
      principal: formatINR(p),
      rate: `${annualRate}%`,
      tenure: `${tenureVal} ${isYear ? "Yr" : "Mo"}`,
      emi: formatINR(emi),
      totalInterest: formatINR(totalInterest),
      totalPayment: formatINR(totalPayment),
    };

    return lastResult;
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveRecords(records) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage restrictions
    }
  }

  function renderRecords() {
    const records = loadRecords();
    recordsList.innerHTML = "";
    recordsCount.textContent = `${records.length} saved`;

    if (records.length === 0) {
      recordsList.innerHTML = `<div class="records-empty">No saved records yet. Calculate an EMI and tap "Save Record".</div>`;
      return;
    }

    records.forEach((rec) => {
      const row = document.createElement("div");
      row.className = "record-item";
      row.innerHTML = `
        <div class="record-meta">
          <span>EMI: <strong>${rec.emi}</strong></span>
          <span>Loan: ${rec.principal} (${rec.rate}, ${rec.tenure})</span>
          <span>Interest: ${rec.totalInterest}</span>
          <span>Total: ${rec.totalPayment}</span>
        </div>
        <button type="button" class="record-del" aria-label="Delete record" title="Delete">
          <i class="fa-solid fa-xmark"></i>
        </button>
      `;
      row.querySelector(".record-del").addEventListener("click", () => {
        const updated = loadRecords().filter((item) => item.id !== rec.id);
        saveRecords(updated);
        renderRecords();
        showToast("Record removed");
      });
      recordsList.appendChild(row);
    });
  }

  // Sync number inputs <-> range sliders
  amountInput.addEventListener("input", () => {
    amountRange.value = amountInput.value || 10000;
    updateBadges();
    calculateEMI();
  });
  amountRange.addEventListener("input", () => {
    amountInput.value = amountRange.value;
    updateBadges();
    calculateEMI();
  });

  interestInput.addEventListener("input", () => {
    interestRange.value = interestInput.value || 1;
    updateBadges();
    calculateEMI();
  });
  interestRange.addEventListener("input", () => {
    interestInput.value = interestRange.value;
    updateBadges();
    calculateEMI();
  });

  tenureInput.addEventListener("input", () => {
    tenureRange.value = tenureInput.value || 1;
    calculateEMI();
  });
  tenureRange.addEventListener("input", () => {
    tenureInput.value = tenureRange.value;
    calculateEMI();
  });

  function syncTenureUnit() {
    if (yearRadio.checked) {
      tenureRange.max = "30";
      if (Number(tenureInput.value) > 30) {
        tenureInput.value = "30";
        tenureRange.value = "30";
      }
    } else {
      tenureRange.max = "360";
    }
    calculateEMI();
  }

  yearRadio.addEventListener("change", syncTenureUnit);
  monthRadio.addEventListener("change", syncTenureUnit);

  calculateBtn.addEventListener("click", (e) => {
    e.preventDefault();
    if (calculateEMI()) showToast("EMI updated");
  });

  clearBtn.addEventListener("click", (e) => {
    e.preventDefault();
    amountInput.value = "500000";
    amountRange.value = "500000";
    interestInput.value = "9.5";
    interestRange.value = "9.5";
    tenureInput.value = "5";
    tenureRange.value = "5";
    yearRadio.checked = true;
    tenureRange.max = "30";
    clearError();
    updateBadges();
    calculateEMI();
    showToast("Reset to default values");
  });

  saveBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const res = lastResult || calculateEMI();
    if (!res) return;
    const records = [{ ...res, id: Date.now() }, ...loadRecords()];
    saveRecords(records);
    renderRecords();
    showToast("Record saved");
  });

  clearRecordsBtn.addEventListener("click", (e) => {
    e.preventDefault();
    if (loadRecords().length === 0) return;
    localStorage.removeItem(STORAGE_KEY);
    renderRecords();
    showToast("All records cleared");
  });

  // Initial render
  updateBadges();
  calculateEMI();
  renderRecords();
});
