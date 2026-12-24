# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 개요
아이가 시계 읽기를 배우는 웹 게임. 빌드 단계와 `package.json`이 없고, 게임 전체가 `index.html` 한 파일에 있다. React 18, Babel, Tailwind, confetti를 CDN에서 받아 브라우저에서 바로 컴파일하므로 실행할 때 인터넷이 필요하다.

- 화면 문구, 주석, 문서는 한국어로 쓴다.
- 규칙과 완료 기준(AC 번호)은 `design/plan.md`에 있다. 동작을 바꾸려면 사용자 승인을 받아 기획서를 먼저 고친다. 시험의 확인 항목 이름이 이 AC 번호를 쓴다.

## 명령
시험 도구는 저장소가 아니라 사용자 스킬 폴더에 있다. 설치된 Chrome을 직접 조작하므로 따로 설치할 것은 없다.

```bash
T=~/.claude/skills/dev-webgame-browser-test/scripts/tool.mjs
node $T serve . --base /enjoy-together-clock/          # 로컬 실행 (배포와 같은 하위 경로)
node tests/questions.mjs                               # 출제 통계와 설명 문구 (브라우저 없이 몇 초)
node $T run tests/play.mjs --site . --base /enjoy-together-clock/ --out test-results/play   # 브라우저 시험 하나
node $T run tests/play.mjs --url https://kim-sangbum.github.io/enjoy-together-clock/ --out test-results/live-play   # 배포된 게임 시험
```

| 시험 | 내용 |
|---|---|
| `play` | 게임 전체: 레벨 1~6, 일시정지, 종료와 재시작 (가장 오래 걸림) |
| `practice` | 연습 모드 |
| `hands` | 바늘 돌리기 (끌기, 12 넘기, 키보드, 마우스) |
| `hint` | 힌트 하트 차감, 다시 보기, 소진, 연습 |
| `explain` | 가장 긴 설명이 작은 화면에 들어가는지 |
| `doubletap` | 기기가 버벅일 때 두 번 누르기 |

시험마다 `--out`을 다르게 주면 동시에 돌릴 수 있다. 다만 3개 정도까지만 한다. 5개를 한꺼번에 돌리면 PC가 느려져 시간에 민감한 항목이 잘못 실패한다. 결과의 스크린샷은 직접 열어 확인한다.

## 배포
`main`에 푸시하면 `.github/workflows/pages.yml`이 https://kim-sangbum.github.io/enjoy-together-clock/ 에 배포한다. 워크플로우가 `index.html`, `manifest.webmanifest`, `icons/`, `*.mp3`만 골라 올리므로, **새 종류의 파일을 추가하면 이 목록에도 넣어야 한다.** 하위 경로에서 열리므로 자산 경로는 상대 경로(`./`)로 쓴다.

게임 모음 포털(`../game-hub`, 별도 저장소)에 `clock` 카드로 등록되어 있다. 게임 주소나 이름이 바뀌면 그쪽 `games.json`도 고친다.

## 구조
- **문제:** `targetTime.type`이 화면과 채점을 가른다. `read`(시계 읽기, 레벨 1~4), `diff`(두 시계의 차이, 레벨 5), `make`(바늘 돌리기)가 있다. 새 유형을 넣을 때는 `createQuestion`, `handleAnswer`, 설명 함수(`explainAnswer`, `explainMake`), 힌트(`giveHint`), 화면의 `.play-area`, `tests/lib.mjs`의 `state`·`choose`를 함께 고친다.
- **레벨:** 1~5의 설정은 `levelConfigs`에 있고, 6부터는 `getEffectiveLevel`로 1~5를 반복하며 시간만 줄어든다. `make`는 게임에서 레벨 1~4의 5번째 문제로만 나온다.
- **모드:** `mode`가 `game`이면 시간, 하트, 레벨 상승, 최고 점수가 있고, `practice`면 모두 없다.
- **상태:** 화면 상태를 하나의 값으로 두지 않는다. `isPlaying`, `isPaused`, `levelUpPopup`(0이 아니면 다음 레벨 번호), `explanation`(null이 아니면 오답 설명 중), `hint`(null이 아니면 힌트 보는 중)의 조합이다. 시간이 흐르는 조건은 타이머 `useEffect`에, 입력을 받는 조건은 `handleAnswer` 첫 줄에 있다.
- **바늘:** `MovableClock`은 시각을 12시부터 센 분(0~719) 하나로 다뤄서 긴바늘이 12를 지나면 시가 함께 바뀐다. 그리기는 `ClockFace`가 맡는다.

## 바꿀 때 깨지기 쉬운 것
- **보기의 2×2 조합:** 읽기 문제의 보기는 {정답 시, 앞이나 뒤 시} × {정답 분, 다른 분}이다. 오답을 따로따로 무작위로 뽑으면 시계를 안 봐도 보기만으로 답을 짐작할 수 있게 된다.
- **힌트는 정답을 말하지 않는다:** 사용자가 정한 규칙이다. `giveHint`는 시(`h`)를 아예 쓰지 않고, "정각"이나 "N시", "N분"도 쓰지 않는다. `tests/questions.mjs`가 모든 시각에서 확인한다.
- **생명 하트와 힌트 하트는 항상 보여야 한다:** 아래 줄의 왼쪽이 생명, 오른쪽이 힌트다. 힌트나 설명을 보는 동안에도 숨기거나 화면 밖으로 밀지 않는다(사용자 요구). `tests/lib.mjs`의 `fits`가 화면 크기마다 확인한다.
- **입력 잠금:** `performance.now()`가 아니라 누른 때인 `e.timeStamp`와 비교한다. 처리한 때로 비교하면 기기가 버벅일 때 두 번째 누름이 다음 문제에 들어간다.
- **시계의 `touchstart` 막기:** 빼면 바늘을 빠르게 돌린 직후 "다 맞췄어요!" 누름을 브라우저가 삼킨다. React의 `onTouchStart`는 passive라 직접 등록했다.
- **작은 화면 CSS:** 미디어 쿼리는 Tailwind보다 우선하도록 `#root`를 붙인다. `.play-*`, `.game-card`, `.playing`, `.explaining` 클래스는 이 CSS와 시험이 함께 쓴다.
- **시험이 소스에 기대는 부분:** `tests/questions.mjs`는 `index.html`에서 `const pickOne`, `const josa`, `const PRACTICE_LABELS`, `const levelConfigs`, `const checkAndSaveBestScore` 같은 문자열 사이를 잘라 실행한다. 이름이나 순서를 바꾸면 시험도 고친다. 브라우저 시험은 `data-hand`, `data-tick`, `data-knob`과 바늘의 `rotate(...)` 값으로 시각을 읽는다.
