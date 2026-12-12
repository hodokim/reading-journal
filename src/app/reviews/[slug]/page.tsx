import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Markdown from 'react-markdown';
import { getReviews, reviewPath } from '@/lib/reviews';
import { ReturnLink } from '../../review-navigation';
import styles from '../../reader.module.css';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getReviews()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const review = (await getReviews()).find((item) => item.slug === slug);
  if (!review) notFound();
  return {
    title: review.title,
    description: review.summary,
    alternates: { canonical: reviewPath(slug) },
    openGraph: {
      title: review.title,
      description: review.summary,
      url: reviewPath(slug),
      type: 'article',
      publishedTime: `${review.publishedAt}T00:00:00+09:00`,
    },
  };
}

export default async function ReviewPage({ params }: Props) {
  const { slug } = await params;
  const reviews = await getReviews();
  const index = reviews.findIndex((review) => review.slug === slug);
  const review = reviews[index];
  if (!review) notFound();

  const previous = reviews[index + 1];
  return (
    <div className={styles.detail}>
      <ReturnLink className={styles.back} />
      <article>
        <header className={styles.articleHeading}>
          <div className={styles.kicker}>{review.bookTitle} · {review.author}</div>
          <h1>{review.title}</h1>
          <time dateTime={review.publishedAt}>{review.publishedAt.replaceAll('-', '. ')}</time>
        </header>
        <div className={styles.prose}>
          <Markdown skipHtml components={{ h1: 'h2' }}>{review.body}</Markdown>
        </div>
      </article>
      <nav className={styles.end} aria-label="독후감 탐색">
        <ReturnLink className={styles.back} />
        {previous && <a className={styles.previous} href={reviewPath(previous.slug)}>
          <small>이전 독후감</small>{previous.title} <span aria-hidden="true">→</span>
        </a>}
      </nav>
    </div>
  );
}
