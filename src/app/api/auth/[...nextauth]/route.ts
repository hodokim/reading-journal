import { handlers } from '@/auth';
import { oauthConfigured } from '@/lib/publishing/config';
import type { NextRequest } from 'next/server';

function handle(method: 'GET' | 'POST') {
  return (request: NextRequest) => oauthConfigured()
    ? handlers[method](request)
    : Response.json({ message: '작성자 로그인이 아직 설정되지 않았습니다.' }, { status: 503 });
}

export const GET = handle('GET');
export const POST = handle('POST');
