import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';

type OptionKey = Pick<FieldMetadataItemOption, 'label' | 'value'>;

const createOptionIndex = (getKey: (option: OptionKey) => string) => {
  const index = new Map<string, Set<FieldMetadataItemOption>>();

  return {
    add: (option: FieldMetadataItemOption) => {
      const key = getKey(option);
      const matches = index.get(key) ?? new Set<FieldMetadataItemOption>();

      matches.add(option);
      index.set(key, matches);
    },
    remove: (option: FieldMetadataItemOption) =>
      index.get(getKey(option))?.delete(option),
    find: (option: OptionKey) =>
      index.get(getKey(option))?.values().next().value,
  };
};

export const createSelectOptionLookup = (
  options: FieldMetadataItemOption[],
) => {
  const byLabel = createOptionIndex(({ label }) => label.toLowerCase());
  const byValue = createOptionIndex(({ value }) => value);

  const add = (option: FieldMetadataItemOption) => {
    byLabel.add(option);
    byValue.add(option);
  };

  options.forEach(add);

  return {
    add,
    remove: (option: FieldMetadataItemOption) => {
      byLabel.remove(option);
      byValue.remove(option);
    },
    find: (option: OptionKey) => byLabel.find(option) ?? byValue.find(option),
  };
};
