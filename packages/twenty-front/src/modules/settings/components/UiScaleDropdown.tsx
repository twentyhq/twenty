import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useRef } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { UI_SCALE_PERCENTAGE_RANGE } from 'twenty-shared/workspace';
import { Dropdown } from 'twenty-ui/components/navigation';
import { type IconComponent } from 'twenty-ui/icon';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';
import { Slider } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { useUiScaleDraft } from '@/settings/hooks/useUiScaleDraft';
import { getUiScaleIcon } from '@/settings/utils/getUiScaleIcon';
import { SelectControl } from '@/ui/input/components/SelectControl';
import { useSelectTriggerFocus } from '@/ui/input/hooks/useSelectTriggerFocus';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { UiScalePreviewEffect } from '@/ui/theme/effect-components/UiScalePreviewEffect';

const StyledTrigger = styled.div`
  outline: none;
`;

const StyledPanel = styled.div<{ heldZoom?: number }>`
  zoom: ${({ heldZoom }) =>
    isDefined(heldZoom) ? `calc(${heldZoom} / var(--t-zoom, 1))` : 'normal'};
`;

const StyledSliderContainer = styled.div`
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledSliderHeader = styled.div`
  display: flex;
  justify-content: space-between;
`;

type UiScaleDropdownProps = {
  dropdownId: string;
  percentage: number;
  shouldPreviewOnPage: boolean;
  onPercentageChange: (percentage: number) => void;
  defaultOption: {
    label: string;
    Icon: IconComponent;
    percentage: number;
    isSelected: boolean;
    isInherited: boolean;
    onSelect: () => void;
  };
};

export const UiScaleDropdown = ({
  dropdownId,
  percentage,
  shouldPreviewOnPage,
  onPercentageChange,
  defaultOption,
}: UiScaleDropdownProps) => {
  const { t } = useLingui();
  const { isTriggerFocused, handleTriggerFocus, handleTriggerBlur } =
    useSelectTriggerFocus();
  const triggerRef = useRef<HTMLDivElement>(null);
  const {
    draftPercentage,
    dragPlacement,
    changeDraft,
    commitDraft,
    flushDraft,
    discardDraft,
  } = useUiScaleDraft({ triggerRef, onPercentageChange });

  const displayedPercentage = draftPercentage ?? percentage;
  const isDefaultSelected =
    defaultOption.isSelected && !isDefined(draftPercentage);

  const selectedOption =
    isDefaultSelected && defaultOption.isInherited
      ? {
          value: doNotTranslate('Default'),
          label: defaultOption.label,
          contextualText: `${defaultOption.percentage}%`,
          Icon: defaultOption.Icon,
        }
      : {
          value: displayedPercentage,
          label: `${displayedPercentage}%`,
          Icon: getUiScaleIcon(displayedPercentage),
        };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      flushDraft();
    }
  };

  const handleSelectDefault = () => {
    discardDraft();
    defaultOption.onSelect();
  };

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="panel"
      onOpenChange={handleOpenChange}
    >
      {shouldPreviewOnPage && isDefined(draftPercentage) && (
        <UiScalePreviewEffect percentage={draftPercentage} />
      )}
      <Dropdown.Trigger
        render={<StyledTrigger ref={triggerRef} />}
        nativeButton={false}
        onFocus={handleTriggerFocus}
        onBlur={handleTriggerBlur}
      >
        <VisuallyHidden>{t`Scale`}</VisuallyHidden>
        <SelectControl
          selectSizeVariant="small"
          isFocused={isTriggerFocused}
          selectedOption={selectedOption}
        />
      </Dropdown.Trigger>
      <DropdownContent
        width={
          isDefined(dragPlacement)
            ? `calc(${dragPlacement.triggerRect.width}px / var(--t-zoom, 1))`
            : 'var(--anchor-width)'
        }
        anchor={
          isDefined(dragPlacement)
            ? { getBoundingClientRect: () => dragPlacement.triggerRect }
            : undefined
        }
        align="start"
        aria-label={t`Scale`}
      >
        <StyledPanel heldZoom={dragPlacement?.zoom}>
          <StyledSliderContainer>
            <Slider.Root
              value={displayedPercentage}
              min={UI_SCALE_PERCENTAGE_RANGE.min}
              max={UI_SCALE_PERCENTAGE_RANGE.max}
              onValueChange={changeDraft}
              onValueCommitted={commitDraft}
            >
              <StyledSliderHeader>
                <Slider.Label>{t`Scale`}</Slider.Label>
                <Slider.Value>{(_, [value]) => `${value}%`}</Slider.Value>
              </StyledSliderHeader>
              <Slider.Control>
                <Slider.Track>
                  <Slider.Indicator />
                  <Slider.Thumb getAriaValueText={(_, value) => `${value}%`} />
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
          </StyledSliderContainer>
          <Dropdown.Separator />
          <Dropdown.Section>
            <Dropdown.ActionItem
              startIcon={<defaultOption.Icon />}
              description={`${defaultOption.percentage}%`}
              disabled={isDefaultSelected}
              onClick={handleSelectDefault}
            >
              {defaultOption.label}
            </Dropdown.ActionItem>
          </Dropdown.Section>
        </StyledPanel>
      </DropdownContent>
    </DropdownRoot>
  );
};
