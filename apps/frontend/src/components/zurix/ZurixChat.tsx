'use client';

import { cn } from '@/lib/cn';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { answerFor, resolveContext } from './zurix-knowledge';

interface ChatMessage {
  id: number;
  role: 'user' | 'bot';
  text: string;
}

const LOGO = '/images/zurix-ai.png';

/* Hard-coded px values on purpose: the site's tokens.css overrides Tailwind's
   named type/radius scale, and this widget has to look identical on the
   marketplace dashboard, onboarding and every portal. */

function ChevronRight() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

function ArrowRight() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-3-6.7" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function TypingBubble() {
  return (
    <div
      className="flex h-9 w-16 items-center justify-center gap-[5px] rounded-[16px] rounded-bl-[2px] border border-[#1C386A] bg-[#0D2652]"
      role="status"
      aria-label="ZurixAI is typing"
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="zurix-dot size-[6px] rounded-full bg-[#1E7BE0]"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </div>
  );
}

/**
 * ZurixAI assistant: circular navy launcher (bottom right) that opens the chat
 * panel. Mounted by the marketplace dashboard, IDF onboarding and every portal
 * layout; intentionally not on the public landing page.
 */
export function ZurixChat({ placement = 'default' }: { placement?: 'default' | 'portal' }) {
  const portal = placement === 'portal';
  const pathname = usePathname();
  const context = useMemo(() => resolveContext(pathname), [pathname]);

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState('');

  const nextId = useRef(1);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (replyTimer.current) clearTimeout(replyTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, pending]);

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || pending) return;

      setMessages((prev) => [...prev, { id: nextId.current++, role: 'user', text }]);
      setDraft('');
      setPending(true);

      const reply = answerFor(text, context);
      replyTimer.current = setTimeout(() => {
        setMessages((prev) => [...prev, { id: nextId.current++, role: 'bot', text: reply }]);
        setPending(false);
      }, 1100);
    },
    [pending, context],
  );

  const reset = useCallback(() => {
    if (replyTimer.current) clearTimeout(replyTimer.current);
    setMessages([]);
    setPending(false);
    setDraft('');
    inputRef.current?.focus();
  }, []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(draft);
  };

  const lastUserId = [...messages].reverse().find((m) => m.role === 'user')?.id;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open ZurixAI assistant"
          aria-haspopup="dialog"
          className={cn(
            'fixed right-4 bottom-4 z-[55] grid size-[60px] cursor-pointer place-items-center rounded-full bg-[#0D2242] shadow-[0px_1.65px_11.8px_0px_#00000040] transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DB69D] active:scale-95',
            portal
              ? 'sm:right-[68px] sm:bottom-[43px] sm:size-[84px]'
              : 'sm:right-10 sm:bottom-10 sm:size-[76px]',
          )}
        >
          <Image
            src={LOGO}
            alt=""
            width={67}
            height={59}
            className={cn('h-auto w-[46px]', portal ? 'sm:w-[72px]' : 'sm:w-[64px]')}
            priority
          />
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="ZurixAI assistant"
          className="zurix-panel-in font-jakarta fixed right-4 bottom-4 z-[55] flex h-[min(579px,calc(100dvh-2rem))] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[20px] bg-[#0D2242] text-white [word-spacing:0.06em] shadow-[0_24px_60px_rgba(3,10,22,0.45)] sm:right-10 sm:bottom-10"
        >
          {/* Header */}
          <header className="flex h-[82px] shrink-0 items-center gap-4 bg-[linear-gradient(90deg,#0B214F_0%,#0F59A9_100%)] px-5">
            <div className="grid size-12 shrink-0 place-items-center rounded-[12px] bg-white">
              <Image src={LOGO} alt="" width={67} height={59} className="h-auto w-[31px]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[19px] leading-6 font-bold">ZurixAI</p>
              <p className="mt-0.5 flex items-center gap-[7px] text-[14.3px] leading-[18px] text-white/90">
                <span className="grid size-4 shrink-0 place-items-center" aria-hidden="true">
                  <span className="size-2 rounded-full bg-[#00EEA7] shadow-[0_0_8px_rgba(0,238,167,0.8)]" />
                </span>
                Online · AI assistant
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={reset}
                aria-label="Start a new conversation"
                className="grid size-7 cursor-pointer place-items-center rounded-[8px] bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
              >
                <RefreshIcon />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close ZurixAI"
                className="grid size-7 cursor-pointer place-items-center rounded-[8px] bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
              >
                <CloseIcon />
              </button>
            </div>
          </header>

          {/* Body */}
          <div
            ref={scrollRef}
            className="zurix-scroll min-h-0 flex-1 overflow-y-auto px-5"
            aria-live="polite"
          >
            {messages.length === 0 ? (
              <div className="flex flex-col items-center pt-[19px] pb-4 text-center">
                <Image src={LOGO} alt="" width={67} height={59} className="h-auto w-[53px]" />
                <h2 className="mt-[9px] text-[19px] leading-6 font-bold">Hi, I&apos;m ZurixAI</h2>
                <p className="mt-[7px] max-w-[300px] text-[13.3px] leading-4 text-white">
                  Your assistant. I can explain fees, documents, bidding and settlement.
                </p>
                <span className="mt-2 inline-flex h-[21px] items-center gap-2 rounded-full bg-[#0B1E4F] px-[12px] text-[11px] leading-4 font-semibold text-white">
                  <span className="size-2 shrink-0 rounded-full bg-[#01E2A2]" aria-hidden="true" />
                  You&apos;re on {context.label}
                </span>

                <div className="mt-6 flex w-full flex-col gap-[10px]">
                  {context.suggestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="flex h-[53px] w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] border border-[#1C386A] bg-[#0D2652] px-5 text-left text-[13.3px] leading-4 text-white transition-colors hover:border-[#2F5FA8] hover:bg-[#10306A] focus-visible:outline-2 focus-visible:outline-[#4DB69D]"
                    >
                      <span>{q}</span>
                      <span className="shrink-0 text-white" aria-hidden="true">
                        <ChevronRight />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-[21px] pt-[18px] pb-5">
                {messages.map((m) =>
                  m.role === 'user' ? (
                    <div key={m.id} className="zurix-message-in flex justify-end">
                      <p
                        className={
                          'max-w-[85%] rounded-[16px] rounded-br-[2px] border border-[#1C386A] px-7 py-3 text-[13.3px] leading-4 break-words text-white ' +
                          (pending && m.id === lastUserId
                            ? 'bg-[linear-gradient(90deg,#046BDD_0%,#027EE0_100%)]'
                            : 'bg-[#0D2652]')
                        }
                      >
                        {m.text}
                      </p>
                    </div>
                  ) : (
                    <div key={m.id} className="zurix-message-in flex items-end gap-[10px] pl-[3px]">
                      <BotAvatar />
                      <p className="max-w-[316px] rounded-[16px] rounded-bl-[2px] border border-[#1C386A] bg-[#0D2652] px-[21px] py-5 text-[13.3px] leading-4 text-white">
                        {m.text}
                      </p>
                    </div>
                  ),
                )}
                {pending && (
                  <div className="zurix-message-in flex items-end gap-[10px] pl-[3px]">
                    <BotAvatar />
                    <TypingBubble />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={onSubmit}
            className="shrink-0 border-t border-[#1C386A] bg-[#0D2652] px-[26px] pt-[14px] pb-[6px]"
          >
            <div className="flex h-12 items-center rounded-full border-[1.5px] border-[#2539D8] bg-[#091C42] pr-[2px] pl-5 shadow-[0_0_0_3px_rgba(37,57,216,0.12),0_0_16px_rgba(37,57,216,0.4)]">
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask ZurixAI anything..."
                aria-label="Message ZurixAI"
                autoComplete="off"
                maxLength={500}
                className="h-full min-w-0 flex-1 border-0 bg-transparent text-[14px] text-white outline-none placeholder:text-[#6C6C6C]"
              />
              <button
                type="submit"
                disabled={!draft.trim() || pending}
                aria-label="Send message"
                className="grid size-[42px] shrink-0 cursor-pointer place-items-center rounded-full bg-[linear-gradient(180deg,#065FDC_0%,#008CE2_100%)] text-white transition-[opacity,transform] hover:brightness-110 active:scale-95 disabled:cursor-default"
              >
                <ArrowRight />
              </button>
            </div>
            <p className="mx-auto mt-[5px] max-w-[340px] text-center text-[11px] leading-[14px] text-[#DADADA] [word-spacing:0]">
              AI can make mistakes. ZurixAI never asks for your PIN, password or one-time codes.
            </p>
          </form>
        </section>
      )}
    </>
  );
}

function BotAvatar() {
  return (
    <span className="grid size-[23px] shrink-0 place-items-center rounded-[6px] border border-[#1C386A] bg-[#0D2652]">
      <Image src={LOGO} alt="" width={67} height={59} className="h-auto w-[14px]" />
    </span>
  );
}
