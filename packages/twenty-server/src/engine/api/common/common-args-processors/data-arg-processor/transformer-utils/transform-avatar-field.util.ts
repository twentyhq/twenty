import { transformTextField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-text-field.util';
import { type AvatarFieldInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/avatar-field-input.type';

export const transformAvatarField = (
  value: AvatarFieldInput | null,
): Required<AvatarFieldInput> => ({
  iconName: transformTextField(value?.iconName ?? null),
  iconColor: transformTextField(value?.iconColor ?? null),
  emoji: transformTextField(value?.emoji ?? null),
  backgroundColor: transformTextField(value?.backgroundColor ?? null),
  files: value?.files ?? [],
});
