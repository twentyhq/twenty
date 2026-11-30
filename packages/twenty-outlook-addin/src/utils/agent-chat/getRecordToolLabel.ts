import { isNonEmptyString } from '@sniptt/guards';

import {
  GENERIC_RECORD_TOOL_VERBS,
  RECORD_TOOL_PREFIX_VERBS,
} from '../../constants/RECORD_TOOL_VERBS';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { i18n } from '../../shared/i18n';
import { type RecordToolVerb } from '../../types/RecordToolVerb';

const formatVerb = ({
  verb,
  objectLabel,
  isFinished,
}: {
  verb: RecordToolVerb;
  objectLabel: string;
  isFinished: boolean;
}): string => {
  const values = { objectLabel };

  switch (verb) {
    case 'find':
      return isFinished
        ? i18n._('Searched {objectLabel}', values)
        : i18n._('Searching {objectLabel}', values);
    case 'group':
      return isFinished
        ? i18n._('Grouped {objectLabel}', values)
        : i18n._('Grouping {objectLabel}', values);
    case 'create':
      return isFinished
        ? i18n._('Created {objectLabel}', values)
        : i18n._('Creating {objectLabel}', values);
    case 'update':
      return isFinished
        ? i18n._('Updated {objectLabel}', values)
        : i18n._('Updating {objectLabel}', values);
    case 'save':
      return isFinished
        ? i18n._('Saved {objectLabel}', values)
        : i18n._('Saving {objectLabel}', values);
    case 'delete':
      return isFinished
        ? i18n._('Deleted {objectLabel}', values)
        : i18n._('Deleting {objectLabel}', values);
    case 'merge':
      return isFinished
        ? i18n._('Merged {objectLabel}', values)
        : i18n._('Merging {objectLabel}', values);
  }
};

const getObjectNameArgument = (input: unknown) =>
  isPlainObject(input) &&
  'objectName' in input &&
  isNonEmptyString(input.objectName)
    ? input.objectName
    : null;

export const getRecordToolLabel = ({
  toolName,
  input,
  isFinished,
}: {
  toolName: string;
  input: unknown;
  isFinished: boolean;
}): string | null => {
  const genericVerb = GENERIC_RECORD_TOOL_VERBS[toolName];

  if (isDefined(genericVerb)) {
    const objectName = getObjectNameArgument(input);

    return formatVerb({
      verb: genericVerb,
      objectLabel: !isDefined(objectName)
        ? i18n._('records')
        : i18n._('{objectName} records', { objectName }),
      isFinished,
    });
  }

  const prefixMatch = RECORD_TOOL_PREFIX_VERBS.find(([prefix]) =>
    toolName.startsWith(prefix),
  );

  if (!isDefined(prefixMatch)) {
    return null;
  }

  const [prefix, verb] = prefixMatch;

  return formatVerb({
    verb,
    objectLabel: toolName.slice(prefix.length).replaceAll('_', ' '),
    isFinished,
  });
};
