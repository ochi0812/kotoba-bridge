(async function () {
  const KB = window.KotobaBridge;
  KB.loadPrefs();
  KB.applyGlobalVisualPrefs();
  KB.registerServiceWorker();
  KB.updateGlobalBanner();

  const presetSelect = document.getElementById('welcomePresetSelect');
  const presets = await KB.fetchPresetList();
  if (presets.length > 0) {
    presetSelect.innerHTML = '';
    presets.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.icon || '📌'} ${p.name?.ja || p.id}`;
      presetSelect.appendChild(opt);
    });
  }
  await KB.loadPreset(KB.prefs.presetId);
  presetSelect.value = KB.prefs.presetId;

  presetSelect.addEventListener('change', async (e) => {
    await KB.loadPreset(e.target.value);
  });

  // 4言語カードのいずれかを押したら、言語を保存してそのまま受付画面へ進む
  document.querySelectorAll('[data-start-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.startLang;
      KB.savePrefs({ lang });
      window.location.href = './reception.html';
    });
  });

  window.addEventListener('online', () => KB.updateGlobalBanner());
  window.addEventListener('offline', () => KB.updateGlobalBanner());
})();