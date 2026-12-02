export const findDuplicateValue = (values: string[]): string | undefined => {
  const seenValues = new Set<string>();

  return values.find((value) => {
    if (seenValues.has(value)) {
      return true;
    }

    seenValues.add(value);

    return false;
  });
};
