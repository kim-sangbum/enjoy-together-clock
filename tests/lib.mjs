// 시험 공통 함수: 화면을 읽고 실제 클릭·터치로 조작한다
export const START = '.game-card button';
export const state = (t) => t.js(`(() => {
  const txt = document.querySelector('.game-card').innerText;
  const ang = (e) => +e.getAttribute('transform').match(/rotate\\(([\\d.]+)/)[1];
  const clocks = [...document.querySelectorAll('.play-clock svg')].map((s) => {
    const m = Math.round(ang(s.querySelector('[data-hand=minute]')) / 6);
    const h = Math.round((ang(s.querySelector('[data-hand=hour]')) - m * 0.5) / 30) || 12;
    return { h, m };
  });
  return { level: +(txt.match(/(?:Level|연습) (\\d+)/) || [])[1], score: +(txt.match(/(?:점수|맞힘): (\\d+)/) || [])[1],
    time: +(txt.match(/남은 시간: (\\d+)/) || [])[1], clocks,
    popup: !!document.querySelector('.popup-bounce'), paused: txt.includes('잠깐 멈췄어요'),
    explain: [...document.querySelectorAll('.explain-line')].map((e) => e.innerText),
    lives: document.querySelectorAll('.play-hearts .scale-110').length,
    hint: [...document.querySelectorAll('.hint-line')].map((e) => e.innerText), hints: document.querySelectorAll('[data-hint-heart=on]').length,
    make: document.querySelector('.make-target')?.innerText.trim() || null,
    options: [...document.querySelectorAll('.play-options:not(.play-explain):not(.play-make):not(.play-hint) button')].map((b) => b.innerText.trim()) };
})()`);
export const answerOf = ({ clocks: [a, b], level }) => {
  if (b) { const d = (b.h * 60 + b.m - a.h * 60 - a.m + 720) % 720; return d === 60 ? '1시간' : `${d}분`; }
  if (a.m === 0) return `${a.h}시 정각`;
  if ((level - 1) % 5 === 3 && a.m > 30) return `${(a.h % 12) + 1}시 ${60 - a.m}분 전`;
  return `${a.h}시 ${a.m}분`;
};
export const nth = (i) => `.play-options button:nth-child(${i + 1})`;
export const LOCK = 560;
export const choose = async (t, right) => {
  await t.sleep(LOCK);
  const s = await state(t);
  if (s.make) { // 바늘 돌리기 문제: 바늘을 끌어 맞춘다 (틀릴 때는 시를 하나 더 간다)
    const want = parseTime(s.make);
    await turnTo(t, right ? want : { h: (want.h % 12) + 1, m: want.m });
    await t.press('.play-make button');
    await t.sleep(60);
    return;
  }
  const i = s.options.findIndex((o) => (o === answerOf(s)) === right);
  if (i < 0) throw new Error('보기를 찾지 못함: ' + JSON.stringify(s));
  await t.press(nth(i));
  await t.sleep(60);
};
export const fits = (t) => t.js(`[...document.querySelectorAll('.play-options button, .play-hearts, .play-clock svg, .hint-button')].every((e) => {
  const r = e.getBoundingClientRect(), c = document.querySelector('.game-card').getBoundingClientRect();
  return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && r.bottom <= c.bottom && r.right <= c.right; })
  // 생명 하트(연습에서는 그만하기)와 힌트 버튼이 다른 것에 가려지지 않았는지
  && [...document.querySelectorAll('.life-heart, .stop-practice, .hint-button')].every((e) => { const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 0 && top && e.contains(top); })
  && document.querySelectorAll('.life-heart, .stop-practice').length > 0
  // 왼쪽이 생명, 오른쪽이 힌트이고 서로 겹치지 않는지
  && [...document.querySelectorAll('.life-heart, .stop-practice')].every((e) => { const r = e.getBoundingClientRect(), h = document.querySelector('.hint-button').getBoundingClientRect(); return r.right <= h.left && r.top < h.bottom && r.bottom > h.top; })
  && [...document.querySelectorAll('.life-heart, .stop-practice, .hint-button')].every((e) => { const r = e.getBoundingClientRect(); return [...document.querySelectorAll('.play-clock svg, .play-options button')].every((o) => { const q = o.getBoundingClientRect(); return r.right <= q.left || r.left >= q.right || r.bottom <= q.top + 1 || r.top >= q.bottom - 1; }); })`);

export const closeExplain = async (t) => { await t.sleep(LOCK); await t.press('.play-explain button'); await t.sleep(60); };
export const parseTime = (label) => {
  const [a, b = 0] = label.match(/\d+/g).map(Number);
  return label.endsWith('전') ? { h: ((a + 10) % 12) + 1, m: 60 - b } : { h: a, m: b };
};
export const openHint = async (t) => { await t.sleep(LOCK); await t.press('.hint-button'); await t.sleep(80); };
export const closeHint = async (t) => { await t.sleep(LOCK); await t.press('.play-hint button'); await t.sleep(80); };
// 바늘을 from도에서 to도까지 호를 따라 끈다. r은 시계 중심에서의 거리(시계판 반지름 50)
export const drag = async (t, from, to, r) => {
  const b = await t.js(`(() => { const r = document.querySelector('.play-clock svg').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, k: r.width / 100 }; })()`);
  const at = (deg) => ({ x: b.x + Math.sin((deg * Math.PI) / 180) * r * b.k, y: b.y - Math.cos((deg * Math.PI) / 180) * r * b.k });
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 20));
  const send = (kind, p) => t.device.touch
    ? t.cdp.send('Input.dispatchTouchEvent', { type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[kind], touchPoints: kind === 'up' ? [] : [{ ...p, id: 1 }] })
    : t.cdp.send('Input.dispatchMouseEvent', { type: { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[kind], ...p, button: 'left', buttons: kind === 'up' ? 0 : 1, clickCount: 1 });
  await send('down', at(from));
  for (let i = 1; i <= steps; i++) await send('move', at(from + ((to - from) * i) / steps));
  await send('up', at(to));
  await t.sleep(40);
};
const near = (d) => ((d % 360) + 540) % 360 - 180;
// 긴바늘을 먼저 맞추고 짧은바늘을 맞춘다
export const turnTo = async (t, { h, m }) => {
  let [c] = (await state(t)).clocks;
  if (c.m !== m) await drag(t, c.m * 6, c.m * 6 + near((m - c.m) * 6), 40);
  [c] = (await state(t)).clocks;
  const at = (c.h % 12) * 30 + c.m * 0.5;
  if (c.h !== h) await drag(t, at, at + near((h - c.h) * 30), 20);
};
// 가려진 화면 흉내: 헤드리스에서는 창을 가릴 수 없다
export const hide = async (t, hidden) => {
  await t.js(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => ${hidden} }); document.dispatchEvent(new Event('visibilitychange')); 1`);
  await t.sleep(150);
};
export const sizeTools = (t) => {
  const sizes = { 'iphone-se': [375, 667], phone: [390, 844], landscape: [667, 375], desktop: [1440, 900], small: [320, 568], low: [1366, 600] };
  const device = (n) => t.setDevice(n === 'desktop' ? 'desktop' : { width: sizes[n][0], height: sizes[n][1], deviceScaleFactor: 2, mobile: true, touch: true });
  const checkSizes = async (label, ok = fits) => {
    for (const n of Object.keys(sizes)) {
      await device(n); await t.sleep(250);
      await t.check(`AC3 ${label} ${n}: 잘리지 않음`, await ok(t));
      await t.shot(`${label}-${n}`, `${label} ${n}`);
    }
    await device('phone'); await t.sleep(150);
  };

  return { device, checkSizes };
};
// 같은 자리를 짧은 간격으로 두 번 누르기. 앞 입력의 응답을 기다리면 간격이 벌어지므로 기다리지 않고 보낸다
export const doubleTap = async (t, sel) => {
  const p = await t.js(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const sent = [];
  for (let n = 0; n < 2; n++) {
    sent.push(t.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y, id: 1 }] }));
    await t.sleep(40);
    sent.push(t.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }));
    await t.sleep(80);
  }
  await Promise.all(sent);
};
