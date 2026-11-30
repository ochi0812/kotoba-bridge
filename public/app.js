const PRESET_GUIDES = [
  {
    id: 'checkin-done',
    icon: '✅',
    title: '受付完了・次の案内へ',
    ja: '受付は完了しました。次の案内場所へお進みください。',
    'easy-ja': 'うけつけは おわりました。つぎの ばしょへ いってください。',
    'easy-ja-html':
      '<ruby>受付<rt>うけつけ</rt></ruby>は おわりました。<ruby>次<rt>つぎ</rt></ruby>の <ruby>場所<rt>ばしょ</rt></ruby>へ いってください。',
    en: 'Check-in is complete. Please proceed to the next location.',
    zh: '报到已完成，请前往下一个引导地点。',
  },
  {
    id: 'time-place',
    icon: '📍',
    title: '集合時刻と会場案内',
    ja: '集合時間は10時30分、会場は1号館2階です。',
    'easy-ja': 'あつまる じかんは 10じ30ぷん です。ばしょは 1ごうかん の 2かい です。',
    'easy-ja-html':
      '<ruby>集<rt>あつ</rt></ruby>まる <ruby>時間<rt>じかん</rt></ruby>は 10<ruby>時<rt>じ</rt></ruby>30<ruby>分<rt>ぷん</rt></ruby> です。<ruby>場所<rt>ばしょ</rt></ruby>は 1<ruby>号館<rt>ごうかん</rt></ruby> の 2<ruby>階<rt>かい</rt></ruby> です。',
    en: 'Gathering time is 10:30 AM, and the venue is Building 1, 2nd Floor.',
    zh: '集合时间为10点30分，会场在1号楼2楼。',
  },
  {
    id: 'belongings',
    icon: '🎒',
    title: '持ち物・資料のご案内',
    ja: 'パンフレットと飲み物をお持ちください。',
    'easy-ja': 'パンフレット と のみもの を もって きてください。',
    'easy-ja-html':
      'パンフレット と <ruby>飲<rt>の</rt></ruby>み<ruby>物<rt>もの</rt></ruby> を <ruby>持<rt>も</rt></ruby>って きてください。',
    en: 'Please bring the pamphlet and a drink.',
    zh: '请携带宣传册和饮料。',
  },
];

const VISITOR_CONFIRM_CARDS = [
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
  },
  {
    id: 'where-next',
    icon: '🗺️',
    ja: '次に行く場所を確認したい',
    'easy-ja': 'つぎに いく ばしょを みたい',
    'easy-ja-html':
      '<ruby>次<rt>つぎ</rt></ruby>に <ruby>行<rt>い</rt></ruby>く <ruby>場所<rt>ばしょ</rt></ruby>を <ruby>見<rt>み</rt></ruby>たい（<ruby>地図<rt>ちず</rt></ruby>）',
    en: 'Where do I go next? (Map)',
    zh: '我想确认下一个去哪里（地图）',
    opensMap: true,
  },
];

const MAP_TEXT_BY_LANG = {
  ja: '現在地は【総合受付（1号館1階）】です。体験授業の会場は階段・エレベーターで2階へお進みください。',
  'easy-ja':
    'いま いる ところは【1ごうかん 1かい の うけつけ】です。たいけんじゅぎょう は 2かい に いきます。',
  en: 'You are here: [Main Reception, Building 1, 1st Floor]. Please take the stairs or elevator to the 2nd floor for the trial lesson.',
  zh: '您现在的位置是【1号楼1楼 综合接待处】。体验课程会场请乘电梯或走楼梯前往2楼。',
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

const state = {
  lang: 'ja',
  ttsEnabled: true,
  offlineMode: false,
  faceToFaceMode: false,
  speechConfigured: false,
  currentJaText: '',
  verified: false,
  isListening: false,
  usingAzureMic: false,
};

const el = {
  languageSelect: document.getElementById('languageSelect'),
  faceToFaceBtn: document.getElementById('faceToFaceBtn'),
  openMapBtn: document.getElementById('openMapBtn'),
  ttsToggleBtn: document.getElementById('ttsToggleBtn'),
  offlineToggleBtn: document.getElementById('offlineToggleBtn'),
  statusBanner: document.getElementById('statusBanner'),
  verifyBadge: document.getElementById('verifyBadge'),
  mainCaption: document.getElementById('mainCaption'),
  subCaption: document.getElementById('subCaption'),
  infoTime: document.getElementById('infoTime'),
  infoPlace: document.getElementById('infoPlace'),
  infoNote: document.getElementById('infoNote'),
  confirmInfoBtn: document.getElementById('confirmInfoBtn'),
  speakBtn: document.getElementById('speakBtn'),
  staffTextInput: document.getElementById('staffTextInput'),
  sendTextBtn: document.getElementById('sendTextBtn'),
  micBtn: document.getElementById('micBtn'),
  presetCards: document.getElementById('presetCards'),
  visitorCards: document.getElementById('visitorCards'),
  visitorResponseBox: document.getElementById('visitorResponseBox'),
  mapModal: document.getElementById('mapModal'),
  mapGuideText: document.getElementById('mapGuideText'),
  closeMapBtn: document.getElementById('closeMapBtn'),
  closeMapBottomBtn: document.getElementById('closeMapBottomBtn'),
  speakMapBtn: document.getElementById('speakMapBtn'),
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 自由入力テキスト向けの簡易「やさしい日本語（言い換え＋ふりがな）」変換
function formatEasyJapaneseHtml(rawText) {
  let text = escapeHtml(rawText);
  const replacements = [
    [/お進みください/g, 'いってください'],
    [/お待ちください/g, 'まってください'],
    [/ご確認ください/g, '<ruby>見<rt>み</rt></ruby>て ください'],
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
  ];
  replacements.forEach(([pattern, replacement]) => {
    text = text.replace(pattern, replacement);
  });
  return text;
}

function updateStatusBanner() {
  if (state.offlineMode || !navigator.onLine) {
    el.statusBanner.textContent =
      '通信不調／オフラインモード：端末内の定型案内カード・確認カード・案内地図を利用できます。';
    el.statusBanner.classList.add('offline');
    return;
  }
  el.statusBanner.classList.remove('offline');
  const speechNote = state.speechConfigured
    ? 'Azure AI Speech 連携対応'
    : 'フォールバックモード（Azure未設定・定型カード／ブラウザ音声）';
  const faceNote = state.faceToFaceMode ? '・対面反転ON' : '';
  el.statusBanner.textContent = `オンライン（${speechNote}${faceNote}）・個人情報入力は不要です。`;
}

function setVerifiedStatus(verified) {
  state.verified = verified;
  if (verified) {
    el.verifyBadge.textContent = '照合済み';
    el.verifyBadge.className = 'badge badge-verified';
  } else {
    el.verifyBadge.textContent = '要確認（照合待ち）';
    el.verifyBadge.className = 'badge badge-neutral';
  }
}

async function fetchSpeechToken() {
  const res = await fetch('/api/speech/token', { method: 'POST' });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Azureトークン取得失敗');
  }
  return res.json();
}

function fallbackSpeak(text, lang) {
  if (!('speechSynthesis' in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const langMap = {
    ja: 'ja-JP',
    'easy-ja': 'ja-JP',
    en: 'en-US',
    zh: 'zh-CN',
  };
  utterance.lang = langMap[lang] || 'ja-JP';
  if (lang === 'easy-ja') {
    utterance.rate = 0.88; // やさしい日本語は少しゆっくり読み上げ
  }
  window.speechSynthesis.speak(utterance);
}

async function speakText(text, lang) {
  if (!state.ttsEnabled || !text) return;

  const sdk = window.SpeechSDK;
  if (sdk && state.speechConfigured && !state.offlineMode && navigator.onLine) {
    try {
      const { token, region } = await fetchSpeechToken();
      const speechConfig = sdk.SpeechConfig.fromAuthorizationToken(token, region);
      speechConfig.speechSynthesisVoiceName =
        AZURE_VOICE_MAP[lang] || AZURE_VOICE_MAP.ja;
      const audioConfig = sdk.AudioConfig.fromDefaultSpeakerOutput();
      const synthesizer = new sdk.SpeechSynthesizer(speechConfig, audioConfig);

      synthesizer.speakTextAsync(
        text,
        () => synthesizer.close(),
        (err) => {
          console.warn('Azure TTS error, fallback to browser:', err);
          synthesizer.close();
          fallbackSpeak(text, lang);
        }
      );
      return;
    } catch (err) {
      console.warn('Azure TTS token error, fallback to browser:', err);
    }
  }

  fallbackSpeak(text, lang);
}

async function displayMessage(jaText, { verified = false, presetItem = null, shouldSpeak = true } = {}) {
  state.currentJaText = jaText;
  setVerifiedStatus(verified);

  if (state.lang === 'ja') {
    el.mainCaption.textContent = jaText;
    el.subCaption.textContent = '';
    if (shouldSpeak) await speakText(jaText, 'ja');
    return;
  }

  if (state.lang === 'easy-ja') {
    if (presetItem && presetItem['easy-ja-html']) {
      el.mainCaption.innerHTML = presetItem['easy-ja-html'];
      el.subCaption.textContent = `もとの文: ${jaText}`;
      if (shouldSpeak) await speakText(presetItem['easy-ja'] || jaText, 'easy-ja');
      return;
    }
    el.mainCaption.innerHTML = formatEasyJapaneseHtml(jaText);
    el.subCaption.textContent = `もとの文: ${jaText}`;
    if (shouldSpeak) await speakText(jaText, 'easy-ja');
    return;
  }

  if (presetItem && presetItem[state.lang]) {
    el.mainCaption.textContent = presetItem[state.lang];
    el.subCaption.textContent = `原文（日本語）: ${jaText}`;
    if (shouldSpeak) await speakText(presetItem[state.lang], state.lang);
    return;
  }

  if (state.offlineMode || !navigator.onLine) {
    el.mainCaption.textContent = `[オフライン・原文表示] ${jaText}`;
    el.subCaption.textContent = '通信不調のため翻訳を省略し、原文を表示しています。';
    if (shouldSpeak) await speakText(jaText, 'ja');
    return;
  }

  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: jaText, targetLang: state.lang }),
    });
    const data = await res.json();
    const translated = data.translatedText || jaText;
    el.mainCaption.textContent = translated;
    el.subCaption.textContent = `原文（日本語）: ${jaText}`;
    if (shouldSpeak) await speakText(translated, state.lang);
  } catch {
    el.mainCaption.textContent = jaText;
    el.subCaption.textContent = '翻訳取得に失敗したため日本語を表示しています。';
    if (shouldSpeak) await speakText(jaText, 'ja');
  }
}

function renderPresetCards() {
  el.presetCards.innerHTML = '';
  PRESET_GUIDES.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-card';
    const titleContent =
      state.lang === 'easy-ja' && item['easy-ja-html']
        ? item['easy-ja-html']
        : escapeHtml(item[state.lang] || item.ja);

    btn.innerHTML = `
      <span class="card-icon" aria-hidden="true">${item.icon}</span>
      <span class="card-title">${titleContent}</span>
      <span class="card-sub">${escapeHtml(item.title)}</span>
    `;
    btn.addEventListener('click', () => {
      displayMessage(item.ja, { verified: true, presetItem: item });
    });
    el.presetCards.appendChild(btn);
  });
}

function renderVisitorCards() {
  el.visitorCards.innerHTML = '';
  VISITOR_CONFIRM_CARDS.forEach((card) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-card';
    const titleContent =
      state.lang === 'easy-ja' && card['easy-ja-html']
        ? card['easy-ja-html']
        : escapeHtml(card[state.lang] || card.ja);

    btn.innerHTML = `
      <span class="card-icon" aria-hidden="true">${card.icon}</span>
      <span class="card-title">${titleContent}</span>
      <span class="card-sub">${escapeHtml(card.ja)}</span>
    `;
    btn.addEventListener('click', () => {
      document
        .querySelectorAll('#visitorCards .choice-card')
        .forEach((c) => c.classList.remove('selected'));
      btn.classList.add('selected');
      el.visitorResponseBox.textContent = `来訪者の意思表示：${card.icon} ${card.ja}（${card[state.lang] || card.ja}）`;
      if (card.opensMap) {
        openMapModal();
      }
    });
    el.visitorCards.appendChild(btn);
  });
}

function openMapModal() {
  el.mapGuideText.textContent = MAP_TEXT_BY_LANG[state.lang] || MAP_TEXT_BY_LANG.ja;
  el.mapModal.classList.remove('hidden');
}

function closeMapModal() {
  el.mapModal.classList.add('hidden');
}

let browserRecognition = null;
let azureTranslationRecognizer = null;

function setupBrowserSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return;

  browserRecognition = new SpeechRecognition();
  browserRecognition.lang = 'ja-JP';
  browserRecognition.interimResults = false;

  browserRecognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    el.staffTextInput.value = transcript;
    displayMessage(transcript, { verified: false });
  };

  browserRecognition.onend = () => {
    state.isListening = false;
    state.usingAzureMic = false;
    el.micBtn.textContent = 'マイク開始';
  };
}

async function startAzureTranslationMic() {
  const sdk = window.SpeechSDK;
  if (!sdk) throw new Error('SpeechSDK 未読み込み');

  const { token, region } = await fetchSpeechToken();
  const translationConfig = sdk.SpeechTranslationConfig.fromAuthorizationToken(token, region);
  translationConfig.speechRecognitionLanguage = 'ja-JP';
  translationConfig.addTargetLanguage('en');
  translationConfig.addTargetLanguage('zh-Hans');

  const audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput();
  const recognizer = new sdk.TranslationRecognizer(translationConfig, audioConfig);

  recognizer.recognizing = (_s, e) => {
    if (e.result.reason === sdk.ResultReason.TranslatingSpeech) {
      const interimJa = e.result.text || '';
      const targetKey = AZURE_TARGET_LANG[state.lang];
      const interimTranslated = targetKey ? e.result.translations.get(targetKey) : '';
      if (state.lang === 'ja') {
        el.mainCaption.textContent = interimJa || '認識中...';
      } else if (state.lang === 'easy-ja') {
        el.mainCaption.innerHTML = formatEasyJapaneseHtml(interimJa || '認識中...');
        el.subCaption.textContent = `もとの文: ${interimJa}`;
      } else {
        el.mainCaption.textContent = interimTranslated || interimJa || '翻訳中...';
        el.subCaption.textContent = `原文（認識中）: ${interimJa}`;
      }
      setVerifiedStatus(false);
    }
  };

  recognizer.recognized = (_s, e) => {
    if (e.result.reason === sdk.ResultReason.TranslatedSpeech && e.result.text) {
      const finalJa = e.result.text;
      el.staffTextInput.value = finalJa;
      const targetKey = AZURE_TARGET_LANG[state.lang];
      const translated = targetKey ? e.result.translations.get(targetKey) : finalJa;

      state.currentJaText = finalJa;
      setVerifiedStatus(false);

      if (state.lang === 'ja') {
        el.mainCaption.textContent = finalJa;
        el.subCaption.textContent = '';
        speakText(finalJa, 'ja');
      } else if (state.lang === 'easy-ja') {
        el.mainCaption.innerHTML = formatEasyJapaneseHtml(finalJa);
        el.subCaption.textContent = `もとの文: ${finalJa}`;
        speakText(finalJa, 'easy-ja');
      } else {
        el.mainCaption.textContent = translated || finalJa;
        el.subCaption.textContent = `原文（日本語）: ${finalJa}`;
        speakText(translated || finalJa, state.lang);
      }
    }
  };

  return new Promise((resolve, reject) => {
    recognizer.recognizeOnceAsync(
      (result) => {
        recognizer.close();
        azureTranslationRecognizer = null;
        if (result.reason === sdk.ResultReason.NoMatch) {
          el.mainCaption.textContent = '音声が聞き取れませんでした。もう一度お試しください。';
        }
        resolve();
      },
      (err) => {
        recognizer.close();
        azureTranslationRecognizer = null;
        reject(err);
      }
    );
    azureTranslationRecognizer = recognizer;
  });
}

async function stopMic() {
  if (azureTranslationRecognizer) {
    try {
      azureTranslationRecognizer.close();
    } catch {
      // ignore
    }
    azureTranslationRecognizer = null;
  }
  if (browserRecognition && state.usingAzureMic === false) {
    try {
      browserRecognition.stop();
    } catch {
      // ignore
    }
  }
  state.isListening = false;
  state.usingAzureMic = false;
  el.micBtn.textContent = 'マイク開始';
}

el.languageSelect.addEventListener('change', (e) => {
  state.lang = e.target.value;
  renderPresetCards();
  renderVisitorCards();
  if (!el.mapModal.classList.contains('hidden')) {
    el.mapGuideText.textContent = MAP_TEXT_BY_LANG[state.lang] || MAP_TEXT_BY_LANG.ja;
  }
  if (state.currentJaText) {
    const matchedPreset = PRESET_GUIDES.find((p) => p.ja === state.currentJaText) || null;
    displayMessage(state.currentJaText, {
      verified: state.verified,
      presetItem: matchedPreset,
    });
  }
});

el.faceToFaceBtn.addEventListener('click', () => {
  state.faceToFaceMode = !state.faceToFaceMode;
  document.body.classList.toggle('face-to-face-mode', state.faceToFaceMode);
  el.faceToFaceBtn.classList.toggle('active', state.faceToFaceMode);
  el.faceToFaceBtn.setAttribute('aria-pressed', String(state.faceToFaceMode));
  el.faceToFaceBtn.textContent = `対面モード: ${state.faceToFaceMode ? 'ON' : 'OFF'}`;
  updateStatusBanner();
});

el.openMapBtn.addEventListener('click', openMapModal);
el.closeMapBtn.addEventListener('click', closeMapModal);
el.closeMapBottomBtn.addEventListener('click', closeMapModal);
el.mapModal.addEventListener('click', (e) => {
  if (e.target === el.mapModal) closeMapModal();
});
el.speakMapBtn.addEventListener('click', () => {
  speakText(el.mapGuideText.textContent, state.lang);
});

el.ttsToggleBtn.addEventListener('click', () => {
  state.ttsEnabled = !state.ttsEnabled;
  el.ttsToggleBtn.setAttribute('aria-pressed', String(state.ttsEnabled));
  el.ttsToggleBtn.textContent = `読み上げ: ${state.ttsEnabled ? 'ON' : 'OFF'}`;
  if (!state.ttsEnabled && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
});

el.offlineToggleBtn.addEventListener('click', () => {
  state.offlineMode = !state.offlineMode;
  el.offlineToggleBtn.setAttribute('aria-pressed', String(state.offlineMode));
  el.offlineToggleBtn.classList.toggle('active', state.offlineMode);
  el.offlineToggleBtn.textContent = `通信不調モード: ${state.offlineMode ? 'ON' : 'OFF'}`;
  updateStatusBanner();
});

el.sendTextBtn.addEventListener('click', () => {
  const text = el.staffTextInput.value.trim();
  if (!text) return;
  displayMessage(text, { verified: false });
});

el.confirmInfoBtn.addEventListener('click', () => {
  const timeVal = el.infoTime.value.trim();
  const placeVal = el.infoPlace.value.trim();
  const noteVal = el.infoNote.value.trim();
  const parts = [];
  if (timeVal) parts.push(`時刻: ${timeVal}`);
  if (placeVal) parts.push(`場所: ${placeVal}`);
  if (noteVal) parts.push(`案内・持ち物: ${noteVal}`);

  const summary =
    parts.length > 0
      ? `【確定案内】${parts.join(' / ')}`
      : state.currentJaText || '案内内容を確認しました。';

  displayMessage(summary, { verified: true });
});

el.speakBtn.addEventListener('click', () => {
  const plainText = el.mainCaption.innerText || el.mainCaption.textContent;
  if (plainText) {
    speakText(plainText, state.lang);
  }
});

el.micBtn.addEventListener('click', async () => {
  if (state.isListening) {
    await stopMic();
    return;
  }

  state.isListening = true;
  el.micBtn.textContent = 'マイク停止';

  if (state.speechConfigured && !state.offlineMode && navigator.onLine && window.SpeechSDK) {
    try {
      state.usingAzureMic = true;
      await startAzureTranslationMic();
      state.isListening = false;
      state.usingAzureMic = false;
      el.micBtn.textContent = 'マイク開始';
      return;
    } catch (err) {
      console.warn('Azure Speech 認識に失敗したためブラウザ音声認識へ切替:', err);
      state.usingAzureMic = false;
    }
  }

  if (browserRecognition) {
    browserRecognition.start();
  } else {
    state.isListening = false;
    el.micBtn.textContent = 'マイク開始';
    alert('このブラウザでは音声認識が利用できません。テキスト入力をご利用ください。');
  }
});

window.addEventListener('online', updateStatusBanner);
window.addEventListener('offline', updateStatusBanner);

async function init() {
  renderPresetCards();
  renderVisitorCards();
  setupBrowserSpeechRecognition();
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    state.speechConfigured = Boolean(data.speechConfigured);
  } catch {
    state.speechConfigured = false;
  }
  updateStatusBanner();
}

init();
