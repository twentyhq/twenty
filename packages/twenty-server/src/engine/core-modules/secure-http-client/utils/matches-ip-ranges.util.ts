import { type BlockList, isIPv6 } from 'net';

import { isDefined } from 'twenty-shared/utils';

const fromLong = (ipl: number): string => {
  return `${ipl >>> 24}.${(ipl >> 16) & 255}.${(ipl >> 8) & 255}.${ipl & 255}`;
};

// Every IPv4 encoding (octal, hex, bare integer) must normalize, or it slips past the range check. -1 means invalid.
const normalizeToLong = (addr: string): number => {
  const parts = addr.split('.').map((part) => {
    if (part.startsWith('0x') || part.startsWith('0X')) {
      return parseInt(part, 16);
    } else if (part.startsWith('0') && part !== '0' && /^[0-7]+$/.test(part)) {
      return parseInt(part, 8);
    } else if (/^[1-9]\d*$/.test(part) || part === '0') {
      return parseInt(part, 10);
    }
    return NaN;
  });

  if (parts.some(isNaN)) {
    return -1;
  }

  let val = 0;
  const n = parts.length;

  switch (n) {
    case 1:
      val = parts[0];
      break;
    case 2:
      if (parts[0] > 0xff || parts[1] > 0xffffff) {
        return -1;
      }
      val = (parts[0] << 24) | (parts[1] & 0xffffff);
      break;
    case 3:
      if (parts[0] > 0xff || parts[1] > 0xff || parts[2] > 0xffff) {
        return -1;
      }
      val = (parts[0] << 24) | (parts[1] << 16) | (parts[2] & 0xffff);
      break;
    case 4:
      if (parts.some((part) => part > 0xff)) {
        return -1;
      }
      val = (parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3];
      break;
    default:
      return -1;
  }

  return val >>> 0;
};

const IPV6_DOTTED_TAIL_RE = /^(.*:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

const expandIpv6ToHextets = (addr: string): number[] => {
  const dottedTailMatch = addr.match(IPV6_DOTTED_TAIL_RE);

  const hexAddress = isDefined(dottedTailMatch)
    ? `${dottedTailMatch[1]}${(
        (Number(dottedTailMatch[2]) << 8) |
        Number(dottedTailMatch[3])
      ).toString(16)}:${(
        (Number(dottedTailMatch[4]) << 8) |
        Number(dottedTailMatch[5])
      ).toString(16)}`
    : addr;

  const [head, tail] = hexAddress.split('::');
  const headHextets = head === '' ? [] : head.split(':');

  if (!isDefined(tail)) {
    return headHextets.map((hextet) => parseInt(hextet, 16));
  }

  const tailHextets = tail === '' ? [] : tail.split(':');
  const zeroHextets = Array<string>(
    8 - headHextets.length - tailHextets.length,
  ).fill('0');

  return [...headHextets, ...zeroHextets, ...tailHextets].map((hextet) =>
    parseInt(hextet, 16),
  );
};

const hextetsToIpv4 = (high: number, low: number): string =>
  `${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`;

const areAllZero = (hextets: number[]): boolean =>
  hextets.every((hextet) => hextet === 0);

const extractEmbeddedIpv4 = (addr: string): string | null => {
  if (!isIPv6(addr)) {
    return null;
  }

  const hextets = expandIpv6ToHextets(addr);
  const lastThirtyTwoBits = hextetsToIpv4(hextets[6], hextets[7]);

  const isIpv4CompatibleOrMapped =
    areAllZero(hextets.slice(0, 5)) &&
    (hextets[5] === 0 || hextets[5] === 0xffff);

  const isIpv4Translated =
    areAllZero(hextets.slice(0, 4)) &&
    hextets[4] === 0xffff &&
    hextets[5] === 0;

  const isNat64 =
    hextets[0] === 0x64 &&
    hextets[1] === 0xff9b &&
    (areAllZero(hextets.slice(2, 6)) || hextets[2] === 1);

  if (isIpv4CompatibleOrMapped || isIpv4Translated || isNat64) {
    return lastThirtyTwoBits;
  }

  if (hextets[0] === 0x2002) {
    return hextetsToIpv4(hextets[1], hextets[2]);
  }

  return null;
};

export const matchesIpRanges = (ranges: BlockList, addr: string): boolean => {
  if (addr.includes(':')) {
    const embeddedIpv4 = extractEmbeddedIpv4(addr);

    if (embeddedIpv4 !== null && ranges.check(embeddedIpv4)) {
      return true;
    }

    return ranges.check(addr, 'ipv6');
  }

  const ipl = normalizeToLong(addr);

  if (ipl < 0) {
    throw new Error('invalid ipv4 address');
  }

  return ranges.check(fromLong(ipl));
};
