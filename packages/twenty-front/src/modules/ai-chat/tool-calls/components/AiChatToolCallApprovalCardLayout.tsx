import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { type IconComponent } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { useAiChatAskCardFieldFocus } from '@/ai-chat/tool-calls/hooks/useAiChatAskCardFieldFocus';

type AiChatToolCallApprovalCardLayoutProps = {
  title: string;
  Icon?: IconComponent;
  hint?: string;
  actions: ReactNode;
  children: ReactNode;
  isContentBoxed?: boolean;
};

export const AiChatToolCallApprovalCardLayout = ({
  title,
  Icon,
  hint,
  actions,
  children,
  isContentBoxed = true,
}: AiChatToolCallApprovalCardLayoutProps) => {
  const theme = useTheme();
  const { handleFieldFocus, handleFieldBlur } = useAiChatAskCardFieldFocus();

  return (
    <ApprovalCard
      data-blocking-tool-card
      title={title}
      icon={isDefined(Icon) ? <Icon size={theme.icon.size.md} /> : undefined}
      hint={
        isDefined(hint) ? <TextWithChatReferences text={hint} /> : undefined
      }
      actions={actions}
      contentVariant={isContentBoxed ? 'boxed' : 'plain'}
      onFocus={handleFieldFocus}
      onBlur={handleFieldBlur}
    >
      {children}
    </ApprovalCard>
  );
};
