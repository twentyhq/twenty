import { LinksFieldDomainFavicon } from '@/object-record/record-field/ui/meta-types/input/components/LinksFieldDomainFavicon';
import { LinksFieldEditInputs } from '@/object-record/record-field/ui/meta-types/input/components/LinksFieldEditInputs';
import { LinksFieldEditPreview } from '@/object-record/record-field/ui/meta-types/input/components/LinksFieldEditPreview';
import { LinksFieldMenuItem } from '@/object-record/record-field/ui/meta-types/input/components/LinksFieldMenuItem';
import { MultiItemFieldItemSeparator } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldItemSeparator';
import { MultiItemFieldTextInput } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldTextInput';
import { type LinkRecord } from '@/object-record/record-field/ui/meta-types/input/types/LinkRecord';
import { type MultiItemInputConfig } from '@/object-record/record-field/ui/meta-types/input/types/MultiItemInputConfig';
import { getLinkLabelFromDraft } from '@/object-record/record-field/ui/meta-types/input/utils/getLinkLabelFromDraft';
import { validateLinkInput } from '@/object-record/record-field/ui/meta-types/input/utils/validateLinkInput';
import { useLingui } from '@lingui/react/macro';

export const useLinksItemConfig = ({
  isDomainField,
  placeholder,
}: {
  isDomainField: boolean;
  placeholder?: string;
}): MultiItemInputConfig<LinkRecord> => {
  const { t } = useLingui();

  return {
    getItemText: ({ url }) => url,
    getItemDetail: (item) => item?.label ?? null,
    formatInput: ({ input, existingItem, detail, isEditingItemInPlace }) => ({
      url: input,
      label:
        isEditingItemInPlace && !isDomainField
          ? getLinkLabelFromDraft(detail ?? '')
          : (existingItem?.label ?? null),
    }),
    validateInput: (input) => validateLinkInput({ input, isDomainField }),
    renderInput: (input) => (
      <>
        {isDomainField && <LinksFieldDomainFavicon domain={input.value} />}
        <MultiItemFieldTextInput
          ref={input.ref}
          autoFocus={input.autoFocus}
          spacing={input.spacing}
          placeholder={placeholder ?? (isDomainField ? t`Domain` : t`URL`)}
          value={input.value}
          hasError={input.hasError}
          onBlur={input.onBlur}
          onChange={input.onChange}
          onEnter={input.onEnter}
          onEscape={input.onEscape}
          shouldPreventTabNavigation={input.shouldPreventTabNavigation}
        />
      </>
    ),
    renderInPlaceInput: isDomainField
      ? undefined
      : (input) => (
          <>
            <LinksFieldEditPreview
              url={input.value}
              label={getLinkLabelFromDraft(input.detail ?? '')}
              saveButton={input.saveButton}
            />
            <MultiItemFieldItemSeparator />
            <LinksFieldEditInputs
              url={input.value}
              label={input.detail ?? ''}
              hasError={input.hasError}
              onUrlChange={input.onChange}
              onLabelChange={input.onDetailChange}
              onEnter={input.onEnter}
              onEscape={input.onEscape}
              onUrlBlur={input.onBlur}
            />
          </>
        ),
    renderItem: ({
      item,
      dropdownId,
      showPrimaryIcon,
      showSetAsPrimaryButton,
      onEdit,
      onSetAsPrimary,
      onDelete,
    }) => (
      <LinksFieldMenuItem
        dropdownId={dropdownId}
        showPrimaryIcon={showPrimaryIcon}
        showSetAsPrimaryButton={showSetAsPrimaryButton}
        url={item.url}
        label={item.label}
        onEdit={onEdit}
        onSetAsPrimary={onSetAsPrimary}
        onDelete={onDelete}
      />
    ),
  };
};
