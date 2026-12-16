import { MultiItemFieldCategoryOptions } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldCategoryOptions';
import { StyledMultiItemFieldCategoryTrigger } from '@/object-record/record-field/ui/meta-types/input/components/StyledMultiItemFieldCategoryTrigger';
import { MultiItemFieldCategoryTriggerIcon } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldCategoryTriggerIcon';
import { keepEnterAwayFromFieldHotkeys } from '@/object-record/record-field/ui/meta-types/input/utils/keepEnterAwayFromFieldHotkeys';
import { usePhoneCountryPickerCountries } from '@/ui/input/components/internal/phone/hooks/usePhoneCountryPickerCountries';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { type RefObject } from 'react';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { PhoneCountryPicker } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconWorld } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

const COUNTRY_PAGE_ID = 'country';

const StyledFlag = styled.span`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: inline-flex;

  svg {
    border-radius: ${themeCssVariables.border.radius.xs};
    height: 12px;
    width: 16px;
  }
`;

const StyledCategoryWithCountry = styled.span`
  display: inline-flex;
  position: relative;
`;

// The ring keeps the badge readable over the icon strokes it overlaps
const StyledCountryBadge = styled.span`
  border-radius: ${themeCssVariables.border.radius.xs};
  bottom: -3px;
  box-shadow: 0 0 0 1.5px ${themeCssVariables.background.primary};
  display: inline-flex;
  position: absolute;
  right: -5px;

  svg {
    border-radius: ${themeCssVariables.border.radius.xs};
    display: block;
    height: 8px;
    width: 11px;
  }
`;

export type PhonesFieldCategoryPickerProps = {
  dropdownId: string;
  categories: FieldMetadataCategoryOption[];
  category: string | null;
  onCategoryChange: (category: string | null) => void;
  inputRef: RefObject<HTMLInputElement | null>;
};

// Country props come from react-phone-number-input, category props through its countrySelectProps
type PhonesFieldCategoryAndCountryPickerProps =
  PhonesFieldCategoryPickerProps & {
    value?: string;
    onChange: (countryCode: string | undefined) => void;
    disabled?: boolean;
    readOnly?: boolean;
  };

export const PhonesFieldCategoryAndCountryPicker = ({
  dropdownId,
  categories,
  category,
  onCategoryChange,
  inputRef,
  value,
  onChange,
  disabled,
  readOnly,
}: PhonesFieldCategoryAndCountryPickerProps) => {
  const { t } = useLingui();
  const countries = usePhoneCountryPickerCountries();

  const selectedCategory = categories.find(
    (categoryOption) => categoryOption.value === category,
  );
  const selectedCountry = countries.find((country) => country.value === value);
  const categoryLabel = selectedCategory?.label ?? t`No category`;
  const countryLabel = selectedCountry?.label ?? t`No country`;
  const countryFlag = (
    <StyledFlag aria-hidden>
      {selectedCountry?.flag ?? <IconWorld />}
    </StyledFlag>
  );

  return (
    <PhoneCountryPicker.Root
      countries={countries}
      value={value ?? null}
      onValueChange={(countryCode) => onChange(countryCode ?? undefined)}
      disabled={disabled || readOnly}
    >
      <DropdownRoot dropdownId={dropdownId} type="picker">
        <Dropdown.Trigger
          render={
            <StyledMultiItemFieldCategoryTrigger type="button" hasSeparator />
          }
          aria-label={t`Category and country: ${categoryLabel}, ${countryLabel}`}
          onKeyDown={keepEnterAwayFromFieldHotkeys}
        >
          <StyledCategoryWithCountry>
            <MultiItemFieldCategoryTriggerIcon category={selectedCategory} />
            {isDefined(selectedCountry) && (
              <StyledCountryBadge aria-hidden>
                {selectedCountry.flag}
              </StyledCountryBadge>
            )}
          </StyledCategoryWithCountry>
        </Dropdown.Trigger>
        <DropdownContent
          side="bottom"
          align="start"
          sideOffset={4}
          // Back to the number so Enter saves the item
          finalFocus={inputRef}
        >
          <Dropdown.Page id="root">
            <MultiItemFieldCategoryOptions
              categories={categories}
              value={category}
              onChange={onCategoryChange}
            />
            <Dropdown.Separator />
            <Dropdown.Section>
              <Dropdown.ActionItem
                startIcon={countryFlag}
                description={selectedCountry?.label}
                page={COUNTRY_PAGE_ID}
              >
                {t`Country`}
              </Dropdown.ActionItem>
            </Dropdown.Section>
          </Dropdown.Page>
          <Dropdown.Page id={COUNTRY_PAGE_ID}>
            <Dropdown.Back>{t`Country`}</Dropdown.Back>
            <PhoneCountryPicker.Options
              searchLabel={t`Search`}
              listLabel={t`Countries`}
              emptyLabel={t`No results`}
            />
          </Dropdown.Page>
        </DropdownContent>
      </DropdownRoot>
    </PhoneCountryPicker.Root>
  );
};
