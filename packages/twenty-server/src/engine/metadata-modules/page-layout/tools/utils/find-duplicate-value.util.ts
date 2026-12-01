export const findDuplicateValue = (values: string[]): string | undefined =>
  values.find((value, index) => values.indexOf(value) !== index);
