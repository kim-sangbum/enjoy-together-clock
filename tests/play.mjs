// 실제 게임 시험 (AC1~AC4, AC6, AC8~AC12, AC14)
import { START, LOCK, state, answerOf, nth, choose, closeExplain, doubleTap, hide, sizeTools } from './lib.mjs';

export default async (t) => {
  const { device, checkSizes } = sizeTools(t);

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
  await t.check('AC12 설명이 나옴', s.explain.length >= 1 && s.options.length === 0);
  await t.sleep(1500);
  const e2 = await state(t);
  await t.check('AC12 설명 중 시간이 멈춤', e2.time === s.time);
  await checkSizes('오답설명');
  const clocksBefore = JSON.stringify(s.clocks);
  await closeExplain(t);
  s = await state(t);
  await t.check('AC12 같은 문제로 이어짐', s.options.length === 4 && JSON.stringify(s.clocks) === clocksBefore);

  // AC8: 정답 자리를 빠르게 두 번 누르기
  await t.sleep(LOCK);
  s = await state(t);
  const i = s.options.indexOf(answerOf(s));
  await t.js(`window.__taps = []; window.addEventListener('click', (e) => __taps.push(e.timeStamp), true); 1`);
  await doubleTap(t, nth(i));
  await t.sleep(100);
  const s2 = await state(t);
  const gap = Math.round(await t.js(`__taps[1] - __taps[0]`));
  await t.check(`AC8 두 번(${gap}ms 간격) 눌러도 1점, 하트 그대로`, s2.score === 1 && s2.lives === 2);

  // AC4
  await hide(t, true);
  const p1 = await state(t);
  await t.sleep(2500);
  await hide(t, false);
  const p2 = await state(t);
  await t.check('AC4 가려지면 멈춤', p1.paused && p2.paused && p1.time === p2.time);
  await t.shot('paused', '일시정지');
  await t.press('.game-card button');
  await t.sleep(1300);
  const p3 = await state(t);
  await t.check('AC4 이어서 하면 시간이 다시 흐름', !p3.paused && p3.time < p2.time && p3.time >= p2.time - 2 && p3.score === p2.score);

  // AC9, AC17: 레벨 6까지
  const makeWrong = [];
  for (let guard = 0; guard < 40; guard++) {
    s = await state(t);
    if (s.score >= 26) break;
    const before = s.level;
    if (!!s.make !== (s.score % 5 === 4 && before % 5 !== 0)) makeWrong.push([before, s.score]);
    if (s.make && before === 1) await checkSizes('게임바늘');
    await choose(t, true);
    s = await state(t);
    if (s.popup) {
      if (before === 1) {
        await hide(t, true); // 화면이 2.5초 만에 사라지므로 먼저 멈춘다
        await t.sleep(3000); await hide(t, false);
        const h = await state(t);
        await t.check('AC4 레벨업 중에도 멈춤', h.paused && h.popup);
        await t.press('.game-card button');
        await t.shot('levelup', '레벨업');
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
  await t.check('AC17 레벨 1~4의 5번째 문제만 바늘 돌리기', makeWrong.length === 0);
  await t.check('AC9 점수 26점 도달', s.score === 26 && s.lives === 2);

  await choose(t, false); await closeExplain(t);
  await choose(t, false);
  s = await state(t);
  await t.check('AC14 마지막 하트를 잃어도 설명 먼저', s.lives === 0 && s.explain.length >= 1);
  await closeExplain(t);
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
