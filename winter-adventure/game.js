const WIDTH = 900;
const HEIGHT = 600;
const canvas = document.querySelector('#winter-adventure-canvas');
const ctx = canvas.getContext('2d');
const font = '42px Arial, sans-serif';
const bigFont = '85px Arial, sans-serif';
const C = { dark: '#141126', purple: '#412b52', pink: '#dc64a0', light: '#ffe6f0', white: '#fff', green: '#28824b', orange: '#ff8c00' };
const LEVELS = [
  { name: 'Похищенные подарки', place: 'Ктоград', gifts: 4 },
  { name: 'Лесная тропа', place: 'Заснеженный лес', gifts: 5 },
  { name: 'Крыши Ктограда', place: 'Верхушки домов', gifts: 6 },
  { name: 'Пещера Гринча', place: 'Гора Крампит', gifts: 7 },
  { name: 'Возвращение подарков', place: 'Центральная площадь', gifts: 8 },
  { name: 'Спасаем Новый год', place: 'Праздничная площадь', gifts: 9 },
];
let page = 'menu';
let currentLang = 'ru';
let brightness = 70;
let records = 0;
let status = '';
let statusUntil = 0;
let level = 1;
let gifts = [];
let collected = 0;
let bestScore = 0;
let campaignTotal = Number(localStorage.getItem('grinch-campaign-score') || 0);
const homeScore = document.querySelector('[data-home-score]');
const homeHint = document.querySelector('[data-home-hint]');

function updateHomeScore() {
  if (homeScore) homeScore.textContent = String(campaignTotal);
}

updateHomeScore();

function startLevel(number) {
  level = number;
  player = { x: 300, y: 100, vy: 0, onGround: true };
  collected = 0;
  const count = LEVELS[number - 1].gifts;
  gifts = Array.from({ length: count }, (_, i) => ({
    x: 45 + i * (810 / (count - 1)),
    y: i % 2 === 0 ? 412 : 335,
    taken: false,
  }));
  page = 'level';
}
let player = { x: 300, y: 100, vy: 0, onGround: true };
const keys = new Set();
let pointer = { x: 0, y: 0 };
let buttons = [];
let lastDraw = 0;
const snow = Array.from({ length: 100 }, () => ({ x: Math.random() * WIDTH, y: Math.random() * HEIGHT, size: 1 + Math.floor(Math.random() * 3) }));
const grinchSprite = new Image();
grinchSprite.src = '../assets/images/grinch-sprite.png';

canvas.width = WIDTH;
canvas.height = HEIGHT;

function translated(value) {
  if (currentLang === 'ru') return value;
  return value.split(/\s+/).map((word) => {
    const leading = word.match(/^[^\p{L}\p{N}]*/u)?.[0] ?? '';
    const trailing = word.match(/[^\p{L}\p{N}]*$/u)?.[0] ?? '';
    return `${leading}БЕБЕБЕ${trailing}`;
  }).join(' ');
}

function drawText(value, x, y, size = font, color = C.white) {
  ctx.font = size;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(translated(value), x, y);
}

function drawBackground() {
  ctx.fillStyle = C.dark;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 35; i += 1) {
    ctx.fillStyle = '#645a96';
    ctx.fillRect((i * 97) % WIDTH, (i * 53) % HEIGHT, 4, 4);
  }
  ctx.fillStyle = '#5a2d23';
  ctx.fillRect(430, 450, 40, 70);
  ctx.fillStyle = C.green;
  ctx.beginPath(); ctx.moveTo(450, 170); ctx.lineTo(340, 330); ctx.lineTo(560, 330); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1e6e41';
  ctx.beginPath(); ctx.moveTo(450, 250); ctx.lineTo(315, 430); ctx.lineTo(585, 430); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#145a37';
  ctx.beginPath(); ctx.moveTo(450, 330); ctx.lineTo(290, 500); ctx.lineTo(610, 500); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.pink;
  [[420, 290], [480, 320], [390, 390], [500, 410], [450, 460], [530, 360]].forEach(([x, y]) => ctx.fillRect(x, y, 12, 12));
  ctx.fillStyle = '#ffdc50';
  ctx.beginPath();
  [[450, 120], [460, 150], [490, 150], [465, 170], [475, 200], [450, 180], [425, 200], [435, 170], [410, 150], [440, 150]].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath(); ctx.fill();
  for (const flake of snow) {
    ctx.fillStyle = C.white;
    ctx.fillRect(flake.x, flake.y, flake.size, flake.size);
    flake.y += flake.size;
    if (flake.y > HEIGHT) { flake.y = 0; flake.x = Math.random() * WIDTH; }
  }
}

function drawButton(label, x, y, width = 300, height = 65) {
  const hover = pointer.x >= x && pointer.x <= x + width && pointer.y >= y && pointer.y <= y + height;
  ctx.fillStyle = C.pink;
  ctx.fillRect(x - 5, y - 5, width + 10, height + 10);
  ctx.fillStyle = hover ? '#6e4182' : C.purple;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = C.light;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  drawText(label, x + width / 2, y + height / 2);
  buttons.push({ x, y, width, height, label });
}

function drawFrame() {
  buttons = [];
  drawBackground();
  if (page === 'menu') {
    drawText('WINTER ADVENTURE', WIDTH / 2, 85, bigFont, C.light);
    drawButton('Играть', 300, 220);
    drawButton('Настройки', 300, 310);
    drawButton('Рекорды', 300, 400);
    drawButton('Выход', 300, 490);
  } else if (page === 'levels') {
    drawText('ВЫБЕРИ УРОВЕНЬ', WIDTH / 2, 95, bigFont, C.light);
    for (let i = 0; i < LEVELS.length; i += 1) {
      drawButton(`${i + 1}. ${LEVELS[i].name}`, 100 + (i % 2) * 390, 175 + Math.floor(i / 2) * 85, 360, 60);
    }
    drawButton('Назад', 300, 445);
  } else if (page === 'settings') {
    drawText('=== Меню настроек ===', WIDTH / 2, 85, bigFont, '#d2dcff');
    drawText(`Яркость: ${brightness}%`, WIDTH / 2, 135);
    drawButton('1. Измерить громкость звука', 220, 170, 460, 55);
    drawButton('−', 220, 245, 220, 55);
    drawButton('+', 460, 245, 220, 55);
    drawButton('3. Язык: русский / БЕБЕБЕ', 220, 320, 460, 55);
    drawButton('Назад', 220, 395, 460, 55);
    if (status && performance.now() < statusUntil) drawText(status, WIDTH / 2, 490, '30px Arial, sans-serif');
  } else if (page === 'records') {
    drawText('РЕКОРДЫ', WIDTH / 2, 150, bigFont, C.light);
    drawText(`Твой рекорд: ${records}`, WIDTH / 2, 280);
    drawButton('Назад', 300, 400);
  } else if (page === 'complete') {
    drawText('УРОВЕНЬ ПРОЙДЕН!', WIDTH / 2, 150, bigFont, C.light);
    drawText(`Собрано подарков: ${collected}`, WIDTH / 2, 270);
    drawText(level === LEVELS.length ? 'Гринч вернул праздник в Ктоград!' : LEVELS[level - 1].place, WIDTH / 2, 320, '30px Arial, sans-serif', C.light);
    if (level < LEVELS.length) drawButton('Далее', 300, 370);
    else drawButton('Пройти снова', 300, 370);
    drawButton('В меню', 300, 460);
  } else if (page === 'exit') {
    drawText('Чтобы выйти, закройте вкладку браузера', WIDTH / 2, HEIGHT / 2, '32px Arial, sans-serif', C.light);
    drawButton('Назад', 300, 400);
  } else if (page === 'level') {
    const chapter = LEVELS[level - 1];
    drawText(`Уровень ${level}: ${chapter.name}`, WIDTH / 2, 42, '34px Arial, sans-serif', C.light);
    drawText(`Задача: собрать подарки в месте «${chapter.place}»`, WIDTH / 2, 78, '24px Arial, sans-serif');
    drawText(`Подарки: ${collected} / ${gifts.length}`, WIDTH / 2, 108, '27px Arial, sans-serif');
    drawText('← → движение   SPACE прыжок   ESC назад', WIDTH / 2, 138, '22px Arial, sans-serif');
    for (const gift of gifts) {
      if (gift.taken) continue;
      ctx.fillStyle = '#d94b45';
      ctx.fillRect(gift.x, gift.y, 26, 24);
      ctx.fillStyle = '#ffdc50';
      ctx.fillRect(gift.x + 10, gift.y, 6, 24);
      ctx.fillRect(gift.x, gift.y + 8, 26, 4);
      if (player.x < gift.x + 26 && player.x + 40 > gift.x &&
          player.y < gift.y + 24 && player.y + 60 > gift.y) {
        gift.taken = true;
        collected += 1;
        campaignTotal += 1;
        localStorage.setItem('grinch-campaign-score', String(campaignTotal));
        updateHomeScore();
      }
    }
    if (grinchSprite.complete && grinchSprite.naturalWidth > 0) {
      ctx.drawImage(grinchSprite, player.x - 12, player.y - 24, 64, 84);
    } else {
      ctx.fillStyle = C.orange;
      ctx.fillRect(player.x, player.y, 40, 60);
    }
    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 440); ctx.lineTo(WIDTH, 440); ctx.stroke();
    player.x += ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * 5;
    player.x = Math.max(0, Math.min(player.x, WIDTH - 40));
    if (collected === gifts.length && gifts.length > 0) {
      bestScore = Math.max(bestScore, collected);
      records = Math.max(records, bestScore);
      page = 'complete';
    }
    if (keys.has('Space') && player.onGround) { player.vy = -12; player.onGround = false; }
    player.vy += 0.8;
    player.y += player.vy;
    if (player.y + 60 >= 440) { player.y = 380; player.vy = 0; player.onGround = true; }
  }
}

function screenPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((event.clientX - rect.left) / rect.width) * WIDTH, y: ((event.clientY - rect.top) / rect.height) * HEIGHT };
}

homeHint?.addEventListener('click', () => {
  const hints = [
    'Подпрыгивай у подарков на верхних площадках.',
    'На каждом уровне нужно собрать все подарки.',
    'Стрелки ведут Гринча к подаркам, пробел помогает прыгать.',
    'Ищи подарки по всей площадке Ктограда.',
  ];
  const hint = hints[Math.floor(Math.random() * hints.length)];
  homeHint.querySelector('strong').textContent = hint;
  homeHint.querySelector('small').textContent = 'Нажми ещё раз — будет новая подсказка';
});

canvas.addEventListener('pointermove', (event) => { pointer = screenPoint(event); });
canvas.addEventListener('pointerdown', (event) => {
  pointer = screenPoint(event);
  const hit = buttons.find((button) => pointer.x >= button.x && pointer.x <= button.x + button.width && pointer.y >= button.y && pointer.y <= button.y + button.height);
  if (!hit) return;
  if (page === 'menu') {
    if (hit.label === 'Играть') page = 'levels';
    else if (hit.label === 'Настройки') page = 'settings';
    else if (hit.label === 'Рекорды') page = 'records';
    else if (hit.label === 'Выход') page = 'exit';
  } else if (page === 'levels') {
    if (hit.label === 'Назад') page = 'menu';
    else startLevel(Number(hit.label.match(/^\d+/)?.[0] ?? 1));
  } else if (page === 'complete') {
    if (hit.label === 'Далее') startLevel(level + 1);
    else if (hit.label === 'Пройти снова') startLevel(1);
    else if (hit.label === 'В меню') page = 'menu';
  } else if (page === 'settings') {
    if (hit.label === 'Назад') page = 'menu';
    else if (hit.label === '1. Измерить громкость звука') { status = `Текущий уровень громкости: ${Math.floor(Math.random() * 101)}% (заглушка, микрофон не опрошен).`; statusUntil = performance.now() + 4000; }
    else if (hit.label === '−' || hit.label === '+') { brightness = Math.max(0, Math.min(100, brightness + (hit.label === '−' ? -5 : 5))); status = `Яркость установлена на ${brightness}% (заглушка, экран не изменён).`; statusUntil = performance.now() + 4000; }
    else { currentLang = currentLang === 'ru' ? 'bebebe' : 'ru'; status = 'Язык переключён.'; statusUntil = performance.now() + 4000; }
  } else if ((page === 'records' || page === 'exit') && hit.label === 'Назад') page = 'menu';
});
window.addEventListener('keydown', (event) => {
  if (document.querySelector('[data-tab="game"]')?.getAttribute('aria-selected') !== 'true') return;
  if (event.target.closest?.('[role="tab"], input, textarea, select, button')) return;
  if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  if (event.code === 'Escape') {
    if (page === 'level') page = 'levels';
    else if (page !== 'menu') page = 'menu';
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

function frame(now) {
  if (now - lastDraw >= 1000 / 60) { drawFrame(); lastDraw = now; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
