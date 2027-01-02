import { useLinksField } from '@/object-record/record-field/ui/meta-types/hooks/useLinksField';
import { MultiItemFieldInput } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldInput';
import { useLinksItemConfig } from '@/object-record/record-field/ui/meta-types/input/hooks/useLinksItemConfig';
import { createFieldValueFromLinks } from '@/object-record/record-field/ui/meta-types/input/utils/createFieldValueFromLinks';
import { getFieldLinkDefinedLinks } from '@/object-record/record-field/ui/meta-types/input/utils/getFieldLinkDefinedLinks';
import { linksFieldValueSchema } from '@/object-record/record-field/ui/validation-schemas/linksFieldValueSchema';
import { getLinksVariant } from '@/object-record/spreadsheet-import/utils/getLinksVariant';
import { useLingui } from '@lingui/react/macro';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const LinksFieldInput = () => {
  const { t } = useLingui();
  const { setDraftValue, draftValue, fieldDefinition } = useLinksField();
  const { fieldName, settings } = fieldDefinition.metadata;

  const isDomainField =
    getLinksVariant({ type: FieldMetadataType.LINKS, settings }) === 'domain';
  const placeholder = isDomainField ? t`Domain` : t`URL`;
  const config = useLinksItemConfig({ isDomainField });

  return (
    <MultiItemFieldInput
      items={getFieldLinkDefinedLinks(draftValue)}
      fieldName={fieldName}
      maxNumberOfValues={settings?.maxNumberOfValues}
      addButtonLabel={t`Add ${placeholder}`}
      config={config}
      parseItems={(links) =>
        linksFieldValueSchema.safeParse(createFieldValueFromLinks(links)).data
      }
      onDraftValueChange={setDraftValue}
    />
  );
};
