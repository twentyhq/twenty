import { useLingui } from '@lingui/react/macro';
import { IconPlus } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { useIsMobile } from 'twenty-ui/utilities';

import { InboxLayoutDropdown } from '@/inbox/components/InboxLayoutDropdown';
import { InboxTriageCommandMenuItems } from '@/inbox/components/InboxTriageCommandMenuItems';
import { InboxViewHeading } from '@/inbox/components/InboxViewHeading';
import { useSwitchToNewAiChatInInboxChannel } from '@/inbox/hooks/useSwitchToNewAiChatInInboxChannel';
import { CommandMenuContextProvider } from '@/command-menu-item/contexts/CommandMenuContextProvider';
import { PinnedCommandMenuItemButtons } from '@/command-menu-item/display/components/PinnedCommandMenuItemButtons';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';

type InboxListHeaderProps = {
  selectedThreadCount: number;
  isSecondaryPaneShown: boolean;
};

export const InboxListHeader = ({
  selectedThreadCount,
  isSecondaryPaneShown,
}: InboxListHeaderProps) => {
  const { t } = useLingui();
  const isMobile = useIsMobile();
  const { switchToNewAiChat } = useSwitchToNewAiChatInInboxChannel({
    shouldOpenInFullPage: true,
  });
  const { resetRecordSelection } = useResetRecordSelection();

  const handleNewChat = () => {
    resetRecordSelection();
    switchToNewAiChat();
  };

  return (
    <PageCardHeader
      title={<InboxViewHeading selectedThreadCount={selectedThreadCount} />}
      actionButton={
        selectedThreadCount > 0 ? (
          <>
            <CommandMenuContextProvider
              displayType="button"
              containerType={CommandMenuItemContainerType.IndexPageHeader}
            >
              <InboxTriageCommandMenuItems>
                <PinnedCommandMenuItemButtons />
              </InboxTriageCommandMenuItems>
            </CommandMenuContextProvider>
            <SidePanelToggleButton />
          </>
        ) : (
          <>
            {!isMobile && <InboxLayoutDropdown />}
            <Button
              size="sm"
              variant="solid"
              color="accent"
              startIcon={<IconPlus />}
              onClick={handleNewChat}
            >
              {t`New chat`}
            </Button>
            {!isSecondaryPaneShown && <SidePanelToggleButton />}
          </>
        )
      }
    />
  );
};
