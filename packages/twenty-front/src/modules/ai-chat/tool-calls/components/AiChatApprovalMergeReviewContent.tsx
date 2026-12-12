import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconArrowMerge, IconSettings } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Tabs } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { type AiChatApprovalMergePair } from '@/ai-chat/tool-calls/types/AiChatApprovalMergePair';
import { MergePrioritySettings } from '@/object-record/record-merge/components/MergePrioritySettings';
import { getPositionNumberIcon } from '@/object-record/record-merge/utils/getPositionNumberIcon';
import { getPositionWordLabel } from '@/object-record/record-merge/utils/getPositionWordLabel';
import { TabList } from '@/ui/layout/tab-list/components/TabList';
import { TabListRoot } from '@/ui/layout/tab-list/components/TabListRoot';
import { type SingleTabProps } from '@/ui/layout/tab-list/types/SingleTabProps';

const MERGE_REVIEW_HEADER_HEIGHT = 40;
const SOURCE_TAB_VALUES = ['first', 'second'] as const;
const MERGE_TAB_VALUES = ['preview', ...SOURCE_TAB_VALUES, 'settings'] as const;

const StyledReview = styled.div`
  margin: calc(-1 * ${themeCssVariables.spacing[2]});
  min-width: 0;
`;

const StyledHeader = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  min-height: ${MERGE_REVIEW_HEADER_HEIGHT}px;
  padding: 0 ${themeCssVariables.spacing[3]};
`;

const StyledName = styled.div`
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  font-size: ${themeCssVariables.font.size.lg};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  min-width: 0;
  overflow-wrap: anywhere;
`;

const StyledSubtitle = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.md};
  overflow-wrap: anywhere;
`;

const StyledTabs = styled.div`
  padding: 0 ${themeCssVariables.spacing[3]};
`;

const StyledContent = styled.div`
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledFields = styled.div`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  min-width: 0;
  padding: ${themeCssVariables.spacing[1]};
`;

type AiChatApprovalMergeReviewContentProps = {
  pair: Pick<
    AiChatApprovalMergePair,
    'id' | 'sources' | 'priorityRecordId' | 'activeTab' | 'preview'
  >;
  onTabChange: (tab: AiChatApprovalMergePair['activeTab']) => void;
  onPriorityRecordChange: (recordId: string) => void;
  disabled?: boolean;
};

export const AiChatApprovalMergeReviewContent = ({
  pair,
  onTabChange,
  onPriorityRecordChange,
  disabled = false,
}: AiChatApprovalMergeReviewContentProps) => {
  const { t } = useLingui();
  const priorityRecordIndex = pair.sources.findIndex(
    ({ id }) => id === pair.priorityRecordId,
  );
  const priorityRecord = pair.sources[priorityRecordIndex];
  const displayedRecord = {
    preview: priorityRecord,
    first: pair.sources[0],
    second: pair.sources[1],
    settings: priorityRecord,
  }[pair.activeTab];

  const tabListInstanceId = `ai-chat-merge-review-${pair.id}`;
  const tabs: SingleTabProps[] = [
    { id: 'preview', title: t`Merge preview`, Icon: IconArrowMerge },
    ...pair.sources.map((_, index) => ({
      id: SOURCE_TAB_VALUES[index],
      title: getPositionWordLabel(index),
      Icon: getPositionNumberIcon(index),
    })),
    { id: 'settings', title: t`Settings`, Icon: IconSettings },
  ];

  const handleTabChange = (tabId: string) => {
    const tab = MERGE_TAB_VALUES.find((value) => value === tabId);

    if (isDefined(tab)) {
      onTabChange(tab);
    }
  };

  return (
    <StyledReview>
      <StyledHeader>
        {isDefined(displayedRecord) && (
          <>
            <Avatar
              name={displayedRecord.name}
              src={displayedRecord.avatarUrl}
              icon={displayedRecord.avatarIcon}
              shape="square"
              size="lg"
            />
            <StyledName>{displayedRecord.name}</StyledName>
            <StyledSubtitle>{displayedRecord.subtitle}</StyledSubtitle>
          </>
        )}
      </StyledHeader>
      <TabListRoot componentInstanceId={tabListInstanceId}>
        <StyledTabs>
          <TabList
            aria-label={t`Merge review tabs`}
            tabs={tabs}
            behaveAsLinks={false}
            componentInstanceId={tabListInstanceId}
            defaultActiveTabId={pair.activeTab}
            onChangeTab={handleTabChange}
          />
        </StyledTabs>
        <Tabs.Panel value="preview">
          {isDefined(priorityRecord) && (
            <StyledContent>
              <StyledFields>{pair.preview}</StyledFields>
            </StyledContent>
          )}
        </Tabs.Panel>
        {pair.sources.map((source, index) => (
          <Tabs.Panel key={source.id} value={SOURCE_TAB_VALUES[index]}>
            <StyledContent>
              <StyledFields>{source.content}</StyledFields>
            </StyledContent>
          </Tabs.Panel>
        ))}
        <Tabs.Panel value="settings">
          <StyledContent>
            <MergePrioritySettings
              selectedRecordCount={pair.sources.length}
              priorityRecordIndex={priorityRecordIndex}
              onPriorityRecordIndexChange={(index) => {
                const source = pair.sources[index];

                if (isDefined(source)) {
                  onPriorityRecordChange(source.id);
                }
              }}
              dropdownId={`merge-review-priority-${pair.id}`}
              disabled={disabled}
            />
          </StyledContent>
        </Tabs.Panel>
      </TabListRoot>
    </StyledReview>
  );
};
