// 연습 모드 시험 (AC3, AC11, AC15, AC16)
import { state, choose, closeExplain, sizeTools } from './lib.mjs';

const titleFits = (t) => t.js(`[...document.querySelectorAll('.game-card button')].length === 6 && [...document.querySelectorAll('.game-card button')].every((e) => {
  const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth; })`);
const best = (t) => t.js(`localStorage.getItem('enjoyClockBestScore')`);

export default async (t) => {
  const { device, checkSizes } = sizeTools(t);
  await device('phone');
  await t.goto();
  await t.waitForSelector('.practice-level');
  await checkSizes('첫화면', titleFits);
  const before = await best(t);

  for (const lv of [1, 2, 3, 4, 5]) {
    await t.press(`.practice-level:nth-child(${lv})`);
    await t.waitForSelector('.play-options button');
    let s = await state(t);
    await t.check(`AC15 연습 ${lv} 시작: 시간·하트 없음`, s.level === lv && s.score === 0 && Number.isNaN(s.time ?? NaN) && s.lives === 0);
    if (lv === 4) {
      for (let i = 0; i < 4; i++) { await choose(t, false); await closeExplain(t); }
      s = await state(t);
      await t.check('AC15 네 번 틀려도 계속', s.options.length === 4 && s.level === 4);
      for (let i = 0; i < 6; i++) await choose(t, true);
      s = await state(t);
      await t.check('AC15 6문제를 맞혀도 레벨 그대로', s.score === 6 && s.level === 4 && !s.popup && s.options.every((o) => o.endsWith('분 전')));
      await checkSizes('연습4');
    } else {
      await choose(t, true);
      await t.check(`연습 ${lv} 정답`, (await state(t)).score === 1);
    }
    if (lv === 5 || lv === 3) {
      await choose(t, false);
      await t.check(`연습 ${lv} 오답 설명`, (await state(t)).explain.length >= 1);
      await checkSizes(`연습설명${lv}`);
      await closeExplain(t);
    }
    await t.press('.stop-practice');
    await t.waitForSelector('.practice-level');
  }
  await t.check('AC16 연습 끝 안내', `document.querySelector('.game-card').innerText.includes('연습 끝! 1문제를 맞혔어요')`);
  await t.check('AC16 최고 점수 그대로', (await best(t)) === before);
  await t.press('.game-card button');
  await t.sleep(200);
  const s = await state(t);
  await t.check('연습 뒤 게임은 레벨 1, 하트 3개', s.level === 1 && s.lives === 3 && s.time >= 179);
};
