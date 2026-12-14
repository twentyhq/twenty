import { type InboxPreferenceKey } from 'twenty-shared/ai';
import {
  type IconComponent,
  IconAt,
  IconBell,
  IconHandClick,
  IconMessage,
  IconUserCircle,
} from 'twenty-ui/icon';

export const INBOX_PREFERENCE_KEY_ICONS: Record<
  InboxPreferenceKey,
  IconComponent
> = {
  DIRECT_MESSAGE: IconMessage,
  MENTION: IconAt,
  ASSIGNED_INPUT: IconHandClick,
  ASSIGNED: IconUserCircle,
  FOLLOWED: IconBell,
};
