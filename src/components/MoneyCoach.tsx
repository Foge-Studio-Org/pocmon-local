import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import type { FinanceStats, SavingsTarget, Transaction } from '../types';
import { answerLocalCoachQuestion, COACH_SUGGESTION_GROUPS } from '../utils/moneyCoach';
import { Icon } from './ui/Icon';

interface MoneyCoachProps {
  transactions: Transaction[];
  stats: FinanceStats;
  targets: SavingsTarget[];
}

interface ChatMessage {
  id: number;
  role: 'assistant' | 'user';
  text: string;
}

const WELCOME: ChatMessage = {
  id: 0,
  role: 'assistant',
  text: 'Ask about your balance, spending for any period, categories, income, budget, savings targets or streaks. Type "help" to see everything. Answers are calculated from the entries you have added.',
};

export function MoneyCoach({ transactions, stats, targets }: MoneyCoachProps): JSX.Element {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [question, setQuestion] = useState('');
  const [topic, setTopic] = useState(0);
  const nextId = useRef(1);
  const transcriptRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [messages]);

  const sendQuestion = (value: string): void => {
    const text = value.trim();
    if (!text) return;
    const answer = answerLocalCoachQuestion(text, { transactions, stats, targets });
    const userMessage: ChatMessage = { id: nextId.current++, role: 'user', text };
    const assistantMessage: ChatMessage = { id: nextId.current++, role: 'assistant', text: answer };
    setMessages((current) => [...current, userMessage, assistantMessage]);
    setQuestion('');
  };

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    sendQuestion(question);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendQuestion(question);
    }
  };

  return (
    <section className="comic-card overflow-hidden flex flex-col min-h-[560px]" aria-label="Money Coach chat">
      <header className="flex items-center gap-gutter-md border-b border-light-outline p-gutter-lg">
        <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary text-light-on-primary shrink-0">
          <Icon name="coach" className="text-title-md" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-title-md text-light-on-surface">Ask a question</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            General guidance, not financial advice.
          </p>
        </div>
      </header>

      <ol
        ref={transcriptRef}
        role="log"
        aria-live="polite"
        aria-label="Conversation with Money Coach"
        className="flex-1 min-h-[250px] max-h-[440px] overflow-y-auto flex flex-col gap-gutter-lg p-gutter-lg"
      >
        {messages.map((message) => (
          <li
            key={message.id}
            className={`flex items-start gap-gutter-sm ${
              message.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {message.role === 'assistant' && (
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-variant text-light-primary shrink-0"
              >
                <Icon name="coach" className="text-body-md" />
              </span>
            )}
            <p
              className={`max-w-[88%] rounded-2xl px-gutter-lg py-gutter-md font-body text-body-md whitespace-pre-line ${
                message.role === 'user'
                  ? 'bg-light-primary text-light-on-primary rounded-br-sm'
                  : 'bg-light-surface-container text-light-on-surface rounded-bl-sm'
              }`}
            >
              {message.text}
            </p>
          </li>
        ))}
      </ol>

      <div className="border-t border-light-outline p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-sm flex-wrap" role="group" aria-label="Suggested question topics">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Suggested questions
          </span>
          {COACH_SUGGESTION_GROUPS.map((group, index) => (
            <button
              key={group.topic}
              type="button"
              aria-pressed={topic === index}
              onClick={() => setTopic(index)}
              className={`press rounded-full px-gutter-md py-gutter-xs font-label text-label-sm ${
                topic === index
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:bg-light-surface-variant'
              }`}
            >
              {group.topic}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-gutter-xs max-h-28 overflow-y-auto">
          {COACH_SUGGESTION_GROUPS[topic].questions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => sendQuestion(suggestion)}
              className="press rounded-md border border-light-outline bg-light-surface px-gutter-md py-gutter-xs font-label text-label-sm text-light-primary hover:bg-light-surface-variant"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-end gap-gutter-sm">
          <label className="sr-only" htmlFor="money-coach-question">
            Ask Money Coach a question
          </label>
          <textarea
            id="money-coach-question"
            rows={2}
            maxLength={400}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your spending, budget or savings"
            className="min-h-[48px] max-h-32 flex-1 resize-y rounded-2xl px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface outline-none focus:ring-2 focus:ring-light-primary"
          />
          <button
            type="submit"
            disabled={!question.trim()}
            className="comic-btn comic-cta press w-12 h-12 shrink-0 disabled:opacity-50"
            aria-label="Send question"
            title="Send question"
          >
            <Icon name="send" className="text-title-md" />
          </button>
        </form>
        <p className="font-body text-label-sm text-light-on-surface-variant">
          Enter to send, Shift+Enter for a new line
        </p>
      </div>
    </section>
  );
}
