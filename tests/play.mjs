// 실제 플레이 시험 (AC1~AC4, AC8~AC11). 시계 바늘 각도를 읽어 정답을 고르고 실제 클릭·터치로 조작한다.
const START = '.game-card button';
const state = (t) => t.js(`(() => {
  const txt = document.querySelector('.game-card').innerText;
  const ang = (e) => +e.getAttribute('transform').match(/rotate\\(([\\d.]+)/)[1];
  const clocks = [...document.querySelectorAll('.play-clock svg')].map((s) => {
    const m = Math.round(ang(s.querySelector('[data-hand=minute]')) / 6);
    const h = Math.round((ang(s.querySelector('[data-hand=hour]')) - m * 0.5) / 30) || 12;
    return { h, m };
  });
  return { level: +(txt.match(/Level (\\d+)/) || [])[1], score: +(txt.match(/점수: (\\d+)/) || [])[1],
    time: +(txt.match(/남은 시간: (\\d+)/) || [])[1], clocks,
    popup: !!document.querySelector('.popup-bounce'), paused: txt.includes('잠깐 멈췄어요'),
    lives: document.querySelectorAll('.play-hearts .scale-110').length,
    options: [...document.querySelectorAll('.play-options button')].map((b) => b.innerText.trim()) };
})()`);
const answerOf = ({ clocks: [a, b], level }) => {
  if (b) { const d = (b.h * 60 + b.m - a.h * 60 - a.m + 720) % 720; return d === 60 ? '1시간' : `${d}분`; }
  if (a.m === 0) return `${a.h}시 정각`;
  if ((level - 1) % 5 === 3 && a.m > 30) return `${(a.h % 12) + 1}시 ${60 - a.m}분 전`;
  return `${a.h}시 ${a.m}분`;
};
const nth = (i) => `.play-options button:nth-child(${i + 1})`;
const LOCK = 560;
const choose = async (t, right) => {
  await t.sleep(LOCK);
  const s = await state(t);
  const i = s.options.findIndex((o) => (o === answerOf(s)) === right);
  if (i < 0) throw new Error('보기를 찾지 못함: ' + JSON.stringify(s));
  await t.press(nth(i));
  await t.sleep(60);
};
const fits = (t) => t.js(`[...document.querySelectorAll('.play-options button, .play-hearts, .play-clock svg')].every((e) => {
  const r = e.getBoundingClientRect(), c = document.querySelector('.game-card').getBoundingClientRect();
  return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && r.bottom <= c.bottom && r.right <= c.right; })`);

export default async (t) => {
  const sizes = { 'iphone-se': [375, 667], phone: [390, 844], landscape: [667, 375], desktop: [1440, 900] };
  const device = (n) => t.setDevice(n === 'desktop' ? 'desktop' : { width: sizes[n][0], height: sizes[n][1], deviceScaleFactor: 2, mobile: true, touch: true });
  const checkSizes = async (label) => {
    for (const n of Object.keys(sizes)) {
      await device(n); await t.sleep(250);
      await t.check(`AC3 ${label} ${n}: 잘리지 않음`, await fits(t));
      await t.shot(`${label}-${n}`, `${label} ${n}`);
    }
    await device('phone'); await t.sleep(150);
  };

  await device('phone');
  await t.goto();
  await t.waitForSelector(START);
  await t.press(START);
  await t.waitForSelector('.play-options button');
  let s = await state(t);
  await t.check('AC1 시작 상태', s.score === 0 && s.lives === 3 && s.level === 1 && s.time >= 179);
  await t.check('AC2 숫자 12개가 회전 없이 서 있고 눈금 60개', `(() => { const c = document.querySelector('.play-clock svg');
    return [...c.querySelectorAll('text')].map((e) => e.textContent.trim()).join() === '12,1,2,3,4,5,6,7,8,9,10,11'
      && [...c.querySelectorAll('text')].every((e) => !e.hasAttribute('transform')) && c.querySelectorAll('[data-tick]').length === 60; })()`);

  await choose(t, false);
  s = await state(t);
  await t.check('오답: 하트 1개 감소', s.lives === 2 && s.score === 0);
  await checkSizes('오답안내');

  // AC8: 정답 자리를 빠르게 두 번 누르기
  await t.sleep(LOCK);
  s = await state(t);
  const i = s.options.indexOf(answerOf(s));
  await t.press(nth(i)); await t.press(nth(i));
  await t.sleep(100);
  const s2 = await state(t);
  await t.check('AC8 두 번 눌러도 1점, 하트 그대로', s2.score === 1 && s2.lives === 2);

  // AC4: 헤드리스에서는 창을 가릴 수 없어 document.hidden과 visibilitychange를 흉내 낸다
  const hide = async (hidden) => {
    await t.js(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => ${hidden} }); document.dispatchEvent(new Event('visibilitychange')); 1`);
    await t.sleep(150);
  };
  await hide(true);
  const p1 = await state(t);
  await t.sleep(2500);
  await hide(false);
  const p2 = await state(t);
  await t.check('AC4 가려지면 멈춤', p1.paused && p2.paused && p1.time === p2.time);
  await t.shot('paused', '일시정지');
  await t.press('.game-card button');
  await t.sleep(1300);
  const p3 = await state(t);
  await t.check('AC4 이어서 하면 시간이 다시 흐름', !p3.paused && p3.time < p2.time && p3.time >= p2.time - 2 && p3.score === p2.score);

  // AC9: 레벨 6까지
  for (let guard = 0; guard < 40; guard++) {
    s = await state(t);
    if (s.score >= 26) break;
    const before = s.level;
    await choose(t, true);
    s = await state(t);
    if (s.popup) {
      if (before === 1) {
        await t.shot('levelup', '레벨업');
        await hide(true); await t.sleep(3000); await hide(false);
        const h = await state(t);
        await t.check('AC4 레벨업 중에도 멈춤', h.paused && h.popup);
        await t.press('.game-card button');
      }
      await t.waitFor(`!document.querySelector('.popup-bounce')`);
      s = await state(t);
      await t.check(`AC9 레벨 ${before} → ${before + 1}`, s.level === before + 1);
      if (s.level === 6) await t.check('레벨 6 제한 시간 160초', s.time >= 159 && s.time <= 160);
      if (s.level === 3) await t.shot('level3', '레벨 3');
      if (s.level === 4) await t.check('AC6 레벨 4 보기가 모두 분 전', s.options.every((o) => o.endsWith('분 전')));
      if (s.level === 5) await checkSizes('레벨5');
    }
  }
  await t.check('AC9 점수 26점 도달', s.score === 26 && s.lives === 2);

  await choose(t, false); await choose(t, false);
  await t.check('AC10 하트 소진 시 종료', `document.querySelector('.game-card').innerText.includes('최종 점수: 26점')`);
  await t.shot('gameover', '게임 종료');
  await t.check('최고 점수 저장', `JSON.parse(localStorage.getItem('enjoyClockBestScore')).score === 26`);
  await t.press(START);
  await t.sleep(200);
  s = await state(t);
  await t.check('AC10 다시 시작하면 초기화', s.score === 0 && s.lives === 3 && s.level === 1 && s.time >= 179 && !s.paused && !s.popup);
  await checkSizes('최고점수표시');
  await t.check('매니페스트와 아이콘', `fetch('manifest.webmanifest').then((r) => r.json()).then((m) => Promise.all(m.icons.map((i) => fetch(i.src)))).then((a) => a.every((r) => r.ok))`);
};
