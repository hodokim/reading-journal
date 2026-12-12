import 'server-only';
import { stringify } from 'yaml';
import { parseReview, reviewFields } from '@/lib/reviews';
import { fieldLabels, fieldLimits, validSlug, type Draft, type Field, type FieldErrors } from './form';

export async function readDraft(request: Request): Promise<unknown> {
  const maxBytes = 200_000;
  if (Number(request.headers.get('content-length')) > maxBytes || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode()) as unknown;
}

export function serializeDraft(input: unknown):
  { slug: string; source: string } | { errors: FieldErrors } {
  const draft = {} as Draft;
  const errors: FieldErrors = {};
  for (const field of Object.keys(fieldLabels) as Field[]) {
    const value = typeof input === 'object' && input !== null ? Reflect.get(input, field) : undefined;
    draft[field] = typeof value === 'string' ? value.trim().replaceAll('\r\n', '\n') : '';
    if (!draft[field]) errors[field] = `${fieldLabels[field]}을(를) 입력해 주세요.`;
    else if (draft[field].length > fieldLimits[field]) errors[field] = `${fieldLimits[field]}자 이하로 입력해 주세요.`;
  }
  if (draft.slug && !validSlug.test(draft.slug)) errors.slug = '소문자 영문, 숫자, 하이픈으로 입력해 주세요.';
  if (Object.keys(errors).length) return { errors };

  const metadata = Object.fromEntries(reviewFields.map((field) => [field, draft[field]]));
  const source = `---\n${stringify(metadata, { lineWidth: 0 })}---\n\n${draft.body}\n`;
  try {
    parseReview(`${draft.slug}.md`, source);
  } catch (error) {
    const message = error instanceof Error ? error.message : '입력 내용을 확인해 주세요.';
    const field = message.startsWith('publishedAt') ? 'publishedAt' : 'body';
    return { errors: { [field]: message } };
  }
  return { slug: draft.slug, source };
}
