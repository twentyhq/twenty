import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { type MouseEvent, type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconX } from 'twenty-ui/icon';
import { Chip } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

const RECIPIENT_MAX_WIDTH = 240;

const StyledRecipient = styled.div`
  border-radius: ${themeCssVariables.border.radius.smRound};
  corner-shape: round;
  display: inline-flex;
  max-width: 100%;
  min-width: 0;
  position: relative;

  &[data-selected='true'] {
    background: ${themeCssVariables.accent.transparent};
    box-shadow: 0 0 0 1px ${themeCssVariables.accent.accent9};
  }

  &:hover [data-recipient-removal],
  &:focus-within [data-recipient-removal] {
    opacity: 1;
    pointer-events: auto;
  }
`;

const StyledRemoveAction = styled.span`
  display: inline-flex;

  @media (hover: hover) {
    backdrop-filter: ${themeCssVariables.blur.light};
    border-bottom-right-radius: ${themeCssVariables.border.radius.smRound};
    border-top-right-radius: ${themeCssVariables.border.radius.smRound};
    corner-shape: round;
    opacity: 0;
    pointer-events: none;
    position: absolute;
    right: 0;
    top: 0;
  }
`;

type ChatRecipientChipProps = {
  label: string;
  avatar: ReactNode;
  onRemove: () => void;
  disabled?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  onToggleSelection?: () => void;
  onExtendSelectionTo?: () => void;
};

export const ChatRecipientChip = ({
  label,
  avatar,
  onRemove,
  disabled = false,
  isSelected = false,
  onSelect,
  onToggleSelection,
  onExtendSelectionTo,
}: ChatRecipientChipProps) => {
  const { t } = useLingui();

  const isSelectable = isDefined(onSelect);

  const getSelectionHandler = (event: MouseEvent<HTMLDivElement>) => {
    if (event.shiftKey) {
      return onExtendSelectionTo;
    }

    return event.metaKey || event.ctrlKey ? onToggleSelection : onSelect;
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (!isSelectable) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const isOnRemoveButton =
      event.target instanceof Element &&
      isDefined(event.target.closest('button'));
    const selectionHandler = getSelectionHandler(event);

    if (isOnRemoveButton || !isDefined(selectionHandler)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    selectionHandler();
  };

  return (
    <StyledRecipient
      data-selected={isSelected}
      onMouseDown={handleMouseDown}
      onClickCapture={handleClickCapture}
    >
      <Chip
        size="sm"
        variant="soft"
        maxWidth={RECIPIENT_MAX_WIDTH}
        startElement={avatar}
        endElement={
          <StyledRemoveAction data-recipient-removal="">
            <LightIconButton
              size="xs"
              emphasis="subtle"
              aria-label={t`Remove ${label}`}
              onClick={onRemove}
              disabled={disabled}
            >
              <IconX />
            </LightIconButton>
          </StyledRemoveAction>
        }
      >
        {label}
      </Chip>
    </StyledRecipient>
  );
};
