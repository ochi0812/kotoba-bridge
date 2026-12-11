(async function () {
  const KB = window.KotobaBridge;
  KB.loadPrefs();
  KB.applyGlobalVisualPrefs();
  KB.registerServiceWorker();

  const session = KB.loadSessionState();
  let isListening = false;
  let usingAzureMic = false;
  let browserRecognition = null;
  let azureTranslationRecognizer = null;

  const el = {
    verifyBadge: document.getElementById('verifyBadge'),
    speakBtn: document.getElementById('speakBtn'),
    nextVisitorBtn: document.getElementById('nextVisitorBtn'),
    emptyStageGuide: document.getElementById('emptyStageGuide'),
    mainCaption: document.getElementById('mainCaption'),
    subCaption: document.getElementById('subCaption'),
    keyInfoSummary: document.getElementById('keyInfoSummary'),
    summaryTimeWrap: document.getElementById('summaryTimeWrap'),
    summaryPlaceWrap: document.getElementById('summaryPlaceWrap'),
    summaryNoteWrap: document.getElementById('summaryNoteWrap'),
    summaryTimeLabel: document.getElementById('summaryTimeLabel'),
    summaryPlaceLabel: document.getElementById('summaryPlaceLabel'),
    summaryNoteLabel: document.getElementById('summaryNoteLabel'),
    summaryTimeVal: document.getElementById('summaryTimeVal'),
    summaryPlaceVal: document.getElementById('summaryPlaceVal'),
    summaryNoteVal: document.getElementById('summaryNoteVal'),
    visitorPromptLabel: document.getElementById('visitorPromptLabel'),
    visitorCards: document.getElementById('visitorCards'),
    visitorResponseBar: document.getElementById('visitorResponseBar'),
    visitorResponseText: document.getElementById('visitorResponseText'),
    presetCountBadge: document.getElementById('presetCountBadge'),
    presetCards: document.getElementById('presetCards'),
    staffTabs: document.querySelectorAll('.staff-tab'),
    verifyTabDot: document.getElementById('verifyTabDot'),
    detectCallout: document.getElementById('detectCallout'),
    jumpToVerifyBtn: document.getElementById('jumpToVerifyBtn'),
    micBtn: document.getElementById('micBtn'),
    staffTextInput: document.getElementById('staffTextInput'),
    sendTextBtn: document.getElementById('sendTextBtn'),
    infoTime: document.getElementById('infoTime'),
    infoPlace: document.getElementById('infoPlace'),
    infoNote: document.getElementById('infoNote'),
    confirmInfoBtn: document.getElementById('confirmInfoBtn'),
    clearInfoBtn: document.getElementById('clearInfoBtn'),
  };

  // タブ切り替え（定型カード / マイク・文字 / 照合）
  function switchStaffTab(tabName) {
    el.staffTabs.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    ['presets', 'speak', 'verify'].forEach((name) => {
      const panel = document.getElementById(`panel-${name}`);
      if (panel) panel.classList.toggle('hidden', name !== tabName);
    });
  }

  el.staffTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchStaffTab(btn.dataset.tab));
  });

  el.jumpToVerifyBtn.addEventListener('click', () => {
    switchStaffTab('verify');
    el.infoTime.focus();
  });

  function setVerifiedBadge(verified) {
    session.verified = verified;
    const ui = KB.UI_TEXT[KB.prefs.lang] || KB.UI_TEXT.ja;
    if (!session.hasStarted) {
      el.verifyBadge.textContent = ui.idleChip;
      el.verifyBadge.className = 'status-chip chip-idle';
      return;
    }
    if (verified) {
      el.verifyBadge.textContent = ui.verifiedChip;
      el.verifyBadge.className = 'status-chip chip-verified';
    } else {
      el.verifyBadge.textContent = ui.pendingChip;
      el.verifyBadge.className = 'status-chip chip-pending';
    }
  }

  function renderKeyInfoSummary(info, lang) {
    if (!info || (!info.time && !info.place && !info.note)) {
      el.keyInfoSummary.classList.add('hidden');
      return;
    }
    const ui = KB.UI_TEXT[lang] || KB.UI_TEXT.ja;
    el.summaryTimeLabel.textContent = ui.time;
    el.summaryPlaceLabel.textContent = ui.place;
    el.summaryNoteLabel.textContent = ui.note;

    if (info.time) {
      el.summaryTimeVal.textContent = KB.localizeShortValue(info.time, lang);
      el.summaryTimeWrap.classList.remove('hidden');
    } else {
      el.summaryTimeWrap.classList.add('hidden');
    }

    if (info.place) {
      el.summaryPlaceVal.textContent = KB.localizeShortValue(info.place, lang);
      el.summaryPlaceWrap.classList.remove('hidden');
    } else {
      el.summaryPlaceWrap.classList.add('hidden');
    }

    if (info.note) {
      el.summaryNoteVal.textContent = KB.localizeShortValue(info.note, lang);
      el.summaryNoteWrap.classList.remove('hidden');
    } else {
      el.summaryNoteWrap.classList.add('hidden');
    }

    el.keyInfoSummary.classList.remove('hidden');
  }

  function revealStage() {
    session.hasStarted = true;
    el.emptyStageGuide.classList.add('hidden');
    el.mainCaption.classList.remove('hidden');
  }

  function applyDetectedCandidates(jaText) {
    const res = KB.extractKeyInfoCandidates(jaText);
    if (res.detected) {
      if (res.time) el.infoTime.value = res.time;
      if (res.place) el.infoPlace.value = res.place;
      if (res.note) el.infoNote.value = res.note;
      el.verifyTabDot.classList.remove('hidden');
      el.detectCallout.classList.remove('hidden');
    }
  }

  async function displayMessage(
    jaText,
    { verified = false, presetItem = null, shouldSpeak = true, confirmedInfo = null } = {}
  ) {
    revealStage();
    const lang = KB.prefs.lang;
    session.currentJaText = jaText;
    session.currentPresetItemId = presetItem ? presetItem.id : null;
    session.currentConfirmedInfo = confirmedInfo;
    setVerifiedBadge(verified);
    renderKeyInfoSummary(confirmedInfo, lang);

    // 構造化「確定案内」（照合ボタンから）
    if (confirmedInfo && (confirmedInfo.time || confirmedInfo.place || confirmedInfo.note) && !presetItem) {
      const ui = KB.UI_TEXT[lang] || KB.UI_TEXT.ja;
      const parts = [];
      if (confirmedInfo.time) parts.push(`${ui.time.replace(/^[^\s]+\s/, '')}: ${KB.localizeShortValue(confirmedInfo.time, lang)}`);
      if (confirmedInfo.place) parts.push(`${ui.place.replace(/^[^\s]+\s/, '')}: ${KB.localizeShortValue(confirmedInfo.place, lang)}`);
      if (confirmedInfo.note) parts.push(`${ui.note.replace(/^[^\s]+\s/, '')}: ${KB.localizeShortValue(confirmedInfo.note, lang)}`);

      el.mainCaption.textContent = `${ui.confirmedTitle} ${parts.join(' / ')}`;
      if (lang === 'ja') {
        el.subCaption.classList.add('hidden');
      } else {
        el.subCaption.textContent = `原文（日本語）: ${jaText}`;
        el.subCaption.classList.remove('hidden');
      }
      session.currentSpeakText = parts.join('。');
      KB.saveSessionState(session);
      if (shouldSpeak) await KB.speakText(session.currentSpeakText, lang);
      return;
    }

    if (lang === 'ja') {
      el.mainCaption.textContent = jaText;
      el.subCaption.classList.add('hidden');
      session.currentSpeakText = jaText;
      KB.saveSessionState(session);
      if (shouldSpeak) await KB.speakText(jaText, 'ja');
      return;
    }

    if (lang === 'easy-ja') {
      if (presetItem && presetItem['easy-ja-html']) {
        el.mainCaption.innerHTML = presetItem['easy-ja-html'];
        el.subCaption.textContent = `もとの文: ${jaText}`;
        el.subCaption.classList.remove('hidden');
        session.currentSpeakText = presetItem['easy-ja'] || jaText;
      } else {
        el.mainCaption.innerHTML = KB.formatEasyJapaneseHtml(jaText);
        el.subCaption.textContent = `もとの文: ${jaText}`;
        el.subCaption.classList.remove('hidden');
        session.currentSpeakText = jaText;
      }
      KB.saveSessionState(session);
      if (shouldSpeak) await KB.speakText(session.currentSpeakText, 'easy-ja');
      return;
    }

    if (presetItem && presetItem[lang]) {
      el.mainCaption.textContent = presetItem[lang];
      el.subCaption.textContent = `原文（日本語）: ${jaText}`;
      el.subCaption.classList.remove('hidden');
      session.currentSpeakText = presetItem[lang];
      KB.saveSessionState(session);
      if (shouldSpeak) await KB.speakText(session.currentSpeakText, lang);
      return;
    }

    if (KB.isOffline()) {
      el.mainCaption.textContent = jaText;
      el.subCaption.textContent = '通信不調のため日本語の原文を表示しています（定型カードは翻訳済みです）。';
      el.subCaption.classList.remove('hidden');
      session.currentSpeakText = jaText;
      KB.saveSessionState(session);
      if (shouldSpeak) await KB.speakText(jaText, 'ja');
      return;
    }

    try {
      const data = await KB.translateText(jaText, lang);
      const translated = data.translatedText || jaText;
      el.mainCaption.textContent = translated;
      el.subCaption.textContent = `原文（日本語）: ${jaText}`;
      el.subCaption.classList.remove('hidden');
      session.currentSpeakText = data.isFallback ? jaText : translated;
      KB.saveSessionState(session);
      if (shouldSpeak) await KB.speakText(session.currentSpeakText, data.isFallback ? 'ja' : lang);
    } catch {
      el.mainCaption.textContent = jaText;
      el.subCaption.textContent = '翻訳取得に失敗したため日本語を表示しています。';
      el.subCaption.classList.remove('hidden');
      session.currentSpeakText = jaText;
      KB.saveSessionState(session);
      if (shouldSpeak) await KB.speakText(jaText, 'ja');
    }
  }

  function renderPresetCards() {
    const guides = KB.presetData?.presetGuides || [];
    el.presetCards.innerHTML = '';
    el.presetCountBadge.textContent = `(${guides.length})`;

    guides.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-card';
      btn.innerHTML = `
        <span class="preset-card-icon" aria-hidden="true">${KB.escapeHtml(item.icon || '📌')}</span>
        <span class="preset-card-body">
          <span class="preset-card-title">${KB.escapeHtml(item.title || '')}</span>
          <span class="preset-card-preview">${KB.escapeHtml(item.ja || '')}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        el.verifyTabDot.classList.add('hidden');
        el.detectCallout.classList.add('hidden');
        if (item.verify) {
          el.infoTime.value = item.verify.time || '';
          el.infoPlace.value = item.verify.place || '';
          el.infoNote.value = item.verify.note || '';
        } else {
          el.infoTime.value = '';
          el.infoPlace.value = '';
          el.infoNote.value = '';
        }
        displayMessage(item.ja, {
          verified: true,
          presetItem: item,
          confirmedInfo: item.verify || null,
        });
      });
      el.presetCards.appendChild(btn);
    });
  }

  function renderVisitorCards() {
    const lang = KB.prefs.lang;
    const ui = KB.UI_TEXT[lang] || KB.UI_TEXT.ja;
    el.visitorPromptLabel.textContent = ui.visitorPrompt;

    const cards = KB.presetData?.visitorCards || [];
    el.visitorCards.innerHTML = '';

    cards.forEach((card) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'visitor-btn';
      if (session.lastVisitorResponse?.id === card.id) {
        btn.classList.add('selected');
      }

      const mainLabel =
        lang === 'easy-ja' && card['easy-ja-html']
          ? card['easy-ja-html']
          : KB.escapeHtml(card[lang] || card.ja);
      const showSub = lang !== 'ja' && lang !== 'easy-ja';

      btn.innerHTML = `
        <span class="visitor-btn-icon" aria-hidden="true">${KB.escapeHtml(card.icon || '💬')}</span>
        <span class="visitor-btn-text">
          <span class="visitor-btn-main">${mainLabel}</span>
          ${showSub ? `<span class="visitor-btn-sub">${KB.escapeHtml(card.ja)}</span>` : ''}
        </span>
      `;

      btn.addEventListener('click', () => {
        document.querySelectorAll('#visitorCards .visitor-btn').forEach((c) => c.classList.remove('selected'));
        btn.classList.add('selected');

        const translated = card[lang] || card.ja;
        const responseLabel =
          lang === 'ja' ? `${card.icon} ${card.ja}` : `${card.icon} ${card.ja}（${translated}）`;
        el.visitorResponseText.textContent = responseLabel;

        session.lastVisitorResponse = {
          id: card.id,
          label: responseLabel,
          isRepeat: Boolean(card.isRepeatRequest),
        };
        KB.saveSessionState(session);

        el.visitorResponseBar.classList.remove('response-active', 'response-alert');
        if (card.isRepeatRequest) {
          el.visitorResponseBar.classList.add('response-alert');
          KB.recordMetricEvent('repeat');
          if (session.currentSpeakText) {
            KB.speakText(session.currentSpeakText, lang, { force: true });
          }
        } else {
          el.visitorResponseBar.classList.add('response-active');
        }

        if (card.opensMap) {
          window.location.href = './map.html';
        }
      });

      el.visitorCards.appendChild(btn);
    });
  }

  // 音声認識（Azure Speech Translation → ブラウザ Web Speech API）
  function setupBrowserSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    browserRecognition = new SpeechRecognition();
    browserRecognition.lang = 'ja-JP';
    browserRecognition.interimResults = false;

    browserRecognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      el.staffTextInput.value = transcript;
      applyDetectedCandidates(transcript);
      displayMessage(transcript, { verified: false });
    };

    const resetMicUI = () => {
      isListening = false;
      usingAzureMic = false;
      el.micBtn.textContent = '🎤 話して案内';
      el.micBtn.classList.remove('listening');
    };
    browserRecognition.onerror = resetMicUI;
    browserRecognition.onend = resetMicUI;
  }

  async function startAzureTranslationMic() {
    const sdk = window.SpeechSDK;
    if (!sdk) throw new Error('SpeechSDK 未読み込み');

    const { token, region } = await KB.fetchSpeechToken();
    const translationConfig = sdk.SpeechTranslationConfig.fromAuthorizationToken(token, region);
    translationConfig.speechRecognitionLanguage = 'ja-JP';
    translationConfig.addTargetLanguage('en');
    translationConfig.addTargetLanguage('zh-Hans');

    const audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput();
    const recognizer = new sdk.TranslationRecognizer(translationConfig, audioConfig);

    recognizer.recognizing = (_s, e) => {
      if (e.result.reason === sdk.ResultReason.TranslatingSpeech) {
        revealStage();
        const lang = KB.prefs.lang;
        const interimJa = e.result.text || '';
        const targetKey = KB.AZURE_TARGET_LANG[lang];
        const interimTranslated = targetKey ? e.result.translations.get(targetKey) : '';
        if (lang === 'ja') {
          el.mainCaption.textContent = interimJa || '聞き取り中...';
          el.subCaption.classList.add('hidden');
        } else if (lang === 'easy-ja') {
          el.mainCaption.innerHTML = KB.formatEasyJapaneseHtml(interimJa || '聞き取り中...');
          el.subCaption.textContent = `もとの文: ${interimJa}`;
          el.subCaption.classList.remove('hidden');
        } else {
          el.mainCaption.textContent = interimTranslated || interimJa || '翻訳中...';
          el.subCaption.textContent = `原文（認識中）: ${interimJa}`;
          el.subCaption.classList.remove('hidden');
        }
        setVerifiedBadge(false);
      }
    };

    recognizer.recognized = (_s, e) => {
      if (e.result.reason === sdk.ResultReason.TranslatedSpeech && e.result.text) {
        revealStage();
        const lang = KB.prefs.lang;
        const finalJa = e.result.text;
        el.staffTextInput.value = finalJa;
        applyDetectedCandidates(finalJa);

        const targetKey = KB.AZURE_TARGET_LANG[lang];
        const translated = targetKey ? e.result.translations.get(targetKey) : finalJa;

        session.currentJaText = finalJa;
        session.currentPresetItemId = null;
        session.currentConfirmedInfo = null;
        renderKeyInfoSummary(null, lang);
        setVerifiedBadge(false);

        if (lang === 'ja') {
          el.mainCaption.textContent = finalJa;
          el.subCaption.classList.add('hidden');
          session.currentSpeakText = finalJa;
          KB.speakText(finalJa, 'ja');
        } else if (lang === 'easy-ja') {
          el.mainCaption.innerHTML = KB.formatEasyJapaneseHtml(finalJa);
          el.subCaption.textContent = `もとの文: ${finalJa}`;
          el.subCaption.classList.remove('hidden');
          session.currentSpeakText = finalJa;
          KB.speakText(finalJa, 'easy-ja');
        } else {
          el.mainCaption.textContent = translated || finalJa;
          el.subCaption.textContent = `原文（日本語）: ${finalJa}`;
          el.subCaption.classList.remove('hidden');
          session.currentSpeakText = translated || finalJa;
          KB.speakText(session.currentSpeakText, lang);
        }
        KB.saveSessionState(session);
      }
    };

    return new Promise((resolve, reject) => {
      recognizer.recognizeOnceAsync(
        (result) => {
          recognizer.close();
          azureTranslationRecognizer = null;
          if (result.reason === sdk.ResultReason.NoMatch) {
            revealStage();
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
      try { azureTranslationRecognizer.close(); } catch {}
      azureTranslationRecognizer = null;
    }
    if (browserRecognition && !usingAzureMic) {
      try { browserRecognition.stop(); } catch {}
    }
    isListening = false;
    usingAzureMic = false;
    el.micBtn.textContent = '🎤 話して案内';
    el.micBtn.classList.remove('listening');
  }

  // イベント登録
  el.speakBtn.addEventListener('click', () => {
    const target = session.currentSpeakText || KB.getCleanElementText(el.mainCaption);
    if (target) KB.speakText(target, KB.prefs.lang, { force: true });
  });

  el.nextVisitorBtn.addEventListener('click', () => {
    KB.clearSessionState();
    window.location.href = './index.html';
  });

  function submitStaffText() {
    const text = el.staffTextInput.value.trim();
    if (!text) return;
    applyDetectedCandidates(text);
    displayMessage(text, { verified: false });
  }

  el.sendTextBtn.addEventListener('click', submitStaffText);
  el.staffTextInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      submitStaffText();
    }
  });

  el.confirmInfoBtn.addEventListener('click', () => {
    const timeVal = el.infoTime.value.trim();
    const placeVal = el.infoPlace.value.trim();
    const noteVal = el.infoNote.value.trim();
    el.verifyTabDot.classList.add('hidden');
    el.detectCallout.classList.add('hidden');

    const parts = [];
    if (timeVal) parts.push(`時刻: ${timeVal}`);
    if (placeVal) parts.push(`場所: ${placeVal}`);
    if (noteVal) parts.push(`持ち物・費用等: ${noteVal}`);

    const hasStructured = parts.length > 0;
    const summary = hasStructured
      ? `【確定案内】${parts.join(' / ')}`
      : session.currentJaText || '案内内容を確認しました。';

    KB.recordMetricEvent('verified');
    displayMessage(summary, {
      verified: true,
      confirmedInfo: hasStructured ? { time: timeVal, place: placeVal, note: noteVal } : null,
    });
  });

  el.clearInfoBtn.addEventListener('click', () => {
    el.infoTime.value = '';
    el.infoPlace.value = '';
    el.infoNote.value = '';
    el.verifyTabDot.classList.add('hidden');
    el.detectCallout.classList.add('hidden');
    session.currentConfirmedInfo = null;
    renderKeyInfoSummary(null, KB.prefs.lang);
    KB.saveSessionState(session);
  });

  el.micBtn.addEventListener('click', async () => {
    if (isListening) {
      await stopMic();
      return;
    }

    isListening = true;
    el.micBtn.textContent = '⏹ 聞き取り停止';
    el.micBtn.classList.add('listening');

    if (KB.health.speechConfigured && !KB.isOffline() && window.SpeechSDK) {
      try {
        usingAzureMic = true;
        await startAzureTranslationMic();
        isListening = false;
        usingAzureMic = false;
        el.micBtn.textContent = '🎤 話して案内';
        el.micBtn.classList.remove('listening');
        return;
      } catch (err) {
        console.warn('Azure Speech failed, falling back:', err);
        usingAzureMic = false;
      }
    }

    if (browserRecognition) {
      try {
        browserRecognition.start();
      } catch {
        await stopMic();
      }
    } else {
      await stopMic();
      alert('このブラウザでは音声認識が利用できません。文字入力または定型カードをご利用ください。');
    }
  });

  // 初期化
  await KB.checkHealth();
  await KB.loadPreset(KB.prefs.presetId);
  setupBrowserSpeechRecognition();

  if (KB.presetData.placeholders) {
    el.infoTime.placeholder = KB.presetData.placeholders.time || '例: 10:30';
    el.infoPlace.placeholder = KB.presetData.placeholders.place || '例: 1号館 2階';
    el.infoNote.placeholder = KB.presetData.placeholders.note || '例: パンフレット・無料';
    el.staffTextInput.placeholder = KB.presetData.placeholders.staffInput || '案内文を入力';
  }

  renderPresetCards();
  renderVisitorCards();

  // 地図など別ページから戻ってきたときに直前の案内状態を復元
  if (session.hasStarted && session.currentJaText) {
    const matched = (KB.presetData.presetGuides || []).find(
      (g) => g.id === session.currentPresetItemId || g.ja === session.currentJaText
    ) || null;
    if (session.currentConfirmedInfo) {
      el.infoTime.value = session.currentConfirmedInfo.time || '';
      el.infoPlace.value = session.currentConfirmedInfo.place || '';
      el.infoNote.value = session.currentConfirmedInfo.note || '';
    }
    await displayMessage(session.currentJaText, {
      verified: session.verified,
      presetItem: matched,
      confirmedInfo: session.currentConfirmedInfo,
      shouldSpeak: false,
    });
  } else {
    setVerifiedBadge(false);
  }

  if (session.lastVisitorResponse) {
    el.visitorResponseText.textContent = session.lastVisitorResponse.label;
    el.visitorResponseBar.classList.add(
      session.lastVisitorResponse.isRepeat ? 'response-alert' : 'response-active'
    );
  }

  KB.bindSharedHeader({
    onLangChange: async () => {
      renderVisitorCards();
      if (session.hasStarted && session.currentJaText) {
        const matched = (KB.presetData.presetGuides || []).find(
          (g) => g.id === session.currentPresetItemId || g.ja === session.currentJaText
        ) || null;
        await displayMessage(session.currentJaText, {
          verified: session.verified,
          presetItem: matched,
          confirmedInfo: session.currentConfirmedInfo,
          shouldSpeak: false,
        });
      } else {
        setVerifiedBadge(false);
      }
    },
  });
})();