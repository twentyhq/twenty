import { useColorLabels } from '@/ui/input/hooks/useColorLabels';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReactNode, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { ColorSample } from 'twenty-ui/primitives/data-display';
import { type ThemeColor, MAIN_COLOR_NAMES } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

const PINNED_OPTION_VALUE = 'pinned-option';

type ThemeColorPickerMenuProps = {
  selectedColor?: ThemeColor;
  onSelectColor: (color: ThemeColor) => void;
  colorNames?: readonly ThemeColor[];
  pinnedOption?: {
    label: string;
    startIcon: ReactNode;
    isSelected: boolean;
    onSelect: () => void;
  };
};

export const ThemeColorPickerMenu = ({
  selectedColor,
  onSelectColor,
  colorNames = MAIN_COLOR_NAMES,
  pinnedOption,
}: ThemeColorPickerMenuProps) => {
  const { t } = useLingui();
  const colorLabels = useColorLabels();
  const [searchValue, setSearchValue] = useState('');
  const query = searchValue.trim().toLowerCase();
  const filteredColorNames = isNonEmptyString(query)
    ? colorNames.filter(
        (colorName) =>
          colorName.toLowerCase().includes(query) ||
          (colorLabels[colorName] ?? '').toLowerCase().includes(query),
      )
    : colorNames;
  const shouldShowPinnedOption =
    isDefined(pinnedOption) && pinnedOption.label.toLowerCase().includes(query);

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
          pinnedOption?.isSelected === true
            ? PINNED_OPTION_VALUE
            : (selectedColor ?? null)
        }
        onValueChange={(selectedColorName) => {
          if (selectedColorName === PINNED_OPTION_VALUE) {
            pinnedOption?.onSelect();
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
              startIcon={pinnedOption.startIcon}
            >
              {pinnedOption.label}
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
