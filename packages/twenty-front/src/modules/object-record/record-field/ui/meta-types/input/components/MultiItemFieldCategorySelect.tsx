import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { type KeyboardEvent, type RefObject } from 'react';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconChevronDown, IconCircleOff, IconTag } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const NO_CATEGORY_IDENTIFIER = '__no-category__';

// Same look as the phone country picker trigger it sits next to
const StyledTrigger = styled.button`
  align-items: center;
  align-self: stretch;
  background: none;
  border: 0;
  border-inline-end: 1px solid ${themeCssVariables.border.color.medium};
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[0.5]};
  padding-block: 0;
  padding-inline: ${themeCssVariables.spacing[2]}
    ${themeCssVariables.spacing[1]};
  user-select: none;

  &:hover {
    background: ${themeCssVariables.background.transparent.light};
  }
`;

type MultiItemFieldCategorySelectProps = {
  dropdownId: string;
  categories: FieldMetadataCategoryOption[];
  value: string | null;
  onChange: (category: string | null) => void;
  inputRef: RefObject<HTMLInputElement | null>;
};

const keepEnterAwayFromFieldHotkeys = (
  event: KeyboardEvent<HTMLButtonElement>,
) => {
  if (event.key === 'Enter') {
    event.stopPropagation();
  }
};

export const MultiItemFieldCategorySelect = ({
  dropdownId,
  categories,
  value,
  onChange,
  inputRef,
}: MultiItemFieldCategorySelectProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { getIcon } = useIcons();

  const selectedCategory = categories.find(
    (category) => category.value === value,
  );
  const SelectedCategoryIcon = isDefined(selectedCategory)
    ? getIcon(selectedCategory.icon)
    : IconTag;

  return (
    <DropdownRoot dropdownId={dropdownId} type="picker">
      <Dropdown.Trigger
        render={<StyledTrigger type="button" />}
        aria-label={
          isDefined(selectedCategory)
            ? t`Category: ${selectedCategory.label}`
            : t`Category`
        }
        onKeyDown={keepEnterAwayFromFieldHotkeys}
      >
        <SelectedCategoryIcon
          size={theme.icon.size.md}
          stroke={theme.icon.stroke.sm}
          color={
            isDefined(selectedCategory)
              ? theme.font.color.primary
              : theme.font.color.tertiary
          }
        />
        <IconChevronDown size={theme.icon.size.sm} />
      </Dropdown.Trigger>
      <DropdownContent
        side="bottom"
        align="start"
        sideOffset={4}
        // Back to the text input so Enter saves the item
        finalFocus={inputRef}
      >
        <Dropdown.SelectionGroup
          aria-label={t`Category`}
          value={selectedCategory?.value ?? NO_CATEGORY_IDENTIFIER}
          onValueChange={(selectedValue) =>
            onChange(
              selectedValue === NO_CATEGORY_IDENTIFIER ? null : selectedValue,
            )
          }
        >
          <Dropdown.Section scrollable>
            <Dropdown.OptionItem
              value={NO_CATEGORY_IDENTIFIER}
              indicator="check"
              startIcon={<IconCircleOff />}
            >
              {t`No category`}
            </Dropdown.OptionItem>
            {categories.map((category) => {
              const CategoryIcon = getIcon(category.icon);

              return (
                <Dropdown.OptionItem
                  key={category.id}
                  value={category.value}
                  indicator="check"
                  startIcon={<CategoryIcon />}
                >
                  {category.label}
                </Dropdown.OptionItem>
              );
            })}
          </Dropdown.Section>
        </Dropdown.SelectionGroup>
      </DropdownContent>
    </DropdownRoot>
  );
};
