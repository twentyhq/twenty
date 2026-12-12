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

const LOCAL_USE_NAT64_EMBEDDED_IPV4_BYTE_INDEXES = [
  [6, 7, 9, 10],
  [7, 9, 10, 11],
  [9, 10, 11, 12],
  [12, 13, 14, 15],
];

const expandIpv6ToBytes = (address: string): number[] => {
  const dottedTailMatch = address.match(IPV6_DOTTED_TAIL_RE);

  const hexAddress = isDefined(dottedTailMatch)
    ? `${dottedTailMatch[1]}${(
        (Number(dottedTailMatch[2]) << 8) |
        Number(dottedTailMatch[3])
      ).toString(16)}:${(
        (Number(dottedTailMatch[4]) << 8) |
        Number(dottedTailMatch[5])
      ).toString(16)}`
    : address;

  const [head, tail] = hexAddress.split('::');
  const headHextets = head === '' ? [] : head.split(':');
  const tailHextets = !isDefined(tail) || tail === '' ? [] : tail.split(':');
  const zeroHextets = Array<string>(
    8 - headHextets.length - tailHextets.length,
  ).fill('0');

  return [...headHextets, ...zeroHextets, ...tailHextets].flatMap((hextet) => {
    const value = parseInt(hextet, 16);

    return [value >> 8, value & 0xff];
  });
};

const bytesToIpv4 = ({
  bytes,
  byteIndexes,
}: {
  bytes: number[];
  byteIndexes: number[];
}): string => byteIndexes.map((byteIndex) => bytes[byteIndex]).join('.');

const areAllZero = (bytes: number[]): boolean =>
  bytes.every((byte) => byte === 0);

const extractEmbeddedIpv4Candidates = (address: string): string[] => {
  if (!isIPv6(address)) {
    return [];
  }

  const bytes = expandIpv6ToBytes(address);
  const lastThirtyTwoBits = bytesToIpv4({
    bytes,
    byteIndexes: [12, 13, 14, 15],
  });

  const isIpv4CompatibleOrMapped =
    areAllZero(bytes.slice(0, 10)) &&
    ((bytes[10] === 0 && bytes[11] === 0) ||
      (bytes[10] === 0xff && bytes[11] === 0xff));

  const isIpv4Translated =
    areAllZero(bytes.slice(0, 8)) &&
    bytes[8] === 0xff &&
    bytes[9] === 0xff &&
    areAllZero(bytes.slice(10, 12));

  const isWellKnownNat64 =
    bytes[0] === 0 &&
    bytes[1] === 0x64 &&
    bytes[2] === 0xff &&
    bytes[3] === 0x9b &&
    areAllZero(bytes.slice(4, 12));

  if (isIpv4CompatibleOrMapped || isIpv4Translated || isWellKnownNat64) {
    return [lastThirtyTwoBits];
  }

  const isLocalUseNat64 =
    bytes[0] === 0 &&
    bytes[1] === 0x64 &&
    bytes[2] === 0xff &&
    bytes[3] === 0x9b &&
    bytes[4] === 0 &&
    bytes[5] === 1;

  if (isLocalUseNat64) {
    return LOCAL_USE_NAT64_EMBEDDED_IPV4_BYTE_INDEXES.map((byteIndexes) =>
      bytesToIpv4({ bytes, byteIndexes }),
    );
  }

  if (bytes[0] === 0x20 && bytes[1] === 0x02) {
    return [bytesToIpv4({ bytes, byteIndexes: [2, 3, 4, 5] })];
  }

  return [];
};

export const matchesIpRanges = (
  ranges: BlockList,
  address: string,
): boolean => {
  if (address.includes(':')) {
    const embeddedIpv4Candidates = extractEmbeddedIpv4Candidates(address);

    if (
      embeddedIpv4Candidates.some((embeddedIpv4) => ranges.check(embeddedIpv4))
    ) {
      return true;
    }

    return ranges.check(address, 'ipv6');
  }

  const ipl = normalizeToLong(address);

  if (ipl < 0) {
    throw new Error('invalid ipv4 address');
  }

  return ranges.check(fromLong(ipl));
};
