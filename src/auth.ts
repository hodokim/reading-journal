import 'server-only';
import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';

declare module 'next-auth' {
  interface Session {
    githubUserId?: string;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub({ authorization: { params: { scope: 'read:user' } } })],
  session: { strategy: 'jwt', maxAge: 8 * 60 * 60 },
  pages: { signIn: '/admin/write', error: '/admin/write' },
  callbacks: {
    jwt({ token, account }) {
      if (account?.provider === 'github') token.githubUserId = account.providerAccountId;
      return token;
    },
    session({ session, token }) {
      session.githubUserId = typeof token.githubUserId === 'string' ? token.githubUserId : undefined;
      return session;
    },
  },
});
