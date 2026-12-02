import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isFunction } from '@sniptt/guards';
import { type ReactNode, useState } from 'react';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconX } from 'twenty-ui/icon';
import { Chip } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

const RECIPIENT_MAX_WIDTH = 240;

const StyledRecipient = styled.div`
  display: inline-flex;
  max-width: 100%;
  min-width: 0;
`;

const StyledRemoveAction = styled.span`
  border-bottom-right-radius: ${themeCssVariables.border.radius.smRound};
  border-top-right-radius: ${themeCssVariables.border.radius.smRound};
  corner-shape: round;
  display: inline-flex;
  margin-right: calc(-1 * ${themeCssVariables.spacing[1]});
  overflow: hidden;

  &:has(:focus-visible) {
    overflow: visible;
  }
`;

type ChatRecipientChipProps = {
  label: string;
  avatar: ReactNode | ((isHovered: boolean) => ReactNode);
  onRemove: () => void;
  disabled?: boolean;
};

export const ChatRecipientChip = ({
  label,
  avatar,
  onRemove,
  disabled = false,
}: ChatRecipientChipProps) => {
  const { t } = useLingui();
  const [isHovered, setIsHovered] = useState(false);
  const hasHoverPreview = isFunction(avatar);

  return (
    <StyledRecipient
      onPointerEnter={
        hasHoverPreview
          ? (event) => setIsHovered(event.pointerType !== 'touch')
          : undefined
      }
      onPointerLeave={hasHoverPreview ? () => setIsHovered(false) : undefined}
    >
      <Chip
        size="sm"
        variant="soft"
        maxWidth={RECIPIENT_MAX_WIDTH}
        startElement={hasHoverPreview ? avatar(isHovered) : avatar}
        endElement={
          <StyledRemoveAction>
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
