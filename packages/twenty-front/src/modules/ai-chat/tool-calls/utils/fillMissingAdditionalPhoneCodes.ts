import { isArray } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

export const fillMissingAdditionalPhoneCodes = (
  phonesValue: Record<string, unknown>,
): Record<string, unknown> => {
  if (!isArray(phonesValue.additionalPhones)) {
    return phonesValue;
  }

  return {
    ...phonesValue,
    additionalPhones: phonesValue.additionalPhones.map((additionalPhone) =>
      isPlainObject(additionalPhone)
        ? { countryCode: '', callingCode: '', ...additionalPhone }
        : additionalPhone,
    ),
  };
};
