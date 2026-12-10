/* =========================================================
   Cloudflare Worker — приёмник брифа → Telegram
   На сайт НЕ загружается: этот файл вставляется в Cloudflare (см. README.md).

   Переменные окружения (Settings → Variables and Secrets):
     BOT_TOKEN        — токен бота от @BotFather            (Secret)
     CHAT_ID          — куда слать: ваш id или id группы    (Secret / Text)
     ALLOWED_ORIGINS  — с каких сайтов принимать запросы,
                        через запятую, без слэша на конце.
                        Пример: https://ваш-ник.github.io
                        Если не задано — принимаются любые (удобно для проверки, небезопасно).

   Что принимает:
     1) text/plain с JSON — сам бриф → уходит СООБЩЕНИЯМИ
     2) multipart/form-data — один файл → уходит документом
   ========================================================= */

const TG_LIMIT = 4096;          // лимит Telegram на одно сообщение
const SAFE = 3900;              // берём с запасом
const MAX_JSON = 300 * 1024;    // потолок размера JSON с ответами
const MAX_FILE = 19 * 1024 * 1024;   // чуть выше 18 МБ на сайте — на служебные байты
const MAX_MESSAGES = 40;        // защита от лавины сообщений

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin, env);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405, cors);
    if (!originAllowed(origin, env)) return json({ ok: false, error: 'origin_not_allowed' }, 403, cors);
    if (!env.BOT_TOKEN || !env.CHAT_ID) return json({ ok: false, error: 'worker_not_configured' }, 500, cors);

    try {
      const type = request.headers.get('Content-Type') || '';
      if (type.includes('multipart/form-data')) return await handleFile(request, env, cors);
      return await handleBrief(request, env, cors);
    } catch (e) {
      return json({ ok: false, error: String((e && e.message) || e).slice(0, 200) }, 502, cors);
    }
  }
};

/* ---------- CORS и защита ---------- */
function originAllowed(origin, env) {
  const list = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return list.length === 0 || list.includes(origin);
}
function corsHeaders(origin, env) {
  const ok = originAllowed(origin, env);
  return {
    'Access-Control-Allow-Origin': ok ? (origin || '*') : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
}

/* ---------- Бриф → сообщения ---------- */
async function handleBrief(request, env, cors) {
  const text = await request.text();
  if (text.length > MAX_JSON) return json({ ok: false, error: 'too_large' }, 413, cors);

  let data;
  try { data = JSON.parse(text); } catch { return json({ ok: false, error: 'bad_json' }, 400, cors); }
  if (!data || typeof data !== 'object' || !Array.isArray(data.steps)) return json({ ok: false, error: 'bad_payload' }, 400, cors);

  // ловушка для ботов: притворяемся, что всё хорошо, но ничего не шлём
  if (data.website) return json({ ok: true }, 200, cors);

  let messages = buildMessages(data);
  if (messages.length > MAX_MESSAGES) {
    messages = messages.slice(0, MAX_MESSAGES - 1);
    messages.push('⚠️ Бриф слишком длинный — часть сообщений не отправлена.');
  }

  for (let i = 0; i < messages.length; i++) {
    await tg(env, 'sendMessage', { chat_id: env.CHAT_ID, text: messages[i], parse_mode: 'HTML', disable_web_page_preview: true });
    if (i < messages.length - 1) await sleep(350);   // не упираемся в частотные лимиты Telegram
  }
  return json({ ok: true, messages: messages.length }, 200, cors);
}

/* ---------- Файл → документ ---------- */
async function handleFile(request, env, cors) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > MAX_FILE + 64 * 1024) return json({ ok: false, error: 'too_large' }, 413, cors);

  const form = await request.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string' || !file.size) return json({ ok: false, error: 'no_file' }, 400, cors);
  if (file.size > MAX_FILE) return json({ ok: false, error: 'too_large' }, 413, cors);

  const id = clean(form.get('id'), 40);
  const name = clean(form.get('name') || file.name, 120) || 'file';

  const out = new FormData();
  out.append('chat_id', env.CHAT_ID);
  out.append('parse_mode', 'HTML');
  out.append('caption', `📎 <b>Файл к брифу</b> ${esc(id)}\n${esc(name)}`);
  out.append('document', file, name);
  await tg(env, 'sendDocument', out);
  return json({ ok: true }, 200, cors);
}

/* ---------- Telegram API (с одним повтором при 429) ---------- */
async function tg(env, method, body, retried = false) {
  const isForm = body instanceof FormData;
  const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    body: isForm ? body : JSON.stringify(body)
  });
  const j = await res.json().catch(() => ({}));
  if (j.ok) return j;
  if (j.error_code === 429 && !retried) {
    await sleep(Math.min(((j.parameters && j.parameters.retry_after) || 2) * 1000, 6000));
    return tg(env, method, body, true);
  }
  throw new Error('telegram: ' + (j.description || res.status));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* =========================================================
   Сборка сообщений
   ========================================================= */
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clean = (v, max) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
const elen = s => esc(s).length;     // длина с учётом экранирования (&lt; длиннее, чем <)

function buildMessages(d) {
  const msgs = [];

  /* 1. Сводка: кто, как связаться, главное по делу */
  const c = d.contact || {};
  const head = [`📩 <b>Новый бриф</b> · ${esc(clean(d.id, 40))}`];
  if (clean(c.name, 120)) head.push(`<b>Имя:</b> ${esc(clean(c.name, 120))}`);
  if (clean(c.company, 160)) head.push(`<b>Компания:</b> ${esc(clean(c.company, 160))}`);
  if (clean(c.contact, 160)) head.push(`<b>Контакт:</b> ${esc(clean(c.contact, 160))}`);

  const blocks = [head.join('\n')];
  (Array.isArray(d.summary) ? d.summary : []).slice(0, 8).forEach(s => {
    const v = clean(s.value, 400);
    if (v) blocks.push(`<b>${esc(clean(s.label, 160))}</b>\n${esc(v)}${String(s.value).length > 400 ? '…' : ''}`);
  });
  const files = (Array.isArray(d.files) ? d.files : []).slice(0, 10);
  if (files.length) blocks.push('📎 <b>Файлы</b> (придут следом отдельными сообщениями):\n' + files.map(f => '• ' + esc(clean(f.name, 80))).join('\n'));
  const filled = d.steps.filter(s => Array.isArray(s.items) && s.items.some(i => clean(i.value, 1))).length;
  blocks.push(`<i>Заполнено этапов: ${filled}. Дальше — по этапам.</i>`);
  msgs.push(...pack('', blocks, SAFE));

  /* 2. Каждый этап — отдельным сообщением; пустые вопросы не показываем */
  d.steps.forEach(s => {
    const items = (Array.isArray(s.items) ? s.items : []).filter(i => clean(i.value, 1));
    if (!items.length) return;
    const title = `<b>${esc(clean(s.num, 4))} · ${esc(clean(s.title, 60).toUpperCase())}</b>`;
    const room = SAFE - 160;       // место под заголовок этапа + «(продолжение)»
    const bl = items.flatMap(i => itemBlocks(clean(i.label, 300), clean(i.value, 20000), room));
    msgs.push(...pack(title, bl, SAFE));
  });
  return msgs;
}

/* Вопрос жирным, ответ под ним. Длинный ответ режем по абзацам, не посреди фразы. */
function itemBlocks(label, value, max) {
  const head = `<b>${esc(label)}</b>`;
  const full = `${head}\n${esc(value)}`;
  if (full.length <= max) return [full];
  const parts = splitRaw(value, max - head.length - 40);
  return parts.map((p, i) => `${head}${i ? ' <i>(продолжение)</i>' : ''}\n${esc(p)}`);
}

/* Склеиваем блоки в сообщения не длиннее лимита. Блок целиком — никогда не рвём. */
function pack(title, blocks, max) {
  const out = [];
  let cur = title;
  let fresh = true;                     // в cur пока только заголовок
  const cont = title ? title.replace('</b>', ' <i>(продолжение)</i></b>') : '';
  for (const b of blocks) {
    const cand = cur ? cur + '\n\n' + b : b;
    if (cand.length <= max) { cur = cand; fresh = false; continue; }
    if (!fresh) out.push(cur);
    cur = cont ? cont + '\n\n' + b : b;
    fresh = false;
  }
  if (cur && !(fresh && title)) out.push(cur);
  return out;
}

/* Режем обычный текст так, чтобы каждый кусок (после экранирования) влезал в max:
   сначала по абзацам, потом по строкам, предложениям, словам и только в крайнем случае — по символам. */
function splitRaw(text, max, level = 0) {
  if (elen(text) <= max) return [text];
  const seps = [/\n{2,}/, /\n/, /(?<=[.!?…])\s+/, /\s+/];
  const joiners = ['\n\n', '\n', ' ', ' '];

  if (level >= seps.length) {
    const out = []; let cur = '';
    for (const ch of Array.from(text)) {
      if (elen(cur + ch) > max) { out.push(cur); cur = ''; }
      cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }

  const units = text.split(seps[level]).filter(u => u.length);
  const out = []; let cur = '';
  for (const u of units) {
    const pieces = elen(u) > max ? splitRaw(u, max, level + 1) : [u];
    for (const p of pieces) {
      const cand = cur ? cur + joiners[level] + p : p;
      if (elen(cand) <= max) cur = cand;
      else { if (cur) out.push(cur); cur = p; }
    }
  }
  if (cur) out.push(cur);
  return out;
}
