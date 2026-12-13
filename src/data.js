// 프리토킹 메이트 — 정적 데이터 (관심사, 주제, 샘플 복습 항목, 데모 기록)

export const INTERESTS = [
  'IT/테크', '여행', '영화/드라마', '비즈니스', '음식/요리',
  '운동/건강', 'K-컬처', '금융/재테크', '일상 수다', '음악', '게임', '독서',
];

export const LEVELS = [
  { id: 'beginner', label: '초급' },
  { id: 'intermediate', label: '중급' },
  { id: 'advanced', label: '고급' },
];

export const levelLabel = (id) => LEVELS.find((l) => l.id === id)?.label ?? '중급';

// 관심사별 대화 주제 풀. tags가 사용자 관심사와 겹치면 우선 추천된다.
export const TOPICS = [
  { id: 't1', title: 'A Small Win This Week', titleKo: '이번 주의 작은 성취', tags: ['일상 수다'], prompt: 'What small thing went well for you this week?', promptKo: '이번 주에 잘 풀린 작은 일이 뭐였나요?' },
  { id: 't2', title: 'Your Dream Trip', titleKo: '꿈꾸는 여행', tags: ['여행'], prompt: 'If you could travel anywhere next month, where would you go and why?', promptKo: '다음 달에 어디든 갈 수 있다면 어디로, 왜 가고 싶나요?' },
  { id: 't3', title: 'A Trip That Went Wrong', titleKo: '꼬였던 여행 이야기', tags: ['여행', '일상 수다'], prompt: 'Tell me about a trip that did not go as planned. What happened?', promptKo: '계획대로 안 됐던 여행 이야기를 해주세요. 무슨 일이 있었나요?' },
  { id: 't4', title: 'The Last Drama You Watched', titleKo: '최근에 본 드라마', tags: ['영화/드라마', 'K-컬처'], prompt: 'What was the last drama or movie you watched? Would you recommend it?', promptKo: '최근에 본 드라마나 영화는 뭐였나요? 추천하시겠어요?' },
  { id: 't5', title: 'A Character You Relate To', titleKo: '공감 가는 캐릭터', tags: ['영화/드라마'], prompt: 'Is there a movie character you really relate to? What makes them similar to you?', promptKo: '정말 공감 가는 영화 캐릭터가 있나요? 어떤 점이 닮았나요?' },
  { id: 't6', title: 'AI in Your Daily Life', titleKo: '일상 속 AI', tags: ['IT/테크'], prompt: 'How do you use AI tools in your daily life or work these days?', promptKo: '요즘 일상이나 업무에서 AI 도구를 어떻게 쓰시나요?' },
  { id: 't7', title: 'Your Favorite App', titleKo: '가장 좋아하는 앱', tags: ['IT/테크'], prompt: 'What is one app you cannot live without, and what makes it so useful?', promptKo: '없으면 안 되는 앱 하나와, 그게 왜 그렇게 유용한지 말해주세요.' },
  { id: 't8', title: 'A Meeting That Could Have Been an Email', titleKo: '이메일로 충분했던 회의', tags: ['비즈니스', '일상 수다'], prompt: 'Have you ever sat through a meeting that could have been an email? Tell me about it.', promptKo: '이메일 한 통이면 됐을 회의를 겪어본 적 있나요?' },
  { id: 't9', title: 'Pitch Your Idea in One Minute', titleKo: '1분 아이디어 피칭', tags: ['비즈니스'], prompt: 'Imagine you have one minute to pitch a business idea. What would you pitch?', promptKo: '사업 아이디어를 1분 동안 피칭한다면 무엇을 제안하시겠어요?' },
  { id: 't10', title: 'Comfort Food', titleKo: '소울 푸드', tags: ['음식/요리'], prompt: 'What food do you crave when you are stressed, and who makes it best?', promptKo: '스트레스받을 때 생각나는 음식과, 누가 제일 잘 만드는지 말해주세요.' },
  { id: 't11', title: 'Cooking at Home vs Eating Out', titleKo: '집밥 vs 외식', tags: ['음식/요리', '금융/재테크'], prompt: 'Do you prefer cooking at home or eating out? How does cost factor in?', promptKo: '집밥과 외식 중 뭘 선호하나요? 비용은 어떻게 고려하나요?' },
  { id: 't12', title: 'Your Workout Routine', titleKo: '운동 루틴', tags: ['운동/건강'], prompt: 'What does your weekly workout routine look like these days?', promptKo: '요즘 주간 운동 루틴은 어떻게 되나요?' },
  { id: 't13', title: 'Sleep and Energy', titleKo: '수면과 컨디션', tags: ['운동/건강', '일상 수다'], prompt: 'How is your sleep these days? What helps you recharge?', promptKo: '요즘 잠은 잘 자나요? 재충전에 도움이 되는 건 뭔가요?' },
  { id: 't14', title: 'K-Culture Around the World', titleKo: '세계 속 K-컬처', tags: ['K-컬처'], prompt: 'Why do you think K-pop and K-dramas became so popular worldwide?', promptKo: 'K팝과 K드라마가 전 세계적으로 인기 있는 이유는 뭐라고 생각하나요?' },
  { id: 't15', title: 'Saving and Investing', titleKo: '저축과 투자', tags: ['금융/재테크'], prompt: 'How do you usually save or invest your money? Any lessons learned?', promptKo: '평소 돈을 어떻게 모으거나 투자하나요? 배운 점이 있나요?' },
  { id: 't16', title: 'A Song on Repeat', titleKo: '반복 재생 중인 노래', tags: ['음악'], prompt: 'What song have you had on repeat lately, and why does it stick with you?', promptKo: '요즘 반복해서 듣는 노래와 그 이유를 말해주세요.' },
  { id: 't17', title: 'Games You Grew Up With', titleKo: '어릴 때 하던 게임', tags: ['게임'], prompt: 'What games did you grow up playing? Do you still play them?', promptKo: '어릴 때 어떤 게임을 했나요? 지금도 하나요?' },
  { id: 't18', title: 'A Book That Changed You', titleKo: '인생을 바꾼 책', tags: ['독서'], prompt: 'Is there a book that changed how you think? What did it teach you?', promptKo: '생각을 바꾼 책이 있나요? 무엇을 배웠나요?' },
  { id: 't19', title: 'Weekend Plans', titleKo: '주말 계획', tags: ['일상 수다'], prompt: 'What are you planning to do this weekend?', promptKo: '이번 주말에는 무엇을 할 계획인가요?' },
  { id: 't20', title: 'Learning English', titleKo: '영어 공부 이야기', tags: ['일상 수다'], prompt: 'What is the hardest part of learning English for you, and what has helped most?', promptKo: '영어 공부에서 가장 어려운 점과 가장 도움이 된 방법은 뭔가요?' },
];

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

let seq = 0;
const item = (category, title, meaning, level, synonyms, mistakes, addedDaysAgo, principle, examples, nuance) => ({
  id: `seed-${category}-${++seq}`,
  category, title, meaning, level, synonyms, mistakes,
  addedAt: daysAgo(addedDaysAgo),
  principle, examples, nuance: nuance ?? null,
  source: 'sample',
});

// 문법/단어/표현 각 5개 샘플. 단어 항목의 첫 예문은 퀴즈 빈칸 문장으로 쓰인다.
export function sampleReviewItems() {
  seq = 0;
  return [
    item('grammar', 'have been + -ing (현재완료 진행)', '과거부터 지금까지 계속 ~해 오고 있다', 2,
      ['have been doing', 'has been working'], 4, 4,
      'have/has been + 동사-ing는 과거에 시작된 일이 지금도 이어지고 있음을 강조합니다. 단순 현재완료(have done)가 "결과"에 초점을 둔다면, 진행형은 "과정과 지속"에 초점을 둡니다. 기간을 나타내는 for/since와 자주 함께 씁니다.',
      [
        { en: 'I have been learning English for two years.', ko: '2년째 영어를 배우고 있어요.' },
        { en: 'She has been working from home since March.', ko: '그녀는 3월부터 재택근무를 하고 있어요.' },
      ]),
    item('grammar', 'used to + 동사원형', '예전에는 ~하곤 했다 (지금은 아님)', 1,
      ['would often', 'in the past'], 2, 3,
      'used to는 과거의 습관이나 상태가 지금은 더 이상 그렇지 않음을 나타냅니다. be used to -ing(~에 익숙하다)와 혼동하기 쉬우니 주의하세요. 부정형은 did not use to입니다.',
      [
        { en: 'I used to play soccer every weekend.', ko: '예전에는 주말마다 축구를 하곤 했어요.' },
        { en: 'There used to be a bakery on this street.', ko: '이 거리에 예전에는 빵집이 있었어요.' },
      ]),
    item('grammar', 'depend on', '~에 달려 있다, ~에 의존하다', 1,
      ['rely on', 'be up to'], 5, 4,
      'depend 뒤에는 전치사 on이 옵니다. depend of나 depend to는 틀린 표현입니다. "상황에 따라 다르다"는 It depends. 한마디로 자주 씁니다.',
      [
        { en: 'It depends on the weather.', ko: '날씨에 달려 있어요.' },
        { en: 'You can depend on me.', ko: '저를 믿으셔도 돼요.' },
      ]),
    item('grammar', 'discuss (목적어 바로 연결)', '~에 대해 논의하다 (discuss about ✗)', 2,
      ['talk about', 'go over'], 3, 2,
      'discuss는 타동사라서 뒤에 about 없이 목적어가 바로 옵니다. discuss about the plan은 틀리고 discuss the plan이 맞습니다. talk about과는 구조가 다르니 구분하세요.',
      [
        { en: "Let's discuss the budget first.", ko: '예산부터 논의합시다.' },
        { en: 'We discussed the issue for an hour.', ko: '우리는 그 문제를 한 시간 동안 논의했어요.' },
      ]),
    item('grammar', '비교급 강조: much / even + 비교급', '훨씬 더 ~한', 2,
      ['far better', 'a lot more'], 1, 1,
      '비교급을 강조할 때는 much, even, far, a lot을 씁니다. very는 비교급을 강조할 수 없어 very better는 틀리고 much better가 맞습니다. more better처럼 비교급을 이중으로 쓰지 않는 것도 중요합니다.',
      [
        { en: 'This route is much faster than the other one.', ko: '이 길이 다른 길보다 훨씬 빨라요.' },
        { en: 'Today is even colder than yesterday.', ko: '오늘은 어제보다 더 춥네요.' },
      ]),

    item('word', 'reluctant', '꺼리는, 마지못해 하는', 2,
      ['hesitant', 'unwilling'], 3, 4,
      'reluctant는 하기 싫지만 어쩔 수 없이 하는 뉘앙스입니다. be reluctant to + 동사원형으로 쓰며, 회의·업무 상황에서 정중하게 거절 의사를 비칠 때 유용합니다.',
      [
        { en: 'She was reluctant to share her opinion in the meeting.', ko: '그녀는 회의에서 의견을 말하기를 꺼렸어요.' },
        { en: 'He gave a reluctant nod.', ko: '그는 마지못해 고개를 끄덕였어요.' },
      ]),
    item('word', 'eventually', '결국, 마침내', 1,
      ['finally', 'in the end'], 2, 3,
      'eventually는 시간이 걸렸지만 결국 그렇게 됐다는 뉘앙스입니다. 한국인이 자주 틀리는 eventually와 finally의 차이: finally는 순서의 마지막, eventually는 긴 과정 끝의 결과를 강조합니다.',
      [
        { en: 'After months of practice, she eventually passed the exam.', ko: '몇 달의 연습 끝에 그녀는 결국 시험에 합격했어요.' },
        { en: 'The bus eventually arrived an hour late.', ko: '버스는 결국 한 시간 늦게 도착했어요.' },
      ]),
    item('word', 'convenient', '편리한, 편리하게 이용 가능한', 1,
      ['handy', 'accessible'], 1, 2,
      'convenient는 시간·장소가 이용하기 편하다는 뜻입니다. 사람이 주어가 될 수 없어 "I am convenient"는 틀립니다. "저는 괜찮아요"는 I am available이나 That works for me라고 하세요.',
      [
        { en: 'The station is convenient for commuters.', ko: '그 역은 통근자들에게 편리해요.' },
        { en: 'Is 3 p.m. convenient for you?', ko: '오후 3시 괜찮으세요?' },
      ]),
    item('word', 'postpone', '연기하다, 미루다', 2,
      ['delay', 'put off'], 4, 4,
      'postpone은 공식적인 일정 연기, put off는 일상적인 미루기에 가깝습니다. postpone 뒤에는 명사나 동명사(-ing)가 오고, to부정사는 오지 않습니다.',
      [
        { en: 'We had to postpone the meeting until Friday.', ko: '회의를 금요일까지 연기해야 했어요.' },
        { en: 'They postponed launching the product.', ko: '그들은 제품 출시를 미뤘어요.' },
      ]),
    item('word', 'overwhelmed', '압도된, 벅찬', 3,
      ['swamped', 'overloaded'], 2, 1,
      'overwhelmed는 일이나 감정이 감당하기 어려울 만큼 많을 때 씁니다. 부정적인 맥락뿐 아니라 감동으로 벅찰 때도 쓰입니다. 일상 회화에서는 swamped(일에 파묻힌)도 자주 씁니다.',
      [
        { en: 'I felt overwhelmed by the amount of work.', ko: '업무량에 압도되는 기분이었어요.' },
        { en: 'She was overwhelmed with gratitude.', ko: '그녀는 감사함으로 벅찼어요.' },
      ]),

    item('expression', 'That works for me.', '저는 그거 괜찮아요. (일정·제안 수락)', 1,
      ['Sounds good.', 'That suits me.'], 2, 3,
      '상대 제안이나 일정이 나에게 맞을 때 쓰는 자연스러운 수락 표현입니다. "I am okay"보다 구체적으로 일정 조율 상황에서 훨씬 자연스럽습니다.',
      [
        { en: '— How about meeting at 2? — That works for me.', ko: '— 2시에 만날까요? — 저는 괜찮아요.' },
        { en: 'Friday morning works for me.', ko: '금요일 오전이면 저는 돼요.' },
      ],
      {
        formal: 'That time is acceptable for me. / I am available at that time.',
        casual: 'Works for me! / Sounds good!',
        caution: '상사가 정한 일정에 "Whatever works for you"라고 하면 무성의하게 들릴 수 있어요. 내 가능 여부를 분명히 말하는 편이 좋습니다.',
        ambiguity: null,
      }),
    item('expression', 'I was wondering if…', '혹시 ~해 주실 수 있을까요? (공손한 요청)', 2,
      ['Could you possibly…?', 'Would you mind…?'], 4, 4,
      '과거형 was wondering은 현재 요청을 한 발 물러나 표현해 훨씬 공손하게 만듭니다. 직장 이메일과 정중한 부탁의 핵심 패턴입니다.',
      [
        { en: 'I was wondering if you could review this document.', ko: '혹시 이 문서를 검토해 주실 수 있을까요?' },
        { en: 'I was wondering if we could move the meeting.', ko: '회의를 옮길 수 있을지 여쭤봐도 될까요?' },
      ],
      {
        formal: 'I was wondering if you might be able to…',
        casual: 'Can you…? / Hey, could you…?',
        caution: '친한 친구에게 매번 쓰면 거리감이 느껴질 수 있어요. 격식이 필요한 상대에게 쓰는 표현입니다.',
        ambiguity: null,
      }),
    item('expression', 'It slipped my mind.', '깜빡했어요.', 2,
      ['I forgot.', 'It escaped me.'], 1, 2,
      '잊어버린 책임을 부드럽게 인정하는 표현입니다. 단순 I forgot보다 덜 직설적이고, 사과와 함께 쓰면 자연스럽습니다.',
      [
        { en: 'Sorry, it completely slipped my mind.', ko: '죄송해요, 완전히 깜빡했어요.' },
        { en: 'Your email slipped my mind yesterday.', ko: '어제 메일을 깜빡했어요.' },
      ],
      {
        formal: 'I apologize — it escaped my attention.',
        casual: 'Oops, totally forgot!',
        caution: '중요한 업무 실수에 가볍게 쓰면 책임 회피로 들릴 수 있어요. 사과와 후속 조치를 함께 말하세요.',
        ambiguity: null,
      }),
    item('expression', 'cheap vs inexpensive', '싼 vs 저렴한 (뉘앙스 차이)', 2,
      ['affordable', 'budget-friendly'], 3, 3,
      'cheap은 "싸구려"라는 부정적 뉘앙스가 있어 품질이 낮다는 인상을 줍니다. 긍정적으로 저렴함을 말할 때는 inexpensive, affordable, reasonably priced가 안전합니다.',
      [
        { en: 'This jacket looks cheap, but it was actually expensive.', ko: '이 재킷은 싸 보여도 실제로는 비쌌어요.' },
        { en: 'It is an inexpensive but well-made bag.', ko: '저렴하지만 잘 만든 가방이에요.' },
      ],
      {
        formal: 'reasonably priced / cost-effective',
        casual: 'cheap / a steal (훔친 듯 싸다)',
        caution: '상대 물건을 cheap이라고 하면 모욕으로 들릴 수 있어요. 사람에게 cheap을 쓰면 "인색한"이라는 뜻이 됩니다.',
        ambiguity: 'cheap: ① 가격이 싼 ② 품질이 낮은 ③ (사람이) 인색한',
      }),
    item('expression', 'You should… vs You might want to…', '조언의 강도 차이', 3,
      ['I recommend…', 'Have you considered…?'], 2, 1,
      'You should는 직접적인 지시처럼 들릴 수 있어, 직장이나 어른에게는 You might want to…나 Have you considered…?처럼 선택권을 주는 표현이 부드럽습니다.',
      [
        { en: 'You might want to double-check the figures.', ko: '수치를 한 번 더 확인하시는 게 좋을 것 같아요.' },
        { en: 'Have you considered taking a break?', ko: '잠시 쉬는 건 어떠세요?' },
      ],
      {
        formal: 'It may be advisable to… / I would recommend…',
        casual: 'You should totally…! (친구 사이에서는 응원 뉘앙스)',
        caution: '상사나 고객에게 You should로 시작하면 명령조로 들릴 수 있어요. TPO에 따라 강도를 조절하세요.',
        ambiguity: null,
      }),
  ];
}

// 데모 계정용 과거 4일 기록 (스트릭 4일, 최근 리포트 포함)
export function sampleHistory() {
  const conversations = [
    {
      id: 'seed-conv-1', date: daysAgo(1), topic: 'The Last Drama You Watched', topicKo: '최근에 본 드라마',
      minutes: 12, turns: 8,
      summary: '최근에 본 드라마의 줄거리와 인상 깊었던 장면을 이야기했어요. 추천 이유를 말할 때 because 절을 자연스럽게 이어 붙였고, 과거형 사용이 안정적이었어요.',
      useful: ['I was hooked from the first episode.', 'The plot twist caught me off guard.', 'It is worth watching.'],
      strengths: '줄거리를 시간 순서대로 또렷하게 설명했어요.',
      improvements: '감상을 말할 때 형용사를 더 다양하게 써보면 좋아요.',
      corrections: [
        { original: 'I very like the main character.', corrected: 'I really like the main character.', explanation: 'very는 동사를 직접 수식할 수 없어요. really나 very much를 쓰세요.' },
      ],
      messages: [
        { role: 'ai', text: 'What was the last drama or movie you watched? Would you recommend it?' },
        { role: 'user', text: 'I watched a Korean drama last weekend. I very like the main character.' },
        { role: 'ai', text: 'Sounds fun! What made the main character so likable?' },
        { role: 'user', text: 'She never gives up, even when things get really hard.' },
      ],
      savedItemTitles: ['reluctant', 'That works for me.'],
    },
    {
      id: 'seed-conv-2', date: daysAgo(2), topic: 'AI in Your Daily Life', topicKo: '일상 속 AI',
      minutes: 10, turns: 7,
      summary: '업무에서 AI 도구를 쓰는 방식과 번역·요약 활용법을 이야기했어요. 기술 용어를 영어로 설명하는 연습이 됐어요.',
      useful: ['It saves me a lot of time.', 'I use it to draft emails.', 'It depends on the task.'],
      strengths: '구체적인 사용 예를 들어 설명했어요.',
      improvements: 'depend on 같은 전치사 결합을 반복 연습해 보세요.',
      corrections: [
        { original: 'It depends of the situation.', corrected: 'It depends on the situation.', explanation: 'depend 뒤에는 on이 옵니다.' },
      ],
      messages: [
        { role: 'ai', text: 'How do you use AI tools in your daily life or work these days?' },
        { role: 'user', text: 'I use AI to write emails. It depends of the situation.' },
        { role: 'ai', text: 'That makes sense. Which tasks do you still prefer to do yourself?' },
        { role: 'user', text: 'I prefer to write important messages myself.' },
      ],
      savedItemTitles: ['depend on', 'overwhelmed'],
    },
    {
      id: 'seed-conv-3', date: daysAgo(3), topic: 'Your Dream Trip', topicKo: '꿈꾸는 여행',
      minutes: 9, turns: 6,
      summary: '가고 싶은 여행지와 이유, 현지에서 해보고 싶은 일을 이야기했어요. 가정법 표현을 시도한 점이 좋았어요.',
      useful: ['If I had more time, I would stay longer.', 'It has always been on my bucket list.', 'I would love to try the local food.'],
      strengths: '이유를 덧붙여 문장을 길게 이어갔어요.',
      improvements: '가정법 과거(would + 동사원형) 형태를 다듬어 보세요.',
      corrections: [
        { original: 'If I will have time, I go to Kyoto.', corrected: 'If I have time, I will go to Kyoto.', explanation: '조건절(if) 안에서는 미래라도 현재형을 씁니다.' },
      ],
      messages: [
        { role: 'ai', text: 'If you could travel anywhere next month, where would you go and why?' },
        { role: 'user', text: 'I want to go to Kyoto. If I will have time, I go there in autumn.' },
        { role: 'ai', text: 'Kyoto in autumn sounds beautiful. What would you do first?' },
        { role: 'user', text: 'I would visit old temples and try matcha desserts.' },
      ],
      savedItemTitles: ['eventually', 'cheap vs inexpensive'],
    },
    {
      id: 'seed-conv-4', date: daysAgo(4), topic: 'A Small Win This Week', topicKo: '이번 주의 작은 성취',
      minutes: 8, turns: 6,
      summary: '이번 주에 해낸 작은 일과 기분을 이야기했어요. 짧은 문장으로 또렷하게 말하는 연습이 됐어요.',
      useful: ['I finally finished it.', 'It felt really rewarding.', 'Little by little, it is getting easier.'],
      strengths: '감정을 솔직하게 표현했어요.',
      improvements: '과거 시제 동사 형태를 한 번 더 확인해 보세요.',
      corrections: [
        { original: 'Yesterday I finish my report.', corrected: 'Yesterday I finished my report.', explanation: 'yesterday가 있으면 동사는 과거형으로 바꿔야 해요.' },
      ],
      messages: [
        { role: 'ai', text: 'What small thing went well for you this week?' },
        { role: 'user', text: 'Yesterday I finish my report early.' },
        { role: 'ai', text: 'Nice! How did that feel?' },
        { role: 'user', text: 'It felt great. I could relax in the evening.' },
      ],
      savedItemTitles: ['postpone', 'It slipped my mind.'],
    },
  ];
  const quizSessions = [
    {
      id: 'seed-quiz-1', date: daysAgo(1), mode: 'mixed', total: 8, correct: 6,
      wrong: [{ prompt: 'She was ____ to share her opinion.', answer: 'reluctant', mine: 'hesitate' }],
    },
    {
      id: 'seed-quiz-2', date: daysAgo(3), mode: 'word', total: 5, correct: 4,
      wrong: [{ prompt: 'We had to ____ the meeting until Friday.', answer: 'postpone', mine: 'delay' }],
    },
    {
      id: 'seed-quiz-3', date: daysAgo(4), mode: 'mixed', total: 8, correct: 5,
      wrong: [{ prompt: 'It depends ____ the weather.', answer: 'on', mine: 'of' }],
    },
  ];
  return { conversations, quizSessions };
}
