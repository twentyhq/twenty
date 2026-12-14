import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

import { type ChatAttachmentDocumentPreview } from '@/chat/types/ChatAttachmentDocumentPreview';

export const chatAttachmentDocumentPreviewFamilyState = createAtomFamilyState<
  ChatAttachmentDocumentPreview | null | undefined,
  { cacheKey: string }
>({
  key: 'chatAttachmentDocumentPreviewFamilyState',
  defaultValue: undefined,
});
