import Link from 'next/link';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/noto-serif-kr/600.css';
import { indexable, siteDescription, siteName, siteUrl } from './site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: siteName, template: `%s | ${siteName}` },
  description: siteDescription,
  robots: { index: indexable, follow: indexable },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const writerHref = process.env.VERCEL ? new URL('/admin/write', siteUrl).href : '/admin/write';
  return (
    <html lang="ko">
      <body>
        <div className="shell">
          <header className="siteHeader">
            <Link className="brand" href="/">
              <span className="mark" aria-hidden="true" />
              {siteName}
            </Link>
            <Link className="archiveLink" href="/#archive">글 목록</Link>
          </header>
          <main id="main">{children}</main>
          <footer className="siteFooter">
            <span>{siteName}</span>
            <Link className="writerLink" href={writerHref} prefetch={false}>글쓰기</Link>
          </footer>
        </div>
      </body>
    </html>
  );
}
