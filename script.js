/*
  Edahab App - Frontend logic
  - Fetches gold prices from the Vercel API proxy (/api/gold)
  - Renders hero prices and the prices grid
  - Provides a manual refresh button
*/

// FX fallback (used only if backend does not provide fx)
const FX_RATES = {
  "الدولار الأمريكي": 49.47,
  "اليورو": 56.27,
  "الريال السعودي": 13.18,
  "الدرهم الإماراتي": 13.47,
  "الجنيه الإسترليني": 65.29
};

const KARATS = ["24", "21", "18", "14"];

function formatEGP(value) {
  if (value === undefined || value === null || Number.isNaN(Number(value))) return "—";
  try {
    // Format number for Arabic (RTL) UI
    return new Intl.NumberFormat("ar-EG", {
      maximumFractionDigits: 2
    }).format(Number(value));
  } catch {
    return String(value);
  }
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = value;
}

function buildPriceCard({ karatLabel, sell, buy }) {
  const safeSell = sell === undefined || sell === null ? "—" : formatEGP(sell);
  const safeBuy = buy === undefined || buy === null ? "—" : formatEGP(buy);

  const card = document.createElement("div");
  card.className = "price-card";
  card.innerHTML = `
    <p class="price-karat">${karatLabel}</p>
    <div class="price-sell">
      <div class="price-label">بيع</div>
      <div class="price-value">${safeSell}</div>
    </div>
    <div class="price-buy">
      <div class="price-label">شراء</div>
      <div class="price-value price-value-buy">${safeBuy}</div>
    </div>
  `;
  return card;
}


function renderGoldPricesGrid(gold) {
  const grid = document.getElementById("gold-prices");
  const fallback = document.getElementById("gold-prices-fallback");
  if (!grid || !fallback) return;

  // Clear first
  grid.innerHTML = "";

  const items = [
    { karatLabel: "عيار 24", karat: "24" },
    { karatLabel: "عيار 21", karat: "21" },
    { karatLabel: "عيار 18", karat: "18" },
    { karatLabel: "عيار 14", karat: "14" }
  ];

  // If missing data, show fallback
  const hasAny = items.some(({ karat }) => gold?.[karat]?.sell !== undefined || gold?.[karat]?.buy !== undefined);
  if (!hasAny) {
    grid.style.display = "none";
    fallback.style.display = "grid";
    fallback.innerHTML = "";
    const msg = document.createElement("div");
    msg.className = "prices-note";
    msg.textContent = "تعذر تحميل الأسعار حالياً. حاول مرة أخرى.";
    fallback.appendChild(msg);
    return;
  }

  grid.style.display = "grid";
  fallback.style.display = "none";

  items.forEach(({ karatLabel, karat }) => {
    const sell = gold?.[karat]?.sell;
    const buy = gold?.[karat]?.buy;
    grid.appendChild(
      buildPriceCard({
        karatLabel,
        sell,
        buy
      })
    );
  });
}

function setGoldHeroPrices(gold) {
  if (!gold) return;

  // IDs exist in index.html
  // gold-sell-24, gold-buy-24 ...
  setText("gold-sell-24", formatEGP(gold?.["24"]?.sell));
  setText("gold-buy-24", formatEGP(gold?.["24"]?.buy));

  setText("gold-sell-21", formatEGP(gold?.["21"]?.sell));
  setText("gold-buy-21", formatEGP(gold?.["21"]?.buy));

  setText("gold-sell-18", formatEGP(gold?.["18"]?.sell));
  setText("gold-buy-18", formatEGP(gold?.["18"]?.buy));

  setText("gold-sell-14", formatEGP(gold?.["14"]?.sell));
  setText("gold-buy-14", formatEGP(gold?.["14"]?.buy));

  // Additional hero values
  setText("gold-pound", formatEGP(gold?.pound?.sell ?? gold?.pound ?? gold?.poundValue));
  setText("gold-spot", (() => {
    const spot = gold?.spot?.sell ?? gold?.spot ?? gold?.spotValue;
    if (spot === undefined || spot === null) return "—";
    // spot expected to be in USD
    try {
      return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(Number(spot));
    } catch {
      return String(spot);
    }
  })());

  // Optional: metric boxes (if present in the page)
  setText("metric-21", formatEGP(gold?.["21"]?.sell));
  setText("metric-18", formatEGP(gold?.["18"]?.sell));
  setText("metric-24", formatEGP(gold?.["24"]?.sell));
}

function renderFxPrices(fx) {
  const fxGrid = document.getElementById("fx-prices");
  if (!fxGrid) return;

  const data = fx && typeof fx === "object" ? fx : FX_RATES;
  fxGrid.innerHTML = "";

  Object.entries(data).forEach(([name, value]) => {
    const card = document.createElement("div");
    card.className = "fx-card-item";

    const formatted = value === undefined || value === null ? "—" : formatEGP(value);

    card.innerHTML = `
      <p class="fx-currency">${name}</p>
      <p class="fx-value">${formatted}</p>
    `;
    fxGrid.appendChild(card);
  });
}

function setLastUpdated(dateISO) {
  const el = document.getElementById("last-updated");
  if (!el) return;

  if (!dateISO) {
    el.textContent = "—";
    return;
  }

  try {
    const d = new Date(dateISO);
    const str = d.toLocaleString("ar-EG", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
    el.textContent = str;
  } catch {
    el.textContent = String(dateISO);
  }
}

async function fetchGold() {
  // Vercel rewrite: /api/gold -> /api-vercel/gold
  const endpoint = "/api/gold";
  const r = await fetch(endpoint, {
    method: "GET",
    headers: {
      "accept": "application/json"
    }
  });

  if (!r.ok) {
    const text = await r.text().catch(() => "");
    throw new Error(`Failed to load gold: ${r.status} ${text}`);
  }

  return r.json();
}

async function updatePage() {
  const refreshBtn = document.getElementById("refreshBtn");
  if (refreshBtn) refreshBtn.disabled = true;

  try {
    // Default placeholders while loading
    setLastUpdated(null);

    const data = await fetchGold();
    const gold = data?.gold ?? {};

    // Update UI
    setGoldHeroPrices(gold);
    renderGoldPricesGrid(gold);

    // FX (optional) - if backend returns fx use it, otherwise use fallback
    renderFxPrices(data?.fx ?? FX_RATES);

    setLastUpdated(data?.fetchedAt);
  } catch (err) {
    // Show best effort: keep fallback pricing & last updated
    console.error(err);
    // Keep hero placeholders as-is; update last-updated to indicate error
    setLastUpdated(null);

    // Render fx fallback
    renderFxPrices(FX_RATES);

    // Fill hero with dashes (optional)
    setGoldHeroPrices({
      "24": { sell: undefined, buy: undefined },
      "21": { sell: undefined, buy: undefined },
      "18": { sell: undefined, buy: undefined },
      "14": { sell: undefined, buy: undefined },
      pound: undefined,
      spot: undefined
    });

    const grid = document.getElementById("gold-prices");
    const fallback = document.getElementById("gold-prices-fallback");
    if (grid && fallback) {
      grid.style.display = "none";
      fallback.style.display = "grid";
      fallback.innerHTML = "";
      const msg = document.createElement("div");
      msg.className = "prices-note";
      msg.textContent = "تعذر تحميل الأسعار حالياً. حاول مرة أخرى.";
      fallback.appendChild(msg);
    }
  } finally {
    if (refreshBtn) refreshBtn.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Initial load
  updatePage();

  // Manual refresh
  const refreshBtn = document.getElementById("refreshBtn");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      updatePage();
    });
  }
});

