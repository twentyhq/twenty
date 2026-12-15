import { useColorLabels } from '@/ui/input/hooks/useColorLabels';
import { type ReactNode, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { ColorSample } from 'twenty-ui/primitives/data-display';
import { type ThemeColor, MAIN_COLOR_NAMES } from 'twenty-ui/theme';
import { normalizeSearchText } from 'twenty-ui/utilities';
import { filterBySearchQuery } from '~/utils/filterBySearchQuery';
import { useLingui } from '@lingui/react/macro';

const PINNED_OPTION_VALUE = 'pinned-option';

type ThemeColorPickerMenuProps = {
  selectedColor?: ThemeColor;
  onSelectColor: (color: ThemeColor) => void;
  colorNames?: readonly ThemeColor[];
  pinnedOptionLabel?: string;
  pinnedOptionStartIcon?: ReactNode;
  isPinnedOptionSelected?: boolean;
  onSelectPinnedOption?: () => void;
};

export const ThemeColorPickerMenu = ({
  selectedColor,
  onSelectColor,
  colorNames = MAIN_COLOR_NAMES,
  pinnedOptionLabel,
  pinnedOptionStartIcon,
  isPinnedOptionSelected = false,
  onSelectPinnedOption,
}: ThemeColorPickerMenuProps) => {
  const { t } = useLingui();
  const colorLabels = useColorLabels();
  const [searchValue, setSearchValue] = useState('');
  const filteredColorNames = filterBySearchQuery({
    items: [...colorNames],
    searchQuery: searchValue.trim(),
    getSearchableValues: (colorName) => [
      colorName,
      colorLabels[colorName] ?? '',
    ],
  });
  const shouldShowPinnedOption =
    isDefined(pinnedOptionLabel) &&
    normalizeSearchText(pinnedOptionLabel).includes(
      normalizeSearchText(searchValue.trim()),
    );

  return (
    <>
      <Dropdown.Search
        aria-label={t`Search colors`}
        placeholder={t`Search colors`}
        value={searchValue}
        onValueChange={setSearchValue}
      />
      <Dropdown.Separator />
      <Dropdown.SelectionGroup
        aria-label={t`Colors`}
        value={
          isPinnedOptionSelected ? PINNED_OPTION_VALUE : (selectedColor ?? null)
        }
        onValueChange={(selectedColorName) => {
          if (selectedColorName === PINNED_OPTION_VALUE) {
            onSelectPinnedOption?.();
            return;
          }

          const colorName = colorNames.find(
            (colorName) => colorName === selectedColorName,
          );

          if (isDefined(colorName)) {
            onSelectColor(colorName);
          }
        }}
      >
        {shouldShowPinnedOption && (
          <Dropdown.Section>
            <Dropdown.OptionItem
              value={PINNED_OPTION_VALUE}
              startIcon={pinnedOptionStartIcon}
            >
              {pinnedOptionLabel}
            </Dropdown.OptionItem>
          </Dropdown.Section>
        )}
        {shouldShowPinnedOption && isNonEmptyArray(filteredColorNames) && (
          <Dropdown.Separator />
        )}
        <Dropdown.Section scrollable>
          {filteredColorNames.map((colorName) => (
            <Dropdown.OptionItem
              key={colorName}
              value={colorName}
              startIcon={<ColorSample colorName={colorName} />}
            >
              {colorLabels[colorName]}
            </Dropdown.OptionItem>
          ))}
        </Dropdown.Section>
      </Dropdown.SelectionGroup>
      {!isNonEmptyArray(filteredColorNames) && !shouldShowPinnedOption && (
        <Dropdown.Empty>{t`No results found`}</Dropdown.Empty>
      )}
    </>
  );
};
