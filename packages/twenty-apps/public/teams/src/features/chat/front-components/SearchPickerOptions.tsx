import { isNonEmptyArray } from '@sniptt/guards';
import { type ReactNode } from 'react';
import { useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Dropdown } from 'twenty-ui/components/navigation';

type SearchPickerOptionsProps<TOption> = {
  ariaLabel: string;
  searchPlaceholder: string;
  searchTerm: string;
  onSearchTermChange: (searchTerm: string) => void;
  options: TOption[];
  isSearching: boolean;
  emptyText: string;
  selectedKey: string | undefined;
  getOptionKey: (option: TOption) => string;
  getOptionLabel: (option: TOption) => string;
  getOptionDescription: (option: TOption) => string | undefined;
  renderOptionStartIcon: (option: TOption) => ReactNode;
  onSelect: (option: TOption) => void;
};

export const SearchPickerOptions = <TOption,>({
  ariaLabel,
  searchPlaceholder,
  searchTerm,
  onSearchTermChange,
  options,
  isSearching,
  emptyText,
  selectedKey,
  getOptionKey,
  getOptionLabel,
  getOptionDescription,
  renderOptionStartIcon,
  onSelect,
}: SearchPickerOptionsProps<TOption>) => {
  const { t } = useTranslate();

  const handleValueChange = (optionKey: string | null) => {
    const option = options.find(
      (candidate) => getOptionKey(candidate) === optionKey,
    );

    if (isDefined(option)) {
      onSelect(option);
    }
  };

  return (
    <>
      <Dropdown.Search
        aria-label={searchPlaceholder}
        placeholder={searchPlaceholder}
        value={searchTerm}
        onValueChange={onSearchTermChange}
      />
      {isNonEmptyArray(options) ? (
        <Dropdown.Section>
          <Dropdown.SelectionGroup
            aria-label={ariaLabel}
            value={selectedKey ?? null}
            onValueChange={handleValueChange}
          >
            {options.map((option) => (
              <Dropdown.OptionItem
                key={getOptionKey(option)}
                value={getOptionKey(option)}
                startIcon={renderOptionStartIcon(option)}
                description={getOptionDescription(option)}
              >
                {getOptionLabel(option)}
              </Dropdown.OptionItem>
            ))}
          </Dropdown.SelectionGroup>
        </Dropdown.Section>
      ) : isSearching ? (
        <Dropdown.Loading>{t('Searching…')}</Dropdown.Loading>
      ) : (
        <Dropdown.Empty>{emptyText}</Dropdown.Empty>
      )}
    </>
  );
};
