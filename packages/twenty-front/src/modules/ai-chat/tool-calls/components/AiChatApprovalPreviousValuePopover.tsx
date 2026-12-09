import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';
import { Popover } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

const POPUP_MAX_WIDTH_PX = 320;

const StyledHoverTarget = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;

  &[data-static] > * {
    pointer-events: none;
  }

  &[data-static] :is(a, button, input, select, textarea) {
    pointer-events: auto;
  }

  &[data-fill] {
    align-self: stretch;
    flex: 1;
    justify-content: inherit;
    margin: 0 calc(-1 * ${themeCssVariables.spacing[2]});
    padding: 0 ${themeCssVariables.spacing[2]};
  }
`;

const StyledPopupContent = styled.div`
  align-items: baseline;
  color: ${themeCssVariables.font.color.secondary};
  column-gap: ${themeCssVariables.spacing[2]};
  display: grid;
  font-size: ${themeCssVariables.font.size.sm};
  grid-template-columns: auto minmax(0, 1fr);
  max-width: ${POPUP_MAX_WIDTH_PX}px;
  row-gap: ${themeCssVariables.spacing[1]};
  width: max-content;
`;

const StyledLabel = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

const StyledWrappingValue = styled.span`
  min-width: 0;

  &,
  & * {
    overflow: visible;
    overflow-wrap: break-word;
    text-overflow: clip;
    white-space: normal;
  }
`;

type AiChatApprovalPreviousValuePopoverProps = {
  previousValue: ReactNode;
  isPreviousValueEmpty?: boolean;
  isSuppressed?: boolean;
  fullValue?: ReactNode;
  isFillingContainer?: boolean;
  children: ReactNode;
};

export const AiChatApprovalPreviousValuePopover = ({
  previousValue,
  isPreviousValueEmpty = false,
  isSuppressed = false,
  fullValue,
  isFillingContainer = false,
  children,
}: AiChatApprovalPreviousValuePopoverProps) => {
  const { t } = useLingui();
  const hoverTargetRef = useRef<HTMLSpanElement>(null);
  const [isShown, setIsShown] = useState(false);
  const [isValueTruncated, setIsValueTruncated] = useState(false);
  const hasFullValue = isDefined(fullValue);

  const show = () => {
    if (hasFullValue && isDefined(hoverTargetRef.current)) {
      setIsValueTruncated(
        [
          hoverTargetRef.current,
          ...hoverTargetRef.current.querySelectorAll('*'),
        ].some((element) => element.scrollWidth > element.clientWidth),
      );
    }

    setIsShown(true);
  };

  const hide = () => setIsShown(false);

  return (
    <>
      <VisuallyHidden>
        {t`Previous value:`} {previousValue}
      </VisuallyHidden>
      <Popover.Root
        open={isShown && !isSuppressed}
        onOpenChange={(open, eventDetails) =>
          open && eventDetails.reason === 'trigger-hover' ? show() : hide()
        }
      >
        <Popover.Trigger
          openOnHover
          nativeButton={false}
          render={
            <StyledHoverTarget
              ref={hoverTargetRef}
              data-static={hasFullValue ? '' : undefined}
              data-fill={isFillingContainer ? '' : undefined}
              onFocus={(event) => {
                if (event.target.matches(':focus-visible')) {
                  show();
                }
              }}
              onBlur={hide}
            />
          }
        >
          {children}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="top" align="start" sideOffset={4}>
            <Popover.Popup initialFocus={false}>
              <StyledPopupContent>
                {hasFullValue && isValueTruncated && (
                  <>
                    <StyledLabel>{t`Now`}</StyledLabel>
                    <StyledWrappingValue>{fullValue}</StyledWrappingValue>
                  </>
                )}
                <StyledLabel>{t`Was`}</StyledLabel>
                <StyledWrappingValue>
                  {isPreviousValueEmpty ? t`empty` : previousValue}
                </StyledWrappingValue>
              </StyledPopupContent>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
};
