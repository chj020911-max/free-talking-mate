// 프리토킹 메이트 — 데모 튜터 엔진 (순수 함수, API 키 없이 동작)
// 교정 규칙, 대화 응답, 리포트, 퀴즈 생성을 담당한다. 테스트에서 그대로 import 한다.

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// ---- 교정 규칙 -------------------------------------------------------------
// 각 규칙: pattern(정규식), fix(match, text) -> 교정 문장, explanation(한국어), title, category
const RULES = [
  {
    pattern: /\bI am agree\b/i,
    fix: (t) => t.replace(/\bI am agree\b/i, 'I agree'),
    explanation: 'agree는 동사라서 be동사(am)와 함께 쓰지 않아요. "I agree."라고만 하면 됩니다.',
    title: 'I agree (be동사 없이)', category: 'grammar',
  },
  {
    pattern: /\bI (very|so) (like|love|enjoy|want)\b/i,
    fix: (t) => t.replace(/\bI (very|so) (like|love|enjoy|want)\b/i, 'I really $2'),
    explanation: 'very/so는 동사를 직접 수식할 수 없어요. really를 쓰거나 문장 끝에 very much를 붙이세요.',
    title: 'really + 동사 (very + 동사 ✗)', category: 'grammar',
  },
  {
    pattern: /\bdepends? of\b/i,
    fix: (t) => t.replace(/\b(depends?) of\b/i, '$1 on'),
    explanation: 'depend 뒤에는 전치사 on이 옵니다. depend of는 틀린 결합이에요.',
    title: 'depend on', category: 'grammar',
  },
  {
    pattern: /\bdiscuss about\b/i,
    fix: (t) => t.replace(/\bdiscuss about\b/i, 'discuss'),
    explanation: 'discuss는 타동사라 뒤에 about 없이 목적어가 바로 와요.',
    title: 'discuss + 목적어 (about ✗)', category: 'grammar',
  },
  {
    pattern: /\bmore (better|faster|easier|happier|bigger|smaller|cheaper)\b/i,
    fix: (t) => t.replace(/\bmore (better|faster|easier|happier|bigger|smaller|cheaper)\b/i, '$1'),
    explanation: '비교급을 이중으로 쓰지 않아요. more better가 아니라 better만 쓰면 됩니다.',
    title: '비교급 이중 사용 금지', category: 'grammar',
  },
  {
    pattern: /\bvery (better|faster|easier|happier|bigger|smaller|cheaper)\b/i,
    fix: (t) => t.replace(/\bvery (better|faster|easier|happier|bigger|smaller|cheaper)\b/i, 'much $1'),
    explanation: '비교급 강조는 very가 아니라 much/even/far를 씁니다.',
    title: 'much + 비교급', category: 'grammar',
  },
  {
    pattern: /\bdidn'?t (went|came|saw|ate|did|had|took|got)\b/i,
    fix: (t) => t.replace(/\bdidn'?t (went|came|saw|ate|did|had|took|got)\b/i,
      (_, v) => `didn't ${{ went: 'go', came: 'come', saw: 'see', ate: 'eat', did: 'do', had: 'have', took: 'take', got: 'get' }[v.toLowerCase()]}`),
    explanation: "didn't 뒤에는 동사원형이 옵니다. 과거 의미는 didn't가 이미 나타내요.",
    title: "didn't + 동사원형", category: 'grammar',
  },
  {
    pattern: /\b(she|he|it) don'?t\b/i,
    fix: (t) => t.replace(/\b(she|he|it) don'?t\b/i, "$1 doesn't"),
    explanation: '3인칭 단수 주어에는 don\'t가 아니라 doesn\'t를 씁니다.',
    title: "doesn't (3인칭 단수)", category: 'grammar',
  },
  {
    pattern: /\bhave went\b/i,
    fix: (t) => t.replace(/\bhave went\b/i, 'have gone'),
    explanation: 'have 뒤에는 과거분사 gone이 옵니다. went는 과거형이에요.',
    title: 'have gone (과거분사)', category: 'grammar',
  },
  {
    pattern: /\bmarried with\b/i,
    fix: (t) => t.replace(/\bmarried with\b/i, 'married to'),
    explanation: 'married 뒤에는 with가 아니라 to를 씁니다.',
    title: 'married to', category: 'grammar',
  },
  {
    pattern: /\barrive(d|s)? to\b/i,
    fix: (t) => t.replace(/\barrive(d|s)? to\b/i, 'arrive$1 at'),
    explanation: 'arrive 뒤에는 to가 아니라 at(장소)/in(도시·나라)이 옵니다.',
    title: 'arrive at/in', category: 'grammar',
  },
  {
    pattern: /\binformations\b/i,
    fix: (t) => t.replace(/\binformations\b/i, 'information'),
    explanation: 'information은 셀 수 없는 명사라 복수형 s를 붙이지 않아요.',
    title: 'information (불가산명사)', category: 'grammar',
  },
  {
    pattern: /\bpeoples\b/i,
    fix: (t) => t.replace(/\bpeoples\b/i, 'people'),
    explanation: 'people 자체가 복수형이라 s를 붙이지 않아요.',
    title: 'people (이미 복수형)', category: 'grammar',
  },
  {
    pattern: /\bI am boring\b/i,
    fix: (t) => t.replace(/\bI am boring\b/i, 'I am bored'),
    explanation: '내 기분은 bored(지루함을 느끼는), 대상의 성질은 boring(지루하게 만드는)입니다.',
    title: 'bored vs boring', category: 'expression',
  },
  {
    pattern: /\bIf I will\b/i,
    fix: (t) => t.replace(/\bIf I will (\w+)\b/i, 'If I $1'),
    explanation: '조건절(if) 안에서는 미래의 일이라도 현재형을 씁니다.',
    title: 'if절에는 현재형', category: 'grammar',
  },
  {
    pattern: /\byesterday I (go|finish|watch|play|work|study|meet|eat|see)\b/i,
    fix: (t) => t.replace(/\byesterday I (go|finish|watch|play|work|study|meet|eat|see)\b/i,
      (_, v) => `yesterday I ${{ go: 'went', finish: 'finished', watch: 'watched', play: 'played', work: 'worked', study: 'studied', meet: 'met', eat: 'ate', see: 'saw' }[v.toLowerCase()]}`),
    explanation: 'yesterday가 있으면 동사는 과거형으로 바꿔야 해요.',
    title: '과거 시간 표현 + 과거형', category: 'grammar',
  },
  {
    pattern: /\bI am go(ing)? to home\b/i,
    fix: (t) => t.replace(/\bI am go(ing)? to home\b/i, 'I am going home'),
    explanation: 'home은 부사로 쓰일 때 앞에 to를 붙이지 않아요. go home이 맞습니다.',
    title: 'go home (to ✗)', category: 'grammar',
  },
  {
    pattern: /\bhow (is|are) you (feel|feeling) (today|now)?\b/i,
    fix: null, // 자연스러운 문장 — 교정 없음 표시용 자리 (아래에서 걸러짐)
    explanation: '', title: '', category: 'grammar',
  },
];

// 문장을 검사해 교정이 필요하면 {original, corrected, explanation, title, category} 반환, 아니면 null
export function correctSentence(text) {
  const clean = String(text ?? '').trim();
  if (!clean) return null;
  for (const rule of RULES) {
    if (!rule.fix) continue;
    if (rule.pattern.test(clean)) {
      let corrected = rule.fix(clean);
      corrected = cap(corrected);
      if (!/[.!?]$/.test(corrected)) corrected += '.';
      if (corrected.toLowerCase() === clean.toLowerCase()) continue;
      return {
        original: clean, corrected,
        explanation: rule.explanation, title: rule.title, category: rule.category,
      };
    }
  }
  // 아주 짧은 단답이면 문장 확장 제안
  if (/^(yes|no|ok|okay|sure|maybe)\.?$/i.test(clean)) {
    return {
      original: clean,
      corrected: 'Yes, I think so. / Not really, because…',
      explanation: '단답 대신 이유를 한 문장 덧붙이면 대화가 훨씬 자연스럽게 이어져요.',
      title: '단답 대신 이유 덧붙이기', category: 'expression',
    };
  }
  return null;
}

// ---- 대화 응답 -------------------------------------------------------------
const FOLLOW_UPS = [
  { en: 'That sounds interesting! Can you tell me a bit more about that?', ko: '흥미롭네요! 조금 더 자세히 말해줄 수 있나요?' },
  { en: 'I see. How did you feel about it at the time?', ko: '그렇군요. 그때 기분은 어땠나요?' },
  { en: 'Nice. What was the best part of it for you?', ko: '좋네요. 가장 좋았던 부분은 뭐였나요?' },
  { en: 'That makes sense. Would you do it again?', ko: '이해돼요. 다시 하실 건가요?' },
  { en: 'Really? What happened next?', ko: '정말요? 그다음에는 어떻게 됐나요?' },
  { en: 'I can relate to that. Has it changed how you think about it?', ko: '공감돼요. 그 경험이 생각을 바꿨나요?' },
];

const KEYWORD_REPLIES = [
  { keys: ['work', 'job', 'office', 'meeting', 'boss'], en: 'Work can be a lot sometimes. What part of your job do you enjoy the most?', ko: '일이 버거울 때가 있죠. 업무 중 가장 즐거운 부분은 뭔가요?' },
  { keys: ['travel', 'trip', 'kyoto', 'japan', 'flight', 'hotel'], en: 'Travel stories are my favorite. What is one place you would love to visit again?', ko: '여행 이야기가 제일 좋아요. 다시 가고 싶은 곳은 어디인가요?' },
  { keys: ['movie', 'drama', 'netflix', 'episode', 'character'], en: 'I love a good story. What scene stayed with you the most?', ko: '좋은 이야기는 늘 즐겁죠. 가장 기억에 남는 장면은 뭐였나요?' },
  { keys: ['food', 'eat', 'cook', 'restaurant', 'delicious'], en: 'Now I am getting hungry! What dish would you recommend to a first-time visitor?', ko: '배고파지네요! 처음 오는 사람에게 추천할 음식은 뭔가요?' },
  { keys: ['tired', 'busy', 'stress', 'sleep'], en: 'That sounds exhausting. What helps you recharge after a long day?', ko: '정말 피곤하셨겠어요. 긴 하루 뒤 재충전하는 방법은 뭔가요?' },
  { keys: ['ai', 'app', 'phone', 'computer', 'tech'], en: 'Technology changes so fast. Which tool has changed your routine the most?', ko: '기술이 정말 빨리 변하죠. 일상을 가장 바꾼 도구는 뭔가요?' },
  { keys: ['money', 'invest', 'save', 'stock'], en: 'Smart thinking. What is one money habit you are proud of?', ko: '현명하시네요. 자랑스러운 돈 습관 하나는 뭔가요?' },
  { keys: ['exercise', 'run', 'gym', 'workout', 'health'], en: 'Good for you! How do you stay motivated on lazy days?', ko: '대단해요! 귀찮은 날에는 어떻게 동기를 유지하나요?' },
];

const USEFUL_BY_LEVEL = {
  beginner: ['By the way, …', 'For example, …', 'I think so too.'],
  intermediate: ['It depends on the situation.', 'To be honest, …', 'That is exactly what I mean.'],
  advanced: ['That being said, …', 'It is a double-edged sword.', 'I would not go that far, but…'],
};

// 데모 튜터 응답: {text, translation, useful}
export function tutorReply(userText, { level = 'intermediate', turn = 0 } = {}) {
  const lower = String(userText ?? '').toLowerCase();
  const hit = KEYWORD_REPLIES.find((r) => r.keys.some((k) => new RegExp(`\\b${k}`).test(lower)));
  const base = hit ?? FOLLOW_UPS[turn % FOLLOW_UPS.length];
  const usefulPool = USEFUL_BY_LEVEL[level] ?? USEFUL_BY_LEVEL.intermediate;
  return { text: base.en, translation: base.ko, useful: usefulPool[turn % usefulPool.length] };
}

export function openingMessage(topic) {
  if (!topic) {
    return {
      text: 'Hi there! We can talk about anything you like. What is on your mind today?',
      translation: '안녕하세요! 어떤 주제로든 이야기할 수 있어요. 오늘은 무슨 이야기를 해볼까요?',
    };
  }
  return {
    text: `Hi there, great to see you! Today, let's talk about "${topic.title}". ${topic.prompt}`,
    translation: `안녕하세요, 반가워요! 오늘은 "${topic.titleKo}" 주제로 이야기해봐요. ${topic.promptKo}`,
  };
}

// ---- 리포트 ----------------------------------------------------------------
export function buildReport({ topic, messages, minutes }) {
  const userMsgs = messages.filter((m) => m.role === 'user');
  const corrections = messages
    .filter((m) => m.role === 'user' && m.correction)
    .map((m) => m.correction);
  const useful = [...new Set(messages.filter((m) => m.useful).map((m) => m.useful))].slice(0, 3);
  while (useful.length < 3) {
    const extra = ['That works for me.', 'I was wondering if…', 'It slipped my mind.'][useful.length];
    if (!useful.includes(extra)) useful.push(extra); else break;
  }
  const topicKo = topic?.titleKo ?? '자유 주제';
  const summary = userMsgs.length === 0
    ? `"${topicKo}" 주제로 대화를 시작했지만 아직 발화가 없어요. 다음에는 한 문장이라도 말해보는 것부터 시작해봐요.`
    : `"${topicKo}" 주제로 ${userMsgs.length}번 말하며 대화를 이어갔어요. ` +
      (corrections.length
        ? `교정 ${corrections.length}건이 있었고, 아래 표현들을 복습에 저장했어요.`
        : '큰 문법 오류 없이 자연스럽게 말했어요.');
  const avgWords = userMsgs.length
    ? userMsgs.reduce((a, m) => a + m.text.split(/\s+/).length, 0) / userMsgs.length
    : 0;
  const strengths = avgWords >= 8
    ? '문장을 길게 이어 말하며 생각을 구체적으로 표현했어요.'
    : '짧고 또렷한 문장으로 핵심을 전달했어요.';
  const improvements = corrections.length
    ? `자주 나온 패턴(${corrections[0].title})을 복습 퀴즈로 반복하면 빠르게 굳어져요.`
    : '이유(because)나 예시(for example)를 덧붙여 문장을 확장해 보세요.';
  return {
    summary, useful: useful.slice(0, 3), strengths, improvements,
    corrections, minutes: Math.max(1, Math.round(minutes || 1)), turns: userMsgs.length,
  };
}

// ---- 퀴즈 ------------------------------------------------------------------
export const normalizeAnswer = (s) =>
  String(s ?? '').toLowerCase().replace(/[^a-z0-9\s'-]/g, '').replace(/\s+/g, ' ').trim();

// 축약형·시제 등 사소한 차이를 유연하게 인정
const FLEXIBLE = [
  [/^it'?s$/, 'it is'], [/^i'?m$/, 'i am'], [/^don'?t$/, 'do not'],
  [/^can'?t$/, 'cannot'], [/^won'?t$/, 'will not'],
];
export function isAnswerCorrect(mine, answer) {
  let a = normalizeAnswer(mine);
  let b = normalizeAnswer(answer);
  if (!a) return false;
  for (const [re, full] of FLEXIBLE) { a = a.replace(re, full); b = b.replace(re, full); }
  if (a === b) return true;
  // 마지막 단어의 시제/복수 s 차이 허용 (postponed vs postpone 등)
  const stem = (w) => w.replace(/(ed|es|s|e)$/, '');
  const aw = a.split(' '); const bw = b.split(' ');
  return aw.length === bw.length && aw.every((w, i) => w === bw[i] || stem(w) === stem(bw[i]));
}

// 내 답안과 정답을 단어 단위로 비교 (초록/빨강 하이라이트용)
export function compareWords(mine, answer) {
  const mineWords = normalizeAnswer(mine).split(' ').filter(Boolean);
  const answerWords = normalizeAnswer(answer).split(' ').filter(Boolean);
  return answerWords.map((w, i) => ({ word: w, ok: mineWords[i] === w }));
}

function blankExample(item) {
  const ex = item.examples?.[0];
  if (!ex) return null;
  const head = item.title.split('(')[0].trim();
  const re = new RegExp(head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (!re.test(ex.en)) return null;
  return { sentence: ex.en.replace(re, '____'), translation: ex.ko, answer: head };
}

function shuffle(arr, rand) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// mode: 'mixed' | 'word'  → 문제 배열
// 문제: {type:'choice'|'short'|'blank'|'flashcard'|'word', itemId, prompt, sub, answer, choices?, hint, explain}
export function buildQuiz(items, mode = 'mixed', rand = Math.random) {
  const pool = shuffle(items, rand);
  const questions = [];
  if (mode === 'word') {
    for (const it of pool.filter((i) => i.category === 'word')) {
      const b = blankExample(it);
      if (!b) continue;
      questions.push({
        type: 'word', itemId: it.id, prompt: b.sentence, sub: b.translation,
        answer: b.answer, hint: b.answer[0], explain: it.principle,
        exampleEn: it.examples[0].en,
      });
    }
    return questions.slice(0, 8);
  }
  const types = ['choice', 'blank', 'short', 'flashcard'];
  pool.slice(0, 8).forEach((it, idx) => {
    const type = it.category === 'word' && idx % 2 === 1 ? 'word' : types[idx % types.length];
    if (type === 'word') {
      const b = blankExample(it);
      if (b) {
        questions.push({
          type, itemId: it.id, prompt: b.sentence, sub: b.translation, answer: b.answer,
          hint: b.answer[0], explain: it.principle, exampleEn: it.examples[0].en,
        });
        return;
      }
    }
    if (type === 'choice') {
      const others = shuffle(items.filter((i) => i.id !== it.id), rand).slice(0, 3);
      questions.push({
        type, itemId: it.id,
        prompt: `"${it.title}"의 뜻으로 가장 알맞은 것은?`, sub: it.examples?.[0]?.en ?? '',
        answer: it.meaning,
        choices: shuffle([it.meaning, ...others.map((o) => o.meaning)], rand),
        explain: it.principle,
      });
    } else if (type === 'blank') {
      const b = blankExample(it);
      if (b) {
        questions.push({
          type, itemId: it.id, prompt: b.sentence, sub: b.translation, answer: b.answer,
          hint: b.answer[0], explain: it.principle, exampleEn: it.examples[0].en,
        });
      } else {
        questions.push({
          type: 'short', itemId: it.id, prompt: `"${it.meaning}"을(를) 영어로 쓰세요.`,
          sub: '', answer: it.title.split('(')[0].trim(), hint: it.title[0], explain: it.principle,
        });
      }
    } else if (type === 'short') {
      questions.push({
        type, itemId: it.id, prompt: `"${it.meaning}"을(를) 영어로 쓰세요.`,
        sub: it.examples?.[0]?.ko ?? '', answer: it.title.split('(')[0].trim(),
        hint: it.title[0], explain: it.principle,
      });
    } else {
      questions.push({
        type: 'flashcard', itemId: it.id, prompt: it.title,
        sub: it.examples?.[0]?.en ?? '', answer: it.meaning, explain: it.principle,
      });
    }
  });
  return questions;
}

// 복습 정렬: date(최신순) / abc / level(난이도) / synonym(유의어 그룹)
export function sortReviewItems(items, sortBy) {
  const arr = [...items];
  switch (sortBy) {
    case 'abc': return arr.sort((a, b) => a.title.localeCompare(b.title));
    case 'level': return arr.sort((a, b) => a.level - b.level || a.title.localeCompare(b.title));
    case 'synonym': return arr.sort((a, b) =>
      (a.synonyms?.[0] ?? '').localeCompare(b.synonyms?.[0] ?? '') || a.title.localeCompare(b.title));
    case 'date':
    default: return arr.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  }
}

// 연속 학습일: 오늘 기록이 있으면 오늘부터, 없으면 어제부터 거꾸로 센다
export function computeStreak(activeDates, today = new Date()) {
  const set = new Set(activeDates);
  const cursor = new Date(today);
  const key = (d) => d.toISOString().slice(0, 10);
  if (!set.has(key(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (set.has(key(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
