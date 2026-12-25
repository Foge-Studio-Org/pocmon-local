import { useState } from 'react';
import type { FinanceStats, SavingsTarget, Transaction } from '../types';
import { answerLocalCoachQuestion, COACH_SUGGESTION_GROUPS } from '../utils/moneyCoach';
import { Icon } from './ui/Icon';

interface MoneyCoachProps {
  transactions: Transaction[];
  stats: FinanceStats;
  targets: SavingsTarget[];
}

/** One line of an answer, with the label of a "Label: value" line in bold. */
function answerLine(line: string, index: number, lines: string[]): JSX.Element {
  const colon = lines.length > 1 ? line.indexOf(': ') : -1;
  return (
    <p key={index}>
      {colon > 0 && <strong className="font-semibold">{line.slice(0, colon + 1)}</strong>}
      {line.slice(colon + 1)}
    </p>
  );
}

/** Questions by topic. The answer opens under the question, one at a time. */
export function MoneyCoach({ transactions, stats, targets }: MoneyCoachProps): JSX.Element {
  const [topic, setTopic] = useState(0);
  const [open, setOpen] = useState<string | null>(COACH_SUGGESTION_GROUPS[0].questions[0]);

  const showTopic = (index: number): void => {
    setTopic(index);
    setOpen(COACH_SUGGESTION_GROUPS[index].questions[0]);
  };

  return (
    <div className="flex flex-col gap-gutter-md lg:flex-row lg:items-start lg:gap-gutter-lg">
      <div role="group" aria-label="Topics" className="flex flex-wrap gap-gutter-sm lg:sticky lg:top-gutter-lg lg:w-48 lg:shrink-0 lg:flex-col">
        {COACH_SUGGESTION_GROUPS.map((group, index) => (
          <button
            key={group.topic}
            type="button"
            aria-pressed={topic === index}
            onClick={() => showTopic(index)}
            className={`press min-h-[44px] rounded-md border px-gutter-md font-label text-label-md lg:text-left ${
              topic === index
                ? 'border-light-primary bg-light-primary text-light-on-primary'
                : 'border-light-outline bg-light-surface text-light-on-surface hover:bg-light-surface-variant'
            }`}
          >
            {group.topic}
          </button>
        ))}
      </div>

      <div className="min-w-0 flex-1 flex flex-col gap-gutter-md">
        <ul aria-label={`${COACH_SUGGESTION_GROUPS[topic].topic} questions`} className="comic-card overflow-hidden divide-y divide-light-outline">
          {COACH_SUGGESTION_GROUPS[topic].questions.map((question, index) => {
            const isOpen = open === question;
            return (
              <li key={question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? `coach-answer-${index}` : undefined}
                  onClick={() => setOpen(isOpen ? null : question)}
                  className={`flex w-full min-h-[56px] items-center justify-between gap-gutter-md px-5 py-gutter-md sm:px-gutter-lg text-left font-label text-label-lg hover:bg-light-surface-variant ${
                    isOpen ? 'text-light-primary' : 'text-light-on-surface'
                  }`}
                >
                  {question}
                  <Icon name="chevron_right" className={`shrink-0 text-title-md transition-transform ${isOpen ? '-rotate-90' : 'rotate-90'}`} />
                </button>
                {isOpen && (
                  <div id={`coach-answer-${index}`} className="flex flex-col gap-gutter-sm px-5 pb-gutter-lg sm:px-gutter-lg max-w-[68ch] font-body text-body-lg text-light-on-surface">
                    {answerLocalCoachQuestion(question, { transactions, stats, targets }).split('\n').map(answerLine)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="font-body text-body-sm text-light-on-surface-variant">General guidance, not financial advice.</p>
      </div>
    </div>
  );
}
