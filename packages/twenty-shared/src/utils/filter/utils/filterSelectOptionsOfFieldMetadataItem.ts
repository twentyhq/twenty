import { type PartialFieldMetadataItemOption } from '@/types';

export const filterSelectOptionsOfFieldMetadataItem = ({
  fieldMetadataItem,
  filterValue,
}: {
  fieldMetadataItem: {
    options?: Pick<PartialFieldMetadataItemOption, 'label' | 'value'>[] | null;
  };
  filterValue: string;
}) => {
  const selectOptions = fieldMetadataItem.options;

  const foundCorrespondingSelectOptions = selectOptions?.filter(
    (selectOption) =>
      selectOption.value
        .toLocaleLowerCase()
        .includes(filterValue.toLocaleLowerCase()) ||
      selectOption.label
        .toLocaleLowerCase()
        .includes(filterValue.toLocaleLowerCase()),
  );

  return {
    foundCorrespondingSelectOptions,
  };
};
