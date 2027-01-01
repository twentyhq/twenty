import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const creditOneTimeTopUpIdempotencyKeyState = createAtomState<{
  creditAmount: number;
  idempotencyKey: string;
} | null>({
  key: 'billing/creditOneTimeTopUpIdempotencyKeyState',
  defaultValue: null,
});
