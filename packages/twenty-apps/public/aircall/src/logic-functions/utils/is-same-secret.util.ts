import { createHash, timingSafeEqual } from 'crypto';

const toDigest = (value: string): Buffer =>
  createHash('sha256').update(value).digest();

export const isSameSecret = ({
  received,
  expected,
}: {
  received: string;
  expected: string;
}): boolean => timingSafeEqual(toDigest(received), toDigest(expected));
