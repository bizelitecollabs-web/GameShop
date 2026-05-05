const membershipImages = {
  weekly: "weekly-membership.jfif",
  monthly: "monthly-membership.jfif"
};

const diamondImage = "diamond.jpg";

const packs = [
  { id: "d100", name: "100 Diamonds", diamonds: 100, mrp: 80, price: 69, badge: "Out of stock", type: "diamonds", image: diamondImage, available: false },
  { id: "d310", name: "310 Diamonds", diamonds: 310, mrp: 249, price: 199, badge: "20% off", type: "diamonds", image: diamondImage },
  { id: "d520", name: "520 Diamonds", diamonds: 520, mrp: 399, price: 299, badge: "25% off", type: "diamonds", image: diamondImage },
  { id: "d1060", name: "1,060 Diamonds", diamonds: 1060, mrp: 799, price: 599, badge: "25% off", type: "diamonds", image: diamondImage },
  { id: "weekly", name: "Weekly Membership", diamonds: 450, mrp: 199, price: 159, badge: "Out of stock", type: "membership", image: membershipImages.weekly, available: false },
  { id: "monthly", name: "Monthly Membership", diamonds: 2600, mrp: 799, price: 549, badge: "31% off", type: "membership", image: membershipImages.monthly }
];

const merchant = {
  vpa: "7066730166@ptaxis",
  name: "GameShop"
};

const fixedRegion = "India";

let selectedPack = packs[1];
let activeCategory = "diamonds";
let currentUpiUrl = "#";
let activeOrderId = "";
let upiVisitStarted = false;

const packageGrid = document.querySelector("#packageGrid");
const packageTabs = document.querySelector("#packageTabs");
const playerUid = document.querySelector("#playerUid");
const region = document.querySelector("#region");
const summaryIcon = document.querySelector("#summaryIcon");
const summaryPack = document.querySelector("#summaryPack");
const summaryUid = document.querySelector("#summaryUid");
const summaryMrp = document.querySelector("#summaryMrp");
const summaryDiscount = document.querySelector("#summaryDiscount");
const summaryTotal = document.querySelector("#summaryTotal");
const payLabel = document.querySelector("#payLabel");
const payButton = document.querySelector("#payButton");
const formError = document.querySelector("#formError");
const paymentModal = document.querySelector("#paymentModal");
const modalCard = document.querySelector(".payment-modal");
const modalTitle = document.querySelector("#modalTitle");
const modalCopy = document.querySelector("#modalCopy");
const modalOrderId = document.querySelector("#modalOrderId");
const modalAmount = document.querySelector("#modalAmount");
const openUpiLink = document.querySelector("#openUpiLink");
const closeModal = document.querySelector("#closeModal");
const simulatePaid = document.querySelector("#simulatePaid");
const pendingPopup = document.querySelector("#pendingPopup");
const pendingText = document.querySelector("#pendingText");

function money(value) {
  return `\u20B9 ${value.toLocaleString("en-IN")}`;
}

function moneyHtml(value) {
  return `<span class="currency-code">&#8377;</span> ${value.toLocaleString("en-IN")}`;
}

function setMoney(element, value, prefix = "") {
  element.innerHTML = `${prefix}${moneyHtml(value)}`;
}

function getFirstAvailablePack(category) {
  return packs.find((pack) => pack.type === category && pack.available !== false);
}

function renderPackages() {
  const visiblePacks = packs.filter((pack) => pack.type === activeCategory);

  packageGrid.innerHTML = visiblePacks.map((pack) => {
    const isOutOfStock = pack.available === false;
    const packMedia = pack.image
      ? `<img class="pack-image ${pack.type}-image" src="${pack.image}" alt="" aria-hidden="true">`
      : `<span class="gem-icon" aria-hidden="true"></span>`;

    return `
      <button class="package-card ${pack.id === selectedPack.id ? "active" : ""} ${isOutOfStock ? "out-of-stock" : ""}" type="button" data-pack="${pack.id}" aria-pressed="${pack.id === selectedPack.id && !isOutOfStock}" ${isOutOfStock ? "disabled aria-disabled=\"true\"" : ""}>
        <span class="package-top">
          ${packMedia}
          <span class="discount-tag ${isOutOfStock ? "stock-tag" : ""}">${pack.badge}</span>
        </span>
        <span>
          <h3>${pack.name}</h3>
          <p>${pack.type === "membership" ? "Membership package" : "Diamond package"}</p>
        </span>
        <span class="package-price">
          <strong>${money(pack.price)}</strong>
          <s>${money(pack.mrp)}</s>
        </span>
      </button>
    `;
  }).join("");
}

function syncSummary() {
  const discount = selectedPack.mrp - selectedPack.price;
  summaryPack.textContent = selectedPack.name;
  summaryUid.textContent = playerUid.value.trim() || "Enter UID";
  setMoney(summaryMrp, selectedPack.mrp);
  setMoney(summaryDiscount, discount, "-");
  setMoney(summaryTotal, selectedPack.price);
  payLabel.innerHTML = `Pay ${moneyHtml(selectedPack.price)}`;

  if (selectedPack.image) {
    summaryIcon.classList.add("pack-photo");
    summaryIcon.classList.toggle("diamonds-photo", selectedPack.type === "diamonds");
    summaryIcon.classList.toggle("membership-photo", selectedPack.type === "membership");
    summaryIcon.style.backgroundImage = `url("${selectedPack.image}")`;
  } else {
    summaryIcon.classList.remove("pack-photo");
    summaryIcon.classList.remove("diamonds-photo");
    summaryIcon.classList.remove("membership-photo");
    summaryIcon.style.backgroundImage = "";
  }
}

function sanitizePlayerUid() {
  playerUid.value = playerUid.value.replace(/\D/g, "").slice(0, 12);
  summaryUid.textContent = playerUid.value || "Enter UID";
  formError.textContent = "";
}

function makeOrderId() {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `DD${stamp}${random}`;
}

function buildUpiUrl(orderId, uid) {
  const params = new URLSearchParams({
    pa: merchant.vpa,
    pn: merchant.name,
    am: selectedPack.price.toFixed(2),
    cu: "INR",
    tr: orderId,
    tn: `Free Fire MAX ${selectedPack.name} UID ${uid} ${orderId}`
  });

  return `upi://pay?${params.toString()}`;
}

function isMobileDevice() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function resetOrderState() {
  modalCard.classList.remove("pending");
  upiVisitStarted = false;
  simulatePaid.hidden = true;
}

function openPaymentModal(orderId) {
  activeOrderId = orderId;
  upiVisitStarted = false;
  paymentModal.classList.add("show");
  paymentModal.setAttribute("aria-hidden", "false");
  modalCard.classList.remove("pending");
  modalTitle.textContent = "Waiting for payment";
  modalCopy.textContent = "Complete this order in your UPI app.";
  modalOrderId.textContent = orderId;
  setMoney(modalAmount, selectedPack.price);
  openUpiLink.href = currentUpiUrl;
  openUpiLink.innerHTML = `Pay ${moneyHtml(selectedPack.price)} now`;
  openUpiLink.hidden = false;
  simulatePaid.dataset.order = orderId;
  simulatePaid.hidden = true;
}

function closePaymentModal() {
  paymentModal.classList.remove("show");
  paymentModal.setAttribute("aria-hidden", "true");
}

function showPendingSubmission(orderId) {
  modalCard.classList.add("pending");
  modalTitle.textContent = "Order under review";
  modalCopy.textContent = "Payment submission received. Delivery will begin after verification.";
  openUpiLink.hidden = true;
  simulatePaid.hidden = true;
  pendingText.textContent = `${selectedPack.name} order ${orderId} is waiting for verification.`;
  pendingPopup.classList.add("show");
  pendingPopup.setAttribute("aria-hidden", "false");

  window.setTimeout(() => {
    pendingPopup.classList.remove("show");
    pendingPopup.setAttribute("aria-hidden", "true");
  }, 5200);
}

function markUpiVisitStarted() {
  upiVisitStarted = true;
}

function showSubmittedActionAfterReturn() {
  if (!upiVisitStarted || !paymentModal.classList.contains("show") || modalCard.classList.contains("pending")) {
    return;
  }

  simulatePaid.hidden = false;
  modalCopy.textContent = "If the payment is complete, submit this order for review.";
}

packageGrid.addEventListener("click", (event) => {
  const card = event.target.closest("[data-pack]");
  if (!card) return;
  const nextPack = packs.find((pack) => pack.id === card.dataset.pack);
  if (!nextPack || nextPack.available === false) return;
  selectedPack = nextPack;
  renderPackages();
  syncSummary();
  resetOrderState();
});

packageTabs.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-category]");
  if (!tab) return;

  activeCategory = tab.dataset.category;
  selectedPack = getFirstAvailablePack(activeCategory);

  packageTabs.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button === tab);
  });

  renderPackages();
  syncSummary();
  resetOrderState();
});

playerUid.addEventListener("input", sanitizePlayerUid);

payButton.addEventListener("click", () => {
  const uid = playerUid.value.trim();
  if (uid.length < 6) {
    formError.textContent = "Enter a valid Free Fire UID before payment.";
    playerUid.focus();
    return;
  }

  if (selectedPack.available === false) {
    formError.textContent = "Selected package is out of stock.";
    return;
  }

  formError.textContent = "";
  const orderId = makeOrderId();
  currentUpiUrl = buildUpiUrl(orderId, uid);
  openPaymentModal(orderId);

  if (isMobileDevice()) {
    window.setTimeout(() => {
      markUpiVisitStarted();
      window.location.href = currentUpiUrl;
    }, 250);
  }
});

openUpiLink.addEventListener("click", () => {
  markUpiVisitStarted();
  openUpiLink.href = currentUpiUrl;
});

simulatePaid.addEventListener("click", () => {
  showPendingSubmission(activeOrderId || simulatePaid.dataset.order || makeOrderId());
});

closeModal.addEventListener("click", closePaymentModal);

paymentModal.addEventListener("click", (event) => {
  if (event.target === paymentModal) {
    closePaymentModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closePaymentModal();
  }
});

window.addEventListener("focus", showSubmittedActionAfterReturn);

window.addEventListener("pageshow", showSubmittedActionAfterReturn);

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    showSubmittedActionAfterReturn();
  }
});

region.value = fixedRegion;
renderPackages();
syncSummary();
