// 프리토킹 메이트 — 앱 본체 (바닐라 JS, localStorage 유지)
import { INTERESTS, LEVELS, levelLabel, TOPICS, sampleReviewItems, sampleHistory } from './data.js';
import {
  correctSentence, tutorReply, openingMessage, buildReport, buildQuiz,
  isAnswerCorrect, compareWords, sortReviewItems, computeStreak,
} from './tutor.js';

const STORE_KEY = 'free-talking-mate-v1';
const $app = document.getElementById('app');

const todayKey = (d = new Date()) => d.toISOString().slice(0, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);

// ---------- 상태 ----------
function defaultState() {
  return {
    user: null, onboarded: false, interests: [], level: 'intermediate',
    reviewItems: [], conversations: [], quizSessions: [],
    settings: { apiEndpoint: '', apiKey: '', apiModel: '' },
    demoSeeded: false,
  };
}
let state = load();
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return { ...defaultState(), ...JSON.parse(raw) };
  } catch { /* 손상된 저장값은 무시 */ }
  return defaultState();
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* 용량 초과 등 무시 */ }
}

function seedDemo() {
  if (state.demoSeeded) return;
  const { conversations, quizSessions } = sampleHistory();
  state.interests = ['여행', '영화/드라마', 'IT/테크'];
  state.level = 'intermediate';
  state.reviewItems = sampleReviewItems();
  state.conversations = conversations;
  state.quizSessions = quizSessions;
  state.demoSeeded = true;
  state.onboarded = true;
}

// 화면 상태 (저장하지 않음)
const ui = {
  view: 'home',
  homeTopics: null, freeTopics: null,
  chat: null, // {topic, messages, startedAt, micState, inputMode, error}
  reviewTab: 'grammar', reviewSort: 'date', reviewDetail: null,
  quiz: null, // {mode, questions, idx, score, wrong, phase, picked, hint, flipped, retryRound}
  calCursor: new Date(), calSelected: todayKey(),
  report: null, reportFrom: null,
  onboardingDraft: null,
};

const NAV = [
  { id: 'home', label: '홈', icon: '⌂' },
  { id: 'free', label: '프리토킹', icon: '💬' },
  { id: 'review', label: '복습', icon: '📖' },
  { id: 'calendar', label: '캘린더', icon: '🗓' },
  { id: 'my', label: '마이페이지', icon: '👤' },
];

function activeDates() {
  return [
    ...state.conversations.map((c) => c.date),
    ...state.quizSessions.map((q) => q.date),
  ];
}
function streak() { return computeStreak(activeDates()); }
function todayMission() {
  const t = todayKey();
  const talk = state.conversations.some((c) => c.date === t);
  const quiz = state.quizSessions.some((q) => q.date === t);
  return { talk, quiz, pct: (talk ? 50 : 0) + (quiz ? 50 : 0) };
}
function pickTopics(excludeIds = []) {
  const mine = TOPICS.filter((t) => t.tags.some((tag) => state.interests.includes(tag)));
  const rest = TOPICS.filter((t) => !mine.includes(t));
  const shuffled = (a) => [...a].sort(() => Math.random() - 0.5);
  const pool = [...shuffled(mine), ...shuffled(rest)]
    .filter((t) => !excludeIds.includes(t.id));
  return pool.slice(0, 3);
}

// ---------- 렌더 루트 ----------
function render() {
  if (!state.user) { $app.innerHTML = loginView(); bindLogin(); return; }
  if (!state.onboarded) { $app.innerHTML = onboardingView(); bindOnboarding(); return; }
  const views = { home: homeView, free: freeView, review: reviewView, calendar: calendarView, my: myView };
  $app.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <div class="slogan">Speak a little, every day.</div>
        ${NAV.map((n) => `
          <button class="nav-item ${ui.view === n.id ? 'on' : ''}" data-nav="${n.id}">
            <span aria-hidden="true">${n.icon}</span>${n.label}
          </button>`).join('')}
        <div class="profile">
          <strong>${esc(state.user.name)}님</strong>
          <p class="muted small">${levelLabel(state.level)} · ${esc(state.interests.slice(0, 2).join(', ') || '관심사 미설정')}</p>
          <button class="btn btn-sm" data-nav="my" style="margin-top:10px">관심사 수정</button>
        </div>
      </aside>
      <main class="main">${(views[ui.view] ?? homeView)()}</main>
      <nav class="bottom-nav">
        ${NAV.map((n) => `
          <button class="${ui.view === n.id ? 'on' : ''}" data-nav="${n.id}">
            <span class="ico" aria-hidden="true">${n.icon}</span>${n.label}
          </button>`).join('')}
      </nav>
    </div>
    ${ui.reviewDetail ? reviewDetailModal() : ''}
    ${ui.report ? reportModal() : ''}`;
  bindCommon();
  ({ home: bindHome, free: bindFree, review: bindReview, calendar: bindCalendar, my: bindMy }[ui.view] ?? (() => {}))();
  const msgs = document.getElementById('messages');
  if (msgs) msgs.scrollTop = msgs.scrollHeight;
}

function bindCommon() {
  $app.querySelectorAll('[data-nav]').forEach((el) =>
    el.addEventListener('click', () => { ui.view = el.dataset.nav; ui.quiz = null; render(); }));
  $app.querySelectorAll('[data-close-modal]').forEach((el) =>
    el.addEventListener('click', () => { ui.reviewDetail = null; ui.report = null; render(); }));
}

// ---------- 로그인 ----------
function loginView() {
  return `
  <div class="auth-wrap">
    <div class="card auth-card">
      <div class="auth-logo">프리토킹 메이트<br /><span class="en">Free Talking Mate</span></div>
      <p class="muted" style="margin-top:10px">AI와 매일 조금씩 말하고, 틀린 표현은 체계적으로 복습해요.</p>
      <form class="auth-form" id="login-form">
        <input class="input" name="name" placeholder="닉네임" autocomplete="nickname" />
        <input class="input" name="email" type="email" placeholder="이메일" autocomplete="email" required />
        <input class="input" name="password" type="password" placeholder="비밀번호" autocomplete="current-password" />
        <button class="btn btn-primary btn-block" type="submit">이메일로 로그인</button>
      </form>
      <div class="divider">또는</div>
      <div class="social-row">
        <button class="btn" data-social="Google">G&nbsp; Google로 계속</button>
        <button class="btn" data-social="Apple"> Apple로 계속</button>
      </div>
      <div style="margin-top:14px">
        <button class="btn btn-accent btn-block" id="demo-start">게스트/데모 계정으로 빠른 시작</button>
        <p class="muted small" style="margin-top:10px">
          데모 계정에는 관심사·4일 스트릭·복습 샘플이 채워져 있어요.
          모든 기록은 이 브라우저(localStorage)에 저장됩니다.
        </p>
      </div>
    </div>
  </div>`;
}
function bindLogin() {
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = String(fd.get('email') || '').trim();
    const name = String(fd.get('name') || '').trim() || email.split('@')[0] || '학습자';
    state.user = { name, email, provider: 'email' };
    if (!state.reviewItems.length) state.reviewItems = sampleReviewItems();
    save(); render();
  });
  $app.querySelectorAll('[data-social]').forEach((el) =>
    el.addEventListener('click', () => {
      state.user = { name: '학습자', email: '', provider: el.dataset.social };
      if (!state.reviewItems.length) state.reviewItems = sampleReviewItems();
      save(); render();
    }));
  document.getElementById('demo-start').addEventListener('click', () => {
    state.user = { name: '데모 학습자', email: 'demo@free-talking-mate.local', provider: 'demo' };
    seedDemo();
    save(); ui.view = 'home'; render();
  });
}

// ---------- 온보딩 / 관심사 ----------
function interestPicker(draft) {
  return `
    <div class="tag-grid">
      ${INTERESTS.map((tag) => `
        <button type="button" class="tag-btn ${draft.interests.includes(tag) ? 'on' : ''}" data-interest="${esc(tag)}">${esc(tag)}</button>`).join('')}
      ${draft.interests.filter((t) => !INTERESTS.includes(t)).map((tag) => `
        <button type="button" class="tag-btn on" data-interest="${esc(tag)}">${esc(tag)} ✕</button>`).join('')}
    </div>
    <div class="text-row">
      <input class="input" id="custom-interest" placeholder="관심사 직접 추가 (예: 사진, 축구)" />
      <button type="button" class="btn" id="add-interest">추가</button>
    </div>
    <h3 style="margin-top:22px">목표 난이도</h3>
    <div class="level-row">
      ${LEVELS.map((l) => `
        <button type="button" class="tag-btn ${draft.level === l.id ? 'on' : ''}" data-level="${l.id}">${l.label}</button>`).join('')}
    </div>`;
}
function bindInterestPicker(draft, rerender) {
  $app.querySelectorAll('[data-interest]').forEach((el) =>
    el.addEventListener('click', () => {
      const tag = el.dataset.interest;
      draft.interests = draft.interests.includes(tag)
        ? draft.interests.filter((t) => t !== tag)
        : [...draft.interests, tag];
      rerender();
    }));
  $app.querySelectorAll('[data-level]').forEach((el) =>
    el.addEventListener('click', () => { draft.level = el.dataset.level; rerender(); }));
  document.getElementById('add-interest')?.addEventListener('click', () => {
    const input = document.getElementById('custom-interest');
    const v = input.value.trim();
    if (v && !draft.interests.includes(v)) draft.interests.push(v);
    rerender();
  });
}
function onboardingView() {
  ui.onboardingDraft ??= { interests: [...state.interests], level: state.level };
  return `
  <div class="auth-wrap">
    <div class="card auth-card" style="width:min(560px,100%)">
      <h1>어떤 주제로 이야기하고 싶으세요?</h1>
      <p class="muted" style="margin-top:8px">관심사와 난이도는 추천 주제와 복습 예문에 반영돼요. 마이페이지에서 언제든 바꿀 수 있어요.</p>
      ${interestPicker(ui.onboardingDraft)}
      <button class="btn btn-primary btn-block" id="onboarding-done" style="margin-top:10px">시작하기</button>
    </div>
  </div>`;
}
function bindOnboarding() {
  bindInterestPicker(ui.onboardingDraft, render);
  document.getElementById('onboarding-done').addEventListener('click', () => {
    state.interests = ui.onboardingDraft.interests;
    state.level = ui.onboardingDraft.level;
    state.onboarded = true;
    ui.onboardingDraft = null;
    save(); ui.view = 'home'; render();
  });
}

// ---------- 홈 ----------
function topicCard(t) {
  return `
    <button class="topic-card" data-topic="${t.id}">
      <span>${t.tags.map((tag) => `<span class="chip">${esc(tag)}</span>`).join(' ')}</span>
      <strong class="en" style="font-size:19px">${esc(t.title)}</strong>
      <span class="muted">${esc(t.titleKo)}</span>
      <span class="small">${esc(t.prompt)}</span>
    </button>`;
}
function homeView() {
  ui.homeTopics ??= pickTopics();
  const mission = todayMission();
  const counts = ['grammar', 'word', 'expression'].map(
    (c) => state.reviewItems.filter((i) => i.category === c).length);
  const exprs = state.reviewItems.filter((i) => i.category === 'expression');
  const dayIdx = Math.floor(Date.now() / 86400000);
  const todayExpr = exprs.length ? exprs[dayIdx % exprs.length] : null;
  const recent = [...state.conversations].sort((a, b) => b.date.localeCompare(a.date))[0];
  const monday = new Date(); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday); d.setDate(d.getDate() + i);
    return { key: todayKey(d), label: '월화수목금토일'[i], done: activeDates().includes(todayKey(d)), today: todayKey(d) === todayKey() };
  });
  return `
    <header>
      <p class="muted">오늘도 한 걸음씩</p>
      <h1 style="font-size:30px">${esc(state.user.name)}님, 안녕하세요 👋</h1>
      <p style="margin-top:8px"><span class="chip chip-warn">🔥 ${streak()}일 연속 학습 중</span>
      <span class="chip">${levelLabel(state.level)}</span></p>
    </header>
    <div class="bento">
      <section class="card span2">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <h2>오늘의 학습 목표</h2><strong>${mission.pct}% 달성</strong>
        </div>
        <div class="progress" style="margin-top:12px"><div style="width:${mission.pct}%"></div></div>
        <div class="mission"><ul>
          <li>${mission.talk ? '✅' : '⬜'} 프리토킹 1회 완료</li>
          <li>${mission.quiz ? '✅' : '⬜'} 복습 퀴즈 1세트 완료</li>
        </ul></div>
      </section>

      <section class="card span2">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <h2>오늘의 추천 프리토킹</h2>
          <span style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm btn-ghost" id="home-refresh">다른 주제 보기</button>
            <button class="btn btn-sm" id="home-free">자유 주제로 바로 대화하기</button>
          </span>
        </div>
        <div class="topic-grid">${ui.homeTopics.map(topicCard).join('')}</div>
      </section>

      <section class="card">
        <h2>오늘의 복습</h2>
        <div class="stat-row">
          <div><div class="num">${counts[0]}</div><div class="muted small">문법</div></div>
          <div><div class="num">${counts[1]}</div><div class="muted small">단어</div></div>
          <div><div class="num">${counts[2]}</div><div class="muted small">표현</div></div>
        </div>
        <div style="display:grid;gap:10px;margin-top:16px">
          <button class="btn btn-primary btn-block" data-quick-quiz="word">단어 빈칸 퀴즈 바로 풀기</button>
          <button class="btn btn-block" data-quick-quiz="mixed">혼합 복습 퀴즈 시작</button>
        </div>
      </section>

      <section class="card">
        <h2>오늘의 1분 표현</h2>
        ${todayExpr ? `
          <p class="en" style="font-size:22px;font-weight:700;margin-top:12px">${esc(todayExpr.title)}</p>
          <p class="muted">${esc(todayExpr.meaning)}</p>
          ${todayExpr.nuance ? `<p class="small" style="margin-top:10px">⚠️ ${esc(todayExpr.nuance.caution)}</p>` : ''}
          <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
            <button class="btn btn-sm btn-ghost" data-speak="${esc(todayExpr.examples[0]?.en ?? todayExpr.title)}">🔊 발음 듣기</button>
            <button class="btn btn-sm" data-open-review="${todayExpr.id}">상세 해설 보기</button>
          </div>` : '<p class="muted" style="margin-top:12px">아직 표현이 없어요. 프리토킹을 하면 자동으로 쌓여요.</p>'}
      </section>

      <section class="card">
        <h2>이번 주 학습 현황</h2>
        <button class="week" id="week-widget" style="border:0;background:transparent;width:100%;cursor:pointer;padding:0">
          ${weekDays.map((d) => `<span class="day ${d.done ? 'done' : ''} ${d.today ? 'today' : ''}">${d.label}<br />${d.done ? '●' : '○'}</span>`).join('')}
        </button>
        <p class="muted small" style="margin-top:10px">누르면 캘린더로 이동해요.</p>
      </section>

      <section class="card">
        <h2>최근 대화 리포트</h2>
        ${recent ? `
          <p style="margin-top:12px"><strong>${esc(recent.topicKo ?? recent.topic)}</strong>
          <span class="muted small"> · ${recent.date} · ${recent.minutes}분</span></p>
          <p class="muted" style="margin-top:8px">${esc(recent.summary)}</p>
          <button class="btn btn-sm btn-ghost" id="recent-report" style="margin-top:14px">전체 리포트 보기</button>`
        : '<p class="muted" style="margin-top:12px">아직 완료한 대화가 없어요. 첫 프리토킹을 시작해 보세요.</p>'}
      </section>
    </div>`;
}
function bindHome() {
  document.getElementById('home-refresh')?.addEventListener('click', () => {
    ui.homeTopics = pickTopics(ui.homeTopics.map((t) => t.id)); render();
  });
  document.getElementById('home-free')?.addEventListener('click', () => startChat(null));
  $app.querySelectorAll('[data-topic]').forEach((el) =>
    el.addEventListener('click', () => startChat(TOPICS.find((t) => t.id === el.dataset.topic))));
  $app.querySelectorAll('[data-quick-quiz]').forEach((el) =>
    el.addEventListener('click', () => { ui.view = 'review'; startQuiz(el.dataset.quickQuiz); }));
  $app.querySelectorAll('[data-speak]').forEach((el) =>
    el.addEventListener('click', () => speak(el.dataset.speak)));
  $app.querySelectorAll('[data-open-review]').forEach((el) =>
    el.addEventListener('click', () => {
      ui.reviewDetail = state.reviewItems.find((i) => i.id === el.dataset.openReview); render();
    }));
  document.getElementById('week-widget')?.addEventListener('click', () => { ui.view = 'calendar'; render(); });
  document.getElementById('recent-report')?.addEventListener('click', () => {
    ui.report = [...state.conversations].sort((a, b) => b.date.localeCompare(a.date))[0]; render();
  });
}

// ---------- 음성 (Web Speech API) ----------
let recognition = null;
function speak(text, onDone) {
  if (!('speechSynthesis' in window)) { onDone?.(); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.96;
  const voice = speechSynthesis.getVoices().find((v) => v.lang?.startsWith('en'));
  if (voice) u.voice = voice;
  u.onend = () => onDone?.();
  u.onerror = () => onDone?.();
  speechSynthesis.speak(u);
}

async function startListening() {
  const chat = ui.chat;
  if (!chat) return;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    chat.error = '이 브라우저는 음성 인식을 지원하지 않아요. 텍스트로 입력해 주세요.';
    render(); return;
  }
  // 권한 상태를 먼저 확인해 오류 원인을 구분한다
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
  } catch (err) {
    chat.error = err?.name === 'NotAllowedError'
      ? '마이크 권한이 거부됐어요. 브라우저 주소창의 사이트 설정에서 마이크를 허용해 주세요.'
      : '권한은 허용돼 있지만 이 화면에서는 마이크를 열 수 없어요. 텍스트로 입력해 주세요.';
    render(); return;
  }
  chat.error = null;
  chat.micState = 'recording';
  render();
  recognition = new SR();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  let got = false;
  recognition.onresult = (e) => {
    got = true;
    const text = e.results[0][0].transcript.trim();
    if (text) sendUserMessage(text);
  };
  recognition.onerror = (e) => {
    if (chat.micState !== 'recording') return;
    chat.micState = 'idle';
    chat.error = e.error === 'not-allowed' || e.error === 'service-not-allowed'
      ? '음성 인식 서비스가 이 화면에서 차단됐어요. 텍스트로 입력해 주세요.'
      : e.error === 'no-speech'
        ? '음성이 들리지 않았어요. 다시 눌러서 말씀해 주세요.'
        : '음성 인식에 실패했어요. 다시 시도하거나 텍스트로 입력해 주세요.';
    render();
  };
  recognition.onend = () => {
    if (!got && chat.micState === 'recording') { chat.micState = 'idle'; render(); }
  };
  try { recognition.start(); } catch { chat.micState = 'idle'; render(); }
}
function stopListening() {
  try { recognition?.stop(); } catch { /* 이미 종료됨 */ }
}

// ---------- 프리토킹 ----------
function freeView() {
  if (!ui.chat) {
    ui.freeTopics ??= pickTopics();
    return `
      <header>
        <h1 style="font-size:30px">프리토킹</h1>
        <p class="muted" style="margin-top:8px">관심사(${esc(state.interests.join(', ') || '미설정')})와 ${levelLabel(state.level)} 난이도를 반영한 주제예요.</p>
      </header>
      <div class="topic-grid" style="margin-top:20px">${ui.freeTopics.map(topicCard).join('')}</div>
      <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
        <button class="btn btn-ghost" id="free-refresh">다른 주제 보기</button>
      </div>
      <section class="card" style="margin-top:18px">
        <h2>원하는 주제로 시작하기</h2>
        <div class="text-row" style="margin-top:14px">
          <input class="input" id="custom-topic" placeholder="예: My weekend hiking trip" />
          <button class="btn btn-primary" id="custom-topic-start">시작</button>
        </div>
      </section>`;
  }
  const chat = ui.chat;
  const corrections = chat.messages.filter((m) => m.correction);
  const micUi = {
    idle: `<button class="mic-btn" id="mic-btn">🎙 눌러서 말하기</button>`,
    recording: `<button class="mic-btn recording" id="mic-btn"><span class="wave"><i></i><i></i><i></i><i></i><i></i></span> 듣고 있어요… (눌러서 완료)</button>`,
    thinking: `<button class="mic-btn" disabled><span class="spinner"></span> 답변 생성 중…</button>`,
    speaking: `<button class="mic-btn" disabled><span class="wave"><i></i><i></i><i></i><i></i><i></i></span> AI가 말하는 중…</button>`,
  }[chat.micState];
  return `
    <div class="chat-layout">
      <section class="card chat-box">
        <div class="chat-head">
          <div>
            <h2 class="en">${esc(chat.topic?.title ?? 'Free Talking')}</h2>
            <p class="muted small">AI 튜터와 프리토킹 중 · ${chat.messages.filter((m) => m.role === 'user').length}번 말했어요</p>
          </div>
          <button class="btn btn-accent" id="end-chat">대화 종료</button>
        </div>
        <div class="messages" id="messages">
          ${chat.messages.map((m, i) => messageHtml(m, i)).join('')}
        </div>
        <div class="chat-foot">
          ${chat.error ? `<div class="banner" style="margin-bottom:12px">${esc(chat.error)}</div>` : ''}
          ${chat.inputMode === 'text' ? `
            <div class="text-row">
              <button class="icon-btn" id="to-voice" title="음성 입력으로 전환">🎙</button>
              <input class="input" id="chat-text" placeholder="영어로 입력해 보세요" autocomplete="off" />
              <button class="btn btn-primary" id="chat-send">보내기</button>
            </div>` : `
            <div class="mic-row">
              <button class="icon-btn" id="to-text" title="텍스트 입력으로 전환">⌨</button>
              ${micUi}
            </div>`}
          <p class="muted small" style="text-align:center;margin-top:10px">영어로 편하게 말해 보세요. 틀려도 괜찮아요, 바로 교정해 드려요.</p>
        </div>
      </section>
      <aside class="side-panel">
        <section class="card">
          <h2>이번 대화 교정 요약</h2>
          ${corrections.length ? `
            <div style="display:grid;gap:12px;margin-top:14px">
              ${corrections.map((m) => `
                <div>
                  <p class="small" style="color:var(--red);text-decoration:line-through">${esc(m.correction.original)}</p>
                  <p class="en" style="font-weight:700">${esc(m.correction.corrected)}</p>
                  <p class="muted small">${esc(m.correction.explanation)}</p>
                </div>`).join('')}
            </div>`
          : '<p class="muted" style="margin-top:10px">아직 교정할 표현이 없어요. 편하게 말씀해 보세요.</p>'}
        </section>
        <section class="card">
          <h2>반영 중인 관심사</h2>
          <p style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
            ${state.interests.map((t) => `<span class="chip">${esc(t)}</span>`).join('') || '<span class="muted">미설정</span>'}
          </p>
          <p class="muted small" style="margin-top:10px">난이도: ${levelLabel(state.level)}</p>
        </section>
      </aside>
    </div>`;
}

function messageHtml(m, i) {
  if (m.role === 'ai') {
    return `
      <div class="msg ai">
        <div class="bubble en">${esc(m.text)}</div>
        <div class="msg-tools">
          <button class="tool-btn" data-replay="${i}">🔊 다시 듣기</button>
          <button class="tool-btn" data-translate="${i}">${m.showTranslation ? '번역 숨기기' : '한글 번역 보기'}</button>
        </div>
        ${m.showTranslation ? `<div class="translation">${esc(m.translation ?? '번역을 제공하지 않는 응답이에요.')}</div>` : ''}
      </div>`;
  }
  return `
    <div class="msg user">
      <div class="bubble en">${esc(m.text)}</div>
      ${m.correction ? `
        <div class="msg-tools">
          <button class="tool-btn" data-correction="${i}">${m.showCorrection ? '교정 접기' : '더 자연스러운 표현'}</button>
        </div>
        ${m.showCorrection ? `
          <div class="correction">
            <p class="en" style="font-weight:800;font-size:17px">${esc(m.correction.corrected)}</p>
            <p style="margin-top:6px">${esc(m.correction.explanation)}</p>
          </div>` : ''}` : ''}
    </div>`;
}

function startChat(topic) {
  const opening = openingMessage(topic);
  ui.chat = {
    topic, startedAt: Date.now(), micState: 'idle', inputMode: 'voice', error: null,
    messages: [{ role: 'ai', text: opening.text, translation: opening.translation }],
  };
  ui.view = 'free';
  render();
  speak(opening.text);
}

// 선택적 실제 LLM 호출 (사용자가 마이페이지에 자기 엔드포인트/키를 넣은 경우에만)
async function llmReply(userText) {
  const { apiEndpoint, apiKey, apiModel } = state.settings;
  if (!apiEndpoint || !apiKey) return null;
  const history = ui.chat.messages.slice(-10).map((m) => ({
    role: m.role === 'ai' ? 'assistant' : 'user', content: m.text,
  }));
  const res = await fetch(apiEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: apiModel || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: `You are a friendly English conversation tutor for a Korean learner at ${state.level} level. Reply in natural English in 2-3 sentences and end with a follow-up question. Topic: ${ui.chat.topic?.title ?? 'free talking'}.` },
        ...history,
        { role: 'user', content: userText },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}`);
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('empty LLM reply');
  return { text, translation: null, useful: null };
}

async function sendUserMessage(text) {
  const chat = ui.chat;
  if (!chat || !text.trim()) return;
  const correction = correctSentence(text);
  chat.messages.push({ role: 'user', text: text.trim(), correction, showCorrection: false });
  chat.micState = 'thinking';
  chat.error = null;
  render();
  const turn = chat.messages.filter((m) => m.role === 'user').length - 1;
  let reply;
  try {
    reply = await llmReply(text);
  } catch {
    chat.error = '설정한 LLM 호출에 실패해 데모 튜터로 답했어요. 마이페이지 설정을 확인해 주세요.';
    reply = null;
  }
  reply ??= tutorReply(text, { level: state.level, turn });
  chat.messages.push({ role: 'ai', text: reply.text, translation: reply.translation, useful: reply.useful });
  chat.micState = 'speaking';
  render();
  speak(reply.text, () => {
    if (ui.chat === chat && chat.micState === 'speaking') { chat.micState = 'idle'; render(); }
  });
  // TTS가 막힌 환경에서도 상태가 풀리도록 안전장치
  setTimeout(() => {
    if (ui.chat === chat && chat.micState === 'speaking') { chat.micState = 'idle'; render(); }
  }, Math.min(15000, 2500 + reply.text.length * 70));
}

function endChat() {
  const chat = ui.chat;
  if (!chat) return;
  stopListening();
  speechSynthesis?.cancel();
  const minutes = (Date.now() - chat.startedAt) / 60000;
  const report = buildReport({ topic: chat.topic, messages: chat.messages, minutes });
  const savedTitles = [];
  // 교정 항목을 복습에 자동 저장 (같은 제목이면 실수 횟수 증가)
  for (const c of report.corrections) {
    const existing = state.reviewItems.find((i) => i.title === c.title);
    if (existing) {
      existing.mistakes += 1;
    } else {
      state.reviewItems.unshift({
        id: uid(), category: c.category, title: c.title,
        meaning: c.explanation, level: 2, synonyms: [], mistakes: 1,
        addedAt: todayKey(), principle: c.explanation,
        examples: [{ en: c.corrected, ko: `원래 표현: ${c.original}` }],
        nuance: null, source: 'freetalking',
      });
    }
    savedTitles.push(c.title);
  }
  // 유용 표현도 표현 섹션에 저장
  for (const u of report.useful) {
    if (!state.reviewItems.some((i) => i.title === u)) {
      state.reviewItems.unshift({
        id: uid(), category: 'expression', title: u, meaning: '프리토킹에서 추천받은 유용 표현',
        level: 2, synonyms: [], mistakes: 0, addedAt: todayKey(),
        principle: '대화 중 튜터가 추천한 표현입니다. 소리 내어 세 번 읽고 내 문장으로 바꿔 써보세요.',
        examples: [{ en: u.replace('…', 'I really enjoyed it.'), ko: '대화에서 바로 써먹을 수 있는 표현이에요.' }],
        nuance: null, source: 'freetalking',
      });
      savedTitles.push(u);
    }
  }
  const record = {
    id: uid(), date: todayKey(),
    topic: chat.topic?.title ?? 'Free Talking', topicKo: chat.topic?.titleKo ?? '자유 주제',
    minutes: report.minutes, turns: report.turns,
    summary: report.summary, useful: report.useful,
    strengths: report.strengths, improvements: report.improvements,
    corrections: report.corrections,
    messages: chat.messages.map((m) => ({ role: m.role, text: m.text })),
    savedItemTitles: [...new Set(savedTitles)],
  };
  state.conversations.unshift(record);
  save();
  ui.chat = null;
  ui.report = record;
  render();
}

function bindFree() {
  if (!ui.chat) {
    document.getElementById('free-refresh')?.addEventListener('click', () => {
      ui.freeTopics = pickTopics(ui.freeTopics.map((t) => t.id)); render();
    });
    $app.querySelectorAll('[data-topic]').forEach((el) =>
      el.addEventListener('click', () => startChat(TOPICS.find((t) => t.id === el.dataset.topic))));
    document.getElementById('custom-topic-start')?.addEventListener('click', () => {
      const v = document.getElementById('custom-topic').value.trim();
      if (!v) return;
      startChat({ id: 'custom', title: v, titleKo: v, tags: [], prompt: `Let's talk about ${v}. What comes to mind first?`, promptKo: `${v}에 대해 이야기해봐요. 먼저 떠오르는 건 뭔가요?` });
    });
    return;
  }
  const chat = ui.chat;
  document.getElementById('end-chat')?.addEventListener('click', endChat);
  document.getElementById('mic-btn')?.addEventListener('click', () => {
    if (chat.micState === 'recording') { stopListening(); chat.micState = 'idle'; render(); }
    else if (chat.micState === 'idle') startListening();
  });
  document.getElementById('to-text')?.addEventListener('click', () => { chat.inputMode = 'text'; render(); document.getElementById('chat-text')?.focus(); });
  document.getElementById('to-voice')?.addEventListener('click', () => { chat.inputMode = 'voice'; render(); });
  const send = () => {
    const input = document.getElementById('chat-text');
    const v = input.value.trim();
    if (v) sendUserMessage(v);
  };
  document.getElementById('chat-send')?.addEventListener('click', send);
  document.getElementById('chat-text')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  $app.querySelectorAll('[data-replay]').forEach((el) =>
    el.addEventListener('click', () => speak(chat.messages[Number(el.dataset.replay)].text)));
  $app.querySelectorAll('[data-translate]').forEach((el) =>
    el.addEventListener('click', () => {
      const m = chat.messages[Number(el.dataset.translate)];
      m.showTranslation = !m.showTranslation; render();
    }));
  $app.querySelectorAll('[data-correction]').forEach((el) =>
    el.addEventListener('click', () => {
      const m = chat.messages[Number(el.dataset.correction)];
      m.showCorrection = !m.showCorrection; render();
    }));
}

// ---------- 복습 ----------
const CATEGORIES = [
  { id: 'grammar', label: '문법' }, { id: 'word', label: '단어' }, { id: 'expression', label: '표현' },
];
const SORTS = [
  { id: 'date', label: '날짜별(최신순)' }, { id: 'abc', label: 'ABC별' },
  { id: 'level', label: '난이도별' }, { id: 'synonym', label: '유의어별' },
];

function reviewView() {
  if (ui.quiz) return quizView();
  const items = sortReviewItems(
    state.reviewItems.filter((i) => i.category === ui.reviewTab), ui.reviewSort);
  return `
    <header style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div>
        <h1 style="font-size:30px">복습</h1>
        <p class="muted" style="margin-top:6px">프리토킹에서 틀렸거나 추천받은 항목을 다시 익혀요.</p>
      </div>
      <span style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary" data-start-quiz="mixed">퀴즈 풀기</button>
        <button class="btn" data-start-quiz="word">단어 빈칸 퀴즈</button>
      </span>
    </header>
    <div class="tabs" style="margin-top:20px">
      ${CATEGORIES.map((c) => {
        const n = state.reviewItems.filter((i) => i.category === c.id).length;
        return `<button class="tab-btn ${ui.reviewTab === c.id ? 'on' : ''}" data-review-tab="${c.id}">${c.label} ${n}</button>`;
      }).join('')}
    </div>
    <div class="sort-row">
      ${SORTS.map((s) => `<button class="sort-btn ${ui.reviewSort === s.id ? 'on' : ''}" data-review-sort="${s.id}">${s.label}</button>`).join('')}
    </div>
    <div class="review-list">
      ${items.length ? items.map((it) => `
        <button class="review-item" data-review-item="${it.id}">
          <span style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <strong class="en" style="font-size:18px">${esc(it.title)}</strong>
            ${it.mistakes >= 3 ? '<span class="chip chip-warn">자주 틀리는 항목</span>' : ''}
            <span class="chip">${'★'.repeat(it.level)}${'☆'.repeat(3 - it.level)}</span>
            <span class="muted small">${it.addedAt}</span>
          </span>
          <span class="muted" style="display:block;margin-top:6px">${esc(it.meaning)}</span>
          ${it.synonyms?.length ? `<span class="small" style="display:block;margin-top:4px">유의어: ${esc(it.synonyms.join(', '))}</span>` : ''}
        </button>`).join('')
      : '<div class="card"><p class="muted">아직 저장된 항목이 없어요. 프리토킹을 마치면 자동으로 쌓여요.</p></div>'}
    </div>`;
}

function reviewDetailModal() {
  const it = ui.reviewDetail;
  return `
  <div class="modal-back" data-close-modal>
    <div class="modal" onclick="event.stopPropagation()">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:start">
        <div>
          <h2 class="en" style="font-size:26px">${esc(it.title)}</h2>
          <p class="muted" style="margin-top:6px">${esc(it.meaning)}</p>
        </div>
        <button class="btn btn-sm" data-close-modal>닫기</button>
      </div>
      <p style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
        ${it.mistakes >= 3 ? '<span class="chip chip-warn">자주 틀리는 항목 · ' + it.mistakes + '회</span>' : ''}
        <span class="chip">난이도 ${'★'.repeat(it.level)}</span>
        ${it.synonyms?.length ? `<span class="chip">유의어 ${esc(it.synonyms.join(', '))}</span>` : ''}
      </p>
      <h3 style="margin-top:20px">기초 원리</h3>
      <p style="margin-top:8px">${esc(it.principle)}</p>
      <h3 style="margin-top:20px">실전 예문</h3>
      <div style="display:grid;gap:10px;margin-top:10px">
        ${it.examples.map((ex) => `
          <div class="nuance-box" style="display:flex;justify-content:space-between;gap:12px;align-items:center">
            <span><span class="en" style="font-weight:700">${esc(ex.en)}</span><br /><span class="muted small">${esc(ex.ko)}</span></span>
            <button class="btn btn-sm btn-ghost" data-speak="${esc(ex.en)}">🔊</button>
          </div>`).join('')}
      </div>
      ${it.nuance ? `
        <h3 style="margin-top:22px">사회적·문화적 뉘앙스</h3>
        <div class="nuance-grid">
          <div class="nuance-box"><strong>공손한 표현 (Formal)</strong><p class="en" style="margin-top:8px">${esc(it.nuance.formal)}</p></div>
          <div class="nuance-box casual"><strong>캐주얼/슬랭 (Casual/Slang)</strong><p class="en" style="margin-top:8px">${esc(it.nuance.casual)}</p></div>
          ${it.nuance.ambiguity ? `<div class="nuance-box"><strong>중의적 의미</strong><p style="margin-top:8px">${esc(it.nuance.ambiguity)}</p></div>` : ''}
          <div class="nuance-box caution"><strong>⚠️ TPO 주의</strong><p style="margin-top:8px">${esc(it.nuance.caution)}</p></div>
        </div>` : ''}
    </div>
  </div>`;
}

function bindReview() {
  if (ui.quiz) { bindQuiz(); return; }
  $app.querySelectorAll('[data-review-tab]').forEach((el) =>
    el.addEventListener('click', () => { ui.reviewTab = el.dataset.reviewTab; render(); }));
  $app.querySelectorAll('[data-review-sort]').forEach((el) =>
    el.addEventListener('click', () => { ui.reviewSort = el.dataset.reviewSort; render(); }));
  $app.querySelectorAll('[data-review-item]').forEach((el) =>
    el.addEventListener('click', () => {
      ui.reviewDetail = state.reviewItems.find((i) => i.id === el.dataset.reviewItem); render();
      bindModalSpeak();
    }));
  $app.querySelectorAll('[data-start-quiz]').forEach((el) =>
    el.addEventListener('click', () => startQuiz(el.dataset.startQuiz)));
}
function bindModalSpeak() {
  $app.querySelectorAll('.modal [data-speak]').forEach((el) =>
    el.addEventListener('click', (e) => { e.stopPropagation(); speak(el.dataset.speak); }));
}

// ---------- 퀴즈 ----------
function startQuiz(mode) {
  const questions = buildQuiz(state.reviewItems, mode);
  if (!questions.length) { alert('퀴즈로 낼 항목이 아직 없어요.'); return; }
  ui.quiz = {
    mode, questions, idx: 0, score: 0, wrong: [],
    phase: 'answer', picked: null, hint: false, flipped: false, retry: false, finished: false,
  };
  ui.view = 'review';
  render();
}

function quizView() {
  const q = ui.quiz;
  if (q.finished) {
    return `
      <div class="quiz-card card" style="text-align:center">
        <h1 style="font-size:28px">퀴즈 완료 🎉</h1>
        <p style="font-size:44px;font-weight:900;margin:16px 0">${q.score} / ${q.questions.length}</p>
        ${q.wrong.length ? `
          <div style="text-align:left;display:grid;gap:10px">
            <h3>오답 노트</h3>
            ${q.wrong.map((w) => `<div class="nuance-box"><p>${esc(w.prompt)}</p>
              <p class="small">내 답: <span class="word-bad">${esc(w.mine || '(빈칸)')}</span> · 정답: <span class="word-ok en">${esc(w.answer)}</span></p></div>`).join('')}
          </div>` : '<p class="muted">전부 맞혔어요. 훌륭해요!</p>'}
        <div style="display:flex;gap:10px;justify-content:center;margin-top:22px;flex-wrap:wrap">
          <button class="btn btn-primary" id="quiz-again">한 세트 더 풀기</button>
          <button class="btn" id="quiz-exit">복습으로 돌아가기</button>
        </div>
      </div>`;
  }
  const cur = q.questions[q.idx];
  const typeLabel = { choice: '객관식', short: '주관식', blank: '빈칸 채우기', flashcard: '플래시카드', word: '단어 빈칸 퀴즈' }[cur.type];
  let body = '';
  if (cur.type === 'choice') {
    body = `<div class="choice-list">
      ${cur.choices.map((c) => {
        let cls = '';
        if (q.phase === 'feedback') cls = c === cur.answer ? 'correct' : (c === q.picked ? 'wrong' : '');
        return `<button class="choice-btn ${cls}" data-choice="${esc(c)}" ${q.phase === 'feedback' ? 'disabled' : ''}>${esc(c)}</button>`;
      }).join('')}
    </div>`;
  } else if (cur.type === 'flashcard') {
    body = `
      <button class="flashcard" id="flashcard">
        ${q.flipped
          ? `<span><strong style="font-size:24px">${esc(cur.answer)}</strong><br /><span class="muted">${esc(cur.explain)}</span></span>`
          : `<span><strong class="en" style="font-size:28px">${esc(cur.prompt)}</strong><br /><span class="muted">카드를 눌러 뜻 확인하기</span></span>`}
      </button>
      ${q.flipped && q.phase === 'answer' ? `
        <div style="display:flex;gap:10px;margin-top:16px">
          <button class="btn btn-block" id="flash-unknown">아직 몰라요</button>
          <button class="btn btn-primary btn-block" id="flash-known">알아요</button>
        </div>` : ''}`;
  } else {
    body = `
      ${cur.type === 'word' || cur.type === 'blank' ? `<p class="muted" style="margin-top:6px">한글 해석: ${esc(cur.sub)}</p>` : ''}
      <div class="text-row" style="margin-top:18px">
        <input class="input en" id="quiz-input" placeholder="영어로 입력하세요" autocomplete="off"
          ${q.phase === 'feedback' ? 'disabled' : ''} value="${esc(q.picked ?? '')}" />
        <button class="icon-btn" id="quiz-mic" title="음성으로 답하기" style="width:56px;min-height:56px">🎙</button>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        ${cur.hint ? `<button class="btn btn-sm btn-ghost" id="quiz-hint">힌트 보기</button>` : ''}
        ${q.hint && cur.hint ? `<span class="chip">첫 글자: ${esc(cur.hint.toUpperCase())} · ${cur.answer.length}글자</span>` : ''}
      </div>
      ${q.phase === 'answer' ? '<button class="btn btn-primary btn-block" id="quiz-submit" style="margin-top:16px">제출</button>' : ''}`;
  }
  const feedback = q.phase === 'feedback' ? `
    <div class="banner ${q.lastCorrect ? 'banner-info' : ''}" style="margin-top:18px">
      ${q.lastCorrect ? '✅ 정답이에요!' : `❌ 아쉬워요. 정답은 <span class="en">${esc(cur.answer)}</span> 입니다.`}
      ${cur.type !== 'choice' && cur.type !== 'flashcard' ? `
        <p style="margin-top:8px">단어 비교:
          ${compareWords(q.picked ?? '', cur.answer).map((w) =>
            `<span class="${w.ok ? 'word-ok' : 'word-bad'} en">${esc(w.word)}</span>`).join(' ')}
        </p>` : ''}
      <p class="small" style="margin-top:8px">${esc(cur.explain ?? '')}</p>
      ${cur.exampleEn ? `<p class="en" style="margin-top:8px">${esc(cur.exampleEn)}
        <button class="tool-btn" data-speak="${esc(cur.exampleEn)}">🔊 발음 재생</button></p>` : ''}
    </div>
    <button class="btn btn-primary btn-block" id="quiz-next" style="margin-top:16px">
      ${q.idx + 1 >= q.questions.length ? '결과 보기' : '다음 문제'}
    </button>` : '';
  return `
    <div class="quiz-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
        <h1 style="font-size:26px">${q.mode === 'word' ? '단어 빈칸 퀴즈' : '혼합 복습 퀴즈'}</h1>
        <button class="btn btn-sm" id="quiz-exit">그만하기</button>
      </div>
      <p class="muted" style="margin:10px 0">${q.idx + 1} / ${q.questions.length} · ${typeLabel}
        ${cur.retry ? '<span class="chip chip-warn">🔁 다시 도전</span>' : ''}</p>
      <div class="progress"><div style="width:${(q.idx / q.questions.length) * 100}%"></div></div>
      <section class="card" style="margin-top:18px">
        ${cur.type !== 'flashcard' ? `<h2 class="${cur.type === 'choice' ? '' : 'en'}" style="font-size:22px">${esc(cur.prompt)}</h2>` : ''}
        ${cur.type === 'choice' && cur.sub ? `<p class="en muted" style="margin-top:8px">${esc(cur.sub)}</p>` : ''}
        ${body}
        ${feedback}
      </section>
    </div>`;
}

function answerQuiz(mine) {
  const q = ui.quiz;
  const cur = q.questions[q.idx];
  q.picked = mine;
  q.lastCorrect = cur.type === 'choice' ? mine === cur.answer : isAnswerCorrect(mine, cur.answer);
  if (q.lastCorrect) q.score += 1;
  else {
    q.wrong.push({ prompt: cur.prompt, answer: cur.answer, mine });
    // 틀린 문제는 세션 맨 뒤에 재출제 (재도전 문제 자체는 다시 넣지 않음)
    if (!cur.retry) q.questions.push({ ...cur, retry: true });
    const it = state.reviewItems.find((i) => i.id === cur.itemId);
    if (it) { it.mistakes += 1; save(); }
  }
  q.phase = 'feedback';
  render();
  if (cur.exampleEn) speak(cur.exampleEn);
}

function bindQuiz() {
  const q = ui.quiz;
  document.getElementById('quiz-exit')?.addEventListener('click', () => { ui.quiz = null; render(); });
  document.getElementById('quiz-again')?.addEventListener('click', () => startQuiz(q.mode));
  if (q.finished) return;
  $app.querySelectorAll('[data-choice]').forEach((el) =>
    el.addEventListener('click', () => answerQuiz(el.dataset.choice)));
  document.getElementById('quiz-hint')?.addEventListener('click', () => { q.hint = true; render(); });
  const submit = () => answerQuiz(document.getElementById('quiz-input')?.value ?? '');
  document.getElementById('quiz-submit')?.addEventListener('click', submit);
  document.getElementById('quiz-input')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  document.getElementById('quiz-mic')?.addEventListener('click', async () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('이 브라우저는 음성 인식을 지원하지 않아요.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch { alert('마이크 권한이 필요해요. 브라우저 설정에서 허용해 주세요.'); return; }
    const rec = new SR();
    rec.lang = 'en-US';
    rec.onresult = (e) => {
      const input = document.getElementById('quiz-input');
      if (input) input.value = e.results[0][0].transcript.trim();
    };
    rec.start();
  });
  document.getElementById('flashcard')?.addEventListener('click', () => { q.flipped = true; render(); });
  document.getElementById('flash-known')?.addEventListener('click', () => answerQuiz(q.questions[q.idx].answer));
  document.getElementById('flash-unknown')?.addEventListener('click', () => answerQuiz(''));
  $app.querySelectorAll('[data-speak]').forEach((el) =>
    el.addEventListener('click', () => speak(el.dataset.speak)));
  document.getElementById('quiz-next')?.addEventListener('click', () => {
    if (q.idx + 1 >= q.questions.length) {
      q.finished = true;
      state.quizSessions.unshift({
        id: uid(), date: todayKey(), mode: q.mode,
        total: q.questions.length, correct: q.score, wrong: q.wrong,
      });
      save();
    } else {
      q.idx += 1;
      q.phase = 'answer'; q.picked = null; q.hint = false; q.flipped = false;
    }
    render();
  });
}

// ---------- 캘린더 ----------
function calendarView() {
  const cursor = ui.calCursor;
  const year = cursor.getFullYear(); const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // 월요일 시작
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const talkDates = new Set(state.conversations.map((c) => c.date));
  const quizDates = new Set(state.quizSessions.map((q) => q.date));
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthDays = new Set(activeDates().filter((d) => d.startsWith(monthPrefix))).size;
  const totalMinutes = state.conversations.reduce((a, c) => a + (c.minutes || 0), 0);
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push('<div class="cal-day empty"></div>');
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${monthPrefix}-${String(d).padStart(2, '0')}`;
    cells.push(`
      <button class="cal-day ${key === ui.calSelected ? 'selected' : ''} ${key === todayKey() ? 'today' : ''}" data-cal-day="${key}">
        <span>${d}</span>
        <span class="dots">
          ${talkDates.has(key) ? '<span class="dot dot-talk"></span>' : ''}
          ${quizDates.has(key) ? '<span class="dot dot-quiz"></span>' : ''}
        </span>
      </button>`);
  }
  const selConvs = state.conversations.filter((c) => c.date === ui.calSelected);
  const selQuizzes = state.quizSessions.filter((q) => q.date === ui.calSelected);
  return `
    <header><h1 style="font-size:30px">캘린더</h1>
    <p class="muted" style="margin-top:6px">학습 기록을 날짜별로 확인해요.</p></header>
    <div class="summary-grid" style="margin-top:20px">
      <div class="card"><div class="num">🔥 ${streak()}일</div><p class="muted small">연속 학습일</p></div>
      <div class="card"><div class="num">${monthDays}일</div><p class="muted small">이번 달 학습일</p></div>
      <div class="card"><div class="num">${totalMinutes}분</div><p class="muted small">누적 대화 시간</p></div>
      <div class="card"><div class="num">${state.quizSessions.length}세트</div><p class="muted small">완료한 퀴즈</p></div>
    </div>
    <div class="cal-layout">
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <button class="btn btn-sm" id="cal-prev">← 이전 달</button>
          <h2>${year}년 ${month + 1}월</h2>
          <button class="btn btn-sm" id="cal-next">다음 달 →</button>
        </div>
        <div class="cal-grid">
          ${'월화수목금토일'.split('').map((d) => `<div class="cal-dow">${d}</div>`).join('')}
          ${cells.join('')}
        </div>
        <p class="muted small" style="margin-top:12px">
          <span class="dot dot-talk" style="display:inline-block"></span> 프리토킹 ·
          <span class="dot dot-quiz" style="display:inline-block"></span> 복습 퀴즈
        </p>
      </section>
      <aside class="card">
        <h2>${ui.calSelected} 기록</h2>
        ${selConvs.length || selQuizzes.length ? `
          ${selConvs.map((c) => `
            <div style="margin-top:16px">
              <p><strong>${esc(c.topicKo ?? c.topic)}</strong> <span class="muted small">· ${c.minutes}분 · ${c.turns}번 발화</span></p>
              <p class="muted" style="margin-top:6px">${esc(c.summary)}</p>
              ${c.savedItemTitles?.length ? `<p class="small" style="margin-top:8px">저장된 항목: ${esc(c.savedItemTitles.join(', '))}</p>` : ''}
              <details style="margin-top:10px">
                <summary style="cursor:pointer;font-weight:700">전체 대화 다시보기</summary>
                <div style="display:grid;gap:8px;margin-top:10px">
                  ${c.messages.map((m) => `<p class="small"><strong>${m.role === 'ai' ? 'AI' : '나'}:</strong> <span class="en">${esc(m.text)}</span></p>`).join('')}
                </div>
              </details>
              <button class="btn btn-sm btn-ghost" data-cal-report="${c.id}" style="margin-top:10px">리포트 보기</button>
            </div>`).join('')}
          ${selQuizzes.map((q) => `
            <div style="margin-top:16px">
              <p><strong>${q.mode === 'word' ? '단어 빈칸 퀴즈' : '혼합 복습 퀴즈'}</strong>
              <span class="muted small">· ${q.correct} / ${q.total} 정답</span></p>
              ${q.wrong?.length ? `<div style="display:grid;gap:8px;margin-top:8px">
                ${q.wrong.map((w) => `<p class="small">오답: ${esc(w.prompt)}<br />내 답 <span class="word-bad">${esc(w.mine || '(빈칸)')}</span> · 정답 <span class="word-ok en">${esc(w.answer)}</span></p>`).join('')}
              </div>` : '<p class="muted small" style="margin-top:6px">오답 없음</p>'}
            </div>`).join('')}`
        : '<p class="muted" style="margin-top:12px">이 날은 학습 기록이 없어요.</p>'}
      </aside>
    </div>`;
}
function bindCalendar() {
  document.getElementById('cal-prev')?.addEventListener('click', () => {
    ui.calCursor = new Date(ui.calCursor.getFullYear(), ui.calCursor.getMonth() - 1, 1); render();
  });
  document.getElementById('cal-next')?.addEventListener('click', () => {
    ui.calCursor = new Date(ui.calCursor.getFullYear(), ui.calCursor.getMonth() + 1, 1); render();
  });
  $app.querySelectorAll('[data-cal-day]').forEach((el) =>
    el.addEventListener('click', () => { ui.calSelected = el.dataset.calDay; render(); }));
  $app.querySelectorAll('[data-cal-report]').forEach((el) =>
    el.addEventListener('click', () => {
      ui.report = state.conversations.find((c) => c.id === el.dataset.calReport); render();
    }));
}

// ---------- 마이페이지 ----------
function myView() {
  ui.myDraft ??= { interests: [...state.interests], level: state.level };
  const s = state.settings;
  return `
    <header><h1 style="font-size:30px">마이페이지</h1>
    <p class="muted" style="margin-top:6px">${esc(state.user.name)}님 · ${esc(state.user.provider)} 로그인</p></header>
    <section class="card" style="margin-top:20px">
      <h2>관심사와 난이도</h2>
      ${interestPicker(ui.myDraft)}
      <button class="btn btn-primary" id="my-save">저장하기</button>
      <span class="muted small" id="my-saved" style="margin-left:10px"></span>
    </section>
    <section class="card" style="margin-top:18px">
      <h2>AI 튜터 설정 (선택)</h2>
      <p class="muted" style="margin-top:8px">
        기본값은 API 키 없이 동작하는 데모 튜터예요. OpenAI 호환 채팅 엔드포인트와
        본인 API 키를 넣으면 실제 LLM으로 대화할 수 있어요. 키는 이 브라우저에만 저장되고
        코드나 서버로 전송되지 않아요(호출 시 해당 엔드포인트로만 전송).
      </p>
      <div style="display:grid;gap:10px;margin-top:16px">
        <input class="input" id="api-endpoint" placeholder="엔드포인트 (예: https://api.openai.com/v1/chat/completions)" value="${esc(s.apiEndpoint)}" />
        <input class="input" id="api-model" placeholder="모델 (예: gpt-4o-mini)" value="${esc(s.apiModel)}" />
        <input class="input" id="api-key" type="password" placeholder="API 키" value="${esc(s.apiKey)}" autocomplete="off" />
        <div><button class="btn" id="api-save">AI 설정 저장</button>
        <span class="muted small" id="api-saved" style="margin-left:10px"></span></div>
      </div>
    </section>
    <section class="card" style="margin-top:18px">
      <h2>계정</h2>
      <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
        <button class="btn" id="logout">로그아웃</button>
        <button class="btn btn-accent" id="reset-data">학습 데이터 초기화</button>
      </div>
    </section>`;
}
function bindMy() {
  bindInterestPicker(ui.myDraft, render);
  document.getElementById('my-save')?.addEventListener('click', () => {
    state.interests = ui.myDraft.interests;
    state.level = ui.myDraft.level;
    ui.homeTopics = null; ui.freeTopics = null;
    save();
    document.getElementById('my-saved').textContent = '저장됐어요 ✓';
  });
  document.getElementById('api-save')?.addEventListener('click', () => {
    state.settings = {
      apiEndpoint: document.getElementById('api-endpoint').value.trim(),
      apiModel: document.getElementById('api-model').value.trim(),
      apiKey: document.getElementById('api-key').value.trim(),
    };
    save();
    document.getElementById('api-saved').textContent = '저장됐어요 ✓';
  });
  document.getElementById('logout')?.addEventListener('click', () => {
    state.user = null; ui.myDraft = null; ui.chat = null; ui.view = 'home';
    save(); render();
  });
  document.getElementById('reset-data')?.addEventListener('click', () => {
    if (!confirm('학습 기록과 복습 항목을 모두 지울까요?')) return;
    const user = state.user;
    state = defaultState();
    state.user = user;
    ui.myDraft = null; ui.homeTopics = null; ui.freeTopics = null;
    save(); render();
  });
}

// ---------- 리포트 모달 ----------
function reportModal() {
  const r = ui.report;
  return `
  <div class="modal-back" data-close-modal>
    <div class="modal" onclick="event.stopPropagation()">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:start">
        <div>
          <h2 style="font-size:26px">학습 리포트</h2>
          <p class="muted small" style="margin-top:6px">${esc(r.topicKo ?? r.topic)} · ${r.date} · ${r.minutes}분 · ${r.turns}번 발화</p>
        </div>
        <button class="btn btn-sm" data-close-modal>닫기</button>
      </div>
      <h3 style="margin-top:20px">오늘 대화 요약</h3>
      <p style="margin-top:8px">${esc(r.summary)}</p>
      <h3 style="margin-top:20px">주요 유용 표현 3개</h3>
      <div class="useful-list"><ul>
        ${r.useful.map((u) => `<li class="en">${esc(u)}</li>`).join('')}
      </ul></div>
      <h3 style="margin-top:20px">강점과 보완점</h3>
      <p style="margin-top:8px">💪 ${esc(r.strengths)}</p>
      <p style="margin-top:6px">🎯 ${esc(r.improvements)}</p>
      <h3 style="margin-top:20px">교정받은 표현·단어 (${r.corrections.length}건)</h3>
      ${r.corrections.length ? `<div style="display:grid;gap:12px;margin-top:10px">
        ${r.corrections.map((c) => `
          <div class="correction" style="margin:0">
            <p class="small" style="color:var(--red);text-decoration:line-through">${esc(c.original)}</p>
            <p class="en" style="font-weight:800">${esc(c.corrected)}</p>
            <p class="small" style="margin-top:4px">${esc(c.explanation)}</p>
          </div>`).join('')}
      </div>` : '<p class="muted" style="margin-top:8px">교정 항목이 없어요. 훌륭해요!</p>'}
      <p class="banner banner-info" style="margin-top:20px">교정 항목과 유용 표현은 복습 탭에, 오늘 기록은 캘린더와 홈 목표에 자동 반영됐어요.</p>
    </div>
  </div>`;
}

render();
