import { type RecordAvatarIcon } from '@/object-record/types/RecordAvatarIcon';
import { type AvatarShape } from 'twenty-ui/primitives/data-display';
export type RecordChipData = {
  recordId: string;
  name: string;
  avatarShape: AvatarShape;
  avatarUrl: string;
  avatarIcon?: RecordAvatarIcon;
  isLabelIdentifier: boolean;
  objectNameSingular: string;
};
