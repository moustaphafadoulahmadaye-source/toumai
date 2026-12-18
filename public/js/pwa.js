(function () {
  const PWA_DISMISS_KEY = 'toumai_pwa_install_dismissed';
  const IOS_DISMISS_KEY = 'toumai_ios_install_dismissed';
  let deferredPrompt = null;

  function getLang() {
    return localStorage.getItem('kolo_lang') || 'fr';
  }

  const PWA_COPY = {
    fr: {
      home: 'Accueil',
      shop: 'Boutique',
      collections: 'Collections',
      cart: 'Panier',
      account: 'Compte',
      manager: 'Manager',
      installTitle: 'Installer Boutique Toumaï',
      installSub: 'Accès rapide, mode plein écran et navigation fluide.',
      installBtn: 'Installer',
      iosHint: 'Sur iPhone : appuyez sur Partager puis « Sur l’écran d’accueil ».',
      offline: 'Vous êtes hors ligne. Navigation limitée.',
      online: 'Connexion rétablie.',
      updateMsg: 'Nouvelle version disponible',
      updateBtn: 'Actualiser',
      addedToCart: 'Ajouté au panier',
      viewCart: 'Voir'
    },
    en: {
      home: 'Home',
      shop: 'Shop',
      collections: 'Collections',
      cart: 'Cart',
      account: 'Account',
      manager: 'Manager',
      installTitle: 'Install Boutique Toumaï',
      installSub: 'Fast access, full-screen view and app-like browsing.',
      installBtn: 'Install',
      iosHint: 'On iPhone: tap Share then “Add to Home Screen”.',
      offline: 'You are offline. Limited browsing.',
      online: 'Back online.',
      updateMsg: 'New version available',
      updateBtn: 'Refresh',
      addedToCart: 'Added to cart',
      viewCart: 'View'
    },
    ar: {
      home: 'الرئيسية',
      shop: 'المتجر',
      collections: 'المجموعات',
      cart: 'السلة',
      account: 'الحساب',
      manager: 'الإدارة',
      installTitle: 'تثبيت تطبيق بوتيـك توماي',
      installSub: 'وصول سريع وتصفح بملء الشاشة كتطبيق.',
      installBtn: 'تثبيت',
      iosHint: 'على آيفون: اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية».',
      offline: 'أنت غير متصل بالإنترنت.',
      online: 'تمت استعادة الاتصال.',
      updateMsg: 'يتوفر تحديث جديد',
      updateBtn: 'تحديث',
      addedToCart: 'تمت الإضافة إلى السلة',
      viewCart: 'عرض'
    }
  };

  function msg(key) {
    const lang = getLang();
    return (PWA_COPY[lang] && PWA_COPY[lang][key]) || PWA_COPY.fr[key] || key;
  }

  function isStandalone() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIosSafari() {
    const ua = window.navigator.userAgent || '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isWebKit = /WebKit/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    return isIOS && isWebKit;
  }

  function syncThemeColorMeta() {
    const theme = document.documentElement.getAttribute('data-theme') || localStorage.getItem('kolo_theme') || 'light';
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = theme === 'dark' ? '#111111' : '#000000';
  }

  function ensureToastContainer() {
    let container = document.getElementById('appToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'appToastContainer';
      container.className = 'app-toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  window.showAppToast = function (text, actionLabel, onAction, duration) {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = 'app-toast';

    const span = document.createElement('span');
    span.textContent = text;
    toast.appendChild(span);

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'app-toast-action';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        onAction();
        toast.remove();
      });
      toast.appendChild(btn);
    }

    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));

    const ttl = typeof duration === 'number' ? duration : 3200;
    if (ttl > 0) {
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 260);
      }, ttl);
    }
    return toast;
  };

  function setupOfflineIndicator() {
    let banner = null;
    function updateOnlineState() {
      if (!navigator.onLine) {
        if (!banner) {
          banner = document.createElement('div');
          banner.id = 'appOfflineBanner';
          banner.className = 'app-offline-banner';
          banner.textContent = msg('offline');
          document.body.appendChild(banner);
        }
      } else if (banner) {
        banner.remove();
        banner = null;
        window.showAppToast(msg('online'), null, null, 2400);
      }
    }
    window.addEventListener('online', updateOnlineState);
    window.addEventListener('offline', updateOnlineState);
    if (!navigator.onLine) updateOnlineState();
  }

  function showInstallBanner(isIos) {
    if (isStandalone()) return;
    if (isIos && localStorage.getItem(IOS_DISMISS_KEY)) return;
    if (!isIos && sessionStorage.getItem(PWA_DISMISS_KEY)) return;
    if (document.getElementById('pwaInstallBanner')) return;

    const banner = document.createElement('div');
    banner.id = 'pwaInstallBanner';
    banner.className = 'pwa-install-banner';
    banner.innerHTML = `
      <img src="/images/icons/icon-192.png" alt="Boutique Toumaï" class="pwa-install-icon">
      <div class="pwa-install-info">
        <strong>${msg('installTitle')}</strong>
        <span>${isIos ? msg('iosHint') : msg('installSub')}</span>
      </div>
      ${isIos ? '' : `<button type="button" class="pwa-install-cta" id="pwaInstallConfirm">${msg('installBtn')}</button>`}
      <button type="button" class="pwa-install-close" id="pwaInstallDismiss" aria-label="Fermer">&times;</button>
    `;

    document.body.appendChild(banner);
    requestAnimationFrame(() => banner.classList.add('show'));

    const closeBtn = document.getElementById('pwaInstallDismiss');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (isIos) localStorage.setItem(IOS_DISMISS_KEY, '1');
        else sessionStorage.setItem(PWA_DISMISS_KEY, '1');
        banner.classList.remove('show');
        setTimeout(() => banner.remove(), 250);
      });
    }

    const installBtn = document.getElementById('pwaInstallConfirm');
    if (installBtn && deferredPrompt) {
      installBtn.addEventListener('click', async () => {
        deferredPrompt.prompt();
        try {
          await deferredPrompt.userChoice;
        } catch (e) {}
        deferredPrompt = null;
        banner.classList.remove('show');
        setTimeout(() => banner.remove(), 250);
      });
    }
  }

  function setupBottomNav() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    const excluded = ['login.html', 'register.html', 'reset-password.html', 'manager.html', 'offline.html'];
    if (excluded.includes(path)) return;
    if (!document.querySelector('.main-header')) return;
    if (document.getElementById('appBottomNav')) return;

    let user = null;
    try {
      const raw = localStorage.getItem('kolo_user');
      if (raw) user = JSON.parse(raw);
    } catch (e) {}

    const token = localStorage.getItem('kolo_token');
    const isAdmin = !!(token && user && user.role === 'admin');
    const accountHref = isAdmin ? 'manager.html' : (token && user ? 'compte.html' : 'login.html');
    const accountLabel = isAdmin ? msg('manager') : msg('account');

    let cartCount = 0;
    try {
      if (typeof window.cartCount === 'function') {
        cartCount = window.cartCount();
      } else {
        const key = user && user.id ? 'kolo_cart_' + user.id : 'kolo_cart';
        const c = JSON.parse(localStorage.getItem(key) || '{}');
        cartCount = Object.values(c).reduce((a, b) => a + b, 0);
      }
    } catch (e) {}

    const nav = document.createElement('nav');
    nav.id = 'appBottomNav';
    nav.className = 'app-bottom-nav';
    nav.setAttribute('aria-label', 'Navigation rapide');

    const items = [
      {
        href: 'index.html',
        active: path === '' || path === 'index.html',
        label: msg('home'),
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>'
      },
      {
        href: 'produits.html',
        active: path === 'produits.html',
        label: msg('shop'),
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>'
      },
      {
        href: 'collections.html',
        active: path === 'collections.html',
        label: msg('collections'),
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>'
      },
      {
        href: isAdmin ? 'manager.html' : 'panier.html',
        active: path === 'panier.html',
        label: msg('cart'),
        badge: isAdmin ? null : cartCount,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>'
      },
      {
        href: accountHref,
        active: path === 'compte.html' || path === 'login.html',
        label: accountLabel,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
      }
    ];

    nav.innerHTML = items
      .map((item) => {
        const badgeHtml =
          typeof item.badge === 'number'
            ? `<span class="app-nav-badge cart-count">${item.badge}</span>`
            : '';
        return `
          <a href="${item.href}" class="app-nav-item ${item.active ? 'active' : ''}">
            <span class="app-nav-icon">${item.icon}${badgeHtml}</span>
            <span class="app-nav-label">${item.label}</span>
          </a>
        `;
      })
      .join('');

    document.body.appendChild(nav);
    document.body.classList.add('has-app-bottom-nav');
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                window.showAppToast(
                  msg('updateMsg'),
                  msg('updateBtn'),
                  () => {
                    newWorker.postMessage({ type: 'SKIP_WAITING' });
                    window.location.reload();
                  },
                  0
                );
              }
            });
          });
        })
        .catch(() => {});
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    setTimeout(() => showInstallBanner(false), 1800);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    const banner = document.getElementById('pwaInstallBanner');
    if (banner) banner.remove();
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (isStandalone()) {
      document.documentElement.classList.add('pwa-standalone');
    }
    syncThemeColorMeta();
    setupBottomNav();
    setupOfflineIndicator();

    const observer = new MutationObserver(syncThemeColorMeta);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    if (!isStandalone() && isIosSafari()) {
      setTimeout(() => showInstallBanner(true), 2500);
    }
  });

  registerServiceWorker();
})();
