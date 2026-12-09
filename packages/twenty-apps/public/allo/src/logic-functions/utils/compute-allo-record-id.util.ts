import { createHash } from 'crypto';

// The same Allo call always maps to the same record ids, so repeated or
// concurrent webhooks converge on one row through the primary key.
export const computeAlloRecordId = (seed: string): string => {
  const bytes = createHash('sha256').update(`allo:${seed}`).digest();

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hexadecimalValue = bytes.subarray(0, 16).toString('hex');

  return `${hexadecimalValue.slice(0, 8)}-${hexadecimalValue.slice(8, 12)}-${hexadecimalValue.slice(12, 16)}-${hexadecimalValue.slice(16, 20)}-${hexadecimalValue.slice(20)}`;
};

export const computeAlloCallId = (alloCallId: string): string =>
  computeAlloRecordId(`call:${alloCallId}`);

export const computeAlloCallParticipantId = ({
  alloCallId,
  role,
}: {
  alloCallId: string;
  role: 'FROM' | 'TO';
}): string => computeAlloRecordId(`call-participant:${alloCallId}:${role}`);

export const computeAlloCallTargetId = ({
  alloCallId,
  personId,
}: {
  alloCallId: string;
  personId: string;
}): string => computeAlloRecordId(`call-target:${alloCallId}:${personId}`);
