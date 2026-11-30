import { isNonEmptyArray } from 'twenty-shared/utils';

import { type BrowsingContext } from '@/ai-chat/types/BrowsingContext';
import { type AiChatFormContext } from '@/ai-chat/types/AiChatFormContext';

export const buildSettingsPageBrowsingContext = ({
  path,
  forms,
  isFormContextEnabled,
}: {
  path: string;
  forms: AiChatFormContext[];
  isFormContextEnabled: boolean;
}): BrowsingContext => {
  if (!isFormContextEnabled || !isNonEmptyArray(forms)) {
    return { type: 'settingsPage', path };
  }

  return { type: 'settingsPage', path, forms };
};
