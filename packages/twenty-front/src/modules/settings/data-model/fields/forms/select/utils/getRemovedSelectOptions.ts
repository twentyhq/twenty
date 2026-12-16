import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';

// An option whose value is taken over by another option keeps its records, so it is not removed.
export const getRemovedSelectOptions = ({
  initialOptions,
  nextOptions,
}: {
  initialOptions: FieldMetadataItemOption[];
  nextOptions: FieldMetadataItemOption[];
}): FieldMetadataItemOption[] => {
  const nextOptionIds = new Set(nextOptions.map((option) => option.id));
  const nextOptionValues = new Set(nextOptions.map((option) => option.value));

  return initialOptions.filter(
    (option) =>
      !nextOptionIds.has(option.id) && !nextOptionValues.has(option.value),
  );
};
