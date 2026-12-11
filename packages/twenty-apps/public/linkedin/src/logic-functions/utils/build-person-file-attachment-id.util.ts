import { createHash } from 'node:crypto';

// Name-based UUID (v5 layout): concurrent or repeated imports of a file target one record
export const buildPersonFileAttachmentId = ({
  sourceKey,
  personId,
}: {
  sourceKey: string;
  personId: string;
}): string => {
  const hex = createHash('sha256')
    .update(`${sourceKey}:${personId}`)
    .digest('hex');
  const variant = ((Number.parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
};
