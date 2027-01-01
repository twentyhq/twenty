import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

type AvatarFieldInputHeldColorsStateKey = {
  recordId: string;
  fieldName: string;
};

export const avatarFieldInputHeldColorsState = createAtomFamilyState<
  Partial<Pick<FieldAvatarValue, 'iconColor' | 'backgroundColor'>>,
  AvatarFieldInputHeldColorsStateKey
>({
  key: 'avatarFieldInputHeldColorsState',
  defaultValue: {},
});
