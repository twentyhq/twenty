import { ApplicationStackIcon } from '@/applications/components/ApplicationStackIcon';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { DraggableListRow } from '@/ui/layout/draggable-list/components/DraggableListRow';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconEye, IconEyeOff, IconEyeX } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

type FieldsConfigurationFieldEditorProps = {
  fieldMetadata: FieldMetadataItem;
  isVisible: boolean;
  hasConditionalAvailability: boolean;
  onVisibilityChange: (isVisible: boolean) => void;
  onOpenVisibilityRule: () => void;
};

export const FieldsConfigurationFieldEditor = ({
  fieldMetadata,
  isVisible,
  hasConditionalAvailability,
  onVisibilityChange,
  onOpenVisibilityRule,
}: FieldsConfigurationFieldEditorProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const FieldIcon = getIcon(fieldMetadata.icon);
  const VisibilityIcon = isVisible ? IconEye : IconEyeOff;

  const isVisibleToEveryone = isVisible && !hasConditionalAvailability;
  const isHidden = !isVisible;
  const hasVisibilityRule = isVisible && hasConditionalAvailability;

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
        <DropdownRoot
          dropdownId={`fields-configuration-field-visibility-${fieldMetadata.id}`}
          type="menu"
        >
          <Dropdown.Trigger
            render={
              <LightIconButton aria-label={t`Visibility`}>
                {hasVisibilityRule ? <IconEyeX /> : <VisibilityIcon />}
              </LightIconButton>
            }
          />
          <DropdownContent width={GenericDropdownContentWidth.Medium}>
            <Dropdown.Section>
              <Dropdown.OptionItem
                startIcon={<IconEye />}
                indicator="check"
                selected={isVisibleToEveryone}
                onSelect={() => onVisibilityChange(true)}
              >{t`Everyone`}</Dropdown.OptionItem>
              <Dropdown.OptionItem
                startIcon={<IconEyeOff />}
                indicator="check"
                selected={isHidden}
                onSelect={() => onVisibilityChange(false)}
              >{t`Hidden`}</Dropdown.OptionItem>
              <Dropdown.OptionItem
                startIcon={<IconEyeX />}
                indicator="check"
                selected={hasVisibilityRule}
                hasSubmenu
                onSelect={onOpenVisibilityRule}
              >{t`Custom rule`}</Dropdown.OptionItem>
            </Dropdown.Section>
          </DropdownContent>
        </DropdownRoot>
      }
    >
      {fieldMetadata.label}
    </DraggableListRow>
  );
};
