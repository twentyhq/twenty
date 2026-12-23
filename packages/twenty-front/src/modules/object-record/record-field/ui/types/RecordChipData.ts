import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';
import { type AvatarShape } from 'twenty-ui/primitives/data-display';
export type RecordChipData = {
  recordId: string;
  name: string;
  avatarShape: AvatarShape;
  avatarUrl: string;
  avatarGlyph?: RecordAvatarGlyph;
  isLabelIdentifier: boolean;
  objectNameSingular: string;
};
