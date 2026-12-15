import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { type KeyboardEvent, type RefObject } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconChevronDown, IconTag } from 'twenty-ui/icon';
import { Tag } from 'twenty-ui/primitives/data-display';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const NO_CATEGORY_IDENTIFIER = '__no-category__';

// Mirrors the phone country picker trigger so the input row stays compact
const StyledTrigger = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[0.5]};
  height: ${themeCssVariables.spacing[6]};
  max-width: 50%;
  min-width: 0;
  padding: 0 ${themeCssVariables.spacing[1]};

  &:hover {
    background: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledTagContainer = styled.span`
  display: flex;
  min-width: 0;
  overflow: hidden;
`;

type MultiItemFieldCategorySelectProps = {
  dropdownId: string;
  categories: FieldMetadataItemOption[];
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

  const selectedCategory = categories.find(
    (category) => category.value === value,
  );

  return (
    <DropdownRoot dropdownId={dropdownId} type="picker">
      <Dropdown.Trigger
        render={<StyledTrigger type="button" />}
        aria-label={t`Category`}
        onKeyDown={keepEnterAwayFromFieldHotkeys}
      >
        {isDefined(selectedCategory) ? (
          <StyledTagContainer>
            <Tag color={selectedCategory.color}>{selectedCategory.label}</Tag>
          </StyledTagContainer>
        ) : (
          <IconTag size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />
        )}
        <IconChevronDown size={theme.icon.size.sm} />
      </Dropdown.Trigger>
      <DropdownContent
        side="bottom"
        align="end"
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
            >
              {t`No category`}
            </Dropdown.OptionItem>
            {categories.map((category) => (
              <Dropdown.OptionItem
                key={category.id}
                value={category.value}
                indicator="check"
              >
                <Tag color={category.color}>{category.label}</Tag>
              </Dropdown.OptionItem>
            ))}
          </Dropdown.Section>
        </Dropdown.SelectionGroup>
      </DropdownContent>
    </DropdownRoot>
  );
};
