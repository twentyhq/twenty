import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';
import { useIcons } from 'twenty-ui/icon/provider';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatApprovalReviewDeck } from '@/ai-chat/tool-calls/components/AiChatApprovalReviewDeck';
import { AiChatRecordApprovalReview } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalReview';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { AiChatToolCallApprovalRecordChanges } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChanges';
import { useAnswerAiChatToolCall } from '@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { getAiChatRecordApprovalGroupId } from '@/ai-chat/tool-calls/utils/getAiChatRecordApprovalGroupId';
import { buildRejectedToolCallOutput } from '@/ai-chat/tool-calls/utils/buildRejectedToolCallOutput';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

const StyledRecordChanges = styled.div`
  padding: ${themeCssVariables.spacing[1]};
`;

type AiChatRecordApprovalDeckProps = {
  recordApprovals: AiChatPendingRecordApproval[];
};

export const AiChatRecordApprovalDeck = ({
  recordApprovals,
}: AiChatRecordApprovalDeckProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { getIcon } = useIcons();
  const { objectMetadataItems } = useObjectMetadataItems();
  const { answerAiChatToolCall } = useAnswerAiChatToolCall();
  const { threadId } = useAiChatInstanceOrThrow();
  const [
    aiChatRecordApprovalAnsweringToolCallIds,
    setAiChatRecordApprovalAnsweringToolCallIds,
  ] = useAtomFamilyState(aiChatRecordApprovalAnsweringToolCallIdsFamilyState, {
    threadId,
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const [skippedToolCallIds, setSkippedToolCallIds] = useState<string[]>([]);
  const [editedArgumentsByToolCallId, setEditedArgumentsByToolCallId] =
    useState<Record<string, Record<string, unknown>>>({});

  const groupIds = [
    ...new Set(recordApprovals.map(getAiChatRecordApprovalGroupId)),
  ];
  const isAnswering = recordApprovals.some(({ toolCallId }) =>
    aiChatRecordApprovalAnsweringToolCallIds.includes(toolCallId),
  );

  const getGroupRecordApprovals = (groupId: string) =>
    recordApprovals.filter(
      (recordApproval) =>
        getAiChatRecordApprovalGroupId(recordApproval) === groupId,
    );

  const answerRecordApprovals = async ({
    groupIdsToAnswer,
    isDenied,
  }: {
    groupIdsToAnswer: string[];
    isDenied: boolean;
  }) => {
    const recordApprovalsToAnswer = groupIdsToAnswer.flatMap(
      getGroupRecordApprovals,
    );

    setAiChatRecordApprovalAnsweringToolCallIds(
      recordApprovalsToAnswer.map(({ toolCallId }) => toolCallId),
    );

    for (const { toolCallId, proposal } of recordApprovalsToAnswer) {
      const isApproved = !isDenied && !skippedToolCallIds.includes(toolCallId);
      const isAnswered = await answerAiChatToolCall({
        threadId,
        toolCallId,
        response: (isApproved
          ? {
              decision: 'approve',
              arguments: editedArgumentsByToolCallId[toolCallId],
            }
          : { decision: 'reject' }) satisfies ToolCallApprovalResponse,
        optimisticToolOutput: isApproved
          ? undefined
          : buildRejectedToolCallOutput({ proposal }),
      });

      if (!isAnswered) {
        setAiChatRecordApprovalAnsweringToolCallIds([]);

        return;
      }
    }
  };

  const cards = groupIds.map((groupId) => {
    const groupRecordApprovals = getGroupRecordApprovals(groupId);
    const { template, objectNameSingular } = groupRecordApprovals[0].proposal;
    const objectMetadataItem = objectMetadataItems.find(
      ({ nameSingular }) => nameSingular === objectNameSingular,
    );
    const toolCallIds = groupRecordApprovals.map(
      ({ toolCallId }) => toolCallId,
    );
    const selectedToolCallIds = toolCallIds.filter(
      (toolCallId) => !skippedToolCallIds.includes(toolCallId),
    );
    const recordCount = toolCallIds.length;
    const selectedCount = selectedToolCallIds.length;
    const objectLabel =
      (recordCount === 1
        ? objectMetadataItem?.labelSingular
        : objectMetadataItem?.labelPlural) ?? objectNameSingular;
    const { operation, title, approveLabel } = {
      recordCreate: {
        operation: 'create' as const,
        title: t`Create ${recordCount} ${objectLabel}`,
        approveLabel: t`Create ${selectedCount}`,
      },
      recordUpdate: {
        operation: 'update' as const,
        title: t`Update ${recordCount} ${objectLabel}`,
        approveLabel: t`Update ${selectedCount}`,
      },
      recordDelete: {
        operation: 'delete' as const,
        title: t`Delete ${recordCount} ${objectLabel}`,
        approveLabel: t`Delete ${selectedCount}`,
      },
    }[template];
    const Icon = getIcon(objectMetadataItem?.icon);
    const [singleRecordApproval] = groupRecordApprovals;
    const singleUpdate =
      recordCount === 1 &&
      singleRecordApproval.proposal.template === 'recordUpdate' &&
      isDefined(singleRecordApproval.proposal.recordId)
        ? {
            toolCallId: singleRecordApproval.toolCallId,
            proposal: singleRecordApproval.proposal,
            recordId: singleRecordApproval.proposal.recordId,
          }
        : undefined;

    if (isDefined(singleUpdate)) {
      return {
        id: groupId,
        title: t`Update`,
        titleAccessory: (
          <AiChatToolCallApprovalRecord
            objectNameSingular={objectNameSingular}
            recordId={singleUpdate.recordId}
          />
        ),
        icon: <Icon size={theme.icon.size.md} />,
        approveLabel: singleUpdate.proposal.toolLabel,
        denyLabel: t`Skip`,
        selectedCount: 1,
        skippedCount: 0,
        status: aiChatRecordApprovalAnsweringToolCallIds.includes(
          singleUpdate.toolCallId,
        )
          ? ('running' as const)
          : ('pending' as const),
        content: (
          <StyledRecordChanges>
            <AiChatToolCallApprovalRecordChanges
              toolCallId={singleUpdate.toolCallId}
              objectNameSingular={objectNameSingular}
              values={
                editedArgumentsByToolCallId[singleUpdate.toolCallId] ??
                singleUpdate.proposal.arguments
              }
              currentValues={singleUpdate.proposal.currentValues}
              readonly={isAnswering}
              onChange={(fieldName, value) =>
                setEditedArgumentsByToolCallId((currentEditedArguments) => ({
                  ...currentEditedArguments,
                  [singleUpdate.toolCallId]: {
                    ...(currentEditedArguments[singleUpdate.toolCallId] ??
                      singleUpdate.proposal.arguments),
                    [fieldName]: value,
                  },
                }))
              }
            />
          </StyledRecordChanges>
        ),
      };
    }

    return {
      id: groupId,
      title,
      icon: <Icon size={theme.icon.size.md} />,
      approveLabel,
      denyLabel: t`Skip`,
      isDestructive: operation === 'delete',
      selectedCount,
      skippedCount: recordCount - selectedCount,
      status: toolCallIds.some((toolCallId) =>
        aiChatRecordApprovalAnsweringToolCallIds.includes(toolCallId),
      )
        ? ('running' as const)
        : ('pending' as const),
      content: (
        <AiChatRecordApprovalReview
          objectNameSingular={objectNameSingular}
          operation={operation}
          label={title}
          recordApprovals={groupRecordApprovals}
          selectedToolCallIds={selectedToolCallIds}
          disabled={isAnswering}
          onSelectedToolCallIdsChange={(nextSelectedToolCallIds) =>
            setSkippedToolCallIds((currentSkippedToolCallIds) => [
              ...currentSkippedToolCallIds.filter(
                (toolCallId) => !toolCallIds.includes(toolCallId),
              ),
              ...toolCallIds.filter(
                (toolCallId) => !nextSelectedToolCallIds.includes(toolCallId),
              ),
            ])
          }
        />
      ),
    };
  });

  const [firstTemplate] = recordApprovals.map(
    ({ proposal }) => proposal.template,
  );
  const hasSingleTemplate = recordApprovals.every(
    ({ proposal }) => proposal.template === firstTemplate,
  );

  const getApproveAllLabel = (pendingCardCount: number) => {
    if (!hasSingleTemplate) {
      return t`Approve all ${pendingCardCount}`;
    }

    if (firstTemplate === 'recordCreate') {
      return t`Create all ${pendingCardCount}`;
    }

    if (firstTemplate === 'recordDelete') {
      return t`Delete all ${pendingCardCount}`;
    }

    return t`Update all ${pendingCardCount}`;
  };

  return (
    <AiChatApprovalReviewDeck
      cards={cards}
      activeIndex={Math.min(activeIndex, cards.length - 1)}
      onActiveIndexChange={setActiveIndex}
      onRequestApproval={(groupIdsToAnswer) =>
        void answerRecordApprovals({ groupIdsToAnswer, isDenied: false })
      }
      onDeny={(groupId) =>
        void answerRecordApprovals({
          groupIdsToAnswer: [groupId],
          isDenied: true,
        })
      }
      getApproveAllLabel={getApproveAllLabel}
      disabled={isAnswering}
    />
  );
};
