import { transformAvatarField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-avatar-field.util';
import { type AvatarFieldInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/avatar-field-input.type';

const CLEARED_ICON_FIELD_VALUE: AvatarFieldInput = {
  iconName: null,
  iconColor: null,
  emoji: null,
  backgroundColor: null,
  files: [],
};

export const transformIconField = (
  value: AvatarFieldInput | null,
): AvatarFieldInput => transformAvatarField(value) ?? CLEARED_ICON_FIELD_VALUE;
