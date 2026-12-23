import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';

export type MentionSearchResult = {
  recordId: string;
  objectNameSingular: string;
  objectLabelSingular: string;
  objectLabelPlural: string;
  label: string;
  imageUrl: string;
  avatarGlyph?: RecordAvatarGlyph;
};
