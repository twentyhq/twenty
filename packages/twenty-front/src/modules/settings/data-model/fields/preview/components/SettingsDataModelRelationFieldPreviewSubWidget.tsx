import { styled } from '@linaria/react';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { SettingsDataModelPreviewMiniCard } from '@/settings/data-model/components/SettingsDataModelPreviewMiniCard';
import { SettingsDataModelRelationFieldPreview } from '@/settings/data-model/fields/preview/components/SettingsDataModelRelationFieldPreview';
import { SettingsDataModelObjectPreview } from '@/settings/data-model/objects/components/SettingsDataModelObjectSummary';
import { isDefined } from 'twenty-shared/utils';

export type SettingsDataModelRelationFieldPreviewSubWidgetProps = {
  fieldMetadataItem: Pick<
    FieldMetadataItem,
    'icon' | 'label' | 'type' | 'settings'
  >;
  objectNameSingulars: string[];
  fieldPreviewTargetObjectNameSingular: string;
  withFieldLabel?: boolean;
  className?: string;
  pluralizeLabel?: boolean;
};

const StyledCardContainer = styled.div`
  display: flex;
  flex: 1 1 0;
  min-width: 0;
`;

export const SettingsDataModelRelationFieldPreviewSubWidget = ({
  className,
  fieldMetadataItem,
  objectNameSingulars,
  fieldPreviewTargetObjectNameSingular,
  withFieldLabel = true,
  pluralizeLabel = false,
}: SettingsDataModelRelationFieldPreviewSubWidgetProps) => {
  const { objectMetadataItems } = useObjectMetadataItems();

  const targetObjectMetadataItems = objectNameSingulars
    .map((nameSingular) =>
      objectMetadataItems.find((item) => item.nameSingular === nameSingular),
    )
    .filter(isDefined);

  return (
    <StyledCardContainer className={className}>
      <SettingsDataModelPreviewMiniCard
        isFramed
        header={
          <SettingsDataModelObjectPreview
            objectMetadataItems={targetObjectMetadataItems}
            pluralizeLabel={pluralizeLabel}
          />
        }
      >
        <SettingsDataModelRelationFieldPreview
          fieldMetadataItem={fieldMetadataItem}
          relationTargetObjectNameSingular={
            fieldPreviewTargetObjectNameSingular
          }
          withFieldLabel={withFieldLabel}
        />
      </SettingsDataModelPreviewMiniCard>
    </StyledCardContainer>
  );
};
