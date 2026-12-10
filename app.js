/* =========================================================
   Сайт-бриф · логика
   Структура файла:
     1. SITE   — настройки сайта (ник в Telegram, фото, сроки ответа)
     2. STEPS  — ВСЕ ВОПРОСЫ. Меняйте их здесь, остальной код трогать не нужно
     3. Всё остальное — рендер, валидация, черновик, отправка
   ========================================================= */
'use strict';

/* ---------------------------------------------------------
   1. НАСТРОЙКИ САЙТА
   --------------------------------------------------------- */
const SITE = {
  telegram: 'elnara_kz',          // ваш ник в Telegram БЕЗ @ — для кнопки «Написать в Telegram»
  replyTime: 'в течение 2 рабочих дней', // «через сколько дней отвечу»
  maxFiles: 10,                       // максимум файлов
  maxFileMB: 18,                      // максимум на один файл, МБ
  draftKey: 'site-brief:draft:v1',    // ключ черновика в localStorage
  // что произойдёт дальше — показывается на финальном экране после успешной отправки
  nextSteps: [
    { title: 'Прочитаю ответы целиком', text: 'Отмечу, чего не хватает, и подготовлю уточняющие вопросы — только по делу.' },
    { title: 'Напишу вам', text: 'Отвечу {replyTime} — в Telegram, по телефону или на почту, как вы указали.' },
    { title: 'Предложу следующий шаг', text: 'Короткий созвон или сразу структура сайта — смотря что окажется нужнее.' }
  ]
};

/* ---------------------------------------------------------
   2. ВОПРОСЫ
   Поля вопроса:
     id        — уникальный id (используется в разметке)
     key       — ключ ответа (черновик, отправка, файл с ответами)
     label     — сам вопрос
     hint      — пояснение человеческим языком (можно пустую строку)
     required  — обязательный ли
     important — плашка «важно»
     summary   — попадёт в первое сообщение-сводку в Telegram
     type      — 'area' (по умолчанию, растущее поле), 'text', 'links', 'files', 'consent'
     placeholder — подсказка внутри поля
   --------------------------------------------------------- */
const STEPS = [
  {
    id: 's1', num: '01', title: 'Бизнес-задача',
    desc: 'Начнём с главного: зачем вам сайт и что он должен приносить бизнесу.',
    questions: [
      { id: 'q1_1', key: 'why', label: 'Зачем бизнесу сайт именно сейчас?', required: true, important: true, summary: true,
        hint: 'Что изменилось или чего не хватает? Например: запускаем новый продукт, реклама есть, а сайт её не окупает, хочется меньше зависеть от соцсетей.',
        placeholder: 'Расскажите своими словами…' },
      { id: 'q1_2', key: 'action', label: 'Какое действие сайт должен приводить чаще: запись, звонок, расчёт, покупка?', required: true, summary: true,
        hint: 'Выберите одно главное. Если действий несколько — назовите то, которое ближе всего к деньгам.' },
      { id: 'q1_3', key: 'focus', label: 'Какое направление, география или сегмент в приоритете?', required: false,
        hint: 'Например: только Астана; корпоративные клиенты; одна услуга из трёх. Если приоритета нет — так и напишите.' }
    ]
  },
  {
    id: 's2', num: '02', title: 'Продукт и фокус',
    desc: 'Что именно вы продаёте и на чём хотите зарабатывать больше.',
    questions: [
      { id: 'q2_1', key: 'sells', label: 'Что именно продаёт бизнес?', required: true, summary: true,
        hint: 'Объясните так, как объяснили бы человеку, который о вас никогда не слышал.' },
      { id: 'q2_2', key: 'formats', label: 'Какие продукты или форматы можно купить?', required: false,
        hint: 'Списком: услуги, пакеты, тарифы, подписки, разовые покупки.' },
      { id: 'q2_3', key: 'bestseller', label: 'Что покупают чаще всего?', required: false,
        hint: 'Если есть цифры или хотя бы «из десяти клиентов шесть берут вот это» — это очень помогает.' },
      { id: 'q2_4', key: 'wantMore', label: 'Что бизнес хочет продавать больше?', required: false, important: true, summary: true,
        hint: 'Часто это не то, что покупают чаще всего: например, дорогой пакет или новая услуга.' },
      { id: 'q2_5', key: 'includes', label: 'Что входит в продукт? Какие есть ограничения?', required: false,
        hint: 'Что получает клиент, из чего складывается цена, какие сроки, чего вы не делаете, где не работаете.' }
    ]
  },
  {
    id: 's3', num: '03', title: 'Клиент: первая гипотеза',
    desc: 'Пока достаточно предположений. Позже мы их проверим — сейчас важно ваше ощущение.',
    questions: [
      { id: 'q3_1', key: 'who', label: 'Кто обычно покупает?', required: true,
        hint: 'Возраст, роль, тип компании — как вы это себе представляете. Можно описать несколько типов клиентов.' },
      { id: 'q3_2', key: 'situation', label: 'В какой ситуации он начинает искать решение?', required: false,
        hint: 'Что случилось в жизни или в бизнесе, из-за чего человек пошёл искать? Это важнее, чем «ему нужно».' },
      { id: 'q3_3', key: 'criteria', label: 'Что для него, предположительно, важно при выборе?', required: false,
        hint: 'Цена, скорость, гарантии, репутация, удобство… Не уверены — напишите «не знаю», это тоже полезный ответ.' }
    ]
  },
  {
    id: 's4', num: '04', title: 'Путь продажи',
    desc: 'Как человек доходит от первого сообщения до оплаты — и где по дороге теряется.',
    questions: [
      { id: 'q4_1', key: 'firstContact', label: 'Кто первым общается с человеком?', required: true,
        hint: 'Менеджер, администратор, владелец, бот, мессенджер, форма на сайте…' },
      { id: 'q4_2', key: 'path', label: 'Как выглядит путь от первого обращения до покупки?', required: false,
        hint: 'По шагам: обращение → … → оплата. И сколько это обычно занимает по времени.' },
      { id: 'q4_3', key: 'afterRequest', label: 'Что происходит сразу после заявки?', required: false,
        hint: 'Кто и как быстро отвечает, что говорит или отправляет.' },
      { id: 'q4_4', key: 'breaks', label: 'Где сделки чаще всего рвутся?', required: true, important: true, summary: true,
        hint: 'Самый важный ответ во всём брифе. На каком шаге клиенты пропадают, перестают отвечать или говорят «я подумаю»? Если знаете причины — напишите.' }
    ]
  },
  {
    id: 's5', num: '05', title: 'Ценность и доказательства',
    desc: 'За что вас выбирают и чем это можно подтвердить. Здесь важна честность: выдумывать мы ничего не будем.',
    questions: [
      { id: 'q5_1', key: 'valued', label: 'За что клиенты особенно ценят компанию?', required: false,
        hint: 'Слова самих клиентов лучше любых красивых формулировок.' },
      { id: 'q5_2', key: 'different', label: 'Что компания делает иначе и чем это доказать?', required: false,
        hint: 'Не «качество и сервис», а конкретика: метод, опыт, гарантия, результат.' },
      { id: 'q5_3', key: 'recommended', label: 'За что компанию рекомендуют?', required: false,
        hint: 'Когда клиент советует вас знакомым — что именно он говорит?' },
      { id: 'q5_4', key: 'proofs', label: 'Чем доказываем: что реально есть на руках?', required: true, important: true,
        hint: 'Отзывы, кейсы, цифры, сертификаты, лицензии, награды, портфолио, известные клиенты. Только то, что можно показать.' },
      { id: 'q5_5', key: 'noProofs', label: 'Чего нет — и обещать нельзя?', required: true, important: true,
        hint: 'Например: нет отзывов с именами, нет гарантии возврата, нет сертификатов. Это защита от выдуманных обещаний на сайте. Если всё есть — так и напишите.' }
    ]
  },
  {
    id: 's6', num: '06', title: 'Материалы и доступы',
    desc: 'Что уже есть на руках. От этого зависит, сколько мы сможем проверить, а не придумать.',
    questions: [
      { id: 'q6_1', key: 'access', label: 'Есть ли доступ к CRM, звонкам, перепискам, причинам отказа?', required: false,
        hint: 'Достаточно сказать, что есть и кто может дать доступ. Пароли сюда не пишите!' },
      { id: 'q6_2', key: 'reviews', label: 'Какие отзывы, FAQ, звонки или переписки уже есть?', required: false,
        hint: 'Реальные вопросы клиентов — это золото для сайта.' },
      { id: 'q6_3', key: 'materials', label: 'Есть ли сайт, презентации, прайс, документы, фото, рендеры?', required: false,
        hint: 'Перечислите, что есть. Ссылки и файлы можно добавить ниже.' },
      { id: 'q6_4', key: 'links', type: 'links', label: 'Ссылки на материалы', required: false,
        hint: 'По одной ссылке на строку: сайт, соцсети, облако с файлами, Google Диск.',
        placeholder: 'https://…\nhttps://…' },
      { id: 'q6_5', key: 'files', type: 'files', label: 'Файлы', required: false,
        hint: 'Прайс, презентация, фото, документы — всё, что поможет понять бизнес.' }
    ]
  },
  {
    id: 's7', num: '07', title: 'Контакты',
    desc: 'Последний шаг: как мне с вами связаться.',
    questions: [
      { id: 'q7_1', key: 'name', type: 'text', label: 'Как вас зовут?', required: true, autocomplete: 'name', placeholder: 'Имя' },
      { id: 'q7_2', key: 'company', type: 'text', label: 'Компания или проект', required: false, autocomplete: 'organization', placeholder: 'Название' },
      { id: 'q7_3', key: 'contact', type: 'text', label: 'Телеграм, телефон или почта', required: true, autocomplete: 'off',
        hint: 'Как вам удобнее, чтобы я написала. Например: @username, +7 700 000 00 00 или name@mail.kz', placeholder: '@username' },
      { id: 'q7_4', key: 'extra', label: 'Что-то ещё, о чём я не спросила?', required: false,
        hint: 'Пожелания, опасения, примеры сайтов, которые нравятся, дедлайны — всё, что кажется важным.' },
      { id: 'q7_5', key: 'consent', type: 'consent', required: true, label: '', error: 'Без согласия отправить бриф нельзя.' }
    ]
  }
];

/* =========================================================
   3. ДАЛЬШЕ — ЛОГИКА. Для смены вопросов сюда заходить не нужно.
   ========================================================= */

const LAST = STEPS.length + 1;          // индекс финального экрана (0 — интро, 1…N — этапы)
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');

/* Состояние. Файлы (File) в черновик не попадают — localStorage их не вместит. */
const state = {
  screen: 0,
  answers: {},        // key → текст
  consent: false,
  files: [],          // File[]
  lostFiles: [],      // имена файлов из прошлой сессии (их нужно прикрепить заново)
  sending: false,
  sent: false,
  lastData: null      // последняя собранная сводка — для «Скачать копию»
};

/* ---------- Иконки ---------- */
const ICON = {
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  tick: '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="m8 12.5 3 3 5-6"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 2.8 19.5h18.4L12 3.5ZM12 10v4.5M12 17.2v.1"/></svg>'
};

/* =========================================================
   Рендер этапов из массива STEPS
   ========================================================= */
function renderQuestion(q) {
  const id = q.id;
  const desc = `${q.hint ? 'h-' + id : ''} e-${id}`.trim();
  const tag = q.important ? '<span class="tag">важно</span>' : '';
  const req = q.required ? '<span class="req" aria-hidden="true">&#8288;*</span>' : '';   // &#8288; — звёздочка не отрывается от слова
  const hint = q.hint ? `<p class="field__hint" id="h-${id}">${esc(q.hint)}</p>` : '';
  const err = `<p class="field__error" id="e-${id}" role="alert">${esc(q.error || 'Ответьте, пожалуйста, на этот вопрос — без него я не смогу двигаться дальше.')}</p>`;

  /* Согласие на обработку персональных данных (этап «Контакты») */
  if (q.type === 'consent') {
    return `<div class="field field--consent" data-key="${q.key}" data-id="${id}">
      <label class="check">
        <input type="checkbox" id="${id}" data-key="${q.key}" aria-describedby="e-${id}" aria-required="true">
        <span class="check__box">${ICON.tick}</span>
        <span class="check__text">Я даю <b>согласие на сбор и обработку моих персональных данных</b> в соответствии с Законом Республики Казахстан «О персональных данных и их защите» и принимаю
          <a href="consent.html" target="_blank" rel="noopener">Согласие на обработку персональных данных</a> и
          <a href="privacy.html" target="_blank" rel="noopener">Политику конфиденциальности</a>.<span class="req" aria-hidden="true"> *</span></span>
      </label>
      ${err}
    </div>`;
  }

  const head = `<label class="field__label" for="${id}"><span>${esc(q.label)}${req}</span>${tag}</label>${hint}`;

  /* Загрузка файлов: drag-and-drop + клик по области */
  if (q.type === 'files') {
    return `<div class="field" data-key="${q.key}" data-id="${id}">
      <p class="field__label" id="l-${id}"><span>${esc(q.label)}</span></p>${hint}
      <div class="drop" id="drop" role="button" tabindex="0" aria-labelledby="l-${id}" aria-describedby="h-${id}">
        ${ICON.upload}
        <strong>Перетащите файлы сюда или нажмите, чтобы выбрать</strong>
        <span>До ${SITE.maxFiles} файлов, каждый до ${SITE.maxFileMB} МБ</span>
        <input type="file" id="${id}" multiple tabindex="-1">
      </div>
      <p class="file-msg" id="fileMsg" role="alert"></p>
      <p class="file-note" id="fileNote" hidden></p>
      <ul class="files" id="fileList" aria-label="Загруженные файлы"></ul>
    </div>`;
  }

  /* Обычные поля */
  let control;
  if (q.type === 'text') {
    control = `<input class="input" type="text" id="${id}" data-key="${q.key}" autocomplete="${q.autocomplete || 'off'}" placeholder="${esc(q.placeholder || '')}" aria-describedby="${desc}"${q.required ? ' aria-required="true"' : ''}>`;
  } else {
    const ph = q.placeholder || 'Ваш ответ…';
    control = `<textarea class="input" id="${id}" data-key="${q.key}" rows="3" placeholder="${esc(ph)}" aria-describedby="${desc}"${q.required ? ' aria-required="true"' : ''}${q.type === 'links' ? ' inputmode="url" autocapitalize="off" spellcheck="false"' : ''}></textarea>`;
  }
  return `<div class="field" data-key="${q.key}" data-id="${id}">${head}${control}${err}</div>`;
}

function renderSteps() {
  $('#steps').innerHTML = STEPS.map((s, i) => `
    <section class="screen step" id="screen-${i + 1}" data-screen="${i + 1}" aria-labelledby="t-${s.id}" hidden>
      <div class="step__aside">
        <p class="step__eyebrow">Этап <b>${i + 1}</b> из ${STEPS.length}</p>
        <div class="step__num" aria-hidden="true">${s.num}</div>
        <h2 class="step__title" id="t-${s.id}" tabindex="-1">${esc(s.title)}</h2>
        <p class="step__desc">${esc(s.desc)}</p>
      </div>
      <div class="step__fields">${s.questions.map(renderQuestion).join('')}</div>
    </section>`).join('');

  $('#dots').innerHTML = STEPS.map((s, i) =>
    `<button type="button" class="dot" data-go="${i + 1}" title="${s.num} · ${esc(s.title)}" aria-label="Этап ${i + 1}: ${esc(s.title)}"></button>`).join('');
  $('#factSteps').textContent = STEPS.length;
}

/* =========================================================
   Растущие поля: высота подстраивается под текст, прокрутки внутри нет
   ========================================================= */
function autosize(t) {
  t.style.height = 'auto';
  const border = t.offsetHeight - t.clientHeight;
  t.style.height = (t.scrollHeight + border) + 'px';
}
function autosizeVisible() {
  $$('.screen.is-active textarea.input').forEach(autosize);
}

/* =========================================================
   Валидация
   ========================================================= */
const allQuestions = () => STEPS.flatMap(s => s.questions);
const answerOf = key => (state.answers[key] || '').trim();

function isFilled(q) {
  if (q.type === 'consent') return state.consent;
  if (q.type === 'files') return true;
  return answerOf(q.key).length > 0;
}
const fieldEl = q => $(`.field[data-id="${q.id}"]`);

function setInvalid(q, on) {
  const el = fieldEl(q);
  if (el) el.classList.toggle('is-invalid', on);
  const c = el && $('.input, input[type=checkbox]', el);
  if (c) c.setAttribute('aria-invalid', on ? 'true' : 'false');
}

/* Подсвечивает пустые обязательные поля этапа, скроллит к первому. Возвращает true, если всё ок. */
function validateStep(stepIdx, scroll = true) {
  const step = STEPS[stepIdx];
  const bad = step.questions.filter(q => q.required && !isFilled(q));
  step.questions.forEach(q => setInvalid(q, bad.includes(q)));
  if (bad.length && scroll) focusField(bad[0]);
  return bad.length === 0;
}

function focusField(q) {
  const el = fieldEl(q);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const c = $('.input, input[type=checkbox], .drop', el);
  if (c) setTimeout(() => c.focus({ preventScroll: true }), 350);
}

/* =========================================================
   Навигация между экранами
   ========================================================= */
function go(n, { push = true, focus = true } = {}) {
  n = Math.max(0, Math.min(LAST, n));
  state.screen = n;
  $$('.screen').forEach(sec => {
    const on = Number(sec.dataset.screen) === n;
    sec.hidden = !on;
    sec.classList.toggle('is-active', on);
  });
  document.body.dataset.screen = n;
  updateChrome();
  autosizeVisible();
  // мгновенно наверх (в CSS включена плавная прокрутка — на время перехода отключаем)
  const root = document.documentElement;
  root.style.scrollBehavior = 'auto';
  window.scrollTo(0, 0);
  root.style.scrollBehavior = '';

  if (push) {
    try { history.pushState({ s: n }, '', n === 0 ? '#start' : n === LAST ? '#done' : '#step-' + n); } catch (e) { /* file:// и пр. */ }
  }
  if (focus) {
    const h = $('.screen.is-active h1, .screen.is-active h2');
    if (h) h.focus({ preventScroll: true });
  }
  scheduleSave();
}

/* Счётчик, прогресс-бар, точки, подписи кнопок */
function updateChrome() {
  const n = state.screen;
  const inStep = n >= 1 && n <= STEPS.length;
  const cur = inStep ? n : 0;
  $('#counter').innerHTML = `<b>${pad2(Math.max(cur, 1))}</b> / ${pad2(STEPS.length)}`;
  const pct = n === LAST ? 100 : (cur / STEPS.length) * 100;
  $('#progressBar').style.width = pct + '%';
  const pr = $('#progress');
  pr.setAttribute('aria-valuenow', n === LAST ? STEPS.length : cur);
  pr.setAttribute('aria-valuemax', STEPS.length);

  $$('.dot').forEach((d, i) => {
    const step = STEPS[i];
    const any = step.questions.some(q => q.type !== 'consent' && q.type !== 'files' && answerOf(q.key));
    d.classList.toggle('is-current', i + 1 === n);
    d.classList.toggle('is-filled', any && i + 1 !== n);
    if (i + 1 === n) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
  });

  const last = n === STEPS.length;
  $('#btnNextLabel').textContent = state.sending ? $('#btnNextLabel').textContent : (last ? 'Отправить' : 'Далее');
  $('#year').textContent = new Date().getFullYear();
}

function next() {
  if (state.sending) return;
  const n = state.screen;
  if (n === 0) return go(1);
  if (n >= 1 && n <= STEPS.length) {
    if (!validateStep(n - 1)) return;
    if (n === STEPS.length) return submit();
    return go(n + 1);
  }
}
function back() {
  if (state.sending) return;
  if (state.screen > 0 && state.screen <= STEPS.length) go(state.screen - 1);
}

/* =========================================================
   Уведомления
   ========================================================= */
let toastTimer;
function toast(text, ms = 4500) {
  $('#toastText').textContent = text;
  const t = $('#toast');
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-on'), ms);
}
let saveTimer;
function flashSaved() {
  const s = $('#saveState');
  s.classList.add('is-on');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => s.classList.remove('is-on'), 1800);
}

/* =========================================================
   Черновик в localStorage
   ========================================================= */
let draftTimer;
function scheduleSave() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(saveDraft, 350);
}
function saveDraft() {
  if (state.sent) return;
  try {
    localStorage.setItem(SITE.draftKey, JSON.stringify({
      v: 1, ts: Date.now(),
      screen: Math.min(state.screen, STEPS.length),
      answers: state.answers,
      consent: state.consent,
      fileNames: state.files.length ? state.files.map(f => f.name) : state.lostFiles
    }));
    flashSaved();
  } catch (e) { /* приватный режим / переполнение — не страшно, ответы остаются на странице */ }
  $('#clearDraft').hidden = !hasContent();
}
function hasContent() {
  return Object.values(state.answers).some(v => String(v).trim()) || state.files.length > 0;
}
function readDraft() {
  try {
    const raw = localStorage.getItem(SITE.draftKey);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function clearDraft() {
  try { localStorage.removeItem(SITE.draftKey); } catch (e) { /* ничего */ }
}

/* Подставить значения в поля */
function fillFields() {
  allQuestions().forEach(q => {
    if (q.type === 'consent') { const c = $(`#${q.id}`); if (c) c.checked = state.consent; return; }
    if (q.type === 'files') return;
    const el = $(`#${q.id}`);
    if (el) el.value = state.answers[q.key] || '';
  });
}

/* Вернуть черновик; true — если было что восстанавливать */
function restoreDraft() {
  const d = readDraft();
  if (!d || !d.answers) return false;
  state.answers = d.answers || {};
  state.consent = !!d.consent;
  state.lostFiles = Array.isArray(d.fileNames) ? d.fileNames : [];
  fillFields();
  renderFiles();
  const had = hasContent() || state.lostFiles.length > 0;
  if (had) {
    const s = Number(d.screen) || 0;
    go(s >= 1 && s <= STEPS.length ? s : 0, { push: false, focus: false });
    toast('Черновик восстановлен');
  }
  return had;
}

/* =========================================================
   Файлы
   ========================================================= */
const MAX_BYTES = () => SITE.maxFileMB * 1024 * 1024;
function fmtSize(b) {
  if (b < 1024) return b + ' Б';
  if (b < 1024 * 1024) return Math.round(b / 1024) + ' КБ';
  return (b / 1024 / 1024).toFixed(1).replace('.', ',') + ' МБ';
}

function addFiles(list) {
  const msgs = [];
  Array.from(list).forEach(f => {
    if (f.size > MAX_BYTES()) { msgs.push(`«${f.name}» больше ${SITE.maxFileMB} МБ — не добавлен.`); return; }
    if (state.files.some(x => x.name === f.name && x.size === f.size)) return; // дубль
    if (state.files.length >= SITE.maxFiles) { msgs.push(`Можно прикрепить не больше ${SITE.maxFiles} файлов.`); return; }
    state.files.push(f);
  });
  state.lostFiles = [];
  $('#fileMsg').textContent = [...new Set(msgs)].join(' ');
  renderFiles();
  scheduleSave();
}
function removeFile(i) {
  state.files.splice(i, 1);
  $('#fileMsg').textContent = '';
  renderFiles();
  scheduleSave();
}
function renderFiles() {
  const ul = $('#fileList');
  if (!ul) return;
  ul.innerHTML = state.files.map((f, i) => `
    <li><span class="f-name" title="${esc(f.name)}">${esc(f.name)}</span>
      <span class="f-size">${fmtSize(f.size)}</span>
      <button type="button" class="f-del" data-del="${i}" aria-label="Удалить файл ${esc(f.name)}">${ICON.close}</button></li>`).join('');
  const note = $('#fileNote');
  if (state.lostFiles.length && !state.files.length) {
    note.hidden = false;
    note.textContent = 'В прошлый раз вы прикрепляли: ' + state.lostFiles.join(', ') + '. Браузер не сохраняет сами файлы — добавьте их, пожалуйста, заново.';
  } else note.hidden = true;
}

function bindFiles() {
  const drop = $('#drop');
  const input = $('input[type=file]', drop);
  drop.addEventListener('click', e => { if (e.target !== input) input.click(); });
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => { addFiles(input.files); input.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'dragend'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('is-over'); if (e.dataTransfer) addFiles(e.dataTransfer.files); });
  $('#fileList').addEventListener('click', e => {
    const b = e.target.closest('[data-del]');
    if (b) removeFile(Number(b.dataset.del));
  });
  // если файл уронили мимо зоны — браузер не должен открывать его вместо страницы
  ['dragover', 'drop'].forEach(ev => window.addEventListener(ev, e => { if (!e.target.closest('#drop')) e.preventDefault(); }));
}

/* =========================================================
   Сборка ответов (одна структура для Telegram и для файла-копии)
   ========================================================= */
function makeId() {
  const d = new Date();
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BR-${String(d.getFullYear()).slice(2)}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${rnd}`;
}

function buildData(id) {
  const steps = STEPS.map(s => ({
    num: s.num, title: s.title,
    items: s.questions
      .filter(q => q.type !== 'consent' && q.type !== 'files')
      .map(q => ({ key: q.key, label: q.label, value: answerOf(q.key) }))
      .filter(i => i.value)                       // пустые вопросы не отправляем
  })).filter(s => s.items.length);

  const summary = allQuestions()
    .filter(q => q.summary && answerOf(q.key))
    .map(q => ({ label: q.label, value: answerOf(q.key) }));

  return {
    v: 1,
    id: id || makeId(),
    website: ($('#hp') || {}).value || '',        // ловушка для ботов
    contact: { name: answerOf('name'), company: answerOf('company'), contact: answerOf('contact') },
    summary,
    steps,
    files: state.files.map(f => ({ name: f.name, size: f.size })),
    meta: { sentAt: new Date().toISOString(), tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || ''), page: location.origin + location.pathname }
  };
}

/* Текстовая копия ответов (для скачивания) */
function buildPlainText(d) {
  const line = '─'.repeat(40);
  const out = [];
  out.push(`БРИФ НА САЙТ · ${d.id}`);
  out.push('Дата: ' + new Date(d.meta.sentAt).toLocaleString('ru-RU'));
  out.push('');
  if (d.contact.name) out.push('Имя: ' + d.contact.name);
  if (d.contact.company) out.push('Компания: ' + d.contact.company);
  if (d.contact.contact) out.push('Контакт: ' + d.contact.contact);
  d.steps.forEach(s => {
    out.push('', line, `${s.num} · ${s.title.toUpperCase()}`, line);
    s.items.forEach(i => out.push('', i.label, i.value));
  });
  if (d.files.length) {
    out.push('', line, 'ПРИКРЕПЛЁННЫЕ ФАЙЛЫ (в этот файл не входят — пришлите их отдельно)', line);
    d.files.forEach(f => out.push(`• ${f.name} (${fmtSize(f.size)})`));
  }
  return out.join('\n') + '\n';
}

function downloadCopy() {
  const d = state.lastData || buildData();
  const text = '﻿' + buildPlainText(d);               // BOM — чтобы Блокнот Windows не ломал кириллицу
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const slug = (d.contact.name || 'ответы').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 30);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `бриф_${slug}_${d.meta.sentAt.slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* =========================================================
   Отправка
   Главное правило: ответы не должны теряться ни при какой ошибке.
   Поэтому: черновик очищается ТОЛЬКО после подтверждённой доставки,
   а при любой ошибке человеку предлагается скачать файл.
   ========================================================= */
const endpointUrl = () => ((window.BRIEF_CONFIG && window.BRIEF_CONFIG.endpoint) || '').trim();

async function postWithTimeout(url, options, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { ...options, signal: ctl.signal }); }
  finally { clearTimeout(t); }
}

function setSending(on, label) {
  state.sending = on;
  const b = $('#btnNext');
  b.classList.toggle('is-busy', on);
  b.setAttribute('aria-busy', on ? 'true' : 'false');
  if (label) $('#btnNextLabel').textContent = label;
  else if (!on) $('#btnNextLabel').textContent = state.screen === STEPS.length ? 'Отправить' : 'Далее';
}
window.addEventListener('beforeunload', e => { if (state.sending) { e.preventDefault(); e.returnValue = ''; } });

function validateAll() {
  for (let i = 0; i < STEPS.length; i++) {
    const miss = STEPS[i].questions.some(q => q.required && !isFilled(q));
    if (miss) {
      if (state.screen !== i + 1) go(i + 1, { focus: false });
      requestAnimationFrame(() => validateStep(i, true));
      return false;
    }
  }
  return true;
}

async function submit() {
  if (!validateAll()) return;

  // Ловушка для ботов: человек ничего не видит, бот «успешно» уходит в никуда
  if (($('#hp').value || '').trim()) { state.sent = true; renderFinal('sent'); return; }

  const data = buildData();
  state.lastData = data;
  try { localStorage.setItem(SITE.draftKey + ':last', JSON.stringify(data)); } catch (e) { /* ничего */ }

  const url = endpointUrl();

  /* Адрес приёмника не задан → скачиваем файл вместо отправки */
  if (!url) {
    renderFinal('offline');
    try { downloadCopy(); } catch (e) { /* кнопка на экране всё равно есть */ }
    return;
  }

  setSending(true, 'Отправка…');
  let status = 'failed';
  let failedFiles = [];
  try {
    // text/plain — «простой» запрос без предварительного CORS-запроса; воркер всё равно читает JSON
    const res = await postWithTimeout(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) }, 30000);
    const j = await res.json().catch(() => ({}));
    if (!res.ok || j.ok === false) throw new Error(j.error || ('HTTP ' + res.status));
    status = 'sent';

    // Тексты доставлены. Файлы — по одному, чтобы не упереться в лимит размера запроса
    for (let i = 0; i < state.files.length; i++) {
      setSending(true, `Файл ${i + 1}/${state.files.length}…`);
      try {
        const fd = new FormData();
        fd.append('type', 'file');
        fd.append('id', data.id);
        fd.append('name', state.files[i].name);
        fd.append('file', state.files[i], state.files[i].name);
        const r = await postWithTimeout(url, { method: 'POST', body: fd }, 180000);
        const rj = await r.json().catch(() => ({}));
        if (!r.ok || rj.ok === false) throw new Error('file');
      } catch (e) { failedFiles.push(state.files[i].name); }
    }
  } catch (e) {
    status = 'failed';
  }
  setSending(false);
  renderFinal(status, { failedFiles });
}

/* =========================================================
   Финальный экран
   ========================================================= */
function renderFinal(status, info = {}) {
  const sent = status === 'sent';
  const failedFiles = info.failedFiles || [];
  const statusEl = $('#finalStatus');

  $('#finalEyebrow').textContent = sent ? 'Бриф получен' : 'Ответы собраны';
  $('#finalLead').textContent = sent
    ? 'Я получила ваш бриф и скоро с вами свяжусь.'
    : 'Осталось передать ответы мне — это займёт минуту.';

  let html;
  if (sent && !failedFiles.length) {
    const num = (state.lastData || {}).id;
    html = `${ICON.ok}<div><p><b>Бриф доставлен.</b>${num ? ' Номер обращения: ' + esc(num) + '.' : ''}</p><p>Копию ответов можно скачать — на всякий случай.</p></div>`;
    statusEl.className = 'status';
  } else if (sent) {
    html = `${ICON.warn}<div><p><b>Ответы доставлены, но не все файлы дошли:</b> ${failedFiles.map(esc).join(', ')}.</p><p>Пришлите их мне в Telegram — остальное у меня уже есть.</p></div>`;
    statusEl.className = 'status status--warn';
  } else if (status === 'offline') {
    html = `${ICON.warn}<div><p><b>Автоматическая отправка пока не подключена.</b> Файл с ответами скачан на ваше устройство.</p><p>Пришлите его мне в Telegram — или скачайте ещё раз кнопкой ниже.</p></div>`;
    statusEl.className = 'status status--warn';
  } else {
    html = `${ICON.warn}<div><p><b>Не получилось отправить ответы автоматически.</b> Ничего не потеряно — они сохранены в вашем браузере.</p><p>Повторите отправку или скачайте файл и пришлите его мне в Telegram.</p></div>`;
    statusEl.className = 'status status--warn';
  }
  statusEl.innerHTML = html;

  // «Что дальше» — только после реальной доставки
  $('#nextBlock').hidden = !sent;
  $('#nextList').innerHTML = SITE.nextSteps.map(s =>
    `<li><div><strong>${esc(s.title)}</strong><span>${esc(s.text.replace('{replyTime}', SITE.replyTime))}</span></div></li>`).join('');

  $('#btnRetry').hidden = sent || status === 'offline';
  $('#btnEdit').hidden = sent;
  $('#btnTelegram').href = 'https://t.me/' + SITE.telegram;

  if (sent) { state.sent = true; clearDraft(); try { localStorage.removeItem(SITE.draftKey + ':last'); } catch (e) { /* ничего */ } $('#clearDraft').hidden = true; }
  go(LAST);
}

/* =========================================================
   Запуск
   ========================================================= */
function init() {
  renderSteps();
  bindFiles();

  $('#btnTelegram').href = 'https://t.me/' + SITE.telegram;

  // Ввод текста: ответ в состояние, рост поля, автосохранение
  $('#steps').addEventListener('input', e => {
    const el = e.target;
    if (!el.matches('.input')) return;
    state.answers[el.dataset.key] = el.value;
    if (el.tagName === 'TEXTAREA') autosize(el);
    const q = allQuestions().find(x => x.key === el.dataset.key);
    if (q && el.value.trim()) setInvalid(q, false);
    updateChrome();
    scheduleSave();
  });
  $('#steps').addEventListener('change', e => {
    const el = e.target;
    if (el.matches('input[type=checkbox][data-key="consent"]')) {
      state.consent = el.checked;
      if (el.checked) setInvalid(allQuestions().find(q => q.type === 'consent'), false);
      scheduleSave();
    }
  });

  // Навигация
  $('#btnStart').addEventListener('click', () => go(1));
  $('#btnNext').addEventListener('click', next);
  $('#btnBack').addEventListener('click', back);
  $('#brand').addEventListener('click', () => { if (!state.sending) go(0); });
  $('#dots').addEventListener('click', e => {
    const d = e.target.closest('[data-go]');
    if (d && !state.sending) go(Number(d.dataset.go));
  });
  // Enter в однострочном поле = «Далее», а не отправка формы браузером
  $('#briefForm').addEventListener('submit', e => { e.preventDefault(); next(); });

  // Финал
  $('#btnDownload').addEventListener('click', downloadCopy);
  $('#btnRetry').addEventListener('click', () => { go(STEPS.length, { focus: false }); submit(); });
  $('#btnEdit').addEventListener('click', () => go(STEPS.length));

  // Очистка черновика
  $('#clearDraft').addEventListener('click', () => {
    if (!confirm('Удалить все введённые ответы с этого устройства? Это нельзя отменить.')) return;
    clearDraft();
    state.answers = {}; state.consent = false; state.files = []; state.lostFiles = [];
    fillFields(); renderFiles(); $$('textarea.input').forEach(autosize);
    $('#clearDraft').hidden = true;
    go(0);
  });

  // Кнопки браузера «назад/вперёд»
  window.addEventListener('popstate', e => {
    let s = e.state && typeof e.state.s === 'number' ? e.state.s : 0;
    if (s === LAST && !state.sent && !state.lastData) s = STEPS.length;
    go(s, { push: false, focus: false });
  });

  // Поля подстраиваются при смене ширины и после загрузки шрифтов
  window.addEventListener('resize', autosizeVisible);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(autosizeVisible);

  // Сохраняем черновик при уходе со страницы
  window.addEventListener('pagehide', saveDraft);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveDraft(); });

  const restored = restoreDraft();
  if (!restored) go(0, { push: false, focus: false });
  $('#btnStartLabel').textContent = restored ? 'Продолжить' : 'Начать';
  $('#clearDraft').hidden = !hasContent();
  try { history.replaceState({ s: state.screen }, '', state.screen === 0 ? '#start' : '#step-' + state.screen); } catch (e) { /* ничего */ }
  updateChrome();
  autosizeVisible();
}

init();
