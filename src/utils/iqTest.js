export const IQ_ANSWER_LETTERS = ['A', 'B', 'C', 'D'];

const DEMO_IQ_QUESTIONS = [
  {
    id: 'demo-iq-1',
    text: 'Which option best completes the sequence: 2, 4, 8, 16, ?',
    difficulty: 'Easy',
    options: [
      { letter: 'A', label: '18' },
      { letter: 'B', label: '24' },
      { letter: 'C', label: '32' },
      { letter: 'D', label: '64' },
    ],
    correctAnswer: 'C',
  },
  {
    id: 'demo-iq-2',
    text: 'If all Bloops are Razzies and all Razzies are Lazzies, which statement must be true?',
    difficulty: 'Medium',
    options: [
      { letter: 'A', label: 'All Bloops are Lazzies' },
      { letter: 'B', label: 'All Lazzies are Bloops' },
      { letter: 'C', label: 'No Bloops are Razzies' },
      { letter: 'D', label: 'Some Razzies are not Lazzies' },
    ],
    correctAnswer: 'A',
  },
  {
    id: 'demo-iq-3',
    text: 'A designer reviews 5 screens in 20 minutes. At the same pace, how many screens can they review in 1 hour?',
    difficulty: 'Medium',
    options: [
      { letter: 'A', label: '10' },
      { letter: 'B', label: '12' },
      { letter: 'C', label: '15' },
      { letter: 'D', label: '20' },
    ],
    correctAnswer: 'C',
  },
];

export const clampIQScore = (value) => {
  const score = Number(value);
  if (!Number.isFinite(score)) return null;
  const normalized = score > 0 && score <= 1 ? score * 100 : score;
  return Math.max(0, Math.min(100, Math.round(normalized)));
};

const unwrapApiPayload = (value = {}) => {
  if (!value || typeof value !== 'object') return {};

  let source = value;

  for (let index = 0; index < 3; index += 1) {
    const next = source?.data || source?.result || source?.payload;
    if (!next || Array.isArray(next) || typeof next !== 'object' || next === source) break;
    source = next;
  }

  return source && typeof source === 'object' ? source : {};
};

const listFrom = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.results)) return value.results;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.questions)) return value.questions;
  return [];
};

const optionLabel = (option) => {
  if (typeof option === 'string') return option;

  return (
    option?.label ||
    option?.text ||
    option?.answer ||
    option?.option ||
    option?.name ||
    (typeof option?.value === 'string' && option.value.length > 1 ? option.value : '') ||
    ''
  );
};

const optionLetter = (option, index) => {
  const value = typeof option === 'object' && option !== null ? option.value : '';
  const explicit =
    typeof option === 'object' && option !== null
      ? option.letter || option.key || option.code || (String(value).length === 1 ? value : '')
      : '';

  return String(explicit || IQ_ANSWER_LETTERS[index] || index + 1).toUpperCase();
};

const optionFromField = (question, letter) =>
  question[`option_${letter.toLowerCase()}`] ||
  question[`option${letter}`] ||
  question[`option${letter.toLowerCase()}`] ||
  question[letter] ||
  question[letter.toLowerCase()];

export const normalizeIQQuestion = (question = {}) => {
  const rawOptionList = Array.isArray(question.options)
    ? question.options
    : Array.isArray(question.choices)
      ? question.choices
      : Array.isArray(question.answers)
        ? question.answers
        : null;

  const arrayOptions = rawOptionList
    ? rawOptionList
        .map((option, index) => ({
          letter: optionLetter(option, index),
          label: optionLabel(option),
        }))
        .filter((option) => option.letter && option.label)
    : [];

  const objectOptions =
    question.options && typeof question.options === 'object' && !Array.isArray(question.options)
      ? IQ_ANSWER_LETTERS.map((letter) => ({
          letter,
          label: question.options[letter] || question.options[letter.toLowerCase()],
        })).filter((option) => option.label)
      : [];

  const fieldOptions = IQ_ANSWER_LETTERS.map((letter) => ({
    letter,
    label: optionFromField(question, letter),
  })).filter((option) => option.label);

  return {
    id: question.id || question.question_id || question.pk || question.uuid,
    text:
      question.question_text ||
      question.questionText ||
      question.text ||
      question.question ||
      question.prompt ||
      'Question text unavailable.',
    difficulty: question.difficulty || question.level || 'Medium',
    options: arrayOptions.length ? arrayOptions : objectOptions.length ? objectOptions : fieldOptions,
  };
};

export const extractStartedIQTest = (response = {}) => {
  const payload = unwrapApiPayload(response);
  const nested =
    payload.test || payload.iq_test || payload.iqTest || payload.assessment || payload.iq_assessment || {};
  const test = nested && typeof nested === 'object' ? nested : {};
  const questionSource =
    payload.questions ||
    payload.test_questions ||
    payload.items ||
    test.questions ||
    test.test_questions ||
    test.items ||
    response.questions;

  return {
    testId:
      test.id ||
      test.test_id ||
      test.iq_test_id ||
      payload.id ||
      payload.test_id ||
      payload.iq_test_id ||
      payload.assessment_id,
    questions: listFrom(questionSource)
      .map(normalizeIQQuestion)
      .filter((question) => question.id && question.options.length),
  };
};

export const normalizeIQResult = (test = {}, fallback = {}) => {
  const payload = unwrapApiPayload(test);
  const nested =
    payload.test || payload.iq_test || payload.iqTest || payload.assessment || payload.iq_assessment || {};
  const source = {
    ...payload,
    ...(nested && typeof nested === 'object' ? nested : {}),
  };
  const job = typeof source.job === 'object' ? source.job?.id : source.job;
  const score = clampIQScore(
    source.total_score ??
      source.score ??
      source.percentage ??
      source.percent ??
      source.iq_score ??
      source.iqScore ??
      source.final_score,
  );

  return {
    id: source.id || source.test_id || source.iq_test_id || fallback.testId,
    jobId: job || source.job_id || source.jobId || fallback.jobId,
    score,
    status: source.status || (score !== null ? 'completed' : 'started'),
    durationMinutes: source.duration_minutes || source.durationMinutes,
    submittedAt: source.submitted_at || source.completed_at || source.updated_at || source.started_at || '',
    rank: source.rank,
    percentile: source.percentile,
  };
};

export const isCompletedIQ = (test = {}) =>
  test.status === 'completed' ||
  (test.score !== null && test.score !== undefined) ||
  (test.total_score !== null && test.total_score !== undefined);

export const createDemoIQTest = (jobId) => ({
  testId: `demo-iq-${jobId || 'job'}-${Date.now()}`,
  questions: DEMO_IQ_QUESTIONS.map((question) => ({
    id: question.id,
    text: question.text,
    difficulty: question.difficulty,
    options: question.options,
  })),
});

export const createDemoIQResult = ({ answers = {}, jobId, testId } = {}) => {
  const correct = DEMO_IQ_QUESTIONS.filter(
    (question) => answers[question.id] === question.correctAnswer,
  ).length;

  return {
    id: testId || `demo-iq-result-${jobId || 'job'}`,
    jobId,
    score: Math.round((correct / DEMO_IQ_QUESTIONS.length) * 100),
    status: 'completed',
    submittedAt: new Date().toISOString(),
    answersSubmitted: Object.keys(answers).length,
    totalQuestions: DEMO_IQ_QUESTIONS.length,
  };
};
