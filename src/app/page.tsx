import type { Metadata } from 'next';
import { getReviews, reviewPath } from '@/lib/reviews';
import { RestoreReviewPosition, ReviewLink } from './review-navigation';
import { siteDescription, siteName } from './site';
import styles from './reader.module.css';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: { title: siteName, description: siteDescription, url: '/', type: 'website' },
};

export default async function Home() {
  const [latest, ...archive] = await getReviews();
  if (!latest) return <h1 id="archive">아직 등록된 독후감이 없습니다.</h1>;

  const latestPath = reviewPath(latest.slug);
  return (
    <>
      <RestoreReviewPosition />
      <section className={styles.feature} id={archive.length ? undefined : 'archive'}>
        <div className={styles.featureCopy}>
          <div className={styles.kicker}>최근 독후감</div>
          <h1 className={styles.title}><ReviewLink href={latestPath} id="latest-title">{latest.title}</ReviewLink></h1>
          <div className={styles.meta}>
            {latest.bookTitle} · {latest.author} <span aria-hidden="true">·</span>{' '}
            <time dateTime={latest.publishedAt}>{latest.publishedAt.replaceAll('-', '. ')}</time>
          </div>
          <p className={styles.intro}>{latest.excerpt}</p>
          <ReviewLink className={styles.read} href={latestPath} id="latest-read">
            독후감 읽기 <span aria-hidden="true">→</span>
          </ReviewLink>
        </div>
        <div className={styles.art} aria-hidden="true">
          <div className={styles.book}>
            <span className={styles.spineTitle}>{latest.slug.replaceAll('-', ' ')}</span>
            <span className={styles.coverTitle}>{latest.bookTitle}</span>
            <span className={styles.coverAuthor}>{latest.author}</span>
            <span className={styles.sun} />
          </div>
        </div>
      </section>
      {archive.length > 0 && (
        <section id="archive" className={styles.archive} aria-labelledby="archive-heading">
          <div className={styles.sectionHeading}>
            <h2 id="archive-heading">지난 글</h2><small>{archive.length}편</small>
          </div>
          <ul className={styles.rows}>
            {archive.map((review) => (
              <li key={review.slug}>
                <ReviewLink href={reviewPath(review.slug)} id={`link-${review.slug}`} className={styles.row}>
                  <div>
                    <strong>{review.title}</strong>
                    <span className={styles.meta}>{review.bookTitle} · {review.author}</span>
                  </div>
                  <time dateTime={review.publishedAt}>{review.publishedAt.replaceAll('-', '. ')}</time>
                </ReviewLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
