import { useContext, type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Chip } from 'twenty-ui/primitives/data-display';

import { StyledChatReferenceChipContainer } from '@/ai-chat/message-content/components/StyledChatReferenceChipContainer';
import { ChatReferenceNavigationEnabledContext } from '@/ai-chat/message-content/contexts/ChatReferenceNavigationEnabledContext';
import { getChipLabel } from '@/ui/field/display/utils/getChipLabel';
import { LinkChip } from '@/ui/navigation/link/components/LinkChip/LinkChip';

type ChatLinkChipProps = {
  label: string;
  startElement: ReactNode;
  to?: string;
  onClick?: () => void;
};

export const ChatLinkChip = ({
  label,
  startElement,
  to,
  onClick,
}: ChatLinkChipProps) => {
  const isNavigationEnabled = useContext(ChatReferenceNavigationEnabledContext);
  const chipLabel = getChipLabel(label).content;

  return (
    <StyledChatReferenceChipContainer>
      {isDefined(to) && isNavigationEnabled ? (
        <LinkChip
          to={to}
          onClick={onClick}
          variant="soft"
          startElement={startElement}
        >
          {chipLabel}
        </LinkChip>
      ) : (
        <Chip variant="soft" startElement={startElement}>
          {chipLabel}
        </Chip>
      )}
    </StyledChatReferenceChipContainer>
  );
};
