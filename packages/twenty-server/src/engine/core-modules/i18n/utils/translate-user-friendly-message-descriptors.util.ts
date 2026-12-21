import { type I18n, type MessageDescriptor } from '@lingui/core';
import { isArray, isObject, isString } from '@sniptt/guards';

const USER_FRIENDLY_MESSAGE_KEY = 'userFriendlyMessage';

const isMessageDescriptor = (value: unknown): value is MessageDescriptor =>
  isObject(value) && 'id' in value && isString(value.id);

const translateMessageDescriptor = ({
  descriptor,
  i18n,
}: {
  descriptor: MessageDescriptor;
  i18n: Pick<I18n, '_'>;
}): string => {
  // Not inlined in the call below: lingui extract crashes on a spread in an object given to i18n._
  const descriptorWithTranslatedValues: MessageDescriptor = {
    ...descriptor,
    values: Object.fromEntries(
      Object.entries(descriptor.values ?? {}).map(([name, value]) => [
        name,
        isMessageDescriptor(value)
          ? translateMessageDescriptor({ descriptor: value, i18n })
          : value,
      ]),
    ),
  };

  return i18n._(descriptorWithTranslatedValues);
};

const translateValueRecursively = (
  value: unknown,
  i18n: Pick<I18n, '_'>,
  parentKey?: string,
): unknown => {
  if (parentKey === USER_FRIENDLY_MESSAGE_KEY && isMessageDescriptor(value)) {
    return translateMessageDescriptor({ descriptor: value, i18n });
  }

  if (isArray(value)) {
    return value.map((item) =>
      translateValueRecursively(item, i18n, parentKey),
    );
  }

  if (isObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key,
        translateValueRecursively(nestedValue, i18n, key),
      ]),
    );
  }

  return value;
};

export const translateUserFriendlyMessageDescriptors = (
  payload: object,
  i18n: Pick<I18n, '_'>,
): Record<string, unknown> =>
  translateValueRecursively(payload, i18n) as Record<string, unknown>;
