const rates = {
  USD: { rate: 41.5, name: "доларів США" },
  EUR: { rate: 48.2, name: "євро" },
  PLN: { rate: 11.3, name: "злотих" }
};

const form = document.getElementById("exchange");
const amountInput = document.getElementById("amount");
const errorBox = document.getElementById("error");
const resultBox = document.getElementById("result");
const resultValue = resultBox.querySelector(".result-value");
const resultMeta = resultBox.querySelector(".result-meta");

const numberFormat = new Intl.NumberFormat("uk-UA", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  resultBox.hidden = true;
}

function clearMessages() {
  errorBox.hidden = true;
  errorBox.textContent = "";
  resultBox.hidden = true;
}

function showResult(amount, code) {
  const { rate, name } = rates[code];
  const purchased = amount / rate;
  resultValue.textContent = numberFormat.format(purchased) + " " + code;
  resultMeta.textContent =
    numberFormat.format(amount) + " UAH за курсом " + numberFormat.format(rate) + " UAH, " + name;
  resultBox.hidden = false;
  resultBox.style.animation = "none";
  void resultBox.offsetWidth;
  resultBox.style.animation = "";
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  clearMessages();

  const raw = amountInput.value.trim().replace(/\s+/g, "").replace(",", ".");
  const selected = form.elements.currency.value;

  if (raw === "") {
    showError("Введіть суму в гривнях.");
    amountInput.focus();
    return;
  }

  if (!/^\d+(\.\d+)?$/.test(raw)) {
    showError("Сума має бути додатним числом.");
    amountInput.focus();
    return;
  }

  const amount = parseFloat(raw);

  if (amount <= 0) {
    showError("Сума має бути більшою за нуль.");
    amountInput.focus();
    return;
  }

  if (!selected) {
    showError("Оберіть валюту.");
    return;
  }

  showResult(amount, selected);
});

form.addEventListener("reset", function () {
  clearMessages();
  amountInput.focus();
});
