import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.PORT || 4173);
const root = dirname(fileURLToPath(import.meta.url));
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.md': 'text/markdown; charset=utf-8'
};

function send(response, status, body, type = 'application/json; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': type });
  response.end(body);
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

async function generateSideEffect(wish, lang = 'zh') {
  const apiKey = process.env.WISH_API_KEY;
  const model = process.env.WISH_MODEL || 'deepseek-v4-pro';
  const baseUrl = (process.env.WISH_API_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, '');
  if (!apiKey) return { reply: null, source: 'fallback', error: 'WISH_API_KEY is not set' };

  const isChinese = lang !== 'en';
  const systemPrompt = isChinese
    ? '你是许愿柳的结果说明员。请根据用户的具体愿望，用平实清楚的中文说明：1）愿望如何实现；2）随之产生的严重代价；3）可能出现的多个后果。不要写得太玄、太文艺或难懂。可以分成2到4条短句或短段。语气冷静、直接、残酷一点。不要血腥，不要色情，不要现实建议。设定：每人最多一个愿望，愿望不可撤回；不允许时间操控、复活、永生、创造更多许愿柳。'
    : 'You explain the result of a One Wish Willow wish in plain, clear English. State how the wish is granted, then list 2 to 4 serious consequences. Keep it direct, understandable, and harsh. Avoid poetic vagueness, gore, sexual content, and real-world advice.';

  const apiResponse = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `愿望：${wish}\n请只输出最终副作用句子。` }
      ],
      temperature: 1.15,
      presence_penalty: 0.7,
      frequency_penalty: 0.45,
      max_tokens: 260,
      stream: false
    })
  });

  if (!apiResponse.ok) {
    const errorText = await apiResponse.text();
    return { reply: null, source: 'fallback', error: `Wish API ${apiResponse.status}: ${errorText.slice(0, 220)}` };
  }
  const data = await apiResponse.json();
  return { reply: data.choices?.[0]?.message?.content?.trim(), source: 'wish-api' };
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (request.method === 'POST' && url.pathname === '/api/wish-side-effect') {
      const { wish = '', lang = 'zh' } = await readJson(request);
      const cleanedWish = String(wish).trim().slice(0, 120);
      if (!cleanedWish) return send(response, 400, JSON.stringify({ error: 'wish is required' }));
      const result = await generateSideEffect(cleanedWish, lang);
      if (!result.reply) return send(response, 503, JSON.stringify({ error: result.error || 'Wish API returned no reply' }));
      return send(response, 200, JSON.stringify(result));
    }

    const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^[/\\]+/, '');
    const safePath = normalize(requested).replace(/^(\.\.[/\\])+/, '');
    const filePath = join(root, safePath);
    const body = await readFile(filePath);
    send(response, 200, body, mime[extname(filePath).toLowerCase()] || 'application/octet-stream');
  } catch (error) {
    if (error.code === 'ENOENT') return send(response, 404, 'Not found', 'text/plain; charset=utf-8');
    console.error(error);
    send(response, 500, JSON.stringify({ error: String(error.message || error) }));
  }
});

server.listen(port, () => {
  console.log(`One Wish Willow running at http://localhost:${port}`);
});



