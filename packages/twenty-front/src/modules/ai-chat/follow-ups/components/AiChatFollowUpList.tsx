import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconTrash } from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';

import { AiChatFollowUpIcon } from '@/ai-chat/follow-ups/components/AiChatFollowUpIcon';
import { useDeleteAiChatFollowUp } from '@/ai-chat/follow-ups/hooks/useDeleteAiChatFollowUp';
import { useGetAiChatFollowUpSchedule } from '@/ai-chat/follow-ups/hooks/useGetAiChatFollowUpSchedule';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { type GetChatMessagesQuery } from '~/generated-metadata/graphql';

type AiChatFollowUpListProps = {
  threadId: string;
  followUps: GetChatMessagesQuery['chatFollowUps'];
};

export const AiChatFollowUpList = ({
  threadId,
  followUps,
}: AiChatFollowUpListProps) => {
  const { t } = useLingui();
  const { deleteAiChatFollowUp } = useDeleteAiChatFollowUp({ threadId });
  const { getAiChatFollowUpSchedule } = useGetAiChatFollowUpSchedule();

  return followUps.map((followUp) => (
    <ListItem
      key={followUp.id}
      startIcon={
        <ListItemIconContainer>
          <AiChatFollowUpIcon followUp={followUp} />
        </ListItemIconContainer>
      }
      description={getAiChatFollowUpSchedule(followUp)}
      descriptionPlacement="below"
      actionsPlacement="end"
      actions={
        <LightIconButton
          size="sm"
          aria-label={t`Remove follow-up`}
          onClick={() => deleteAiChatFollowUp(followUp.id)}
        >
          <IconTrash />
        </LightIconButton>
      }
    >
      {followUp.instructions}
    </ListItem>
  ));
};
