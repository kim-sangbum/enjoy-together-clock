// 설명과 힌트가 가장 긴 경우 시험: 실제 게임 레벨 4에서 시와 분을 모두 틀렸을 때와 힌트를 열었을 때 (AC3, AC13)
import { START, LOCK, state, answerOf, nth, choose, closeExplain, openHint, closeHint, sizeTools } from './lib.mjs';

export default async (t) => {
  const { device, checkSizes } = sizeTools(t);
  await device('phone');
  await t.goto();
  await t.waitForSelector(START);
  await t.press(START);
  await t.waitForSelector('.play-options button');
  for (let i = 0; i < 15; i++) {
    await choose(t, true);
    if ((await state(t)).popup) await t.waitFor(`!document.querySelector('.popup-bounce')`);
  }
  await t.sleep(LOCK);
  let s = await state(t);
  const [hour, ...minute] = answerOf(s).split(' ');
  const both = s.options.findIndex((o) => !o.startsWith(hour + ' ') && !o.endsWith(' ' + minute.join(' ')));
  await t.check('레벨 4, 시와 분이 모두 다른 보기 있음', s.level === 4 && both >= 0);
  await t.press(nth(both));
  await t.sleep(100);
  s = await state(t);
  await t.check('AC13 두 가지 모두 설명', s.explain.length === 2 && s.lives === 2);
  await checkSizes('긴설명');
  await closeExplain(t);
  await t.check('이어서 풀 수 있음', (await state(t)).options.length === 4);
  await openHint(t);
  await checkSizes('긴힌트');
  await closeHint(t);
  for (let i = 0; i < 4; i++) await choose(t, true);
  await openHint(t);
  s = await state(t);
  await t.check('바늘 돌리기 힌트', s.score === 19 && s.hint.length === 2 && s.hints === 1);
  await checkSizes('긴바늘힌트');
};
