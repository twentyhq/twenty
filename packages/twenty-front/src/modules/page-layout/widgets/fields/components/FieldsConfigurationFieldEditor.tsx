import { DraggableListRow } from '@/ui/layout/draggable-list/components/DraggableListRow';
import { ApplicationStackIcon } from '@/applications/components/ApplicationStackIcon';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconEye, IconEyeX } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { useLingui } from '@lingui/react/macro';
import { type MouseEvent } from 'react';

type FieldsConfigurationFieldEditorProps = {
  fieldMetadata: FieldMetadataItem;
  hasConditionalAvailability: boolean;
  onOpenVisibility: () => void;
};

export const FieldsConfigurationFieldEditor = ({
  fieldMetadata,
  hasConditionalAvailability,
  onOpenVisibility,
}: FieldsConfigurationFieldEditorProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const FieldIcon = getIcon(fieldMetadata.icon);

  const handleVisibilityClick = (event: MouseEvent) => {
    event.stopPropagation();
    onOpenVisibility();
  };

  return (
    <DraggableListRow
      startIcon={
        <ApplicationStackIcon
          Icon={FieldIcon}
          applicationId={fieldMetadata.applicationId}
        />
      }
      dragHandleVisibility="hover"
      hasIconBackground
      actionsVisibility="always"
      actions={
        <LightIconButton
          aria-label={t`Visibility`}
          onClick={handleVisibilityClick}
        >
          {hasConditionalAvailability ? <IconEyeX /> : <IconEye />}
        </LightIconButton>
      }
    >
      {fieldMetadata.label}
    </DraggableListRow>
  );
};
