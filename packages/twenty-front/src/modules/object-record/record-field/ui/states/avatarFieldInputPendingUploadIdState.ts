import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

type AvatarFieldInputPendingUploadIdStateKey = {
  recordId: string;
  fieldName: string;
};

export const avatarFieldInputPendingUploadIdState = createAtomFamilyState<
  string | null,
  AvatarFieldInputPendingUploadIdStateKey
>({
  key: 'avatarFieldInputPendingUploadIdState',
  defaultValue: null,
});
