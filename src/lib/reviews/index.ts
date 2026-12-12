import 'server-only';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { parse } from 'yaml';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import { toString } from 'mdast-util-to-string';

const directory = path.join(process.cwd(), 'content', 'reviews');
export const reviewFields = ['title', 'bookTitle', 'author', 'publishedAt', 'summary'] as const;
type ReviewField = (typeof reviewFields)[number];

export type Review = Record<ReviewField, string> & {
  slug: string;
  body: string;
  excerpt: string;
};

export function reviewPath(slug: string) {
  return `/reviews/${slug}`;
}

export function parseReview(file: string, source: string): Review {
  const slug = file.slice(0, -3);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error('파일명은 소문자 영문·숫자와 단어 사이 하이픈만 사용할 수 있습니다.');
  }

  const sections = source.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!sections) throw new Error('마크다운 머리말에 --- 구분선이 필요합니다.');

  const metadata: unknown = parse(sections[1]);
  if (typeof metadata !== 'object' || metadata === null || Array.isArray(metadata)) {
    throw new Error('머리말은 키와 값으로 작성해야 합니다.');
  }

  const values = reviewFields.map((field) => {
    const value: unknown = Reflect.get(metadata, field);
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`${field} 항목은 비어 있지 않은 문자열이어야 합니다.`);
    }
    return value.trim();
  });
  const [title, bookTitle, author, publishedAt, summary] = values;
  const date = new Date(`${publishedAt}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(publishedAt) || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== publishedAt) {
    throw new Error('publishedAt은 실제 날짜를 YYYY-MM-DD로 입력해야 합니다.');
  }

  const body = sections[2].trim();
  const blocks = unified().use(remarkParse).parse(body).children;
  const textBlocks = blocks
    .filter((block) => block.type !== 'definition')
    .map((block) => ({ type: block.type, text: toString(block, { includeHtml: false }).trim() }))
    .filter(({ text }) => text);
  const excerpt = (textBlocks.find(({ type }) => type === 'paragraph') ?? textBlocks[0])?.text;
  if (!excerpt) throw new Error('본문에 제목이나 문장 등 표시할 내용을 입력해 주세요.');
  return { slug, title, bookTitle, author, publishedAt, summary, body, excerpt };
}

export const getReviews = cache(async () => {
  const files = (await readdir(directory, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.md'))
    .map((entry) => entry.name)
    .sort();
  const reviews = await Promise.all(files.map(async (file) => {
    try {
      if (!file.endsWith('.md')) throw new Error('파일 확장자는 .md여야 합니다.');
      return parseReview(file, await readFile(path.join(directory, file), 'utf8'));
    } catch (error) {
      throw new Error(`content/reviews/${file}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }));
  return reviews.sort((a, b) => {
    if (a.publishedAt !== b.publishedAt) return a.publishedAt > b.publishedAt ? -1 : 1;
    return a.slug < b.slug ? -1 : Number(a.slug > b.slug);
  });
});
