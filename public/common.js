// ============================================================
// KOTOBA BRIDGE - Shared Core Module (common.js)
// チーム21 Block Power / マルチページ共通基盤
// ============================================================

(function (global) {
  const STORAGE_KEYS = {
    prefs: 'kotoba_bridge_prefs_v3',
    presetCachePrefix: 'kotoba_bridge_preset_',
    localMetrics: 'kotoba_bridge_local_metrics',
    sessionState: 'kotoba_bridge_session_state',
    timerStart: 'kotoba_bridge_timer_start',
  };

  const AZURE_TARGET_LANG = {
    en: 'en',
    zh: 'zh-Hans',
  };

  const AZURE_VOICE_MAP = {
    ja: 'ja-JP-NanamiNeural',
    'easy-ja': 'ja-JP-NanamiNeural',
    en: 'en-US-JennyNeural',
    zh: 'zh-CN-XiaoxiaoNeural',
  };

  const UI_TEXT = {
    ja: {
      visitorPrompt: '当てはまるボタンをタップしてください',
      time: '🕒 時刻',
      place: '📍 場所・会場',
      note: '🎒 持ち物・費用等',
      confirmedTitle: '【確定案内】',
      verifiedChip: '✓ 確認済み',
      pendingChip: '⚠ 要確認（照合待ち）',
      idleChip: '案内待機中',
      tapRoomHint: '地図内のエリアをタップすると、現在地からの行き方を表示・読み上げします。',
      directionsTitle: '現在地からの行き方',
      currentBadge: '★ 現在地',
    },
    'easy-ja': {
      visitorPrompt: 'あてはまる ボタン を おして ください',
      time: '🕒 じかん',
      place: '📍 ばしょ',
      note: '🎒 もちもの・おかね',
      confirmedTitle: '【かくにん しました】',
      verifiedChip: '✓ かくにん しました',
      pendingChip: '⚠ かくにんちゅう',
      idleChip: 'じゅんび できました',
      tapRoomHint: 'ちず の ばしょ を おすと、いきかた が でます。',
      directionsTitle: 'ここ からの いきかた',
      currentBadge: '★ いまここ',
    },
    en: {
      visitorPrompt: 'Please tap a button below to respond',
      time: '🕒 Time',
      place: '📍 Location',
      note: '🎒 Items / Fee',
      confirmedTitle: '[Confirmed Guide]',
      verifiedChip: '✓ Verified',
      pendingChip: '⚠ Pending Staff Check',
      idleChip: 'Ready',
      tapRoomHint: 'Tap any room on the map to see and hear directions from your current location.',
      directionsTitle: 'Directions from here',
      currentBadge: '★ You are here',
    },
    zh: {
      visitorPrompt: '请点击下方按钮回复',
      time: '🕒 时间',
      place: '📍 地点',
      note: '🎒 物品 / 费用',
      confirmedTitle: '【确认指引】',
      verifiedChip: '✓ 已核对',
      pendingChip: '⚠ 待核对',
      idleChip: '准备就绪',
      tapRoomHint: '点击地图上的区域，即可查看并收听从当前位置出发的路线。',
      directionsTitle: '从当前位置出发的路线',
      currentBadge: '★ 当前位置',
    },
  };

  const FALLBACK_PRESET = {
    id: 'opencampus',
    icon: '🏫',
    name: {
      ja: 'オープンキャンパス受付',
      'easy-ja': 'オープンキャンパス うけつけ',
      en: 'Open Campus Reception',
      zh: '校园开放日接待处',
    },
    shortDesc: {
      ja: '体験授業・説明会・個別相談の受付案内',
      en: 'Trial lessons, briefings & consultations',
    },
    placeholders: {
      time: '例: 10:30',
      place: '例: 1号館 2階',
      note: '例: パンフレット・無料',
      staffInput: '文字で入力して Enter（例: 集合時間は10時30分、会場は1号館2階です）',
    },
    presetGuides: [
      {
        id: 'oc-checkin-done',
        icon: '✅',
        title: '受付完了・次の案内へ',
        ja: '受付は完了しました。次の案内場所へお進みください。',
        'easy-ja': 'うけつけは おわりました。つぎの ばしょへ いってください。',
        'easy-ja-html': '<ruby>受付<rt>うけつけ</rt></ruby>は おわりました。<ruby>次<rt>つぎ</rt></ruby>の <ruby>場所<rt>ばしょ</rt></ruby>へ いってください。',
        en: 'Check-in is complete. Please proceed to the next location.',
        zh: '报到已完成，请前往下一个引导地点。',
      },
    ],
    visitorCards: [
      {
        id: 'understood',
        icon: '👍',
        ja: 'わかりました',
        'easy-ja': 'わかりました',
        'easy-ja-html': 'わかりました',
        en: 'I understand',
        zh: '我明白了',
      },
      {
        id: 'repeat',
        icon: '🔁',
        ja: 'もう一度お願いします',
        'easy-ja': 'もういちど おねがいします',
        'easy-ja-html': 'もう<ruby>一度<rt>いちど</rt></ruby> お<ruby>願<rt>ねが</rt></ruby>いします',
        en: 'Please say it again',
        zh: '请再说一遍',
        isRepeatRequest: true,
      },
      {
        id: 'where-next',
        icon: '🗺️',
        ja: '次に行く場所を確認したい（地図）',
        'easy-ja': 'つぎに いく ばしょを みたい（ちず）',
        'easy-ja-html': '<ruby>次<rt>つぎ</rt></ruby>に <ruby>行<rt>い</rt></ruby>く <ruby>場所<rt>ばしょ</rt></ruby>を <ruby>見<rt>み</rt></ruby>たい（<ruby>地図<rt>ちず</rt></ruby>）',
        en: 'Where do I go next? (Map)',
        zh: '我想确认下一个去哪里（地图）',
        opensMap: true,
      },
    ],
    map: {
      title: { ja: '🗺️ 施設案内マップ', 'easy-ja': '🗺️ ちず', en: '🗺️ Guide Map', zh: '🗺️ 导览地图' },
      guideText: {
        ja: '現在地は総合受付です。',
        'easy-ja': 'いま いる ところは うけつけ です。',
        en: 'You are here: Main Reception.',
        zh: '您现在的位置是综合接待处。',
      },
      zones: [],
    },
  };

  const DEFAULT_PREFS = {
    presetId: 'opencampus',
    lang: 'ja',
    fontSize: 'normal',
    highContrast: false,
    ttsEnabled: true,
    offlineMode: false,
    faceToFaceMode: false,
  };

  const DEFAULT_METRICS = {
    sessionsCompleted: 0,
    totalSessionDurationSec: 0,
    repeatRequests: 0,
    verifiedCount: 0,
    speechTokenRequests: 0,
    translateRequests: 0,
    translateChars: 0,
  };

  const KB = {
    STORAGE_KEYS,
    AZURE_TARGET_LANG,
    AZURE_VOICE_MAP,
    UI_TEXT,
    FALLBACK_PRESET,
    prefs: { ...DEFAULT_PREFS },
    health: { speechConfigured: false, translatorConfigured: false },
    presetData: FALLBACK_PRESET,
    presetList: [],

    escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    getCleanElementText(element) {
      if (!element) return '';
      const clone = element.cloneNode(true);
      clone.querySelectorAll('rt, rp').forEach((n) => n.remove());
      return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    },

    loadPrefs() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.prefs);
        if (raw) {
          const parsed = JSON.parse(raw);
          KB.prefs = { ...DEFAULT_PREFS, ...parsed };
        }
      } catch {
        KB.prefs = { ...DEFAULT_PREFS };
      }
      if (!['ja', 'easy-ja', 'en', 'zh'].includes(KB.prefs.lang)) {
        KB.prefs.lang = 'ja';
      }
      if (!['normal', 'large', 'xlarge'].includes(KB.prefs.fontSize)) {
        KB.prefs.fontSize = 'normal';
      }
      return KB.prefs;
    },

    savePrefs(partial = {}) {
      KB.prefs = { ...KB.prefs, ...partial };
      try {
        localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(KB.prefs));
      } catch {
        // ignore
      }
      KB.applyGlobalVisualPrefs();
    },

    applyGlobalVisualPrefs() {
      document.body.classList.remove('font-size-normal', 'font-size-large', 'font-size-xlarge');
      document.body.classList.add(`font-size-${KB.prefs.fontSize}`);
      document.body.classList.toggle('high-contrast', Boolean(KB.prefs.highContrast));
      document.body.classList.toggle('face-to-face-mode', Boolean(KB.prefs.faceToFaceMode));
    },

    // 一時的な案内状態（タブを閉じると消える：個人情報非保存方針）
    loadSessionState() {
      try {
        const raw = sessionStorage.getItem(STORAGE_KEYS.sessionState);
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
      return {
        hasStarted: false,
        currentJaText: '',
        currentSpeakText: '',
        currentPresetItemId: null,
        currentConfirmedInfo: null,
        verified: false,
        lastVisitorResponse: null,
      };
    },

    saveSessionState(stateObj) {
      try {
        sessionStorage.setItem(STORAGE_KEYS.sessionState, JSON.stringify(stateObj));
      } catch {
        // ignore
      }
    },

    clearSessionState() {
      try {
        sessionStorage.removeItem(STORAGE_KEYS.sessionState);
      } catch {
        // ignore
      }
    },

    isOffline() {
      return Boolean(KB.prefs.offlineMode) || !navigator.onLine;
    },

    registerServiceWorker() {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
    },

    async checkHealth() {
      if (KB.isOffline()) {
        KB.health = { speechConfigured: false, translatorConfigured: false };
        return KB.health;
      }
      try {
        const res = await fetch('/api/health');
        if (res.ok) {
          const data = await res.json();
          KB.health = {
            speechConfigured: Boolean(data.speechConfigured),
            translatorConfigured: Boolean(data.translatorConfigured),
          };
        }
      } catch {
        KB.health = { speechConfigured: false, translatorConfigured: false };
      }
      return KB.health;
    },

    async fetchPresetList() {
      if (!KB.isOffline()) {
        try {
          const res = await fetch('/api/presets');
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.presets) && data.presets.length > 0) {
              KB.presetList = data.presets;
              return KB.presetList;
            }
          }
        } catch {
          // fallback
        }
      }
      KB.presetList = [
        { id: 'opencampus', icon: '🏫', name: { ja: 'オープンキャンパス受付' } },
        { id: 'library', icon: '📚', name: { ja: '図書館カウンター受付' } },
        { id: 'event', icon: '🎪', name: { ja: '学園祭・地域イベント受付' } },
      ];
      return KB.presetList;
    },

    async loadPreset(presetId = KB.prefs.presetId) {
      const id = presetId || 'opencampus';
      let loaded = null;

      if (!KB.isOffline()) {
        try {
          const res = await fetch(`/presets/${encodeURIComponent(id)}.json`);
          if (res.ok) {
            loaded = await res.json();
            try {
              localStorage.setItem(STORAGE_KEYS.presetCachePrefix + id, JSON.stringify(loaded));
            } catch {
              // ignore
            }
          }
        } catch {
          // fallback to cache
        }
      }

      if (!loaded) {
        try {
          const cached = localStorage.getItem(STORAGE_KEYS.presetCachePrefix + id);
          if (cached) loaded = JSON.parse(cached);
        } catch {
          // ignore
        }
      }

      KB.presetData = loaded || FALLBACK_PRESET;
      KB.savePrefs({ presetId: KB.presetData.id || id });
      return KB.presetData;
    },

    formatEasyJapaneseHtml(rawText) {
      let text = KB.escapeHtml(rawText);
      const replacements = [
        [/お進みください/g, 'いってください'],
        [/お待ちください/g, 'まってください'],
        [/ご確認ください/g, '<ruby>見<rt>み</rt></ruby>て ください'],
        [/ご利用いただけます/g, 'つかえます'],
        [/ご提示ください/g, '<ruby>見<rt>み</rt></ruby>せて ください'],
        [/受付/g, '<ruby>受付<rt>うけつけ</rt></ruby>'],
        [/会場/g, '<ruby>場所<rt>ばしょ</rt></ruby>'],
        [/集合時間/g, '<ruby>集<rt>あつ</rt></ruby>まる <ruby>時間<rt>じかん</rt></ruby>'],
        [/時間/g, '<ruby>時間<rt>じかん</rt></ruby>'],
        [/場所/g, '<ruby>場所<rt>ばしょ</rt></ruby>'],
        [/号館/g, '<ruby>号館<rt>ごうかん</rt></ruby>'],
        [/階/g, '<ruby>階<rt>かい</rt></ruby>'],
        [/飲み物/g, '<ruby>飲<rt>の</rt></ruby>み<ruby>物<rt>もの</rt></ruby>'],
        [/持ち物/g, '<ruby>持<rt>も</rt></ruby>ち<ruby>物<rt>もの</rt></ruby>'],
        [/無料/g, '<ruby>無料<rt>むりょう</rt></ruby>（0えん）'],
        [/整理券/g, '<ruby>整理券<rt>せいりけん</rt></ruby>'],
        [/図書館/g, '<ruby>図書館<rt>としょかん</rt></ruby>'],
        [/返却/g, '<ruby>返却<rt>へんきゃく</rt></ruby>'],
      ];
      replacements.forEach(([pattern, replacement]) => {
        text = text.replace(pattern, replacement);
      });
      return text;
    },

    localizeShortValue(val, lang) {
      if (!val || lang === 'ja' || lang === 'easy-ja') return val;
      let out = val;
      if (lang === 'en') {
        out = out
          .replace(/(\d+)号館/g, 'Building $1 ')
          .replace(/(\d+)階/g, '$1F')
          .replace(/(\d+)時(\d+)分/g, '$1:$2')
          .replace(/(\d+)時/g, '$1:00')
          .replace(/参加無料|無料/g, 'Free')
          .replace(/パンフレット/g, 'Pamphlet')
          .replace(/飲み物/g, 'Drink')
          .replace(/学生証/g, 'Student ID')
          .replace(/利用カード/g, 'Library Card')
          .replace(/整理券/g, 'Numbered Ticket')
          .replace(/受付完了/g, 'Check-in Done')
          .replace(/総合受付/g, 'Main Reception')
          .replace(/総合カウンター/g, 'Service Desk')
          .replace(/体験授業会場/g, 'Trial Lesson Room')
          .replace(/随時受付/g, 'Open Anytime')
          .replace(/予約不要/g, 'No Reservation Needed')
          .replace(/\s+/g, ' ')
          .trim();
      } else if (lang === 'zh') {
        out = out
          .replace(/(\d+)号館/g, '$1号楼')
          .replace(/(\d+)階/g, '$1楼')
          .replace(/(\d+)時(\d+)分/g, '$1:$2')
          .replace(/(\d+)時/g, '$1:00')
          .replace(/参加無料|無料/g, '免费')
          .replace(/パンフレット/g, '宣传册')
          .replace(/飲み物/g, '饮料')
          .replace(/学生証/g, '学生证')
          .replace(/利用カード/g, '借书证')
          .replace(/整理券/g, '排队券')
          .replace(/受付完了/g, '报到完成')
          .replace(/総合受付/g, '综合接待处')
          .replace(/総合カウンター/g, '综合服务台')
          .replace(/体験授業会場/g, '体验课程会场')
          .replace(/随時受付/g, '随时受理')
          .replace(/予約不要/g, '无需预约')
          .trim();
      }
      return out;
    },

    extractKeyInfoCandidates(jaText) {
      if (!jaText) return { detected: false, time: '', place: '', note: '' };
      const timeMatch = jaText.match(/(\d{1,2}\s*[:：]\s*\d{2}|\d{1,2}時(?:\d{1,2}分)?|\d+週間|\d+分(?:後|前)?)/);
      const placeMatch = jaText.match(/(\d+号館\s*\d*階?|\d+階(?:[^\s、。]{0,8})?|体育館|屋内ホール|カウンター|中庭|閲覧室|相談コーナー)/);
      const noteKeywords = [];
      if (/無料|0円/.test(jaText)) noteKeywords.push('無料');
      const priceMatch = jaText.match(/\d{2,5}円/);
      if (priceMatch) noteKeywords.push(priceMatch[0]);
      if (/パンフレット/.test(jaText)) noteKeywords.push('パンフレット');
      if (/飲み物/.test(jaText)) noteKeywords.push('飲み物');
      if (/学生証/.test(jaText)) noteKeywords.push('学生証');
      if (/利用カード|カード/.test(jaText)) noteKeywords.push('利用カード');
      if (/整理券/.test(jaText)) noteKeywords.push('整理券');

      const time = timeMatch ? timeMatch[1].replace(/\s+/g, '') : '';
      const place = placeMatch ? placeMatch[1].trim() : '';
      const note = noteKeywords.join('・');
      return {
        detected: Boolean(time || place || note),
        time,
        place,
        note,
      };
    },

    async fetchSpeechToken() {
      const res = await fetch('/api/speech/token', { method: 'POST' });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Azureトークン取得失敗');
      }
      return res.json();
    },

    fallbackSpeak(text, lang) {
      if (!('speechSynthesis' in window) || !text) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const langMap = { ja: 'ja-JP', 'easy-ja': 'ja-JP', en: 'en-US', zh: 'zh-CN' };
      utterance.lang = langMap[lang] || 'ja-JP';
      if (lang === 'easy-ja') utterance.rate = 0.86;
      window.speechSynthesis.speak(utterance);
    },

    async speakText(text, lang = KB.prefs.lang, { force = false } = {}) {
      if ((!KB.prefs.ttsEnabled && !force) || !text) return;
      const sdk = window.SpeechSDK;
      if (sdk && KB.health.speechConfigured && !KB.isOffline()) {
        try {
          const { token, region } = await KB.fetchSpeechToken();
          const speechConfig = sdk.SpeechConfig.fromAuthorizationToken(token, region);
          speechConfig.speechSynthesisVoiceName = AZURE_VOICE_MAP[lang] || AZURE_VOICE_MAP.ja;
          const audioConfig = sdk.AudioConfig.fromDefaultSpeakerOutput();
          const synthesizer = new sdk.SpeechSynthesizer(speechConfig, audioConfig);

          synthesizer.speakTextAsync(
            text,
            () => synthesizer.close(),
            () => {
              synthesizer.close();
              KB.fallbackSpeak(text, lang);
            }
          );
          return;
        } catch {
          // fallback
        }
      }
      KB.fallbackSpeak(text, lang);
    },

    async translateText(text, targetLang) {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, targetLang }),
      });
      return res.json();
    },

    // 匿名メトリクス
    loadLocalMetrics() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.localMetrics);
        if (raw) return { ...DEFAULT_METRICS, ...JSON.parse(raw) };
      } catch {
        // ignore
      }
      return { ...DEFAULT_METRICS };
    },

    recordMetricEvent(type, extra = {}) {
      const local = KB.loadLocalMetrics();
      if (type === 'verified') local.verifiedCount += 1;
      if (type === 'repeat') local.repeatRequests += 1;
      if (type === 'session_complete' && Number.isFinite(extra.durationSec)) {
        local.sessionsCompleted += 1;
        local.totalSessionDurationSec += extra.durationSec;
      }
      try {
        localStorage.setItem(STORAGE_KEYS.localMetrics, JSON.stringify(local));
      } catch {
        // ignore
      }
      if (!KB.isOffline()) {
        fetch('/api/metrics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, ...extra }),
        }).catch(() => {});
      }
    },

    async fetchMetrics() {
      const local = KB.loadLocalMetrics();
      local.avgDurationSec =
        local.sessionsCompleted > 0
          ? Math.round((local.totalSessionDurationSec / local.sessionsCompleted) * 10) / 10
          : 0;

      if (!KB.isOffline()) {
        try {
          const res = await fetch('/api/metrics');
          if (res.ok) return await res.json();
        } catch {
          // fallback
        }
      }
      return local;
    },

    async resetMetrics() {
      try {
        localStorage.removeItem(STORAGE_KEYS.localMetrics);
      } catch {
        // ignore
      }
      if (!KB.isOffline()) {
        await fetch('/api/metrics', { method: 'DELETE' }).catch(() => {});
      }
    },

    downloadMetricsCsv(data) {
      const rows = [
        ['項目', '値'],
        ['計測開始日時', data.startedAt || new Date().toISOString()],
        ['案内完了セッション数', data.sessionsCompleted || 0],
        ['平均案内時間（秒）', data.avgDurationSec || 0],
        ['再説明要求回数', data.repeatRequests || 0],
        ['重要事項照合確定回数', data.verifiedCount || 0],
        ['Azure Speech トークン発行回数', data.speechTokenRequests || 0],
        ['翻訳API呼び出し回数', data.translateRequests || 0],
        ['翻訳API処理文字数', data.translateChars || 0],
      ];
      const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kotoba-bridge-metrics-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    },

    // 共通トップナビの初期化（言語ピル・対面・オフラインバナー）
    bindSharedHeader({ onLangChange, onFaceToggle, onStatusUpdate } = {}) {
      const langPills = document.querySelectorAll('.lang-pill');
      const syncLangPills = () => {
        langPills.forEach((btn) => {
          const active = btn.dataset.lang === KB.prefs.lang;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
      };
      syncLangPills();

      langPills.forEach((btn) => {
        btn.addEventListener('click', () => {
          KB.savePrefs({ lang: btn.dataset.lang });
          syncLangPills();
          if (onLangChange) onLangChange(KB.prefs.lang);
        });
      });

      const faceBtn = document.getElementById('faceToFaceBtn');
      const syncFaceBtn = () => {
        if (!faceBtn) return;
        const on = Boolean(KB.prefs.faceToFaceMode);
        faceBtn.classList.toggle('active', on);
        faceBtn.setAttribute('aria-pressed', String(on));
        faceBtn.textContent = on ? '🔄 対面 ON' : '🔄 対面';
      };
      syncFaceBtn();

      if (faceBtn) {
        faceBtn.addEventListener('click', () => {
          KB.savePrefs({ faceToFaceMode: !KB.prefs.faceToFaceMode });
          syncFaceBtn();
          KB.updateGlobalBanner();
          if (onFaceToggle) onFaceToggle(KB.prefs.faceToFaceMode);
        });
      }

      const presetPill = document.getElementById('headerPresetLabel');
      if (presetPill && KB.presetData) {
        presetPill.textContent = `${KB.presetData.icon || '🏫'} ${KB.presetData.name?.ja || KB.presetData.id}`;
      }

      window.addEventListener('online', () => {
        KB.updateGlobalBanner();
        if (onStatusUpdate) onStatusUpdate();
      });
      window.addEventListener('offline', () => {
        KB.updateGlobalBanner();
        if (onStatusUpdate) onStatusUpdate();
      });

      KB.updateGlobalBanner();
    },

    updateGlobalBanner() {
      const banner = document.getElementById('statusBanner');
      if (!banner) return;
      if (KB.isOffline()) {
        banner.textContent = '⚠ 通信不調／オフラインモード：端末内の定型案内カードと案内地図はそのまま使えます。';
        banner.classList.remove('hidden');
      } else if (KB.prefs.faceToFaceMode) {
        banner.textContent = '🔄 対面モード ON：来訪者エリアが相手向きに180度反転しています。';
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    },
  };

  global.KotobaBridge = KB;
})(window);