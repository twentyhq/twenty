import { createContext } from 'react';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { type View } from '@/views/types/View';
import { type ViewFilter } from '@/views/types/ViewFilter';

export const InboxViewContext = createContext<
  | {
      views: View[];
      currentView: View;
      channel?: Pick<AiChatChannel, 'id' | 'name'>;
      channelFilter?: ViewFilter;
    }
  | undefined
>(undefined);
