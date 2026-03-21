import { createHash, randomBytes } from 'crypto';

export function generateInviteToken(): { plain: string; hash: string } {
  const plain = randomBytes(32).toString('hex');
  const hash = createHash('sha256').update(plain).digest('hex');
  return { plain, hash };
}

export function hashInviteToken(plain: string): string {
  return createHash('sha256').update(plain).digest('hex');
}
