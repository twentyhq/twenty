import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { formatAiChatTokens } from '@/ai-chat/usage/utils/formatAiChatTokens';
import { FloatingPortal, useTransitionStyles } from '@floating-ui/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ComponentProps, useContext, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { isDefined } from 'twenty-shared/utils';
import { MetricRow } from 'twenty-ui/components/data-display';
import { LightIconButton } from 'twenty-ui/components/input';
import { ProgressRing } from 'twenty-ui/primitives/feedback';
import { Button } from 'twenty-ui/primitives/input';
import { IconWindow, IconGauge, IconUser } from 'twenty-ui/icon';
import { Separator } from 'twenty-ui/primitives/layout';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatComposerActionsRowContext } from '@/ai-chat/contexts/AiChatComposerActionsRowContext';
import { AiChatContextChatDetails } from '@/ai-chat/usage/components/AiChatContextChatDetails';
import { AiChatContextUsageDetails } from '@/ai-chat/usage/components/AiChatContextUsageDetails';
import { AiChatUsageMetricRow } from '@/ai-chat/usage/components/AiChatUsageMetricRow';
import { useAiChatHoverCard } from '@/ai-chat/hooks/useAiChatHoverCard';
import { useAiChatUsage } from '@/ai-chat/usage/hooks/useAiChatUsage';
import { useAiChatUserCreditsUsage } from '@/ai-chat/usage/hooks/useAiChatUserCreditsUsage';
import { useAiModelTiers } from '@/ai/hooks/useAiModelTiers';
import { useWorkspaceAiModelTiers } from '@/ai/hooks/useWorkspaceAiModelTiers';
import { useIsWorkspaceSetupChat } from '@/ai-chat/hooks/useIsWorkspaceSetupChat';
import { aiChatThreadUsageFamilySelector } from '@/ai-chat/usage/states/selectors/aiChatThreadUsageFamilySelector';
import { aiChatUserSelectedModelTierState } from '@/ai-chat/states/aiChatUserSelectedModelTierState';
import { getUsageLimitRingColor } from '@/settings/billing/utils/getUsageLimitRingColor';
import { StyledInformationCard } from '@/ui/layout/information-card/components/StyledInformationCard';
import { StyledInformationCardPortalLayer } from '@/ui/layout/information-card/components/StyledInformationCardPortalLayer';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { formatNumber } from '@/localization/utils/formatNumber';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

const StyledCard = styled(StyledInformationCard)`
  container-type: inline-size;
  width: 400px;
`;

const StyledFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  padding-top: ${themeCssVariables.spacing[1]};
`;

export const AiChatContextUsageButton = () => {
  const { t } = useLingui();
  const theme = useTheme();

  const shouldReduceMotion = useReducedMotion();

  const [showDetails, setShowDetails] = useState(false);

  const [isOverflowOpen, setIsOverflowOpen] = useState(false);

  const composerActionsRow = useContext(AiChatComposerActionsRowContext);

  const {
    isOpen,
    close,
    context,
    refs,
    floatingStyles,
    getReferenceProps,
    getFloatingProps,
  } = useAiChatHoverCard({
    placement: 'top-start',
    role: 'dialog',
    onOpen: () => {
      setIsOverflowOpen(false);
      setShowDetails(false);
    },
    shouldStayOpen: isOverflowOpen,
    boundary: composerActionsRow,
  });

  const closeCard = () => {
    setIsOverflowOpen(false);
    close();
  };

  const handleOverflowOpenChange: ComponentProps<
    typeof AiChatContextChatDetails
  >['onOverflowOpenChange'] = (nextOpen, eventDetails) => {
    setIsOverflowOpen(nextOpen);

    const target = eventDetails.event.target;
    const isPressInsideCard =
      target instanceof Node &&
      ((refs.floating.current?.contains(target) ?? false) ||
        (refs.domReference.current?.contains(target) ?? false));

    if (
      !nextOpen &&
      eventDetails.reason === 'outside-press' &&
      !isPressInsideCard
    ) {
      closeCard();
    }
  };

  const { threadId } = useAiChatInstanceOrThrow();

  const aiChatThreadUsage = useAtomFamilySelectorValue(
    aiChatThreadUsageFamilySelector,
    {
      threadId,
    },
  );

  const tiers = useAiModelTiers();

  const { chatTier } = useWorkspaceAiModelTiers();

  const aiChatUserSelectedModelTier = useAtomStateValue(
    aiChatUserSelectedModelTierState,
  );

  const isWorkspaceSetupChat = useIsWorkspaceSetupChat();

  const modelTier =
    aiChatUserSelectedModelTier ?? (isWorkspaceSetupChat ? 'fast' : chatTier);

  const contextWindow =
    aiChatThreadUsage?.contextWindowTokens ??
    tiers.find(({ tier }) => tier === modelTier)?.model?.contextWindowTokens ??
    0;

  const conversationSize = aiChatThreadUsage?.conversationSize ?? 0;

  const percentage =
    contextWindow > 0
      ? Math.min(100, Math.max(0, (conversationSize / contextWindow) * 100))
      : 0;

  const formattedPercentage = formatNumber(percentage, { decimals: 1 });

  const formattedConversationSize = formatAiChatTokens(conversationSize);

  const formattedContextWindow = formatAiChatTokens(contextWindow);

  const contextWindowRingColor = getUsageLimitRingColor({
    consumedPercentage: percentage,
    isExhausted: percentage >= 100,
  });

  const {
    usage: creditUsage,
    loading,
    error,
  } = useAiChatUsage({
    skip: !isOpen || isWorkspaceSetupChat,
    fetchPolicy: 'network-only',
  });

  const { userCreditsUsage } = useAiChatUserCreditsUsage({
    skip: !isOpen || isWorkspaceSetupChat,
  });

  const isPaidByWorkspaceCredits =
    !isDefined(userCreditsUsage) ||
    (userCreditsUsage.isExhausted &&
      userCreditsUsage.isFallingBackToWorkspaceCredits);

  const isAiLimitCharged =
    creditUsage?.kind === 'limit' && !userCreditsUsage?.isExhausted;

  const { isMounted, styles: transitionStyles } = useTransitionStyles(context, {
    duration: shouldReduceMotion ? 0 : { open: 150, close: 100 },
    initial: { opacity: 0 },
  });

  return (
    <>
      <LightIconButton
        size="sm"
        ref={refs.setReference}
        type="button"
        aria-label={
          contextWindow > 0
            ? t`Context and usage, ${formattedPercentage}% of context window used`
            : t`Context and usage, context window unavailable`
        }
        // oxlint-disable-next-line react/jsx-props-no-spreading
        {...getReferenceProps()}
      >
        <ProgressRing
          value={percentage}
          aria-hidden
          barColor={contextWindowRingColor}
          render={<span />}
        />
      </LightIconButton>
      {isMounted && (
        <FloatingPortal>
          <StyledInformationCardPortalLayer
            data-floating-ui-viewport
            ref={refs.setFloating}
            style={floatingStyles}
            aria-label={t`Context and usage`}
            // oxlint-disable-next-line react/jsx-props-no-spreading
            {...getFloatingProps()}
          >
            <StyledCard style={transitionStyles}>
              <AiChatContextChatDetails
                onOverflowOpenChange={handleOverflowOpenChange}
                onRecordOpen={closeCard}
              />
              <MetricRow
                startIcon={<IconWindow size={theme.icon.size.sm} />}
                progress={percentage}
                value={
                  contextWindow > 0
                    ? `(${formattedConversationSize}/${formattedContextWindow}) ${formattedPercentage}%`
                    : t`Not available`
                }
                progressValueText={
                  contextWindow > 0
                    ? t`${formattedPercentage}% used, ${formattedConversationSize} of ${formattedContextWindow} tokens`
                    : undefined
                }
                progressColor={contextWindowRingColor}
              >
                {t`Context window`}
              </MetricRow>
              {!isPaidByWorkspaceCredits && (
                <AiChatUsageMetricRow
                  Icon={IconUser}
                  label={t`Personal usage`}
                  tooltip={t`Your own AI usage, separate from the workspace credits`}
                  usage={userCreditsUsage}
                />
              )}
              {!isWorkspaceSetupChat &&
                (isPaidByWorkspaceCredits || isAiLimitCharged) && (
                  <AiChatUsageMetricRow
                    Icon={IconGauge}
                    label={t`Usage`}
                    usage={creditUsage}
                    isLoading={loading}
                    hasError={isDefined(error)}
                  />
                )}
              {showDetails && <AiChatContextUsageDetails />}
              {isDefined(aiChatThreadUsage) && (
                <>
                  <Separator />
                  <StyledFooter>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowDetails(!showDetails)}
                    >
                      {showDetails ? t`Less` : t`More`}
                    </Button>
                  </StyledFooter>
                </>
              )}
            </StyledCard>
          </StyledInformationCardPortalLayer>
        </FloatingPortal>
      )}
    </>
  );
};
