/* PWA：註冊 Service Worker、安裝按鈕、新版本與離線提示。
   以 file:// 直接開啟時不會啟用，網站其他功能不受影響。 */
(() => {
  const bar = document.getElementById('pwa');
  if (!bar) return;
  const msg = bar.querySelector('.m'), act = bar.querySelector('.a'), close = bar.querySelector('.x');
  let onAct = null, timer = 0;

  function toast(text, actLabel, fn, ms) {
    clearTimeout(timer);
    msg.textContent = text;
    act.hidden = !actLabel;
    if (actLabel) act.textContent = actLabel;
    onAct = fn || null;
    bar.hidden = false;
    if (ms) timer = setTimeout(hide, ms);
  }
  function hide() { bar.hidden = true; onAct = null; }
  act.onclick = () => { const f = onAct; hide(); if (f) f(); };
  close.onclick = hide;

  // 網路狀態
  addEventListener('offline', () => toast('目前離線：實驗室仍可使用，部分線上語音可能無法播放。', null, null, 6000));
  addEventListener('online', () => toast('已恢復連線。', null, null, 2500));

  // 安裝到桌面／主畫面（Chrome、Edge、Android）
  let deferred = null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    if (standalone || sessionStorage.getItem('wavelab-install-dismissed')) return;
    setTimeout(() => {
      if (!deferred) return;
      toast('可將 3D 波形實驗室安裝到裝置，離線也能上課。', '安裝', async () => {
        deferred.prompt();
        await deferred.userChoice;
        deferred = null;
      });
      close.addEventListener('click', () => sessionStorage.setItem('wavelab-install-dismissed', '1'), { once: true });
    }, 8000);
  });
  addEventListener('appinstalled', () => { deferred = null; toast('安裝完成！可從桌面或主畫面開啟。', null, null, 4000); });

  // Service Worker
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  addEventListener('load', async () => {
    try {
      const hadController = !!navigator.serviceWorker.controller;
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });

      let asked = false;
      const offerUpdate = w => toast('有新版本的實驗室。', '立即更新', () => { asked = true; w.postMessage('SKIP_WAITING'); });
      if (reg.waiting && hadController) offerUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w.addEventListener('statechange', () => {
          if (w.state !== 'installed') return;
          if (navigator.serviceWorker.controller) offerUpdate(w);
          else toast('已完成離線準備，沒有網路也能使用。', null, null, 4000);
        });
      });

      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading || !asked) return;
        reloading = true;
        location.reload();
      });

      // 長時間開著時，每小時檢查一次更新
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    } catch (err) {
      console.warn('Service Worker 註冊失敗：', err);
    }
  });
})();
