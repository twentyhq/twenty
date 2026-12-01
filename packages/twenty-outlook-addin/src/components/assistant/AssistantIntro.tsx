import { IconInbox, IconSparkles } from 'twenty-ui/icon';

import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { type InboxContext } from '../../types/InboxContext';
import { type SkillChip } from '../../types/SkillChip';
import { getInboxSkillChips } from '../../utils/getInboxSkillChips';
import { getSkillChips } from '../../utils/getSkillChips';
import { EmptyState } from '../EmptyState';
import { SkillChips } from './SkillChips';

type AssistantIntroProps = {
  inboxContext: Pick<InboxContext, 'title'> | null;
  isDisabled: boolean;
  onSelectSkillChip: (skillChip: SkillChip) => void;
};

export const AssistantIntro = ({
  inboxContext,
  isDisabled,
  onSelectSkillChip,
}: AssistantIntroProps) => {
  const isInboxConversation = isDefined(inboxContext);

  return (
    <div className="assistant-intro">
      {isInboxConversation ? (
        <EmptyState
          icon={<IconInbox />}
          title={inboxContext.title ?? i18n._('Untitled chat')}
          description={i18n._(
            'Ask your Twenty agent about this Inbox conversation. The open email is left out.',
          )}
        />
      ) : (
        <EmptyState
          icon={<IconSparkles />}
          title={i18n._('Assistant')}
          description={i18n._(
            'Ask your Twenty agent about this email and its sender.',
          )}
        />
      )}
      <SkillChips
        skillChips={
          isInboxConversation ? getInboxSkillChips() : getSkillChips()
        }
        isDisabled={isDisabled}
        onSelect={onSelectSkillChip}
      />
    </div>
  );
};
