import type { Metadata } from 'next';
import { auth, signIn, signOut } from '@/auth';
import { isJournalOwner, oauthConfigured, publisherSetup } from '@/lib/publishing/config';
import { siteUrl } from '../../site';
import { ReviewEditor } from './review-editor';
import styles from './writer.module.css';

export const metadata: Metadata = {
  title: '독후감 쓰기',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

async function login() {
  'use server';
  if (oauthConfigured()) await signIn('github', { redirectTo: '/admin/write' }, { prompt: 'select_account' });
}

async function logout() {
  'use server';
  await signOut({ redirectTo: '/admin/write' });
}

export default async function WritePage({ searchParams }: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const configured = oauthConfigured();
  const session = configured ? await auth() : null;
  const owner = isJournalOwner(session?.githubUserId);
  const setup = owner ? publisherSetup() : null;
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());

  return (
    <section className={styles.writer}>
      <h1>독후감 쓰기</h1>
      {!configured ? <p>작성자 로그인 설정을 기다리고 있습니다.</p> : !session ? (
        <>
          {error && <p role="alert">GitHub 로그인을 완료하지 못했습니다. 다시 시도해 주세요.</p>}
          <form action={login}>
            <button className={styles.primary}>GitHub로 로그인</button>
          </form>
        </>
      ) : (
        <>
          <form className={styles.account} action={logout}>
            <button className={styles.secondary}>{owner ? '로그아웃' : '다른 계정으로 로그인'}</button>
          </form>
          {!owner ? (
            <p role="alert">이 계정에는 작성 권한이 없습니다.</p>
          ) : <ReviewEditor
            today={today}
            origin={siteUrl.origin}
            publishingUnavailable={setup && 'message' in setup ? setup.message : undefined}
          />}
        </>
      )}
    </section>
  );
}
