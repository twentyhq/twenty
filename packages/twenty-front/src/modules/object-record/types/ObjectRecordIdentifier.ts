import { type RecordAvatarIcon } from '@/object-record/types/RecordAvatarIcon';
import { type AvatarShape } from 'twenty-ui/primitives/data-display';
export type ObjectRecordIdentifier = {
  id: string;
  name: string;
  avatarUrl?: string;
  avatarShape?: AvatarShape | null;
  avatarIcon?: RecordAvatarIcon;
  linkToShowPage?: string;
};
