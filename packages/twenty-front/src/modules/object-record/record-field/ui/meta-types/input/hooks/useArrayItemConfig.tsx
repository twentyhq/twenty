import { ArrayFieldMenuItem } from '@/object-record/record-field/ui/meta-types/input/components/ArrayFieldMenuItem';
import { MultiItemFieldTextInput } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldTextInput';
import { type MultiItemInputConfig } from '@/object-record/record-field/ui/meta-types/input/types/MultiItemInputConfig';
import { useLingui } from '@lingui/react/macro';

export const useArrayItemConfig = (): MultiItemInputConfig<string> => {
  const { t } = useLingui();

  return {
    getItemText: (item) => item,
    formatInput: ({ input }) => input,
    renderInput: (input) => (
      <MultiItemFieldTextInput
        ref={input.ref}
        autoFocus={input.autoFocus}
        spacing={input.spacing}
        placeholder={t`Enter value`}
        value={input.value}
        hasError={input.hasError}
        onChange={input.onChange}
        onEnter={input.onEnter}
        onEscape={input.onEscape}
        shouldPreventTabNavigation={input.shouldPreventTabNavigation}
      />
    ),
    renderItem: ({ item, dropdownId, onEdit, onDelete }) => (
      <ArrayFieldMenuItem
        dropdownId={dropdownId}
        value={item}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    ),
  };
};
