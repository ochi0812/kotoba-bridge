(async function () {
  const KB = window.KotobaBridge;
  KB.loadPrefs();
  KB.applyGlobalVisualPrefs();
  KB.registerServiceWorker();

  const el = {
    facilityGrid: document.getElementById('facilityGrid'),
    sizeButtons: document.querySelectorAll('.btn-size'),
    contrastToggleBtn: document.getElementById('contrastToggleBtn'),
    ttsToggleBtn: document.getElementById('ttsToggleBtn'),
    offlineToggleBtn: document.getElementById('offlineToggleBtn'),
    connectionInfoText: document.getElementById('connectionInfoText'),
    sessionTimerLabel: document.getElementById('sessionTimerLabel'),
    sessionStartBtn: document.getElementById('sessionStartBtn'),
    sessionCompleteBtn: document.getElementById('sessionCompleteBtn'),
    mSessions: document.getElementById('mSessions'),
    mAvgSec: document.getElementById('mAvgSec'),
    mRepeats: document.getElementById('mRepeats'),
    mVerified: document.getElementById('mVerified'),
    mSpeechTokens: document.getElementById('mSpeechTokens'),
    mTranslate: document.getElementById('mTranslate'),
    exportMetricsBtn: document.getElementById('exportMetricsBtn'),
    resetMetricsBtn: document.getElementById('resetMetricsBtn'),
  };

  let latestMetrics = null;
  let timerInterval = null;

  function syncControlsUI() {
    el.sizeButtons.forEach((btn) => {
      const active = btn.dataset.size === KB.prefs.fontSize;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    el.contrastToggleBtn.classList.toggle('active', KB.prefs.highContrast);
    el.contrastToggleBtn.setAttribute('aria-pressed', String(KB.prefs.highContrast));
    el.contrastToggleBtn.textContent = KB.prefs.highContrast ? 'ON' : 'OFF';

    el.ttsToggleBtn.classList.toggle('btn-primary', KB.prefs.ttsEnabled);
    el.ttsToggleBtn.classList.toggle('btn-outline', !KB.prefs.ttsEnabled);
    el.ttsToggleBtn.setAttribute('aria-pressed', String(KB.prefs.ttsEnabled));
    el.ttsToggleBtn.textContent = KB.prefs.ttsEnabled ? 'ON' : 'OFF';

    el.offlineToggleBtn.classList.toggle('active', KB.prefs.offlineMode);
    el.offlineToggleBtn.setAttribute('aria-pressed', String(KB.prefs.offlineMode));
    el.offlineToggleBtn.textContent = KB.prefs.offlineMode ? 'ON' : 'OFF';

    const speechNote = KB.health.speechConfigured
      ? 'Azure AI Speech 連携中'
      : 'デモモード（ブラウザ音声・定型カード）';
    const transNote = KB.health.translatorConfigured ? '＋Azure Translator' : '';
    el.connectionInfoText.textContent = KB.isOffline()
      ? '状態：オフライン／通信不調モード（端末キャッシュ利用中）'
      : `状態：オンライン｜${speechNote}${transNote}`;

    KB.updateGlobalBanner();
  }

  function renderFacilityCards(presets) {
    el.facilityGrid.innerHTML = '';
    presets.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'facility-card';
      if (p.id === KB.prefs.presetId) btn.classList.add('selected');

      const desc = p.shortDesc?.ja || '定型案内・確認カード・フロア地図セット';
      const countLabel = p.guideCount ? `（定型案内 ${p.guideCount}件）` : '';

      btn.innerHTML = `
        <span class="facility-icon" aria-hidden="true">${KB.escapeHtml(p.icon || '📌')}</span>
        <span class="facility-name">${KB.escapeHtml(p.name?.ja || p.id)}</span>
        <span class="facility-desc">${KB.escapeHtml(desc)} ${KB.escapeHtml(countLabel)}</span>
      `;
      btn.addEventListener('click', async () => {
        await KB.loadPreset(p.id);
        KB.clearSessionState();
        renderFacilityCards(presets);
      });
      el.facilityGrid.appendChild(btn);
    });
  }

  async function refreshMetrics() {
    latestMetrics = await KB.fetchMetrics();
    el.mSessions.textContent = `${latestMetrics.sessionsCompleted || 0} 件`;
    el.mAvgSec.textContent = `${(latestMetrics.avgDurationSec || 0).toFixed(1)} 秒`;
    el.mRepeats.textContent = `${latestMetrics.repeatRequests || 0} 回`;
    el.mVerified.textContent = `${latestMetrics.verifiedCount || 0} 回`;
    el.mSpeechTokens.textContent = `${latestMetrics.speechTokenRequests || 0} 回`;
    el.mTranslate.textContent = `${latestMetrics.translateRequests || 0}回 / ${latestMetrics.translateChars || 0}字`;
  }

  // ページをまたいでも継続できる模擬受付タイマー
  function syncTimerUI() {
    const startRaw = sessionStorage.getItem(KB.STORAGE_KEYS.timerStart);
    if (startRaw) {
      const startMs = Number(startRaw);
      el.sessionStartBtn.disabled = true;
      el.sessionCompleteBtn.disabled = false;
      const tick = () => {
        const sec = ((Date.now() - startMs) / 1000).toFixed(1);
        el.sessionTimerLabel.textContent = `⏱ 計測中：${sec} 秒`;
      };
      tick();
      clearInterval(timerInterval);
      timerInterval = setInterval(tick, 200);
    } else {
      clearInterval(timerInterval);
      timerInterval = null;
      el.sessionStartBtn.disabled = false;
      el.sessionCompleteBtn.disabled = true;
    }
  }

  el.sessionStartBtn.addEventListener('click', () => {
    sessionStorage.setItem(KB.STORAGE_KEYS.timerStart, String(Date.now()));
    syncTimerUI();
  });

  el.sessionCompleteBtn.addEventListener('click', async () => {
    const startRaw = sessionStorage.getItem(KB.STORAGE_KEYS.timerStart);
    if (!startRaw) return;
    const durationSec = Math.round(((Date.now() - Number(startRaw)) / 1000) * 10) / 10;
    sessionStorage.removeItem(KB.STORAGE_KEYS.timerStart);
    syncTimerUI();
    el.sessionTimerLabel.textContent = `✅ 記録済み（${durationSec.toFixed(1)} 秒）`;
    KB.recordMetricEvent('session_complete', { durationSec });
    setTimeout(refreshMetrics, 250);
  });

  el.sizeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      KB.savePrefs({ fontSize: btn.dataset.size });
      syncControlsUI();
    });
  });

  el.contrastToggleBtn.addEventListener('click', () => {
    KB.savePrefs({ highContrast: !KB.prefs.highContrast });
    syncControlsUI();
  });

  el.ttsToggleBtn.addEventListener('click', () => {
    KB.savePrefs({ ttsEnabled: !KB.prefs.ttsEnabled });
    if (!KB.prefs.ttsEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    syncControlsUI();
  });

  el.offlineToggleBtn.addEventListener('click', () => {
    KB.savePrefs({ offlineMode: !KB.prefs.offlineMode });
    syncControlsUI();
  });

  el.exportMetricsBtn.addEventListener('click', () => {
    if (latestMetrics) KB.downloadMetricsCsv(latestMetrics);
  });

  el.resetMetricsBtn.addEventListener('click', async () => {
    await KB.resetMetrics();
    await refreshMetrics();
  });

  await KB.checkHealth();
  const presets = await KB.fetchPresetList();
  await KB.loadPreset(KB.prefs.presetId);
  renderFacilityCards(presets);
  syncControlsUI();
  syncTimerUI();
  await refreshMetrics();

  window.addEventListener('online', syncControlsUI);
  window.addEventListener('offline', syncControlsUI);
})();
