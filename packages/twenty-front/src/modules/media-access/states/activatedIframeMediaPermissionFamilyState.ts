import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { type IframeMediaPermission } from 'twenty-shared/types';

export const activatedIframeMediaPermissionFamilyState = createAtomFamilyState<
  IframeMediaPermission | null,
  { ownerId: string; origin: string | null }
>({
  key: 'activatedIframeMediaPermissionFamilyState',
  defaultValue: null,
});
