import { useMemo } from 'react';

import { SettingsPreviewCard } from '@/settings/components/SettingsPreviewCard';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { SettingsDataModelPreviewMiniCard } from '@/settings/data-model/components/SettingsDataModelPreviewMiniCard';
import { SettingsDataModelFieldPreviewWidget } from '@/settings/data-model/fields/preview/components/SettingsDataModelFieldPreviewWidget';
import { SettingsDataModelObjectRecordsPreview } from '@/settings/data-model/objects/components/SettingsDataModelObjectRecordsPreview';
import { SettingsDataModelObjectPreview } from '@/settings/data-model/objects/components/SettingsDataModelObjectSummary';
import { SettingsDataModelObjectIdentifiersForm } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectIdentifiersForm';

type SettingsDataModelObjectSettingsFormCardProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
};

export const SettingsDataModelObjectSettingsFormCard = ({
  objectMetadataItem,
}: SettingsDataModelObjectSettingsFormCardProps) => {
  const labelIdentifierFieldMetadataItem = useMemo(() => {
    return getLabelIdentifierFieldMetadataItem({
      fields: objectMetadataItem.fields,
      labelIdentifierFieldMetadataId:
        objectMetadataItem.labelIdentifierFieldMetadataId,
    });
  }, [objectMetadataItem]);

  return (
    <>
      <SettingsPreviewCard
        hasPreviewGutter={false}
        preview={
          labelIdentifierFieldMetadataItem ? (
            <SettingsDataModelObjectRecordsPreview
              objectMetadataItem={objectMetadataItem}
              fallback={
                <SettingsDataModelFieldPreviewWidget
                  objectNameSingular={objectMetadataItem.nameSingular}
                  fieldMetadataItem={labelIdentifierFieldMetadataItem}
                  withFieldLabel={false}
                />
              }
            />
          ) : (
            <SettingsDataModelPreviewMiniCard
              header={
                <SettingsDataModelObjectPreview
                  objectMetadataItems={[objectMetadataItem]}
                />
              }
            />
          )
        }
      />
      <SettingsDataModelObjectIdentifiersForm
        objectMetadataItem={objectMetadataItem}
      />
    </>
  );
};
