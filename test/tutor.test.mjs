import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  correctSentence, tutorReply, buildReport, buildQuiz,
  isAnswerCorrect, compareWords, sortReviewItems, computeStreak,
} from '../src/tutor.js';
import { sampleReviewItems, sampleHistory, TOPICS } from '../src/data.js';

test('교정: depend of -> depend on', () => {
  const c = correctSentence('It depends of the weather.');
  assert.equal(c.corrected, 'It depends on the weather.');
  assert.equal(c.category, 'grammar');
});

test('교정: I very like -> I really like', () => {
  assert.equal(correctSentence('I very like this drama.').corrected, 'I really like this drama.');
});

test('교정: yesterday + 현재형 -> 과거형', () => {
  assert.equal(correctSentence('Yesterday I finish my report.').corrected, 'Yesterday I finished my report.');
});

test('교정: 자연스러운 문장은 null', () => {
  assert.equal(correctSentence('I went to the park with my friends yesterday.'), null);
});

test('튜터 응답은 영어와 번역을 함께 준다', () => {
  const r = tutorReply('I had a busy day at work', { level: 'intermediate', turn: 0 });
  assert.ok(r.text.length > 0);
  assert.ok(r.translation.length > 0);
  assert.ok(r.useful.length > 0);
});

test('리포트: 요약/유용 표현 3개/교정 목록', () => {
  const messages = [
    { role: 'ai', text: 'Hi!', useful: 'That works for me.' },
    { role: 'user', text: 'It depends of the weather.', correction: correctSentence('It depends of the weather.') },
    { role: 'ai', text: 'I see.', useful: 'To be honest, …' },
    { role: 'user', text: 'I like sunny days.' },
  ];
  const report = buildReport({ topic: { titleKo: '날씨' }, messages, minutes: 5 });
  assert.equal(report.useful.length, 3);
  assert.equal(report.corrections.length, 1);
  assert.equal(report.turns, 2);
  assert.ok(report.summary.includes('날씨'));
});

test('샘플 데이터: 문법/단어/표현 각 5개, 자주 틀리는 항목과 뉘앙스 포함', () => {
  const items = sampleReviewItems();
  for (const cat of ['grammar', 'word', 'expression']) {
    assert.equal(items.filter((i) => i.category === cat).length, 5, cat);
  }
  assert.ok(items.some((i) => i.mistakes >= 3));
  assert.ok(items.filter((i) => i.category === 'expression').every((i) => i.nuance?.formal && i.nuance?.casual && i.nuance?.caution));
});

test('데모 기록: 최근 4일 대화와 퀴즈', () => {
  const { conversations, quizSessions } = sampleHistory();
  assert.equal(conversations.length, 4);
  assert.ok(quizSessions.length >= 1);
  const dates = new Set(conversations.map((c) => c.date));
  assert.equal(dates.size, 4);
});

test('단어 퀴즈는 말해보카 방식(한글 해석 + 빈칸 예문)', () => {
  const items = sampleReviewItems();
  const quiz = buildQuiz(items, 'word', () => 0.5);
  assert.ok(quiz.length >= 3);
  for (const q of quiz) {
    assert.equal(q.type, 'word');
    assert.ok(q.prompt.includes('____'), q.prompt);
    assert.ok(/[가-힣]/.test(q.sub), q.sub);
    assert.equal(q.hint, q.answer[0]);
  }
});

test('혼합 퀴즈는 여러 유형이 섞인다', () => {
  const items = sampleReviewItems();
  const quiz = buildQuiz(items, 'mixed', () => 0.42);
  const types = new Set(quiz.map((q) => q.type));
  assert.ok(types.size >= 3, [...types].join(','));
  const choice = quiz.find((q) => q.type === 'choice');
  if (choice) assert.ok(choice.choices.includes(choice.answer));
});

test('답안 채점: 대소문자/축약/시제 차이 유연 인정', () => {
  assert.ok(isAnswerCorrect('Reluctant', 'reluctant'));
  assert.ok(isAnswerCorrect('postponed', 'postpone'));
  assert.ok(!isAnswerCorrect('hesitate', 'reluctant'));
  assert.ok(!isAnswerCorrect('', 'reluctant'));
});

test('단어 비교 하이라이트', () => {
  const cmp = compareWords('that work for me', 'That works for me');
  assert.deepEqual(cmp.map((w) => w.ok), [true, false, true, true]);
});

test('복습 정렬 4종', () => {
  const items = sampleReviewItems().filter((i) => i.category === 'word');
  const abc = sortReviewItems(items, 'abc');
  assert.deepEqual(abc.map((i) => i.title), [...abc.map((i) => i.title)].sort((a, b) => a.localeCompare(b)));
  const byLevel = sortReviewItems(items, 'level');
  assert.ok(byLevel.every((v, i, a) => i === 0 || a[i - 1].level <= v.level));
  assert.equal(sortReviewItems(items, 'date').length, items.length);
  assert.equal(sortReviewItems(items, 'synonym').length, items.length);
});

test('스트릭 계산', () => {
  const today = new Date('2026-12-13T12:00:00');
  assert.equal(computeStreak(['2026-12-12', '2026-12-11', '2026-12-10', '2026-12-09'], today), 4);
  assert.equal(computeStreak(['2026-12-13', '2026-12-12'], today), 2);
  assert.equal(computeStreak(['2026-12-01'], today), 0);
});

test('주제 풀에 관심사 태그가 있다', () => {
  assert.ok(TOPICS.length >= 15);
  assert.ok(TOPICS.every((t) => t.tags.length && t.prompt && t.promptKo));
});
