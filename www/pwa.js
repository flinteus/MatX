(function () {
  'use strict';
  const native = window.Capacitor?.isNativePlatform?.() || ['capacitor:', 'ionic:', 'file:'].includes(location.protocol);
  if (native || !['https:', 'http:'].includes(location.protocol)) return;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let installEvent = null;
  let offlineReady = false;
  let installFailed = false;
  let cacheFailed = false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function render() {
    const section = document.getElementById('pwa-card');
    if (!section) return;
    const button = section.querySelector('button');
    const hint = section.querySelector('.pwa-hint');
    const status = section.querySelector('.pwa-status');
    button.hidden = !installEvent || standalone();
    if (standalone()) hint.textContent = 'MatX открыт как установленное приложение.';
    else if (!window.isSecureContext) hint.textContent = 'Для установки и автономной работы открой MatX по HTTPS.';
    else if (ios) hint.textContent = 'В Safari нажми «Поделиться» → «На экран Домой» → «Добавить».';
    else if (installEvent) hint.textContent = 'Добавь MatX на устройство, чтобы запускать его с рабочего экрана.';
    else hint.textContent = 'В меню браузера выбери «Установить приложение» или «Добавить на главный экран», если этот пункт доступен.';
    status.textContent = installFailed ? 'Не удалось открыть окно установки. Попробуй меню браузера.'
      : offlineReady ? 'Автономный режим готов.' : cacheFailed ? 'Автономный режим недоступен. Попробуй обновить страницу при подключении к интернету.'
      : window.isSecureContext && 'serviceWorker' in navigator ? 'Подготовка автономного режима…' : 'Для автономного режима нужен поддерживаемый браузер и HTTPS.';
  }
  function mount() {
    const section = document.getElementById('pwa-card');
    if (!section) return;
    section.querySelector('button').addEventListener('click', async () => {
      const event = installEvent;
      if (!event) return;
      installEvent = null;
      render();
      try { await event.prompt(); await event.userChoice; }
      catch { installFailed = true; }
      render();
    });
    render();
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
    installFailed = false;
    render();
  });
  window.addEventListener('appinstalled', () => { installEvent = null; render(); });
  window.matchMedia('(display-mode: standalone)').addEventListener?.('change', render);
  window.MatXPWA = {mount, markup: '<section class="section pwa-card" id="pwa-card"><h2>Приложение на телефоне</h2><p class="muted pwa-hint"></p><button class="primary" type="button" hidden>Установить MatX</button><p class="muted pwa-status" role="status"></p></section>'};
  if (window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'}).then(registration => {
      function check(worker) {
        if (!worker) return;
        if (worker.state === 'activated') { offlineReady = true; cacheFailed = false; render(); }
        else if (worker.state === 'redundant' && !registration.active) { cacheFailed = true; render(); }
      }
      function observe(worker) { if (worker) { check(worker); worker.addEventListener('statechange', () => check(worker)); } }
      observe(registration.active || registration.installing || registration.waiting);
      registration.addEventListener('updatefound', () => observe(registration.installing));
      navigator.serviceWorker.ready.then(() => { offlineReady = true; cacheFailed = false; render(); });
    }).catch(() => { cacheFailed = true; render(); });
  }
})();
