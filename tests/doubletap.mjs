// AC8 추가 시험: 기기가 버벅여 두 번째 누름이 늦게 처리돼도 다음 문제가 눌리지 않아야 한다
import { LOCK, state, answerOf, nth, closeExplain, doubleTap, sizeTools } from './lib.mjs';

export default async (t) => {
  const { device } = sizeTools(t);
  await device('phone');
  await t.goto();
  await t.waitForSelector('.practice-level');
  await t.press('.practice-level:nth-child(1)');
  await t.waitForSelector('.play-options button');
  // 누를 때마다 게임이 처리한 직후 0.7초 동안 화면을 멈춰 버벅임을 흉내 낸다
  await t.js(`window.__taps = []; window.addEventListener('click', (e) => {
    __taps.push({ made: e.timeStamp, handled: performance.now() });
    const end = performance.now() + 700; while (performance.now() < end); }); 1`);
  let bad = 0, valid = 0;
  for (let k = 0; k < 6; k++) {
    await t.sleep(LOCK);
    const s = await state(t);
    await doubleTap(t, nth(s.options.indexOf(answerOf(s))));
    await t.sleep(150);
    const e = await state(t);
    const gap = await t.js(`({ made: __taps.at(-1).made - __taps.at(-2).made, handled: __taps.at(-1).handled - __taps.at(-2).handled })`);
    // 시험 PC가 바빠 실제로 0.5초 넘게 벌어진 누름은 정상적인 두 번의 입력이므로 판정하지 않는다
    if (gap.made < 450 && gap.handled > 500) {
      valid++;
      if (e.score !== s.score + 1 || e.explain.length) bad++;
    }
    if (e.explain.length) await closeExplain(t);
  }
  await t.check(`버벅임이 재현됨 (${valid}/6)`, valid >= 3);
  await t.check(`두 번째 누름이 무시됨 (실패 ${bad}/${valid})`, bad === 0);
};
