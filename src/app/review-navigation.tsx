'use client';

import { useEffect, type MouseEvent, type ReactNode } from 'react';

const storageKey = 'reading-journal-origin';

function plainClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.defaultPrevented && event.button === 0 && !event.metaKey &&
    !event.ctrlKey && !event.shiftKey && !event.altKey;
}

type Origin = { target: string; id: string; y: number };

function readOrigin(): Origin | null {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') as Origin | null;
  } catch {
    return null;
  }
}

export function ReviewLink({ href, id, className, children }: {
  href: string;
  id: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a href={href} id={id} className={className} onClick={(event) => {
      if (!plainClick(event)) return;
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ target: href, id, y: window.scrollY }));
      } catch {
        // The link also works where browser storage is unavailable.
      }
    }}>{children}</a>
  );
}

export function ReturnLink({ className }: { className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages -- Native navigation preserves browser history and the referrer.
    <a className={className} href="/#archive" onClick={(event) => {
      if (!plainClick(event)) return;
      const origin = readOrigin();
      if (origin?.target !== window.location.pathname ||
          document.referrer !== new URL('/', location.origin).href) return;

      event.preventDefault();
      window.location.assign(new URL('/#return-to-review', location.origin));
    }}><span aria-hidden="true">← </span>글 목록</a>
  );
}

export function RestoreReviewPosition() {
  useEffect(() => {
    if (location.hash !== '#return-to-review') return;
    const origin = readOrigin();
    const link = origin ? document.getElementById(origin.id) : null;
    history.replaceState(history.state, '', origin && link ? '/' : '/#archive');
    if (origin && link) {
      link.focus({ preventScroll: true });
      window.scrollTo(0, origin.y);
    } else {
      document.getElementById('archive')?.scrollIntoView();
    }
  }, []);
  return null;
}
