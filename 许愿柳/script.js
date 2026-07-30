const form = document.querySelector('#wishForm');
const input = document.querySelector('#wishInput');
const count = document.querySelector('#count');
const consent = document.querySelector('#consent');
const submitWish = document.querySelector('#submitWish');
const langToggle = document.querySelector('#langToggle');
const musicToggle = document.querySelector('#musicToggle');
const packageAction = document.querySelector('#packageAction');
const productZone = document.querySelector('#productZone');
const spark = document.querySelector('#spark');
const stage = document.querySelector('#willowStage');
const chargeRing = document.querySelector('#chargeRing');
const reply = document.querySelector('#reply');
const resultCard = document.querySelector('#resultCard');
const reset = document.querySelector('#reset');

let wish = '';
let lang = 'zh';
let opened = false;
let sealed = false;
let holdTimer = null;
let startTime = 0;
let animationFrame = null;
let hasBroken = false;
let audioContext = null;
let musicNodes = [];
let musicOn = false;

const i18n = {
  zh: {
    music: '音乐', eyebrow: '仅限单次使用', title: '许愿柳', meta2: '不可撤回',
    tag: '写下欲望之前，先确认代价', headline2: '请许愿前仔细思考',
    intro: '可实现一个愿望。愿望一旦许下，将无法撤销或重复。每个人最多只能许一个愿望。', openStep: '打开包装，取出许愿柳', wishStep: '写下唯一愿望并确认后果', breakStep: '长按红点直到折断许愿柳',
    leftCardTitle: '许愿提示', leftCardText: '越短的愿望，越容易被误读；越贪心的愿望，越容易被听懂。',
    openPackage: '拆开纸盒', openedPackage: '纸盒已开', holdNote: '拆封后，长按红点 3 秒折断', holdReady: '愿望已写入。长按折断，把你的愿望交给许愿柳。',
    label: '你要交给许愿柳的话', think: '请考虑长期影响；愿望不可逆', consent: '我知道愿望一旦许下，将无法撤销或修改，我愿意承担愿望结果带来的全部责任。', sealWish: '把愿望写入许愿柳',
    rightCardTitle: '愿望限制', rightCardText: '无法实现涉及时间操控、复活、永生，或创造更多 One Wish Willow的愿望。',
    again: '重新拆封',  footerMid: 'TABI Cat Curiosities 不对愿望误解造成的结果负责。', footerRight: '额外许愿柳不会改写旧愿望', loading: '正在折断许愿柳……', wait: '你的愿望正在实现',
    placeholder: '例如：让我明天当上美国总统', toggle: 'EN', needOpen: '先拆开纸盒。', needSeal: '先写入愿望并勾选后果。', musicOff: '音乐', musicOn: '静音'
  },
  en: {
    music: 'MUSIC', eyebrow: 'each person is heard only once', title: 'THE SPLINTER RITE', meta1: 'single use', meta2: 'irreversible',
    tag: 'Name the cost before naming desire', headline1: 'Do not', headline2: 'let it hear too soon',
    intro: 'Open the paper case, write the sentence you keep hiding, then let the heated branch answer through the crack. Once made, a wish cannot be undone or repeated.', openStep: 'Open the case and release the willow', wishStep: 'Write one wish and accept the risk', breakStep: 'Hold the red point until it snaps',
    leftCardTitle: 'Wish note', leftCardText: 'Short wishes are easy to misread; greedy wishes are easy to understand.',
    openPackage: 'Open case', openedPackage: 'Case opened', holdNote: 'After opening, hold the red point for 3 seconds', holdReady: 'Wish sealed. Hold the red point and give it to the crack.',
    label: 'What you give the willow', think: 'Consider long-term effects; wishes are irreversible', consent: 'I understand: the wish cannot be undone, and I accept all misread consequences.', sealWish: 'Press wish into grain',
    rightCardTitle: 'Use notice', rightCardText: 'One wish per person. No time control, resurrection, immortality, or creating more wish willows.', resultLabel: 'crack receipt / side effect',
    again: 'Open again', footerLeft: 'Limits: time, resurrection, immortality, copies', footerMid: 'TABI Cat Curiosities is not liable for misread wishes', footerRight: 'Extra willows do not alter old wishes', loading: 'The crack is answering…', wait: 'Waiting for the crack.',
    placeholder: 'Example: give me 100,000 before tomorrow', toggle: '中文', needOpen: 'Open the case first.', needSeal: 'Seal your wish and accept the consequence first.', musicOff: 'MUSIC', musicOn: 'MUTE'
  }
};
function applyLanguage() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(node => {
    const value = i18n[lang][node.dataset.i18n];
    if (value) node.textContent = value;
  });
  input.placeholder = i18n[lang].placeholder;
  langToggle.textContent = i18n[lang].toggle;
  packageAction.textContent = opened ? i18n[lang].openedPackage : i18n[lang].openPackage;
  musicToggle.textContent = musicOn ? i18n[lang].musicOn : i18n[lang].musicOff;
  if (!hasBroken) reply.textContent = i18n[lang].wait;
}

function setStatus(message) {
  const holdNote = document.querySelector('#holdNote');
  holdNote.textContent = message;
}

function updateSubmitState() {
  submitWish.disabled = !input.value.trim() || !consent.checked;
  count.textContent = `${input.value.length}/120`;
}

function makeAudioContext() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  return audioContext;
}

function startMusic() {
  const context = makeAudioContext();
  const master = context.createGain();
  master.gain.value = 0.055;
  master.connect(context.destination);

  const drone = context.createOscillator();
  drone.type = 'sawtooth';
  drone.frequency.value = 56;
  const droneFilter = context.createBiquadFilter();
  droneFilter.type = 'lowpass';
  droneFilter.frequency.value = 360;
  drone.connect(droneFilter).connect(master);
  drone.start();

  const lfo = context.createOscillator();
  const lfoGain = context.createGain();
  lfo.frequency.value = 0.08;
  lfoGain.gain.value = 70;
  lfo.connect(lfoGain).connect(droneFilter.frequency);
  lfo.start();

  const bellTimer = setInterval(() => {
    if (!musicOn || !audioContext) return;
    const now = audioContext.currentTime;
    const bell = audioContext.createOscillator();
    const bellGain = audioContext.createGain();
    bell.type = 'sine';
    bell.frequency.value = [277, 311, 370, 415][Math.floor(Math.random() * 4)];
    bellGain.gain.setValueAtTime(0.0001, now);
    bellGain.gain.exponentialRampToValueAtTime(0.07, now + 0.03);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    bell.connect(bellGain).connect(master);
    bell.start(now);
    bell.stop(now + 1.6);
  }, 1900);

  musicNodes = [drone, lfo, master, bellTimer];
}

function stopMusic() {
  for (const node of musicNodes) {
    if (typeof node === 'number') clearInterval(node);
    else if (node.stop) { try { node.stop(); } catch (_) {} }
    else if (node.disconnect) { try { node.disconnect(); } catch (_) {} }
  }
  musicNodes = [];
}

function makeCrackSound() {
  const context = makeAudioContext();
  const duration = 0.42;
  const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / context.sampleRate;
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t / duration, 2.8) * 0.7 + Math.sin(t * 1700) * Math.exp(-t * 30) * 0.35;
  }
  const source = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.9, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  source.buffer = buffer;
  source.connect(gain).connect(context.destination);
  source.start();
}

function updateCharge() {
  const elapsed = Date.now() - startTime;
  const percent = Math.min(100, Math.round(elapsed / 3000 * 100));
  chargeRing.textContent = `${percent}%`;
  if (percent < 100) animationFrame = requestAnimationFrame(updateCharge);
}

async function getSideEffect(userWish) {
  const fallback = localOracle(userWish);
  try {
    const response = await fetch('/api/wish-side-effect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wish: userWish, lang })
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.reply) return data.reply;
    return `${fallback}\n\n（AI 接口未成功：${data.error || response.status}，当前显示本地兜底）`;
  } catch (error) {
    return `${fallback}\n\n（AI 接口未连接：${error.message}，当前显示本地兜底）`;
  }
}
function localOracle(userWish) {
  const text = userWish.trim();
  if (lang === 'en') {
    return `Granted: ${text}.\nCost: one important part of your normal life will be removed to make room for it.\nConsequences: relationships around you become unstable, and the benefit cannot be returned or corrected.`;
  }
  if (/健康|身体|病|疼/.test(text)) {
    return '结果：你的身体会恢复健康，并且很难再生病。\n代价：疼痛、疲惫、饥饿这些提醒会明显变弱。\n后果：你可能无法及时发现危险，也会逐渐失去对身体真实状态的判断。';
  }
  if (/钱|万|富|财富/.test(text)) {
    return '结果：钱会以合理但突然的方式来到你手里。\n代价：这笔钱会挤掉你原本的一段关系、机会或名声。\n后果：你能解决眼前问题，但会有人因此疏远你，且无法证明这不是你的选择。';
  }
  return `结果：你的愿望“${text}”会被实现。\n代价：许愿柳会拿走一件你现在没有写进愿望里的重要东西。\n后果：愿望不能撤回，后续影响会继续扩大，你只能接受它的解释方式。`;
}
function startHold(event) {
  event.preventDefault();
  if (!opened) return setStatus(i18n[lang].needOpen);
  if (!sealed) return setStatus(i18n[lang].needSeal);
  if (hasBroken) return;
  startTime = Date.now();
  stage.classList.add('charging');
  updateCharge();
  holdTimer = setTimeout(breakWillow, 3000);
}

function cancelHold() {
  if (hasBroken) return;
  clearTimeout(holdTimer);
  cancelAnimationFrame(animationFrame);
  stage.classList.remove('charging');
  chargeRing.textContent = '0%';
}

async function breakWillow() {
  if (hasBroken) return;
  hasBroken = true;
  clearTimeout(holdTimer);
  cancelAnimationFrame(animationFrame);
  chargeRing.textContent = 'CRACK!';
  stage.classList.remove('charging');
  stage.classList.add('broken');
  document.body.classList.add('flash');
  makeCrackSound();
  setTimeout(() => stage.classList.add('vanished'), 900);
  setTimeout(async () => {
    resultCard.classList.add('show');
    reply.textContent = i18n[lang].loading;
    reply.textContent = await getSideEffect(wish);
  }, 1450);
}

function resetAll() {
  wish = '';
  opened = false;
  sealed = false;
  hasBroken = false;
  input.value = '';
  consent.checked = false;
  productZone.classList.remove('opened');
  stage.className = 'willow-stage';
  resultCard.classList.remove('show');
  document.body.classList.remove('flash');
  chargeRing.textContent = '0%';
  reply.textContent = i18n[lang].wait;
  setStatus(i18n[lang].holdNote);
  updateSubmitState();
  applyLanguage();
}

packageAction.addEventListener('click', () => {
  opened = true;
  productZone.classList.add('opened');
  packageAction.textContent = i18n[lang].openedPackage;
  setStatus(sealed ? i18n[lang].holdReady : i18n[lang].holdNote);
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!opened) return setStatus(i18n[lang].needOpen);
  if (!input.value.trim() || !consent.checked) return;
  wish = input.value.trim();
  sealed = true;
  setStatus(i18n[lang].holdReady);
});
input.addEventListener('input', updateSubmitState);
consent.addEventListener('change', updateSubmitState);
langToggle.addEventListener('click', () => { lang = lang === 'zh' ? 'en' : 'zh'; applyLanguage(); });
musicToggle.addEventListener('click', async () => {
  musicOn = !musicOn;
  if (musicOn) { startMusic(); await audioContext.resume(); } else stopMusic();
  applyLanguage();
});
spark.addEventListener('pointerdown', startHold);
spark.addEventListener('pointerup', cancelHold);
spark.addEventListener('pointerleave', cancelHold);
spark.addEventListener('pointercancel', cancelHold);
reset.addEventListener('click', resetAll);

updateSubmitState();
applyLanguage();





