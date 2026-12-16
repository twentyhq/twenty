import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useState } from 'react';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';
import { useIcons } from 'twenty-ui/icon/provider';
import { isDefined } from 'twenty-shared/utils';
import { useTheme } from 'twenty-ui/theme';

import { AiChatApprovalReviewDeck } from '@/ai-chat/tool-calls/components/AiChatApprovalReviewDeck';
import { AiChatRecordApprovalDeckRecordChanges } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeckRecordChanges';
import { AiChatRecordApprovalReview } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalReview';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { useAnswerAiChatToolCall } from '@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall';
import { aiChatToolCallEditedArgumentsFamilyState } from '@/ai-chat/tool-calls/states/aiChatToolCallEditedArgumentsFamilyState';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { getAiChatRecordApprovalGroupId } from '@/ai-chat/tool-calls/utils/getAiChatRecordApprovalGroupId';
import { buildRejectedToolCallOutput } from '@/ai-chat/tool-calls/utils/buildRejectedToolCallOutput';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

type AiChatRecordApprovalDeckProps = {
  recordApprovals: AiChatPendingRecordApproval[];
  activeIndex: number;
  onActiveIndexChange?: (index: number) => void;
  hasApprovalComposer?: boolean;
};

export const AiChatRecordApprovalDeck = ({
  recordApprovals,
  activeIndex,
  onActiveIndexChange,
  hasApprovalComposer = false,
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
  const [skippedToolCallIds, setSkippedToolCallIds] = useState<string[]>([]);
  const store = useStore();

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
              arguments:
                store.get(
                  aiChatToolCallEditedArgumentsFamilyState.atomFamily({
                    toolCallId,
                  }),
                ) ?? undefined,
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
    const [{ toolCallId: singleToolCallId, proposal: singleProposal }] =
      groupRecordApprovals;

    if (
      recordCount === 1 &&
      singleProposal.template === 'recordUpdate' &&
      isDefined(singleProposal.recordId)
    ) {
      return {
        id: groupId,
        title: t`Update`,
        ariaLabel: title,
        titleAccessory: (
          <AiChatToolCallApprovalRecord
            objectNameSingular={objectNameSingular}
            recordId={singleProposal.recordId}
          />
        ),
        icon: <Icon size={theme.icon.size.md} />,
        approveLabel: singleProposal.toolLabel,
        denyLabel: t`Skip`,
        selectedCount: 1,
        skippedCount: 0,
        status: aiChatRecordApprovalAnsweringToolCallIds.includes(
          singleToolCallId,
        )
          ? ('running' as const)
          : ('pending' as const),
        content: (
          <AiChatRecordApprovalDeckRecordChanges
            key={singleToolCallId}
            toolCallId={singleToolCallId}
            objectNameSingular={objectNameSingular}
            proposedArguments={singleProposal.arguments}
            currentValues={singleProposal.currentValues}
            readonly={isAnswering}
          />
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

  const selectedRecordCount = recordApprovals.filter(
    ({ toolCallId }) => !skippedToolCallIds.includes(toolCallId),
  ).length;

  const getApproveAllLabel = () => {
    if (!hasSingleTemplate) {
      return t`Approve all ${selectedRecordCount}`;
    }

    if (firstTemplate === 'recordCreate') {
      return t`Create all ${selectedRecordCount}`;
    }

    if (firstTemplate === 'recordDelete') {
      return t`Delete all ${selectedRecordCount}`;
    }

    return t`Update all ${selectedRecordCount}`;
  };

  return (
    <AiChatApprovalReviewDeck
      cards={cards}
      activeIndex={activeIndex}
      onActiveIndexChange={onActiveIndexChange}
      hasExternalPager
      hasApprovalComposer={hasApprovalComposer}
      isHeightLimited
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
