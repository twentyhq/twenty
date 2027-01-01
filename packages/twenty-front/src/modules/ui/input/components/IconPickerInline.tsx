import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { getIconTileColorShades } from 'twenty-ui/components/data-display';
import { LightIconButton } from 'twenty-ui/components/input';
import { useIcons } from 'twenty-ui/icon/provider';
import { Input } from 'twenty-ui/primitives/input';
import { Separator } from 'twenty-ui/primitives/layout';
import { type ThemeColor, themeCssVariables } from 'twenty-ui/theme';

import { IconPickerScrollEffect } from '@/ui/input/effect-components/IconPickerScrollEffect';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { getIconPickerLabel } from '@/ui/input/utils/getIconPickerLabel';
import { getIconPickerMatchingIconKeys } from '@/ui/input/utils/getIconPickerMatchingIconKeys';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledSearchRow = styled.div`
  align-items: center;
  box-sizing: border-box;
  display: flex;
  flex: none;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledSearchContainer = styled.div`
  flex: 1;
  min-width: 0;
`;

const StyledScrollContainer = styled.div`
  box-sizing: border-box;
  height: calc(
    ${themeCssVariables.spacing[8]} * 5 + ${themeCssVariables.spacing['0.5']} *
      4 + ${themeCssVariables.spacing[2]} * 2
  );
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledGrid = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing['0.5']};
  grid-template-columns: repeat(
    auto-fill,
    minmax(${themeCssVariables.spacing[8]}, 1fr)
  );
  justify-items: center;
`;

const StyledMessage = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[3]};
  text-align: center;
`;

type IconPickerInlineProps = {
  instanceId: string;
  onChange: (params: { iconKey: string }) => void;
  selectedIconKey?: string;
  iconColor?: ThemeColor;
  searchRowActions?: ReactNode;
};

export const IconPickerInline = ({
  instanceId,
  onChange,
  selectedIconKey,
  iconColor,
  searchRowActions,
}: IconPickerInlineProps) => {
  const { t } = useLingui();
  const [searchString, setSearchString] = useState('');
  const iconPickerVisibleCount = useAtomFamilyStateValue(
    iconPickerVisibleCountState,
    instanceId,
  );
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { getIcons, getIcon } = useIcons();
  const icons = getIcons();
  const matchingIconKeys = useMemo(
    () =>
      getIconPickerMatchingIconKeys({
        iconKeys: Object.keys(icons ?? {}),
        search: searchString,
        selectedIconKey,
      }),
    [icons, searchString, selectedIconKey],
  );
  const visibleIconKeys = matchingIconKeys.slice(0, iconPickerVisibleCount);
  const isLoadingMore = iconPickerVisibleCount < matchingIconKeys.length;
  const displayColor = isDefined(iconColor)
    ? getIconTileColorShades(iconColor).iconColor
    : undefined;

  return (
    <StyledContainer>
      <StyledSearchRow>
        <StyledSearchContainer>
          <Input
            type="search"
            autoComplete="off"
            autoFocus
            variant="plain"
            hasFocusRing={false}
            aria-label={t`Search icon`}
            placeholder={t`Search icon`}
            value={searchString}
            onValueChange={setSearchString}
          />
        </StyledSearchContainer>
        {searchRowActions}
      </StyledSearchRow>
      <Separator />
      <StyledScrollContainer ref={scrollContainerRef}>
        <StyledGrid role="group" aria-label={t`Icons`}>
          {visibleIconKeys.map((iconKey) => {
            const Icon = getIcon(iconKey);

            return (
              <LightIconButton
                key={iconKey}
                size="md"
                aria-label={getIconPickerLabel(iconKey)}
                aria-pressed={iconKey === selectedIconKey}
                title={iconKey}
                onClick={() => onChange({ iconKey })}
              >
                <Icon color={displayColor} />
              </LightIconButton>
            );
          })}
        </StyledGrid>
        {!isNonEmptyArray(matchingIconKeys) && (
          <StyledMessage>{t`No results found`}</StyledMessage>
        )}
        <div ref={sentinelRef}>
          {isLoadingMore && <StyledMessage>{t`Loading more...`}</StyledMessage>}
        </div>
        <IconPickerScrollEffect
          key={iconPickerVisibleCount}
          dropdownId={instanceId}
          sentinelRef={sentinelRef}
          scrollContainerRef={scrollContainerRef}
          isEnabled={isLoadingMore}
        />
      </StyledScrollContainer>
    </StyledContainer>
  );
};
