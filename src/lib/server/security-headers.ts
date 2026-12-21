type PolicyOptions = {nonce?: string; development?: boolean; secure?: boolean; speechRegion?: string; youtube?: boolean};

export function contentSecurityPolicy({nonce, development = false, secure = false, speechRegion = '', youtube = false}: PolicyOptions = {}) {
  const scripts = ["'self'"];
  if (nonce) scripts.push(`'nonce-${nonce}'`, "'strict-dynamic'");
  if (development) scripts.push("'unsafe-eval'");
  const connections = ["'self'"];
  if (development) connections.push('ws://localhost:*', 'ws://127.0.0.1:*');
  if (/^[a-z][a-z0-9-]{1,40}$/.test(speechRegion)) {
    connections.push(`https://${speechRegion}.stt.speech.microsoft.com`, `wss://${speechRegion}.stt.speech.microsoft.com`);
  }
  return [
    "default-src 'self'", `script-src ${scripts.join(' ')}`,
    "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob:${youtube?' https://i.ytimg.com':''}`,
    "font-src 'self'", `connect-src ${connections.join(' ')}`,
    "media-src 'self' blob:", "worker-src 'self' blob:",
    youtube?"frame-src https://www.youtube-nocookie.com":"frame-src 'none'", "object-src 'none'", "base-uri 'self'",
    "form-action 'self'", "frame-ancestors 'none'",
    ...(secure ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

export const securityHeaders = [
  {key: 'X-Frame-Options', value: 'DENY'},
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
  {key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), payment=(), usb=()'},
];
