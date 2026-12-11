require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100kb' }));

// Azure Speech SDK (ブラウザ用バンドル) を静的配信（404防止）
const speechSdkBrowserDir = path.join(
  __dirname,
  'node_modules',
  'microsoft-cognitiveservices-speech-sdk',
  'distrib',
  'browser'
);
if (fs.existsSync(speechSdkBrowserDir)) {
  app.use(
    '/microsoft-cognitiveservices-speech-sdk/distrib/browser',
    express.static(speechSdkBrowserDir)
  );
}

app.use(express.static(path.join(__dirname, 'public')));

// ------------------------------------------------------------
// 匿名メトリクス（費用監視・検証指標用）
// ※ 個人情報・音声データ・発話書き起こし本文は一切保持しない
// ------------------------------------------------------------
const createInitialMetrics = () => ({
  startedAt: new Date().toISOString(),
  speechTokenRequests: 0,
  translateRequests: 0,
  translateChars: 0,
  verifiedCount: 0,
  repeatRequests: 0,
  sessionsCompleted: 0,
  totalSessionDurationSec: 0,
  sessionDurations: [], // 直近50件の所要時間（秒）のみ
});

let metrics = createInitialMetrics();

// プリセットJSONから翻訳辞書を自動構築
function loadPresetDictionary() {
  const dict = { en: {}, zh: {} };
  const presetsPath = path.join(__dirname, 'public', 'presets');
  if (!fs.existsSync(presetsPath)) return dict;

  const files = fs.readdirSync(presetsPath).filter((f) => f.endsWith('.json'));
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(presetsPath, file), 'utf-8');
      const data = JSON.parse(raw);
      for (const item of data.presetGuides || []) {
        if (item.ja && item.en) dict.en[item.ja] = item.en;
        if (item.ja && item.zh) dict.zh[item.ja] = item.zh;
      }
      for (const card of data.visitorCards || []) {
        if (card.ja && card.en) dict.en[card.ja] = card.en;
        if (card.ja && card.zh) dict.zh[card.ja] = card.zh;
      }
    } catch (err) {
      console.warn(`Failed to parse preset ${file}:`, err.message);
    }
  }
  return dict;
}

// ------------------------------------------------------------
// API: ヘルスチェック・構成確認
// ------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  const speechConfigured = Boolean(
    process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION
  );
  const translatorConfigured = Boolean(
    process.env.AZURE_TRANSLATOR_KEY && process.env.AZURE_TRANSLATOR_REGION
  );
  res.json({
    status: 'ok',
    speechConfigured,
    translatorConfigured,
    region: speechConfigured ? process.env.AZURE_SPEECH_REGION : null,
  });
});

// ------------------------------------------------------------
// API: 施設プリセット一覧（public/presets/*.json を自動検出）
// ------------------------------------------------------------
app.get('/api/presets', (_req, res) => {
  const presetsPath = path.join(__dirname, 'public', 'presets');
  if (!fs.existsSync(presetsPath)) {
    return res.json({ presets: [] });
  }

  const order = ['opencampus', 'library', 'event'];
  const files = fs.readdirSync(presetsPath).filter((f) => f.endsWith('.json'));
  const list = [];

  for (const file of files) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(presetsPath, file), 'utf-8'));
      const id = data.id || path.basename(file, '.json');
      list.push({
        id,
        file: `/presets/${file}`,
        icon: data.icon || '📌',
        name: data.name || { ja: id, 'easy-ja': id, en: id, zh: id },
        shortDesc: data.shortDesc || { ja: '', en: '' },
        guideCount: Array.isArray(data.presetGuides) ? data.presetGuides.length : 0,
      });
    } catch (err) {
      console.warn(`Skipping invalid preset ${file}:`, err.message);
    }
  }

  list.sort((a, b) => {
    const ia = order.indexOf(a.id);
    const ib = order.indexOf(b.id);
    if (ia === -1 && ib === -1) return a.id.localeCompare(b.id);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  return res.json({ presets: list });
});

// ------------------------------------------------------------
// API: Azure AI Speech 短期トークン発行（APIキーはサーバー管理）
// ------------------------------------------------------------
app.post('/api/speech/token', async (_req, res) => {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;

  if (!key || !region) {
    return res.status(400).json({
      error: 'AZURE_SPEECH_KEY または AZURE_SPEECH_REGION が未設定です。',
    });
  }

  try {
    const tokenResponse = await fetch(
      `https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': key,
          'Content-Length': '0',
        },
      }
    );

    if (!tokenResponse.ok) {
      return res.status(502).json({
        error: 'Azure Speech トークンの取得に失敗しました。キーとリージョンを確認してください。',
      });
    }

    metrics.speechTokenRequests += 1;
    const token = await tokenResponse.text();
    return res.json({ token, region });
  } catch (err) {
    console.error('Token error:', err);
    return res.status(500).json({ error: 'トークン取得中に通信エラーが発生しました。' });
  }
});

// ------------------------------------------------------------
// API: テキスト翻訳（Azure Translator 優先 → プリセット辞書 → フォールバック）
// ------------------------------------------------------------
app.post('/api/translate', async (req, res) => {
  const { text, targetLang } = req.body || {};
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: '翻訳対象テキストが必要です。' });
  }

  const trimmed = text.trim();
  if (!trimmed || targetLang === 'ja') {
    return res.json({ translatedText: trimmed, isFallback: false, provider: 'none' });
  }

  // 1. プリセット辞書に完全一致する場合は即座に高品質訳を返す（APIコスト節約）
  const presetDict = loadPresetDictionary();
  const mapped = presetDict[targetLang]?.[trimmed];
  if (mapped) {
    return res.json({ translatedText: mapped, isFallback: false, provider: 'preset-dict' });
  }

  // 2. Azure AI Translator が設定されていれば外部APIで翻訳
  const translatorKey = process.env.AZURE_TRANSLATOR_KEY;
  const translatorRegion = process.env.AZURE_TRANSLATOR_REGION || 'japaneast';
  const azureTo = targetLang === 'zh' ? 'zh-Hans' : targetLang;

  if (translatorKey && ['en', 'zh-Hans'].includes(azureTo)) {
    try {
      const endpoint = `https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=ja&to=${encodeURIComponent(
        azureTo
      )}`;
      const apiRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': translatorKey,
          'Ocp-Apim-Subscription-Region': translatorRegion,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([{ Text: trimmed }]),
      });

      if (apiRes.ok) {
        const json = await apiRes.json();
        const translatedText = json?.[0]?.translations?.[0]?.text;
        if (translatedText) {
          metrics.translateRequests += 1;
          metrics.translateChars += trimmed.length;
          return res.json({
            translatedText,
            isFallback: false,
            provider: 'azure-translator',
          });
        }
      }
    } catch (err) {
      console.warn('Azure Translator error, using fallback:', err.message);
    }
  }

  // 3. 未設定・失敗時の安全なフォールバック（AI訳・自動変換の注意喚起を明示）
  const fallbackPrefix =
    targetLang === 'zh'
      ? '[中文翻译待确认] '
      : '[EN translation pending staff review] ';
  return res.json({
    translatedText: `${fallbackPrefix}${trimmed}`,
    isFallback: true,
    provider: 'fallback',
  });
});

// ------------------------------------------------------------
// API: 匿名運用・検証メトリクス（個人情報・発話本文は保存しない）
// ------------------------------------------------------------
app.get('/api/metrics', (_req, res) => {
  const avgDurationSec =
    metrics.sessionsCompleted > 0
      ? Math.round((metrics.totalSessionDurationSec / metrics.sessionsCompleted) * 10) / 10
      : 0;

  res.json({
    ...metrics,
    avgDurationSec,
    privacyPolicy: '音声・書き起こしテキスト・氏名は保存せず、匿名指標のみ記録しています。',
  });
});

app.post('/api/metrics/event', (req, res) => {
  const { type, durationSec } = req.body || {};
  if (type === 'verified') {
    metrics.verifiedCount += 1;
  } else if (type === 'repeat') {
    metrics.repeatRequests += 1;
  } else if (type === 'session_complete') {
    const sec = Number(durationSec);
    if (Number.isFinite(sec) && sec >= 0 && sec <= 3600) {
      metrics.sessionsCompleted += 1;
      metrics.totalSessionDurationSec += sec;
      metrics.sessionDurations.push(Math.round(sec * 10) / 10);
      if (metrics.sessionDurations.length > 50) {
        metrics.sessionDurations.shift();
      }
    }
  } else {
    return res.status(400).json({ error: '未対応のイベント種別です。' });
  }
  return res.json({ ok: true });
});

app.delete('/api/metrics', (_req, res) => {
  metrics = createInitialMetrics();
  return res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`KOTOBA BRIDGE server running at http://localhost:${PORT}`);
});