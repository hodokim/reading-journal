'use client';

import { useDeferredValue, useEffect, useRef, useState, type FormEvent } from 'react';
import { fieldLabels, fieldLimits, validSlug, type Draft, type Field, type FieldErrors } from '@/lib/publishing/form';
import { ReviewBody } from '../../review-body';
import styles from './writer.module.css';

type Phase = 'draft' | 'saving' | 'waiting' | 'delayed' | 'published' | 'failed';

export function ReviewEditor({ today, origin, publishingUnavailable }: {
  today: string;
  origin: string;
  publishingUnavailable?: string;
}) {
  const [draft, setDraft] = useState<Draft>({
    bookTitle: '', author: '', title: '', slug: '', publishedAt: today, summary: '', body: '',
  });
  const [phase, setPhase] = useState<Phase>('draft');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [publishedSlug, setPublishedSlug] = useState('');
  const fieldToFocus = useRef<Field | undefined>(undefined);
  const locked = phase === 'saving' || Boolean(publishedSlug);
  const publishedUrl = publishedSlug ? `${origin}/reviews/${publishedSlug}` : '';
  const previewBody = useDeferredValue(draft.body);

  useEffect(() => {
    if (phase === 'failed' && fieldToFocus.current) {
      document.getElementById(fieldToFocus.current)?.focus();
      fieldToFocus.current = undefined;
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'waiting' || !publishedUrl) return;
    const abort = new AbortController();
    const deadline = Date.now() + 120_000;
    let timer: ReturnType<typeof setTimeout>;

    async function check() {
      try {
        const response = await fetch(publishedUrl, {
          cache: 'no-store',
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(4500)]),
        });
        if (response.ok) {
          const html = new DOMParser().parseFromString(await response.text(), 'text/html');
          const canonical = html.querySelector('link[rel="canonical"]')?.getAttribute('href');
          if (canonical === publishedUrl && html.querySelector('article h1')) {
            if (!abort.signal.aborted) setPhase('published');
            return;
          }
        }
      } catch {
        // A failed status check does not change the stored commit.
      }
      if (abort.signal.aborted) return;
      if (Date.now() >= deadline) setPhase('delayed');
      else timer = setTimeout(check, 5000);
    }

    void check();
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [phase, publishedUrl]);

  function showFailure(text: string, fields: FieldErrors = {}) {
    fieldToFocus.current = (Object.keys(fieldLabels) as Field[]).find((field) => fields[field]);
    setErrors(fields);
    setMessage(text);
    setPhase('failed');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || publishingUnavailable) return;
    setPhase('saving');
    setErrors({});
    setMessage('');
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
        signal: AbortSignal.timeout(60_000),
      });
      const outcome: { message?: string; errors?: FieldErrors; slug?: string } = await response.json();
      if (response.ok && outcome.slug && validSlug.test(outcome.slug)) {
        setPublishedSlug(outcome.slug);
        setPhase('waiting');
      } else showFailure(outcome.message ?? '저장하지 못했습니다. 다시 시도해 주세요.', outcome.errors);
    } catch {
      showFailure('저장 결과를 확인하지 못했습니다. 같은 내용으로 다시 시도해 주세요.');
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <fieldset disabled={locked}>
        {(Object.keys(fieldLabels) as Field[]).map((field) => {
          const description = [field === 'slug' && 'slug-preview', errors[field] && `${field}-error`]
            .filter(Boolean).join(' ') || undefined;
          const shared = {
            id: field, name: field, value: draft[field], required: true, maxLength: fieldLimits[field],
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
              setDraft({ ...draft, [field]: event.target.value });
              setErrors({ ...errors, [field]: undefined });
            },
            'aria-invalid': Boolean(errors[field]),
            'aria-describedby': description,
          };
          return (
            <div className={styles.field} key={field}>
              <label htmlFor={field}>{fieldLabels[field]}</label>
              {field === 'body' || field === 'summary'
                ? <textarea {...shared} rows={field === 'body' ? 8 : 3} />
                : <input {...shared} type={field === 'publishedAt' ? 'date' : 'text'}
                    spellCheck={field === 'slug' ? false : undefined} />}
              {field === 'slug' && <small id="slug-preview">
                {validSlug.test(draft.slug) ? `${origin}/reviews/${draft.slug}` : '소문자 영문, 숫자, 하이픈을 사용해 주세요.'}
              </small>}
              {errors[field] && <small className={styles.error} id={`${field}-error`}>{errors[field]}</small>}
              {field === 'body' && <section className={styles.preview} aria-label="본문 미리보기">
                <p className={styles.previewLabel}>미리보기</p>
                {previewBody.trim()
                  ? <ReviewBody content={previewBody} />
                  : <p className={styles.previewHint}>본문을 입력하면 여기에 표시됩니다.</p>}
              </section>}
            </div>
          );
        })}
        <p>발행하면 글 원본이 공개 GitHub 저장소에 저장됩니다.</p>
        {publishingUnavailable && <p role="status" id="publishing-unavailable">{publishingUnavailable}</p>}
        <button
          className={styles.primary}
          disabled={Boolean(publishingUnavailable)}
          aria-describedby={publishingUnavailable ? 'publishing-unavailable' : undefined}
        >{phase === 'failed' ? '다시 시도' : '발행'}</button>
      </fieldset>
      <div className={styles.status} role="status">
        {phase === 'saving' && <p>GitHub에 저장 중입니다.</p>}
        {phase === 'waiting' && <p>원본 저장 완료 · 사이트 반영 대기</p>}
        {phase === 'delayed' && <p>원본은 저장됐습니다. 배포 상태를 다시 확인해 주세요.</p>}
        {phase === 'published' && <p>발행 완료 · <a href={publishedUrl}>독후감 읽기</a></p>}
        {phase === 'failed' && <p className={styles.error}>{message}</p>}
      </div>
      {phase === 'delayed' && <button type="button" className={styles.secondary} onClick={() => setPhase('waiting')}>
        배포 상태 다시 확인
      </button>}
      {phase === 'published' && <a href="/admin/write">새 독후감 쓰기</a>}
    </form>
  );
}
