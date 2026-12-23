import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';

export type SearchResultItem = {
  id: string;
  label: string;
  objectNameSingular: string;
  recordId: string;
  imageUrl?: string | null;
  avatarGlyph?: RecordAvatarGlyph;
  objectLabel: string;
  avatarShape: 'square' | 'circle';
};
