import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatThreadActivityTime } from '@/ai-chat/threads/components/AiChatThreadActivityTime';
import { AiChatThreadSubtitle } from '@/ai-chat/threads/components/AiChatThreadSubtitle';
import { AiChatThreadTitle } from '@/ai-chat/threads/components/AiChatThreadTitle';
import { useAiChatThreadDisplayLabel } from '@/ai-chat/threads/hooks/useAiChatThreadDisplayLabel';
import { INBOX_SELECTION_PILE_MAX_CARDS } from '@/inbox/constants/InboxSelectionPileMaxCards';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';

const StyledPile = styled.div`
  display: flex;
  flex-direction: column;
  max-width: 480px;
  width: 100%;
`;

const StyledCard = styled.div<{ $depth: number }>`
  align-items: flex-start;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow: ${themeCssVariables.boxShadow.light};
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  isolation: isolate;
  margin: 0 calc(${themeCssVariables.spacing[3]} * ${({ $depth }) => $depth});
  padding: ${themeCssVariables.spacing[4]};
  text-align: left;

  & + & {
    margin-top: calc(-1 * ${themeCssVariables.spacing[8]});
  }
`;

const StyledLeading = styled.div`
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  padding-top: ${themeCssVariables.spacing['0.5']};
  width: ${themeCssVariables.spacing[7]};
`;

const StyledContent = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
`;

const StyledHeading = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

type InboxSelectionPileCardProps = {
  thread: AiChatThreadRecord;
  depth: number;
};

const InboxSelectionPileCard = ({
  thread,
  depth,
}: InboxSelectionPileCardProps) => {
  const { t } = useLingui();
  const displayLabel = useAiChatThreadDisplayLabel({
    thread,
    fallbackLabel: t`Untitled`,
  });

  return (
    <StyledCard $depth={depth}>
      <StyledLeading>
        <Avatar
          name={displayLabel}
          colorSeed={thread.id}
          size="lg"
          shape="circle"
        />
      </StyledLeading>
      <StyledContent>
        <StyledHeading>
          <AiChatThreadTitle thread={thread} displayLabel={displayLabel} />
          <AiChatThreadActivityTime thread={thread} />
        </StyledHeading>
        <AiChatThreadSubtitle thread={thread} />
      </StyledContent>
    </StyledCard>
  );
};

type InboxSelectionPileProps = {
  threads: AiChatThreadRecord[];
};

export const InboxSelectionPile = ({ threads }: InboxSelectionPileProps) => {
  const pileThreads = threads.slice(0, INBOX_SELECTION_PILE_MAX_CARDS);

  return (
    <StyledPile aria-hidden>
      {pileThreads.map((thread, index) => (
        <InboxSelectionPileCard
          key={thread.id}
          thread={thread}
          depth={pileThreads.length - 1 - index}
        />
      ))}
    </StyledPile>
  );
};
