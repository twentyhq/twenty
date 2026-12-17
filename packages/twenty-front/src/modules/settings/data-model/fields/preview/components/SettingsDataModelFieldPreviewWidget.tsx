import { styled } from '@linaria/react';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { SettingsDataModelPreviewMiniCard } from '@/settings/data-model/components/SettingsDataModelPreviewMiniCard';
import { SettingsDataModelFieldPreview } from '@/settings/data-model/fields/preview/components/SettingsDataModelFieldPreview';
import { SettingsDataModelObjectPreview } from '@/settings/data-model/objects/components/SettingsDataModelObjectSummary';
import { SettingsDataModelFieldTypeIcon } from '@/settings/data-model/fields/preview/components/SettingsDataModelFieldTypeIcon';
import { isFieldTypeSupportedInSettings } from '@/settings/data-model/utils/isFieldTypeSupportedInSettings';
import { computeMetadataNameFromLabel } from '@/object-metadata/utils/computeMetadataNameFromLabel';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
`;

type SettingsDataModelFieldPreviewWidgetProps = {
  className?: string;
  fieldMetadataItem: Pick<
    FieldMetadataItem,
    'icon' | 'label' | 'type' | 'defaultValue' | 'options' | 'settings'
  >;
  objectNameSingular: string;
  withFieldLabel?: boolean;
  pluralizeLabel?: boolean;
  fullWidth?: boolean;
};

export const SettingsDataModelFieldPreviewWidget = ({
  className,
  fieldMetadataItem,
  objectNameSingular,
  withFieldLabel = true,
  pluralizeLabel = false,
}: SettingsDataModelFieldPreviewWidgetProps) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  return (
    <StyledContainer className={className}>
      <SettingsDataModelPreviewMiniCard
        header={
          <SettingsDataModelObjectPreview
            objectMetadataItems={[objectMetadataItem]}
            pluralizeLabel={pluralizeLabel}
            typeTag={
              withFieldLabel &&
              isFieldTypeSupportedInSettings(fieldMetadataItem.type) ? (
                <SettingsDataModelFieldTypeIcon
                  fieldType={fieldMetadataItem.type}
                />
              ) : undefined
            }
          />
        }
      >
        <SettingsDataModelFieldPreview
          objectNameSingular={objectNameSingular}
          fieldMetadataItem={{
            label: fieldMetadataItem.label,
            icon: fieldMetadataItem.icon,
            defaultValue: fieldMetadataItem.defaultValue,
            options: fieldMetadataItem.options,
            settings: fieldMetadataItem.settings,
            type: fieldMetadataItem.type,
            name: computeMetadataNameFromLabel(fieldMetadataItem.label),
          }}
          withFieldLabel={withFieldLabel}
        />
      </SettingsDataModelPreviewMiniCard>
    </StyledContainer>
  );
};
