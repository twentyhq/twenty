import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const aiChatPreviewMetadataPermissionFamilyState = createAtomFamilyState<
  'allowed' | 'denied' | null,
  { draftId: string; sessionGeneration: string | null }
>({
  key: 'aiChatPreviewMetadataPermissionFamilyState',
  defaultValue: null,
});
