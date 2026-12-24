// 힌트 시험 (AC3, AC22, AC24~AC26)
import { START, state, choose, closeExplain, openHint, closeHint, hide, sizeTools } from './lib.mjs';

export default async (t) => {
  const { device, checkSizes } = sizeTools(t);
  await device('phone');
  await t.goto();
  await t.waitForSelector(START);
  await t.press(START);
  await t.waitForSelector('.play-options button');
  await checkSizes('게임화면');
  let s = await state(t);
  await t.check('시작할 때 생명 3개, 힌트 3개', s.lives === 3 && s.hints === 3);

  await openHint(t);
  s = await state(t);
  await t.sleep(1500);
  const s2 = await state(t);
  await t.check('AC22 힌트 하트만 1개 줄고 설명이 나옴', s.hint.length === 2 && s.hints === 2 && s.lives === 3 && s.score === 0 && s.options.length === 0);
  await t.check('AC22 힌트를 보는 동안 시간 멈춤', s2.time === s.time);
  await checkSizes('힌트');
  await hide(t, true); await hide(t, false);
  await t.check('힌트를 보다가 가려져도 멈춤', (await state(t)).paused);
  await t.press('.game-card button');
  await closeHint(t);
  s = await state(t);
  await t.check('닫으면 같은 문제로', s.options.length === 4 && JSON.stringify(s.clocks) === JSON.stringify(s2.clocks));
  await t.sleep(1300);
  await t.check('닫으면 시간이 다시 흐름', (await state(t)).time < s2.time);

  await openHint(t);
  await t.check('AC24 같은 문제는 다시 봐도 그대로', (await state(t)).hints === 2);
  await closeHint(t);
  await choose(t, false); await closeExplain(t); await openHint(t);
  s = await state(t);
  await t.check('AC24 틀린 뒤 같은 문제 힌트도 그대로', s.hints === 2 && s.lives === 2 && s.hint.length === 2);
  await closeHint(t);

  for (const left of [1, 0]) {
    await choose(t, true); await openHint(t);
    await t.check(`새 문제에서 힌트 ${left}개 남음`, (await state(t)).hints === left);
    await closeHint(t);
  }
  await t.check('다 써도 이미 연 문제는 다시 볼 수 있음', `!document.querySelector('.hint-button').disabled`);
  await choose(t, true); await openHint(t);
  s = await state(t);
  await t.check('AC24 다 쓰면 새 문제에서 안 열림', s.hint.length === 0 && s.hints === 0 && (await t.js(`document.querySelector('.hint-button').disabled`)));
  await t.shot('empty', '힌트를 다 쓴 화면');
  await choose(t, true);
  s = await state(t);
  await t.check('힌트 없이도 계속 풀 수 있음', s.score === 4 && !!s.make);
  await choose(t, true);
  await t.waitFor(`!document.querySelector('.popup-bounce')`);
  s = await state(t);
  await t.check('AC24 레벨이 오르면 다시 3개', s.level === 2 && s.hints === 3 && s.lives === 2);
  await choose(t, false); await closeExplain(t); await choose(t, false); await closeExplain(t);
  await t.press(START); await t.sleep(200);
  s = await state(t);
  await t.check('AC24 다시 시작하면 3개', s.hints === 3 && s.lives === 3 && s.hint.length === 0);

  // 연습(바늘 돌리기): 새로 열고 네 문제 연속으로 힌트
  await t.reload();
  await t.waitForSelector('.practice-kind');
  await t.press('.practice-kind:nth-child(2)'); await t.sleep(100);
  await t.press('.practice-level:nth-child(4)');
  await t.waitForSelector('.play-make');
  let seen = 0;
  for (let i = 0; i < 4; i++) {
    await openHint(t);
    if ((await state(t)).hint.length === 2) seen++;
    if (i === 0) await checkSizes('바늘힌트');
    if (i < 3) await closeHint(t);
    await choose(t, true);
  }
  await t.check('AC25 연습에서도 3번까지만', seen === 3 && (await state(t)).score === 4);
};
