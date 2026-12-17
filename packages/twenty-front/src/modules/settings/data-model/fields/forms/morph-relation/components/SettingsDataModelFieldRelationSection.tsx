import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { SettingsDataModelFieldIconLabelForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIconLabelForm';
import { SettingsDataModelFieldRelationFormCard } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationFormCard';

type SettingsDataModelFieldRelationSectionProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldMetadataItem?: FieldMetadataItem;
  readonly?: boolean;
};

export const SettingsDataModelFieldRelationSection = ({
  objectMetadataItem,
  fieldMetadataItem,
  readonly = false,
}: SettingsDataModelFieldRelationSectionProps) => {
  const { t } = useLingui();

  return (
    <Section.Root>
      <Section.Header
        title={t`Relation`}
        description={t`How ${objectMetadataItem.labelPlural} connect to another object`}
      />
      <SettingsDataModelFieldRelationFormCard
        existingFieldMetadataId={fieldMetadataItem?.id ?? ''}
        objectNameSingular={objectMetadataItem.nameSingular}
        disabled={readonly}
        sourceFieldNameInput={
          <SettingsDataModelFieldIconLabelForm
            fieldMetadataItem={fieldMetadataItem}
            maxLength={FIELD_NAME_MAXIMUM_LENGTH}
            isCreationMode={!isDefined(fieldMetadataItem)}
            readonly={readonly}
          />
        }
      />
    </Section.Root>
  );
};
