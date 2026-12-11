import { useMemo } from 'react';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { SettingsPreviewBanner } from '@/settings/components/SettingsPreviewBanner';
import { SettingsDataModelPreviewMiniCard } from '@/settings/data-model/components/SettingsDataModelPreviewMiniCard';
import { SettingsDataModelFieldPreviewWidget } from '@/settings/data-model/fields/preview/components/SettingsDataModelFieldPreviewWidget';
import { SettingsDataModelObjectRecordsPreview } from '@/settings/data-model/objects/components/SettingsDataModelObjectRecordsPreview';
import { SettingsDataModelObjectPreview } from '@/settings/data-model/objects/components/SettingsDataModelObjectSummary';

type SettingsDataModelObjectPreviewBannerProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
};

export const SettingsDataModelObjectPreviewBanner = ({
  objectMetadataItem,
}: SettingsDataModelObjectPreviewBannerProps) => {
  const labelIdentifierFieldMetadataItem = useMemo(() => {
    return getLabelIdentifierFieldMetadataItem({
      fields: objectMetadataItem.fields,
      labelIdentifierFieldMetadataId:
        objectMetadataItem.labelIdentifierFieldMetadataId,
    });
  }, [objectMetadataItem]);

  return (
    <SettingsPreviewBanner>
      {labelIdentifierFieldMetadataItem ? (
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
      )}
    </SettingsPreviewBanner>
  );
};
