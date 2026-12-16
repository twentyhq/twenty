import {
  type IconComponent,
  IconAt,
  IconCheck,
  IconCircleDashed,
  IconHandClick,
  IconUserCircle,
  IconUserOff,
  IconUsers,
  IconZzz,
} from 'twenty-ui/icon';
import { type InboxThreadPresetFilter } from 'twenty-shared/ai';

export const INBOX_THREAD_PRESET_FILTER_ICONS: Record<
  InboxThreadPresetFilter,
  IconComponent
> = {
  active: IconCircleDashed,
  needsInput: IconHandClick,
  mentions: IconAt,
  assigned: IconUserCircle,
  assignedToAnyone: IconUsers,
  unassigned: IconUserOff,
  snoozed: IconZzz,
  done: IconCheck,
};
