import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Flag, History, RotateCcw, Timer, XCircle } from 'lucide-react';
import { Page, Panel } from '../../Components/common/Page';
import { Answer } from '../../Components/common/Answer';
import { ReviewAreas } from '../../Components/common/ReviewAreas';
import { Button } from '../../Components/ui/Button';
import { ConfirmDialog } from '../../Components/ui/Dialog';
import { Empty, Loading, Notice } from '../../Components/ui/Feedback';
import { Field, Input, Select } from '../../Components/ui/Fields';
import { formatTimer } from './formatTimer';
import { MAX_EXAM_QUESTIONS, QUESTION_COUNT_PRESETS, type ExamChoice } from './examTypes';
import { useMockBoardExam } from './useMockBoardExam';

const CHOICES: ExamChoice[] = ['A', 'B', 'C', 'D'];

export default function ExamPage() {
  const exam = useMockBoardExam();
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [reviewFilter,setReviewFilter] = useState('all');
  useEffect(() => { document.documentElement.dataset.examActive = String(exam.view === 'active'); return () => { delete document.documentElement.dataset.examActive; }; }, [exam.view]);

  if (exam.loading) {
    return (
      <Page title="Mock Board Exam">
        <Loading>Loading examination bank…</Loading>
      </Page>
    );
  }

  // HISTORY VIEW
  if (exam.view === 'history') return <Page title="Exam history" eyebrow="Practice / Reflect" description="Return to a completed examination and review your reasoning." actions={<Button tone="secondary" onClick={exam.startNewConfig}><ArrowLeft/>Exam preparation</Button>}>
    <Notice onClose={()=>exam.setError('')}>{exam.error}</Notice>
    {!exam.history.length ? <Panel><Empty>No completed exams yet. Your saved attempts will appear here.</Empty><Button onClick={exam.startNewConfig}>Prepare an exam</Button></Panel> : <div className="overflow-x-auto rounded-xl border border-line bg-panel"><table className="w-full text-left"><thead className="border-b border-line bg-soft text-xs text-muted"><tr><th className="p-4">Examination</th><th className="p-4">Result</th><th className="hidden p-4 md:table-cell">Started</th><th className="p-4"><span className="sr-only">Review</span></th></tr></thead><tbody className="divide-y divide-line">{exam.history.map(item=><tr key={item.session_id}><td className="p-4"><strong>{item.question_count} questions</strong><span className="block text-xs text-muted">{item.subjects.length?item.subjects.join(', '):'All subjects'}</span></td><td className="p-4"><span className="font-semibold tabular-nums">{item.exam_status==='in_progress'?'In progress':item.score?.percentage !== undefined?item.score.percentage+'%':'Unavailable'}</span><span className="block text-xs text-muted">{item.exam_status}</span></td><td className="hidden p-4 text-sm text-muted md:table-cell">{new Date(item.started_at).toLocaleDateString()}</td><td className="p-4">{item.exam_status!=='in_progress' && <Button tone="quiet" disabled={exam.busy} onClick={()=>void exam.openHistoryResults(item.session_id)}>Review<ArrowRight/></Button>}</td></tr>)}</tbody></table></div>}
  </Page>;

  // RESULTS & REVIEW VIEW
  if (exam.view === 'results' && exam.session) {
    const { score, passed, weak_areas = [], recommendation = '', questions } = exam.session;
    return (
      <Page
        title="Exam results"
        eyebrow="Practice / Reflect"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button tone="secondary" onClick={() => exam.setView('history')}>
              <History />
              History
            </Button>
            <Button tone="accent" onClick={exam.startNewConfig}>
              <RotateCcw />
              New exam
            </Button>
          </div>
        }
      >
        <Notice onClose={() => exam.setError('')}>{exam.error}</Notice>
        <div className="grid gap-8 lg:grid-cols-2">
          <Panel>
            <h2 className="text-base font-semibold">Score summary</h2>
            <p className="text-3xl font-semibold tabular-nums">
              <span className={passed ? 'text-good' : 'text-danger'}>
                {score?.percentage ?? 0}%
              </span>
            </p>
            <p className="text-muted">
              {score?.correct ?? 0} of {score?.total ?? questions.length} correct ·{' '}
              {passed ? 'Passed' : 'Needs review'}
            </p>
          </Panel>
          <Panel>
            <h2 className="text-base font-semibold">Areas to review</h2>
            <ReviewAreas areas={weak_areas} recommendation={recommendation} />
          </Panel>
        </div>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="section-heading">Question review</h2><div><Select aria-label="Filter exam review" value={reviewFilter} onChange={event=>setReviewFilter(event.target.value)}><option value="all">All questions</option><option value="incorrect">Incorrect or unanswered</option><option value="correct">Correct</option></Select></div></div>
          {questions.filter(q=>reviewFilter==='all' || (reviewFilter==='correct'?q.is_correct:!q.is_correct)).map((q) => (
            <section key={q.id} className="space-y-4 border-b border-line py-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>
                  Question {q.position} · {q.subject} · {q.topic} · {q.difficulty}
                </span>
                <span className={q.is_correct ? 'flex items-center gap-1 text-good' : 'flex items-center gap-1 text-danger'}>
                  {q.is_correct ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  {q.is_correct ? 'Correct' : q.selected_answer ? 'Incorrect' : 'Unanswered'}
                </span>
              </div>
              <p className="font-semibold">{q.question}</p>
              <div className="space-y-1 text-sm">
                {CHOICES.map((key) => {
                  const isCorrect = q.correct_answer === key;
                  const isChosen = q.selected_answer === key;
                  return (
                    <div
                      key={key}
                      className={`rounded-md border px-3 py-2 ${
                        isCorrect
                          ? 'border-good bg-soft font-medium'
                          : isChosen
                            ? 'border-danger bg-soft'
                            : 'border-line text-muted'
                      }`}
                    >
                      {key}. {q.options[key]}
                      {isCorrect && <span className="ml-2 text-xs text-good">(Correct answer)</span>}
                      {isChosen && !isCorrect && (
                        <span className="ml-2 text-xs text-danger">(Your answer)</span>
                      )}
                    </div>
                  );
                })}
              </div>
              {q.rationale && (
                <p className="rounded-xl bg-tint p-5 text-sm text-muted">
                  <strong className="text-ink">Rationale:</strong> {q.rationale}
                </p>
              )}
            </section>
          ))}
        </div>
      </Page>
    );
  }

  // ACTIVE EXAM VIEW
  if (exam.view === 'active' && exam.session) {
    const questions = exam.session.questions;
    const current = questions[exam.currentIndex];
    const answeredCount = Object.keys(exam.answers).length;
    const isFlagged = current ? !!exam.flagged[current.id] : false;

    return (
      <Page
        title="Examination in progress"
        eyebrow="Focus / Timed attempt"
        actions={
          <span
            role="timer"
            aria-label="Time remaining"
            className="sticky top-24 flex items-center gap-3 rounded-xl bg-ink px-5 py-3 text-xl font-semibold tabular-nums text-panel"
          >
            <Timer size={18} />
            {formatTimer(exam.secondsRemaining)}
          </span>
        }
      >
        <Notice onClose={() => exam.setError('')}>{exam.error}</Notice>
        <p className="text-xs text-muted">Answers are saved as you work. The timer continues if you leave this page.</p>
        {current && (
          <div className="learning-flow exam-attempt">
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h2 className="font-semibold">
                    Question {exam.currentIndex + 1} of {questions.length}
                  </h2>
                  <p className="text-xs text-muted">
                    {current.subject} · {current.topic} · {current.difficulty}
                  </p>
                </div>
                <Button
                  tone="secondary"
                  aria-pressed={isFlagged}
                  onClick={() => exam.toggleFlag(current.id)}
                >
                  <Flag className={isFlagged ? 'fill-warn text-warn' : ''} />
                  {isFlagged ? 'Flagged' : 'Flag'}
                </Button>
              </div>
              <p className="py-5 text-xl font-medium leading-8">{current.question}</p>
              <div className="space-y-2">
                {CHOICES.map((key) => (
                  <Answer
                    key={key}
                    selected={exam.answers[current.id] === key}
                    onSelect={() => void exam.selectAnswer(current.id, key)}
                  >
                    {key}. {current.options[key]}
                  </Answer>
                ))}
              </div>
              <footer className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Button
                  tone="secondary"
                  disabled={exam.currentIndex === 0 || exam.busy}
                  onClick={() => exam.setCurrentIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft />
                  Previous
                </Button>
                <span className="text-xs text-muted tabular-nums">
                  {answeredCount} of {questions.length} answered
                </span>
                {exam.currentIndex >= questions.length - 1 ? (
                  <Button tone="accent" disabled={exam.busy} onClick={() => setConfirmSubmit(true)}>
                    {exam.busy ? 'Submitting…' : 'Submit exam'}
                  </Button>
                ) : (
                  <Button
                    disabled={exam.busy}
                    onClick={() =>
                      exam.setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                    }
                  >
                    Next
                    <ArrowRight />
                  </Button>
                )}
              </footer>
            </Panel>

            <details open className="context-toolbar">
              <summary className="font-semibold">Question navigator</summary>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const chosen = exam.answers[q.id];
                  const marked = exam.flagged[q.id];
                  return (
                    <button
                      key={q.id}
                      type="button"
                      aria-current={idx === exam.currentIndex ? 'step' : undefined}
                      aria-label={'Question '+(idx+1)+(chosen?', answered':', unanswered')+(marked?', flagged':'')}
                      onClick={() => exam.setCurrentIndex(idx)}
                      className={`flex min-h-10 items-center justify-center gap-0.5 rounded-md border text-xs tabular-nums aria-current:outline-2 aria-current:outline-offset-[-2px] aria-current:outline-accent ${
                        marked
                          ? 'border-warn text-warn'
                          : chosen
                            ? 'border-transparent bg-tint text-accent'
                            : 'border-line hover:bg-soft'
                      }`}
                    >
                      {marked && <Flag size={10} />}
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <Button
                tone="secondary"
                className="w-full"
                disabled={exam.busy}
                onClick={() => setConfirmSubmit(true)}
              >
                Finish &amp; submit
              </Button><p className="text-xs text-muted">Filled: answered · Flag: revisit · Outline: current question</p>
            </details>
          </div>
        )}
        {confirmSubmit && (
          <ConfirmDialog
            title="Submit examination?"
            action="Submit exam"
            onClose={() => setConfirmSubmit(false)}
            onConfirm={() => {
              setConfirmSubmit(false);
              void exam.submitExam();
            }}
          >
            You have answered {answeredCount} of {questions.length} questions. Unanswered questions
            will be marked incorrect.
          </ConfirmDialog>
        )}
      </Page>
    );
  }

  // CONFIGURE VIEW
  return (
    <Page
      title="Mock Board Exam"
      eyebrow="Practice / Prepare"
      description="Set the scope, configure timed examinations, and prepare for board certification success."
      actions={
        <Button tone="secondary" onClick={() => exam.setView('history')}>
          <History />
          History ({exam.history.length})
        </Button>
      }
    >
      <Notice onClose={() => exam.setError('')}>{exam.error}</Notice>
      {exam.error && !exam.catalog && <Button onClick={()=>void exam.reload()}>Retry examination bank</Button>}
      <div className="grid items-start gap-7 lg:grid-cols-2"><Panel>
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Configure your examination</h2>
          <p className="text-sm text-muted">
            Select up to <strong>{MAX_EXAM_QUESTIONS}</strong> distinct questions from the curated
            question bank. Availability depends on your selected subjects and topics.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="exam-question-count" className="text-sm font-medium">
              Number of questions (1–{exam.maxAllowedQuestions})
            </label>
            <span className="text-xs text-muted tabular-nums">
              {exam.eligibleQuestionCount} eligible available
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {QUESTION_COUNT_PRESETS.map((preset) => (
              <Button
                key={preset}
                type="button"
                tone={exam.questionCount === preset ? 'accent' : 'secondary'}
                onClick={() => exam.syncQuestionCount(preset)}
              >
                {preset}
              </Button>
            ))}
            <div className="w-24">
              <Input
                id="exam-question-count"
                type="number"
                min={1}
                max={exam.maxAllowedQuestions}
                value={exam.questionCount}
                onChange={(e) => exam.syncQuestionCount(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        {exam.catalog && (
          <div className="space-y-2">
            <span className="text-sm font-medium">Subjects (leave empty for all)</span>
            <div className="flex flex-wrap gap-2">
              {exam.catalog.subjects.map((subject) => {
                const active = exam.selectedSubjects.includes(subject.name);
                return (
                  <button
                    key={subject.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => exam.toggleSubject(subject.name)}
                    className={`rounded-md border px-3 py-1.5 text-sm ${
                      active
                        ? 'border-accent bg-tint font-medium text-accent'
                        : 'border-line hover:bg-soft'
                    }`}
                  >
                    {subject.name} ({subject.count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {exam.availableTopics.length > 0 && (
          <div className="space-y-2">
            <span className="text-sm font-medium">Topics (optional)</span>
            <div className="flex flex-wrap gap-2">
              {exam.availableTopics.map((topic) => {
                const active = exam.selectedTopics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    aria-pressed={active}
                    onClick={() => exam.toggleTopic(topic)}
                    className={`rounded-md border px-2.5 py-1 text-xs ${
                      active
                        ? 'border-accent bg-tint font-medium text-accent'
                        : 'border-line text-muted hover:bg-soft'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Duration (minutes, 5–180)">
            <Input
              type="number"
              min={5}
              max={180}
              value={exam.durationMinutes}
              onChange={(e) =>
                exam.setDurationMinutes(Math.max(5, Math.min(180, Number(e.target.value) || 5)))
              }
            />
          </Field>
          <div className="flex items-end pb-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={exam.useDifficultyMix}
                onChange={(e) => exam.setUseDifficultyMix(e.target.checked)}
              />
              Customize difficulty distribution
            </label>
          </div>
        </div>

        {exam.useDifficultyMix && (
          <div className="grid gap-3 rounded-md border border-line bg-soft p-4 sm:grid-cols-3">
            {(['easy', 'medium', 'hard'] as const).map((level) => (
              <Field key={level} label={level[0].toUpperCase() + level.slice(1)}>
                <Input
                  type="number"
                  min={0}
                  max={exam.maxAllowedQuestions}
                  value={exam.distribution[level]}
                  onChange={(e) =>
                    exam.setDistribution((prev) => ({
                      ...prev,
                      [level]: Math.max(0, Math.min(exam.maxAllowedQuestions, Number(e.target.value) || 0)),
                    }))
                  }
                />
              </Field>
            ))}
            <p className="text-xs text-muted sm:col-span-3">
              Total assigned:{' '}
              {exam.distribution.easy + exam.distribution.medium + exam.distribution.hard} /{' '}
              {exam.questionCount}
            </p>
          </div>
        )}

      </Panel><aside className="context-toolbar"><p className="eyebrow">Your examination</p><dl className="divide-y divide-line"><div className="flex justify-between py-3"><dt>Questions</dt><dd className="font-semibold tabular-nums">{exam.questionCount}</dd></div><div className="flex justify-between py-3"><dt>Duration</dt><dd className="font-semibold">{exam.durationMinutes} minutes</dd></div><div className="py-3"><dt className="text-xs text-muted">Scope</dt><dd className="mt-1">{exam.selectedSubjects.length?exam.selectedSubjects.join(', '):'All subjects'}</dd></div>{exam.catalog && <div className="flex justify-between py-3"><dt>Passing score</dt><dd>{exam.catalog.passing_percentage}%</dd></div>}</dl><p className="text-sm text-muted">Once started, the timer runs continuously. Review flagged questions before submitting. Unanswered questions are marked incorrect.</p><Button className="w-full" tone="accent" disabled={exam.busy || !exam.catalog || exam.eligibleQuestionCount===0} onClick={()=>void exam.startExam()}>{exam.busy?'Starting exam…':'Start timed exam'}<ArrowRight/></Button><p className="text-xs text-muted">Questions are randomized without duplicates.</p></aside></div>

    </Page>
  );
}
