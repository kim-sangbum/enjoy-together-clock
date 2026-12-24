// 문제 출제 통계와 오답 설명 시험 (AC5~AC7, AC13): node tests/questions.mjs
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
const run = new Function(`let T, O; const lastQuestionRef = { current: '' };
  let H; const setHands = (x) => (H = x); const setQuestionId = () => {}, setTargetTime = (x) => (T = x), setOptions = (x) => (O = x.map((o) => o.label));
  ${cut('const pickOne', 'const INPUT_LOCK_MS')}
  ${cut('const levelConfigs', 'const checkAndSaveBestScore')}
  return (l, isMake) => { generateQuestion(l, isMake); return { T, H, O, ans: T.type === 'diff' ? T.answer : formatTime(T.h, T.m, getEffectiveLevel(l)), formatTime }; };`)();
const N = 100000;
let ok = true;
for (let l = 1; l <= 5; l++) {
  const pos = [0, 0, 0, 0];
  let repeat = 0, before = 0, earlier = 0, bad = 0, prev = '';
  for (let i = 0; i < N; i++) {
    const { T, O, ans, formatTime } = run(l);
    pos[O.indexOf(ans)]++;
    const key = JSON.stringify(T);
    if (key === prev) repeat++;
    prev = key;
    if (ans.endsWith(' 전')) before++;
    if (new Set(O).size !== 4 || !O.includes(ans)) bad++;
    if (T.type === 'diff') {
      const gap = ((T.h2 * 60 + T.m2 - T.h1 * 60 - T.m1) + 720) % 720;
      if (ans !== (gap === 60 ? '1시간' : `${gap}분`)) bad++;
    } else {
      const next = (T.h % 12) + 1, last = ((T.h + 10) % 12) + 1;
      const parts = new Map();
      for (const h of [T.h, next, last]) for (let m = 0; m < 60; m++) parts.set(formatTime(h, m, l), [h, m]);
      const got = O.map((o) => parts.get(o));
      if (got.includes(undefined) || new Set(got.map((g) => g[0])).size !== 2 || new Set(got.map((g) => g[1])).size !== 2) bad++;
      else if (got.some((g) => g[0] === next)) earlier++;
    }
  }
  const pct = (x) => +((x / N) * 100).toFixed(1);
  const pass = bad === 0 && repeat === 0 && pos.every((p) => pct(p) >= 23 && pct(p) <= 27)
    && (l === 5 || (pct(earlier) >= 45 && pct(earlier) <= 55)) && (l !== 4 || before === N);
  ok &&= pass;
  console.log(`레벨 ${l} ${pass ? '통과' : '실패'} 정답자리 ${pos.map(pct).join('/')}% 앞선시 ${pct(earlier)}% 분전 ${pct(before)}% 반복 ${repeat} 잘못된보기 ${bad}`);
}

// 바늘 돌리기 출제: 단위에 맞는 시각만 나오고, 시작 바늘이 정답이 아니며, 같은 문제가 연달아 나오지 않는다
for (const [l, step] of [[1, 30], [2, 5], [3, 1], [4, 1]]) {
  let bad = 0, prev = '';
  for (let i = 0; i < 20000; i++) {
    const { T, H } = run(l, true), key = JSON.stringify(T);
    if (T.type !== 'make' || T.m % step || (l === 4 && T.m < 31) || H.h === T.h || H.m !== 0 || H.h < 2 || H.h > 10 || key === prev) bad++;
    prev = key;
  }
  ok &&= bad === 0;
  console.log(`바늘 돌리기 레벨 ${l} ${bad ? '실패' : '통과'}: 잘못된 문제 ${bad}`);
}

// AC13: 모든 시각과 모든 종류의 오답에서 설명이 정답과 맞는지 확인
const { explainAnswer: explain, explainMake, giveHint } = new Function(`${cut('const josa', 'const PRACTICE_LABELS')}; return { explainAnswer, explainMake, giveHint };`)();
let wrong = 0, count = 0;
const expect = (cond, info) => { count++; if (!cond && wrong++ < 5) console.log('설명 오류', JSON.stringify(info)); };
for (const lvl of [1, 2, 3, 4]) for (let h = 1; h <= 12; h++) for (let m = lvl === 4 ? 31 : 0; m < 60; m++) {
  const otherH = (h % 12) + 1, otherM = m === 59 ? 58 : m + 1;
  const hourText = lvl === 4 ? `'${otherH}시 몇 분 전'이에요.` : ` ${h}시예요.`;
  const minText = m === 0 ? "'정각'이에요." : lvl === 4 ? ` ${60 - m}분 전이에요.` : ` ${m}분이에요.`;
  const a = explain({ type: 'read', h, m }, { h: otherH, m }, lvl);
  const b = explain({ type: 'read', h, m }, { h, m: otherM }, lvl);
  const c = explain({ type: 'read', h, m }, { h: otherH, m: otherM }, lvl);
  expect(a.focus === 'hour' && a.lines.length === 1 && a.lines[0].endsWith(hourText), a);
  expect(b.focus === 'minute' && b.lines.length === 1 && b.lines[0].endsWith(minText), b);
  expect(c.focus === 'both' && c.lines.length === 2 && c.lines[0] === a.lines[0] && c.lines[1] === b.lines[0], c);
}
// AC20: 바늘 돌리기 설명도 모든 시각에서 바늘 위치가 맞는지 확인
for (const lvl of [1, 2, 3, 4]) for (let h = 1; h <= 12; h++) for (let m = lvl === 4 ? 31 : 0; m < 60; m++) {
  const next = (h % 12) + 1, target = { type: 'make', h, m }, otherM = m === 59 ? 58 : m + 1;
  const a = explainMake(target, { h: next, m }, lvl), b = explainMake(target, { h, m: otherM }, lvl), c = explainMake(target, { h: next, m: otherM }, lvl);
  const nums = (s) => s.match(/\d+/g).map(Number);
  const hourAt = nums(a.lines[0].slice(a.lines[0].indexOf('짧은바늘')));
  expect(a.focus === 'hour' && a.lines.length === 1 && hourAt.join() === (m === 0 ? [h] : [h, next]).join(), a);
  // 설명에 적힌 긴바늘 위치를 분으로 되돌려 정답과 비교한다
  const minAt = nums(b.lines[0].slice(b.lines[0].indexOf('긴바늘')));
  const back = b.lines[0].includes('남겨야') ? 60 - minAt[1] : b.lines[0].includes('가리켜야') ? (minAt[0] % 12) * 5 : minAt.length === 3 ? minAt[0] * 5 + minAt[2] : minAt[1];
  expect(b.focus === 'minute' && b.lines.length === 1 && back === m, b);
  expect(c.focus === 'both' && c.lines[0] === a.lines[0] && c.lines[1] === b.lines[0], c);
}
for (let m1 = 0; m1 < 60; m1 += 5) for (const d of [10, 15, 20, 30, 40, 45, 50, 60]) {
  const e = explain({ type: 'diff', h1: 3, m1, h2: 4, m2: (m1 + d) % 60 }, {}, 5);
  expect(e.lines[1].endsWith(d === 60 ? ' 1시간이에요.' : ` ${d}분이에요.`), e);
}
// AC23: 힌트에 정답이 드러나지 않는지 확인. 시가 달라도 문구가 같으면 시를 알려 줄 수 없다
// 가로 화면에서 넘치지 않게 한 문장은 두 줄(약 45자)을 넘지 않는다
const hintSafe = (lines) => lines.length === 2 && lines.every((l) => l.length <= 45) && !/정각|시간|\d+\s*시/.test(lines.join(' ')) && !/\d+\s*분/.test(lines.join(' ').replaceAll('60분', ''))
  && lines.join(' ').match(/\d+/g)?.every((n) => ['5', '60'].includes(n)) !== false;
for (const type of ['read', 'make']) for (const lvl of [1, 2, 3, 4]) for (let m = lvl === 4 ? 31 : 0; m < 60; m++) {
  const first = giveHint({ type, h: 1, m }, lvl);
  expect(hintSafe(first), first);
  for (let h = 2; h <= 12; h++) expect(giveHint({ type, h, m }, lvl).join() === first.join(), { type, h, m });
}
for (let m1 = 0; m1 < 60; m1 += 5) for (const d of [10, 15, 20, 30, 40, 45, 50, 60]) {
  const lines = giveHint({ type: 'diff', h1: 3, m1, h2: 4, m2: (m1 + d) % 60 }, 5);
  expect(hintSafe(lines), lines);
}
console.log(`설명과 힌트 ${wrong ? '실패' : '통과'}: ${count}가지 중 오류 ${wrong}`);
for (const [h, m, l] of [[8, 30, 1], [9, 0, 1], [10, 23, 3], [12, 3, 3], [8, 50, 4]]) console.log('  예:', explain({ type: 'read', h, m }, { h: 0, m: -1 }, l).lines.join(' '));
console.log('  예:', explain({ type: 'diff', h1: 2, m1: 50, h2: 3, m2: 30 }, {}, 5).lines.join(' '));
process.exit(ok && !wrong ? 0 : 1);
