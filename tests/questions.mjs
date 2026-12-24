// 문제 출제 통계 시험 (AC5~AC7): node tests/questions.mjs
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
const run = new Function(`let T, O; const lastQuestionRef = { current: '' };
  const setQuestionId = () => {}, setTargetTime = (x) => (T = x), setOptions = (x) => (O = x);
  ${cut('const pickOne', 'const INPUT_LOCK_MS')}
  ${cut('const levelConfigs', 'const checkAndSaveBestScore')}
  return (l) => { generateQuestion(l); return { T, O, ans: T.type === 'diff' ? T.answer : formatTime(T.h, T.m, getEffectiveLevel(l)), formatTime }; };`)();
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
process.exit(ok ? 0 : 1);
