import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconClock, IconRepeat, IconTrash } from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';

import { useDeleteAiChatFollowUp } from '@/ai-chat/follow-ups/hooks/useDeleteAiChatFollowUp';
import { useGetAiChatFollowUpSchedule } from '@/ai-chat/follow-ups/hooks/useGetAiChatFollowUpSchedule';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { type GetChatMessagesQuery } from '~/generated-metadata/graphql';

type AiChatFollowUpListProps = {
  threadId: string;
  followUps: GetChatMessagesQuery['chatSubscriptions'];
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
          {isDefined(followUp.cronPattern) ? (
            <IconRepeat size={16} />
          ) : (
            <IconClock size={16} />
          )}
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
