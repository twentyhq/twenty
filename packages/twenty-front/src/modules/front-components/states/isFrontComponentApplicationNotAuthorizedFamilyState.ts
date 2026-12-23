import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

// set when the server refuses the application's token, so the caller's widgets show why
export const isFrontComponentApplicationNotAuthorizedFamilyState =
  createAtomFamilyState<boolean, string | null>({
    key: 'isFrontComponentApplicationNotAuthorizedFamilyState',
    defaultValue: false,
  });
