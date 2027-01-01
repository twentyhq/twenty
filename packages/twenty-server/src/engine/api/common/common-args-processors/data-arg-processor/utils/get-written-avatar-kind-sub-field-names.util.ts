import { isNonEmptyString } from '@sniptt/guards';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type AvatarFieldInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/avatar-field-input.type';

const AVATAR_KIND_SUB_FIELD_NAMES = ['iconName', 'emoji', 'files'] as const;

type AvatarKindSubFieldName = (typeof AVATAR_KIND_SUB_FIELD_NAMES)[number];

export const getWrittenAvatarKindSubFieldNames = ({
  iconName,
  emoji,
  files,
}: Pick<
  AvatarFieldInput,
  AvatarKindSubFieldName
>): AvatarKindSubFieldName[] => {
  const isKindWrittenBySubFieldName: Record<AvatarKindSubFieldName, boolean> = {
    iconName: isNonEmptyString(iconName),
    emoji: isNonEmptyString(emoji),
    files: isNonEmptyArray(files),
  };

  return AVATAR_KIND_SUB_FIELD_NAMES.filter(
    (subFieldName) => isKindWrittenBySubFieldName[subFieldName],
  );
};
