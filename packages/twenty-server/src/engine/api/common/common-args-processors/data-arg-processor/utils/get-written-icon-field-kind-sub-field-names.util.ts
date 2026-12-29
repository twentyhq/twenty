import { isNonEmptyString } from '@sniptt/guards';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type IconFieldInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/icon-field-input.type';

const ICON_FIELD_KIND_SUB_FIELD_NAMES = ['iconName', 'emoji', 'files'] as const;

type IconFieldKindSubFieldName =
  (typeof ICON_FIELD_KIND_SUB_FIELD_NAMES)[number];

export const getWrittenIconFieldKindSubFieldNames = ({
  iconName,
  emoji,
  files,
}: Pick<
  IconFieldInput,
  IconFieldKindSubFieldName
>): IconFieldKindSubFieldName[] => {
  const isKindWrittenBySubFieldName: Record<
    IconFieldKindSubFieldName,
    boolean
  > = {
    iconName: isNonEmptyString(iconName),
    emoji: isNonEmptyString(emoji),
    files: isNonEmptyArray(files),
  };

  return ICON_FIELD_KIND_SUB_FIELD_NAMES.filter(
    (subFieldName) => isKindWrittenBySubFieldName[subFieldName],
  );
};
