import { isNonEmptyString } from '@sniptt/guards';
import { useNavigate } from 'react-router-dom';
import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { useIsAiChatArtifactSurface } from '@/ai-chat/hooks/useIsAiChatArtifactSurface';
import { useOpenSettingsPage } from '@/ai-chat/message-content/hooks/useOpenSettingsPage';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useOpenRoutedPageInSidePanel } from '@/side-panel/routing/hooks/useOpenRoutedPageInSidePanel';

export const useChatReferenceClickHandler = () => {
  const isAiChatArtifactSurface = useIsAiChatArtifactSurface();
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { openRoutedPageInSidePanel } = useOpenRoutedPageInSidePanel();
  const navigate = useNavigate();
  const { openSettingsPage } = useOpenSettingsPage();

  const getChatReferenceClickHandler = ({
    reference,
    path,
  }: {
    reference: ChatReferenceIdentity;
    path: string;
  }): (() => void) | undefined => {
    switch (reference.kind) {
      case 'object':
      case 'field':
      case 'role':
      case 'app':
      case 'skill':
        return () => openSettingsPage(path);
      case 'record': {
        if (!isAiChatArtifactSurface) {
          return undefined;
        }

        const [, tab] = path.split('#');

        return () =>
          openRecordInSidePanel({
            recordId: reference.recordId,
            objectNameSingular: reference.objectNameSingular,
            tab: isNonEmptyString(tab) ? tab : undefined,
          });
      }
      case 'records':
      case 'view': {
        if (!isAiChatArtifactSurface) {
          return undefined;
        }

        return () => {
          if (!isDefined(openRoutedPageInSidePanel({ path }))) {
            navigate(path);
          }
        };
      }
      case 'tool':
        return undefined;
      default:
        return assertUnreachable(reference);
    }
  };

  return { getChatReferenceClickHandler };
};
