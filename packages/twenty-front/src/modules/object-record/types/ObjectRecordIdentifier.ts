import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';
import { type AvatarShape } from 'twenty-ui/primitives/data-display';
export type ObjectRecordIdentifier = {
  id: string;
  name: string;
  avatarUrl?: string;
  avatarShape?: AvatarShape | null;
  avatarGlyph?: RecordAvatarGlyph;
  linkToShowPage?: string;
};
