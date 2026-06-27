// Mock data for gold prices (in EGP)
// Later you can replace this with real API calls.

const MOCK_PRICES = {
  "عيار 18": 2940,
  "عيار 21": 3475,
  "عيار 24": 4010
};

const MOCK_FX = {
  "الدولار الأمريكي": 49.47,
  "اليورو": 56.27,
  "الريال السعودي": 13.18,
  "الدرهم الإماراتي": 13.47,
  "الجنيه الإسترليني": 65.29
};


function formatEGP(value) {
  try {
    return new Intl.NumberFormat('ar-EG').format(value) + ' جنيه';
  } catch {
    return value + ' جنيه';
  }
}

function renderPrices(prices) {
  const container = document.getElementById('gold-prices');
  const fallback = document.getElementById('gold-prices-fallback');
  const target = container || fallback;
  if (!target) return;

  target.innerHTML = '';

  // Make it crawlable even if JS runs after initial parse.
  Object.entries(prices).forEach(([karat, price]) => {
    const card = document.createElement('div');
    card.className = 'price-card';

    const title = document.createElement('h3');
    title.className = 'price-karat';
    title.textContent = karat;

    const value = document.createElement('p');
    value.className = 'price-value';
    value.textContent = formatEGP(price);

    card.appendChild(title);
    card.appendChild(value);
    target.appendChild(card);
  });

  // If we rendered into fallback, reveal it.
  if (!container && fallback) {
    fallback.style.display = '';
  }
}

function formatEGPNumber(value) {
  try {
    return new Intl.NumberFormat('ar-EG', {
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2
    }).format(value);
  } catch {
    return String(value);
  }
}

function renderFx(prices) {
  const container = document.getElementById('fx-prices');
  if (!container) return;

  container.innerHTML = '';

  Object.entries(prices).forEach(([currency, value]) => {
    const card = document.createElement('div');
    card.className = 'fx-card-item';

    const title = document.createElement('h4');
    title.className = 'fx-currency';
    title.textContent = currency;

    const val = document.createElement('p');
    val.className = 'fx-value';
    val.textContent = `${formatEGPNumber(value)} جنيه`;

    card.appendChild(title);
    card.appendChild(val);
    container.appendChild(card);
  });
}


function setLastUpdated() {
  const el = document.getElementById('last-updated');
  if (!el) return;

  const d = new Date();
  try {
    el.textContent = d.toLocaleString('ar-EG');
  } catch {
    el.textContent = d.toString();
  }
}

function setContactStatus(message, type = 'info') {
  const statusEl = document.getElementById('contact-status');
  if (!statusEl) return;

  statusEl.textContent = message;
  statusEl.dataset.type = type;
}

function initFeaturesAndContact() {
  const joinBtn = document.querySelector('.btn-join');
  if (joinBtn) {
    joinBtn.addEventListener('click', () => {
      const contactSection = document.getElementById('contact');
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      const nameInput = document.getElementById('contact-name');
      if (nameInput) nameInput.focus();

      setContactStatus('تم فتح قسم التواصل. املأ بياناتك ثم اضغط إرسال.', 'info');
    });
  }

  const submitBtn = document.getElementById('contact-submit');
  const nameInput = document.getElementById('contact-name');
  const emailInput = document.getElementById('contact-email');

  if (submitBtn && nameInput && emailInput) {
    submitBtn.addEventListener('click', () => {
      const name = nameInput.value.trim();
      const email = emailInput.value.trim();

      if (!name) {
        setContactStatus('الرجاء إدخال الاسم.', 'error');
        nameInput.focus();
        return;
      }

      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!emailOk) {
        setContactStatus('الرجاء إدخال بريد إلكتروني صحيح.', 'error');
        emailInput.focus();
        return;
      }

      // No backend: just simulate success
      setContactStatus('تم استلام طلبك بنجاح! سنقوم بالتواصل معك قريبًا.', 'success');
    });
  }
}

function setGoldHeroPrices(gold) {
  const ids = [
    ['gold-sell-24', gold['24'].sell],
    ['gold-buy-24', gold['24'].buy],
    ['gold-sell-21', gold['21'].sell],
    ['gold-buy-21', gold['21'].buy],
    ['gold-sell-18', gold['18'].sell],
    ['gold-buy-18', gold['18'].buy],
    ['gold-sell-14', gold['14'].sell],
    ['gold-buy-14', gold['14'].buy],
    ['gold-pound', gold.pound],
    ['gold-spot', gold.spot]
  ];

  ids.forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = typeof value === 'number' ? formatEGPNumber(value) : '—';
  });
}

const MOCK_GOLD = {
  '24': { sell: 6566, buy: 6532 },
  '21': { sell: 5745, buy: 5715 },
  '18': { sell: 4924, buy: 4899 },
  '14': { sell: 3830, buy: 3810 },
  pound: 45962,
  spot: 4088
};

function init() {
  // Try real data from backend first; fallback to mock.
  const refreshBtn = document.getElementById('refreshBtn');

  const load = async () => {
    try {
      const r = await fetch('/api/gold', { cache: 'no-store' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const json = await r.json();

      // Your endpoint returns { gold: { '24': {sell,buy}, ... } }
      const gold = json?.gold;
      if (!gold) throw new Error('Missing gold in response');

      // Index page renders list using renderPrices(prices) expecting {"عيار 18": price}
      // We'll render a simple value (use sell) for the cards.
      renderPrices({
        'عيار 18': gold['18']?.sell,
        'عيار 21': gold['21']?.sell,
        'عيار 24': gold['24']?.sell,
      });

      // FX currently stays mock (you can add a /api/fx endpoint later)
      renderFx(MOCK_FX);

      setGoldHeroPrices({
        '24': gold['24'],
        '21': gold['21'],
        '18': gold['18'],
        '14': gold['14'],
        pound: gold?.pound,
        spot: gold?.spot,
      });

      setLastUpdated();
    } catch (e) {
      // Fallback
      renderPrices(MOCK_PRICES);
      renderFx(MOCK_FX);
      setGoldHeroPrices(MOCK_GOLD);
      setLastUpdated();
    }
  };

  // Initial load
  load();

  // Manual refresh
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      load();
    });
  }

  initFeaturesAndContact();
}

document.addEventListener('DOMContentLoaded', () => {
  // Ensure internal navigation works even if the page is opened from a local file
  // (hash is used only for smooth scrolling in index.html; page links are standard anchors).
  init();
});






