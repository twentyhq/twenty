import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';
import { ThinkingOrbitLoaderIcon } from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatThreadCompactContent } from '@/ai-chat/threads/components/AiChatThreadCompactContent';

const StyledRow = styled.div`
  border-radius: ${themeCssVariables.border.radius.sm};
  height: ${themeCssVariables.spacing[8]};
`;

const StyledLeading = styled.div`
  align-items: center;
  display: flex;
  height: ${themeCssVariables.spacing[8]};
  width: ${themeCssVariables.spacing[7]};
`;

const StyledTime = styled.div<{
  $isActionMenuOpen: boolean;
  $hasActions: boolean;
}>`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
  white-space: nowrap;

  @media (hover: hover) and (not (any-pointer: coarse)) {
    display: ${({ $isActionMenuOpen, $hasActions }) =>
      $isActionMenuOpen && $hasActions ? 'none' : 'flex'};

    ${StyledRow}:hover &,
    ${StyledRow}:focus-within & {
      display: ${({ $hasActions }) => ($hasActions ? 'none' : 'flex')};
    }
  }
`;

const StyledActions = styled.div<{
  $isActionMenuOpen: boolean;
}>`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  height: ${themeCssVariables.spacing[8]};

  @media (hover: hover) and (not (any-pointer: coarse)) {
    display: ${({ $isActionMenuOpen }) =>
      $isActionMenuOpen ? 'flex' : 'none'};

    ${StyledRow}:hover &,
    ${StyledRow}:focus-within & {
      display: flex;
    }
  }
`;

const StyledTrailing = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  height: ${themeCssVariables.spacing[8]};
`;

const StyledStreamingIcon = styled(ThinkingOrbitLoaderIcon)`
  color: ${themeCssVariables.font.color.tertiary};
  flex-shrink: 0;

  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`;

type AiChatThreadRowProps = {
  label: string;
  avatar: ReactNode;
  title: ReactNode;
  subtitle: ReactNode;
  activityTime?: ReactNode;
  actions?: ReactNode;
  isSelected?: boolean;
  isEditing?: boolean;
  isActionMenuOpen?: boolean;
  isStreaming?: boolean;
  onClick: () => void;
};

export const AiChatThreadRow = ({
  label,
  avatar,
  title,
  subtitle,
  activityTime,
  actions,
  isSelected = false,
  isEditing = false,
  isActionMenuOpen = false,
  isStreaming = false,
  onClick,
}: AiChatThreadRowProps) => {
  const theme = useTheme();

  return (
    <ListItem
      active={isSelected}
      actionsPlacement="end"
      actionsVisibility="always"
      render={
        <StyledRow
          aria-label={label}
          role="group"
          tabIndex={0}
          onKeyDown={(event) => {
            if (
              event.target !== event.currentTarget ||
              isEditing ||
              (event.key !== Key.Enter && event.key !== ' ')
            ) {
              return;
            }

            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.click();
          }}
          onClick={isEditing ? undefined : onClick}
        />
      }
      startIcon={<StyledLeading>{avatar}</StyledLeading>}
      actions={
        <StyledTrailing>
          <StyledTime
            $isActionMenuOpen={isActionMenuOpen}
            $hasActions={isDefined(actions)}
          >
            {isStreaming && <StyledStreamingIcon size={theme.icon.size.sm} />}
            {activityTime}
          </StyledTime>
          {isDefined(actions) && (
            <StyledActions
              $isActionMenuOpen={isActionMenuOpen}
              onClick={(event) => event.stopPropagation()}
            >
              {actions}
            </StyledActions>
          )}
        </StyledTrailing>
      }
    >
      <AiChatThreadCompactContent
        title={title}
        subtitle={subtitle}
        isStreaming={isStreaming}
      />
    </ListItem>
  );
};
