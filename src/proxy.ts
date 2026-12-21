import {randomBytes} from 'node:crypto';
import {NextRequest, NextResponse} from 'next/server';
import {contentSecurityPolicy} from './lib/server/security-headers';

export function proxy(request: NextRequest) {
  const nonce = randomBytes(16).toString('base64');
  const policy = contentSecurityPolicy({nonce, development: process.env.NODE_ENV === 'development',
    secure: process.env.APP_ORIGIN?.startsWith('https://') || request.nextUrl.protocol === 'https:',
    speechRegion: process.env.AZURE_SPEECH_REGION,
    // Client navigation retains the document policy, including when entering Shadowing.
    youtube:true});
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', policy);
  const response = NextResponse.next({request: {headers: requestHeaders}});
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = {
  matcher: [{source: '/((?!api|_next/static|_next/image|.*\\.[^/]+$).*)',
    missing: [{type: 'header', key: 'next-router-prefetch'}, {type: 'header', key: 'purpose', value: 'prefetch'}]}],
};
