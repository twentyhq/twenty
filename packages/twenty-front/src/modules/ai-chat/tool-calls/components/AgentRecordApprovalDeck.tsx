import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';
import { useIcons } from 'twenty-ui/icon/provider';
import { useTheme } from 'twenty-ui/theme';

import { AgentApprovalReviewDeck } from '@/ai-chat/tool-calls/components/AgentApprovalReviewDeck';
import { AgentRecordApprovalReview } from '@/ai-chat/tool-calls/components/AgentRecordApprovalReview';
import { useAnswerAiChatToolCall } from '@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { getAiChatRecordApprovalGroupId } from '@/ai-chat/tool-calls/utils/getAiChatRecordApprovalGroupId';
import { buildRejectedToolCallOutput } from '@/ai-chat/tool-calls/utils/buildRejectedToolCallOutput';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

type AgentRecordApprovalDeckProps = {
  recordApprovals: AiChatPendingRecordApproval[];
};

export const AgentRecordApprovalDeck = ({
  recordApprovals,
}: AgentRecordApprovalDeckProps) => {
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
        response: {
          decision: isApproved ? 'approve' : 'reject',
        } satisfies ToolCallApprovalResponse,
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

    return {
      id: groupId,
      title,
      icon: <Icon size={theme.icon.size.md} />,
      approveLabel,
      isDestructive: operation === 'delete',
      selectedCount,
      skippedCount: recordCount - selectedCount,
      status: toolCallIds.some((toolCallId) =>
        aiChatRecordApprovalAnsweringToolCallIds.includes(toolCallId),
      )
        ? ('running' as const)
        : ('pending' as const),
      content: (
        <AgentRecordApprovalReview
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

  return (
    <AgentApprovalReviewDeck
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
      disabled={isAnswering}
    />
  );
};
