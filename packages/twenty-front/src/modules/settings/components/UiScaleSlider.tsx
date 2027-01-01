import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type PointerEvent, useRef } from 'react';
import { createPortal } from 'react-dom';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { UI_SCALE_PERCENTAGE_RANGE } from 'twenty-shared/workspace';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconArrowBackUp } from 'twenty-ui/icon';
import { Slider } from 'twenty-ui/primitives/input';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { useUiScaleDraft } from '@/settings/hooks/useUiScaleDraft';
import { useUiScaleMouseDrag } from '@/settings/hooks/useUiScaleMouseDrag';
import { UiScalePreviewEffect } from '@/ui/theme/effect-components/UiScalePreviewEffect';

const POINTER_FOCUS_OPTIONS: FocusOptions & { focusVisible: boolean } = {
  preventScroll: true,
  focusVisible: false,
};

const StyledContainer = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledResetSlot = styled.div`
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[6]};
  width: ${themeCssVariables.spacing[6]};
`;

const StyledLetter = styled.span<{ isLarge?: boolean }>`
  color: ${themeCssVariables.font.color.secondary};
  flex-shrink: 0;
  font-size: ${({ isLarge }) =>
    isLarge === true
      ? themeCssVariables.font.size.lg
      : themeCssVariables.font.size.xs};
`;

const StyledSliderTrack = styled(Slider.Track)`
  background: ${themeCssVariables.background.transparent.medium};
`;

const StyledDefaultMarker = styled.div<{ ratio: number; isFilled: boolean }>`
  --marker-size: ${themeCssVariables.spacing[1]};
  --thumb-size: ${themeCssVariables.spacing[4]};

  background: ${({ isFilled }) =>
    isFilled
      ? themeCssVariables.background.primary
      : themeCssVariables.font.color.tertiary};
  border-radius: ${themeCssVariables.border.radius.rounded};
  corner-shape: round;
  height: var(--marker-size);
  inset-block-start: calc(50% - var(--marker-size) / 2);
  inset-inline-start: calc(
    (var(--thumb-size) - var(--marker-size)) / 2 + (100% - var(--thumb-size)) *
      ${({ ratio }) => ratio}
  );
  pointer-events: none;
  position: absolute;
  width: var(--marker-size);
`;

const StyledValueBubble = styled.div`
  background: ${themeCssVariables.tooltip.background};
  border-radius: ${themeCssVariables.border.radius.sm};
  bottom: calc(100% + ${themeCssVariables.spacing[1]});
  color: ${themeCssVariables.tooltip.color};
  font-size: ${themeCssVariables.font.size.sm};
  font-variant-numeric: tabular-nums;
  left: 50%;
  padding: ${themeCssVariables.spacing[0.5]} ${themeCssVariables.spacing[1.5]};
  pointer-events: none;
  position: absolute;
  transform: translateX(-50%);
`;

const StyledCursorOverlay = styled.div<{ cursor: string }>`
  cursor: ${({ cursor }) => cursor};
  inset: 0;
  position: fixed;
  z-index: ${themeCssVariables.lastLayerZIndex};
`;

type UiScaleSliderProps = {
  percentage: number;
  shouldPreviewOnPage: boolean;
  onPercentageChange: (percentage: number) => void;
  defaultScale: {
    percentage: number;
    isSelected: boolean;
    resetLabel: string;
    onReset: () => void;
  };
};

export const UiScaleSlider = ({
  percentage,
  shouldPreviewOnPage,
  onPercentageChange,
  defaultScale,
}: UiScaleSliderProps) => {
  const { t } = useLingui();
  const thumbRef = useRef<HTMLDivElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const {
    draft,
    changeDraft,
    commitDraft,
    discardDraft,
    changeDraftWithMouse,
    flushPendingCommit,
    commitMouseDraft,
  } = useUiScaleDraft(onPercentageChange);

  const { min, max } = UI_SCALE_PERCENTAGE_RANGE;
  const displayedPercentage = draft?.percentage ?? percentage;

  const {
    isMouseHeld,
    hasMouseMoved,
    startMouseDrag,
    moveMouseDrag,
    endMouseDrag,
  } = useUiScaleMouseDrag({
    percentage: displayedPercentage,
    thumbRef,
    onDragStart: flushPendingCommit,
    onPercentageChange: changeDraftWithMouse,
    onDragEnd: commitMouseDraft,
  });

  const heldCursor = hasMouseMoved ? 'none' : 'grabbing';
  const canReset = !defaultScale.isSelected || isDefined(draft);

  const handleReset = () => {
    discardDraft();
    defaultScale.onReset();
    thumbInputRef.current?.focus();
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) {
      return;
    }

    event.preventDefault();
    startMouseDrag(event);
    thumbInputRef.current?.focus(POINTER_FOCUS_OPTIONS);
  };

  return (
    <StyledContainer>
      {shouldPreviewOnPage && isDefined(draft) && draft.source !== 'touch' && (
        <UiScalePreviewEffect percentage={draft.percentage} />
      )}
      {isMouseHeld &&
        createPortal(
          <StyledCursorOverlay cursor={heldCursor} />,
          document.body,
        )}
      <StyledResetSlot>
        {canReset && (
          <Tooltip content={defaultScale.resetLabel}>
            <LightIconButton
              aria-label={defaultScale.resetLabel}
              onClick={handleReset}
            >
              <IconArrowBackUp />
            </LightIconButton>
          </Tooltip>
        )}
      </StyledResetSlot>
      <StyledLetter aria-hidden>{doNotTranslate('A')}</StyledLetter>
      <Slider.Root
        value={displayedPercentage}
        min={min}
        max={max}
        onValueChange={changeDraft}
        onValueCommitted={commitDraft}
      >
        <Slider.Control
          style={isMouseHeld ? { cursor: heldCursor } : undefined}
          onPointerDown={handlePointerDown}
          onPointerMove={moveMouseDrag}
          onLostPointerCapture={endMouseDrag}
        >
          <StyledSliderTrack>
            <Slider.Indicator />
            <StyledDefaultMarker
              ratio={(defaultScale.percentage - min) / (max - min)}
              isFilled={displayedPercentage > defaultScale.percentage}
            />
            <Slider.Thumb
              ref={thumbRef}
              inputRef={thumbInputRef}
              aria-label={t`Scale`}
              getAriaValueText={(_, value) => `${value}%`}
              style={{ cursor: isMouseHeld ? heldCursor : 'grab' }}
              onPointerDown={(event) => {
                if (event.pointerType === 'mouse') {
                  event.preventBaseUIHandler();
                }
              }}
            >
              {(isMouseHeld || isDefined(draft)) && (
                <StyledValueBubble aria-hidden>
                  {`${displayedPercentage}%`}
                </StyledValueBubble>
              )}
            </Slider.Thumb>
          </StyledSliderTrack>
        </Slider.Control>
      </Slider.Root>
      <StyledLetter isLarge aria-hidden>
        {doNotTranslate('A')}
      </StyledLetter>
    </StyledContainer>
  );
};
