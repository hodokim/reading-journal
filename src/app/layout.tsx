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
          <footer>{siteName}</footer>
        </div>
      </body>
    </html>
  );
}
