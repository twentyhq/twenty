import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconClock } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { AiChatFollowUpList } from '@/ai-chat/follow-ups/components/AiChatFollowUpList';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadFollowUpsFamilyState } from '@/ai-chat/states/server/aiChatThreadFollowUpsFamilyState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

const FOLLOW_UPS_DROPDOWN_WIDTH_PX = 320;

export const AiChatFollowUpsButton = () => {
  const { t } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const aiChatThreadFollowUps = useAtomFamilyStateValue(
    aiChatThreadFollowUpsFamilyState,
    { threadId },
  );

  if (!isNonEmptyArray(aiChatThreadFollowUps)) {
    return null;
  }

  const followUpCount = aiChatThreadFollowUps.length;

  return (
    <DropdownRoot dropdownId={`ai-chat-follow-ups-${threadId}`} type="panel">
      <Dropdown.Trigger
        render={
          <Button
            size="sm"
            variant="ghost"
            color="neutral"
            startIcon={<IconClock />}
            aria-label={t`Follow-ups, ${followUpCount} active`}
          />
        }
      >
        {followUpCount}
      </Dropdown.Trigger>
      <DropdownContent
        width={FOLLOW_UPS_DROPDOWN_WIDTH_PX}
        side="top"
        align="start"
        sideOffset={8}
        // the first control removes a follow-up, so Enter must not land on it
        initialFocus={false}
        aria-label={t`Follow-ups`}
      >
        <Dropdown.Header>{t`Follow-ups`}</Dropdown.Header>
        <Dropdown.Section>
          <AiChatFollowUpList
            threadId={threadId}
            followUps={aiChatThreadFollowUps}
          />
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
