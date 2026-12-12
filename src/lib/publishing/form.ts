export const fieldLabels = {
  bookTitle: '책 이름',
  author: '책 저자',
  title: '독후감 제목',
  slug: '영구 주소',
  publishedAt: '발행일',
  summary: '검색용 요약',
  body: '마크다운 본문',
} as const;

export type Field = keyof typeof fieldLabels;
export type Draft = Record<Field, string>;
export type FieldErrors = Partial<Record<Field, string>>;

export const fieldLimits: Record<Field, number> = {
  bookTitle: 160,
  author: 160,
  title: 160,
  slug: 100,
  publishedAt: 10,
  summary: 300,
  body: 30000,
};

export const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
