const MAXIMUM_LABEL_LENGTH_FINDABLE_BY_SEARCH_VECTOR = 255;

const LABEL_FINDABLE_BY_SEARCH_VECTOR_REGEX = /^[a-z0-9][a-z0-9 .,'&()-]*$/;

export const isRecordLabelFindableBySearchVector = (
  normalizedLabel: string,
): boolean =>
  normalizedLabel.length <= MAXIMUM_LABEL_LENGTH_FINDABLE_BY_SEARCH_VECTOR &&
  LABEL_FINDABLE_BY_SEARCH_VECTOR_REGEX.test(normalizedLabel);
