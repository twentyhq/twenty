import { isNonEmptyString } from '@sniptt/guards';

const LONG_TEXT_FIELD_VALUE_MIN_LENGTH = 60;

export const isLongTextFieldValue = (text: string | null | undefined) =>
  isNonEmptyString(text) &&
  (text.length > LONG_TEXT_FIELD_VALUE_MIN_LENGTH || text.includes('\n'));
