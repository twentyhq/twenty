import { DraggableListRow } from '@/ui/layout/draggable-list/components/DraggableListRow';
import { ApplicationStackIcon } from '@/applications/components/ApplicationStackIcon';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type FieldsConfigurationFieldItem } from '@/page-layout/types/FieldsConfiguration';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconEye, IconEyeOff, IconEyeX } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { useLingui } from '@lingui/react/macro';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type FieldsConfigurationFieldEditorProps = {
  field: FieldsConfigurationFieldItem;
  fieldMetadata: FieldMetadataItem;
  hasConditionalAvailability: boolean;
  onToggleVisibility: () => void;
  onOpenVisibility: () => void;
};

export const FieldsConfigurationFieldEditor = ({
  field,
  fieldMetadata,
  hasConditionalAvailability,
  onToggleVisibility,
  onOpenVisibility,
}: FieldsConfigurationFieldEditorProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const isConditionalAvailabilityEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED,
  );
  const isVisible = field.isVisible ?? true;
  const VisibilityIcon = isVisible ? IconEye : IconEyeOff;
  const FieldIcon = getIcon(fieldMetadata.icon);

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
        isConditionalAvailabilityEnabled ? (
          <LightIconButton
            aria-label={t`Visibility`}
            onClick={(event) => {
              event.stopPropagation();
              onOpenVisibility();
            }}
          >
            {hasConditionalAvailability ? <IconEyeX /> : <VisibilityIcon />}
          </LightIconButton>
        ) : (
          <LightIconButton
            aria-label={isVisible ? t`Hide field` : t`Show field`}
            onClick={(event) => {
              event.stopPropagation();
              onToggleVisibility();
            }}
          >
            <VisibilityIcon />
          </LightIconButton>
        )
      }
    >
      {fieldMetadata.label}
    </DraggableListRow>
  );
};
