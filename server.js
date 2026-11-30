require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  const speechConfigured = Boolean(
    process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION
  );
  res.json({
    status: 'ok',
    speechConfigured,
    region: speechConfigured ? process.env.AZURE_SPEECH_REGION : null,
  });
});

// ブラウザの Speech SDK に渡す短期トークンを発行（シークレットキーはブラウザへ渡さない）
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

    const token = await tokenResponse.text();
    return res.json({ token, region });
  } catch (err) {
    console.error('Token error:', err);
    return res.status(500).json({ error: 'トークン取得中に通信エラーが発生しました。' });
  }
});

// テキスト翻訳エンドポイント（定型文・手入力テキストの翻訳用）
app.post('/api/translate', (req, res) => {
  const { text, targetLang } = req.body || {};
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: '翻訳対象テキストが必要です。' });
  }

  const mockDictionary = {
    en: {
      '受付は完了しました。次の案内場所へお進みください。':
        'Check-in is complete. Please proceed to the next location.',
      '集合時間は10時30分、会場は1号館2階です。':
        'Gathering time is 10:30 AM, and the venue is Building 1, 2nd Floor.',
      'パンフレットと飲み物をお持ちください。':
        'Please bring the pamphlet and a drink.',
    },
    zh: {
      '受付は完了しました。次の案内場所へお進みください。':
        '报到已完成，请前往下一个引导地点。',
      '集合時間は10時30分、会場は1号館2階です。':
        '集合时间为10点30分，会场在1号楼2楼。',
      'パンフレットと飲み物をお持ちください。':
        '请携带宣传册和饮料。',
    },
  };

  if (targetLang === 'ja') {
    return res.json({ translatedText: text, isFallback: false });
  }

  const mapped = mockDictionary[targetLang]?.[text];
  if (mapped) {
    return res.json({ translatedText: mapped, isFallback: true });
  }

  return res.json({
    translatedText: `[${targetLang || 'en'} 訳・要確認] ${text}`,
    isFallback: true,
  });
});

app.listen(PORT, () => {
  console.log(`KOTOBA BRIDGE server running at http://localhost:${PORT}`);
});
