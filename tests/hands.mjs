// 바늘 돌리기 시험 (AC3, AC18~AC21)
import { state, choose, closeExplain, drag, turnTo, parseTime, sizeTools } from './lib.mjs';

const clock = async (t) => (await state(t)).clocks[0];
const same = (a, b) => a.h === b.h && a.m === b.m;

export default async (t) => {
  const { device, checkSizes } = sizeTools(t);
  await device('phone');
  await t.goto();
  await t.waitForSelector('.practice-kind');
  await t.press('.practice-kind:nth-child(2)');
  await t.sleep(100);
  await t.check('AC21 연습 레벨 4개', `document.querySelectorAll('.practice-level').length === 4`);
  await t.shot('title', '바늘 돌리기 연습 고르기');

  for (const lv of [1, 2, 3, 4]) {
    await t.press(`.practice-level:nth-child(${lv})`);
    await t.waitForSelector('.play-make');
    let s = await state(t);
    await t.check(`AC21 레벨 ${lv} 바늘 돌리기 문제`, !!s.make && s.level === lv && s.options.length === 0);

    if (lv === 1) { // 30분 단위: 20도(약 3분)를 끌면 제자리, 100도(약 17분)를 끌면 30분
      const from = await clock(t);
      await drag(t, 0, 20, 40);
      await t.check('AC18 조금 끌면 제자리', same(await clock(t), from));
      await drag(t, 0, 100, 40);
      await t.check('AC18 30분 단위로 맞춰짐', same(await clock(t), { h: from.h, m: 30 }));
    }
    if (lv === 3) {
      await turnTo(t, { h: 3, m: 50 });
      await t.check('3시 50분 만들기', same(await clock(t), { h: 3, m: 50 }));
      await drag(t, 300, 420, 40);
      await t.check('AC19 긴바늘이 12를 지나면 4시 10분', same(await clock(t), { h: 4, m: 10 }));
      await drag(t, 60, -60, 40);
      await t.check('AC19 되돌리면 3시 50분', same(await clock(t), { h: 3, m: 50 }));
      await drag(t, 115, 325, 20);
      await t.check('AC19 짧은바늘을 끌면 분은 그대로 (10시 50분)', same(await clock(t), { h: 10, m: 50 }));
      await turnTo(t, { h: 12, m: 58 });
      await drag(t, 348, 372, 40);
      await t.check('12시 58분에서 1시 2분으로', same(await clock(t), { h: 1, m: 2 }));
      await t.check('AC18 끄는 동안 스크롤 안 됨', `window.scrollY === 0`);
      await t.key('Tab');
      const focused = await t.js(`(() => { document.querySelector('[data-knob=minute]').focus(); return document.activeElement.dataset.knob; })()`);
      await t.key('ArrowRight');
      await t.check('화살표 키로 1분 돌리기', focused === 'minute' && same(await clock(t), { h: 1, m: 3 }));
      await checkSizes('바늘돌리기');
      await t.setDevice('desktop'); await t.sleep(200);
      await turnTo(t, { h: 7, m: 23 });
      await t.check('AC18 마우스로 7시 23분 만들기', same(await clock(t), { h: 7, m: 23 }));
      await device('phone'); await t.sleep(200);
    }

    await choose(t, true);
    s = await state(t);
    await t.check(`레벨 ${lv} 정답, 다음도 바늘 돌리기`, s.score === 1 && !!s.make);
    // 시만 틀리기
    const want = parseTime(s.make);
    await choose(t, false);
    s = await state(t);
    const made = s.clocks[0];
    await t.check(`AC20 레벨 ${lv} 틀린 짧은바늘만 설명`, s.explain.length === 1 && s.explain[0].includes('짧은바늘') && !s.explain[0].includes('긴바늘'));
    if (lv === 4) await checkSizes('바늘설명');
    await closeExplain(t);
    await t.check('AC20 만든 바늘이 그대로', same(await clock(t), made) && same(made, { h: (want.h % 12) + 1, m: want.m }));
    await choose(t, true);
    await t.check('다시 풀어 정답', (await state(t)).score === 2);
    await t.press('.stop-practice');
    await t.waitForSelector('.practice-level');
  }
};
