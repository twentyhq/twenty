import { transformTextField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-text-field.util';
import { type IconFieldInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/icon-field-input.type';

export const transformIconField = (
  value: IconFieldInput | null,
): Required<IconFieldInput> => ({
  iconName: transformTextField(value?.iconName ?? null),
  iconColor: transformTextField(value?.iconColor ?? null),
  emoji: transformTextField(value?.emoji ?? null),
  backgroundColor: transformTextField(value?.backgroundColor ?? null),
  files: value?.files ?? [],
});
