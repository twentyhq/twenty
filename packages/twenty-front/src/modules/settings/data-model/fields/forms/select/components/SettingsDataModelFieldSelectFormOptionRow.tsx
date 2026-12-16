import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { OPTION_VALUE_MAXIMUM_LENGTH } from '@/settings/data-model/constants/OptionValueMaximumLength';
import { SettingsDataModelFieldSelectFormOptionColumns } from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectFormOptionColumns';
import { type SelectOptionInputColumn } from '@/settings/data-model/fields/forms/select/types/SelectOptionInputColumn';
import { getSelectOptionInputId } from '@/settings/data-model/fields/forms/select/utils/getSelectOptionInputId';
import { parsePastedSelectOptionLabels } from '@/settings/data-model/fields/forms/select/utils/parsePastedSelectOptionLabels';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { ThemeColorPickerMenu } from '@/ui/input/components/ThemeColorPickerMenu';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type ClipboardEvent, type KeyboardEvent } from 'react';
import { Key } from 'ts-key-enum';
import { OPTION_DESCRIPTION_MAX_CHAR_LENGTH } from 'twenty-shared/metadata';
import { isDefined, isFieldMetadataOptionActive } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  IconArchive,
  IconArchiveOff,
  IconCheck,
  IconDotsVertical,
  IconGripVertical,
  IconTrash,
  IconX,
} from 'twenty-ui/icon';
import { ColorSample } from 'twenty-ui/primitives/data-display';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { useLingui } from '@lingui/react/macro';

type SettingsDataModelFieldSelectFormOptionRowProps = {
  className?: string;
  isDefault?: boolean;
  isApiValueVisible: boolean;
  onChange: (value: FieldMetadataItemOption) => void;
  onRemove?: () => void;
  onDeactivate?: () => void;
  onActivate?: () => void;
  onSetAsDefault?: () => void;
  onRemoveAsDefault?: () => void;
  onInputEnter?: () => void;
  onEmptyLabelBackspace?: () => void;
  onLabelsPaste?: (labels: string[]) => void;
  onMoveFocus?: (params: {
    direction: 'previous' | 'next';
    column: SelectOptionInputColumn;
  }) => void;
  option: FieldMetadataItemOption;
  isNewRow?: boolean;
  fieldIsNullable?: boolean;
  isApiValueReadOnly?: boolean;
};

const StyledOptionColumns = styled(
  SettingsDataModelFieldSelectFormOptionColumns,
)`
  padding: ${themeCssVariables.spacing[1]} 0;
`;

const StyledIconGripVerticalContainer = styled.span<{ isHidden: boolean }>`
  align-items: center;
  display: flex;
  visibility: ${({ isHidden }) => (isHidden ? 'hidden' : 'visible')};
`;

export const SettingsDataModelFieldSelectFormOptionRow = ({
  className,
  isDefault,
  isApiValueVisible,
  onChange,
  onRemove,
  onDeactivate,
  onActivate,
  onSetAsDefault,
  onRemoveAsDefault,
  onInputEnter,
  onEmptyLabelBackspace,
  onLabelsPaste,
  onMoveFocus,
  option,
  isNewRow,
  fieldIsNullable,
  isApiValueReadOnly = false,
}: SettingsDataModelFieldSelectFormOptionRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const SELECT_COLOR_DROPDOWN_ID = `select-color-dropdown-${option.id}`;
  const SELECT_ACTIONS_DROPDOWN_ID = `select-actions-dropdown-${option.id}`;
  const labelInputId = getSelectOptionInputId({
    optionId: option.id,
    column: 'label',
  });
  const descriptionInputId = getSelectOptionInputId({
    optionId: option.id,
    column: 'description',
  });

  const isInactive = !isFieldMetadataOptionActive(option);

  const canActivate = isInactive && isDefined(onActivate);
  const canRemoveAsDefault =
    !isInactive && isDefault === true && fieldIsNullable === true;
  const canSetAsDefault = !isInactive && isDefault !== true;
  const canDeactivate =
    !isInactive && isDefault !== true && isDefined(onDeactivate);
  const canRemove = isDefault !== true && isDefined(onRemove);
  const hasActions =
    canActivate ||
    canRemoveAsDefault ||
    canSetAsDefault ||
    canDeactivate ||
    canRemove;

  const handleLabelChange = (label: string) => {
    const shouldKeepApiValue =
      isApiValueReadOnly ||
      option.value !== computeOptionValueFromLabel(option.label);

    onChange({
      ...option,
      label,
      value: shouldKeepApiValue
        ? option.value
        : computeOptionValueFromLabel(label),
    });
  };

  const handleMoveFocusKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    column: SelectOptionInputColumn,
  ) => {
    if (event.key !== Key.ArrowUp && event.key !== Key.ArrowDown) {
      return;
    }

    event.preventDefault();
    onMoveFocus?.({
      direction: event.key === Key.ArrowUp ? 'previous' : 'next',
      column,
    });
  };

  const handleLabelKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isKeyboardEventComposing(event.nativeEvent)) {
      return;
    }

    const isBackspacePressedOnce = event.key === Key.Backspace && !event.repeat;
    const shouldRemoveOption =
      isBackspacePressedOnce &&
      option.label === '' &&
      isDefault !== true &&
      isDefined(onEmptyLabelBackspace);

    if (shouldRemoveOption) {
      event.preventDefault();
      onEmptyLabelBackspace();
      return;
    }

    handleMoveFocusKeyDown(event, 'label');
  };

  const handleDescriptionKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isKeyboardEventComposing(event.nativeEvent)) {
      return;
    }

    handleMoveFocusKeyDown(event, 'description');
  };

  const handleLabelPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pastedLabels = parsePastedSelectOptionLabels(
      event.clipboardData.getData('text'),
    );

    if (pastedLabels.length < 2 || !isDefined(onLabelsPaste)) {
      return;
    }

    event.preventDefault();

    const { selectionStart, selectionEnd, value } = event.currentTarget;
    const isWholeLabelSelected =
      selectionStart === 0 && selectionEnd === value.length;

    if (!isWholeLabelSelected) {
      onLabelsPaste(pastedLabels);
      return;
    }

    const [firstLabel, ...otherLabels] = pastedLabels;

    handleLabelChange(firstLabel.slice(0, OPTION_VALUE_MAXIMUM_LENGTH));
    onLabelsPaste(otherLabels);
  };

  return (
    <StyledOptionColumns
      className={className}
      isApiValueVisible={isApiValueVisible}
      leading={
        <>
          <StyledIconGripVerticalContainer isHidden={isInactive}>
            <IconGripVertical
              size={theme.icon.size.md}
              stroke={theme.icon.stroke.sm}
              color={theme.font.color.extraLight}
            />
          </StyledIconGripVerticalContainer>
          <DropdownRoot dropdownId={SELECT_COLOR_DROPDOWN_ID} type="picker">
            <Dropdown.Trigger
              render={
                <LightIconButton aria-label={t`Color`}>
                  <ColorSample colorName={option.color} size="md" />
                </LightIconButton>
              }
              disabled={isInactive}
            />
            <DropdownContent align="start">
              <ThemeColorPickerMenu
                selectedColor={option.color}
                onSelectColor={(color) => onChange({ ...option, color })}
              />
            </DropdownContent>
          </DropdownRoot>
        </>
      }
      apiValue={
        <SettingsTextInput
          instanceId={`select-option-value-${option.id}`}
          value={option.value}
          onChange={(input) =>
            onChange({
              ...option,
              value: computeOptionValueFromLabel(input),
            })
          }
          RightIcon={isDefault ? IconCheck : undefined}
          maxLength={OPTION_VALUE_MAXIMUM_LENGTH}
          disabled={isApiValueReadOnly || isInactive}
        />
      }
      label={
        <SettingsTextInput
          instanceId={labelInputId}
          inputProps={{ id: labelInputId, onPaste: handleLabelPaste }}
          value={option.label}
          onChange={handleLabelChange}
          onKeyDown={handleLabelKeyDown}
          RightIcon={isDefault ? IconCheck : undefined}
          maxLength={OPTION_VALUE_MAXIMUM_LENGTH}
          disabled={isInactive}
          onInputEnter={onInputEnter}
          autoFocusOnMount={isNewRow}
          autoSelectOnMount={isNewRow}
        />
      }
      description={
        <SettingsTextInput
          instanceId={descriptionInputId}
          inputProps={{ id: descriptionInputId }}
          aria-label={t`Description`}
          value={option.description ?? ''}
          placeholder={isInactive ? undefined : t`Add a description`}
          onChange={(description) =>
            onChange({
              ...option,
              description: isNonEmptyString(description) ? description : null,
            })
          }
          onKeyDown={handleDescriptionKeyDown}
          maxLength={OPTION_DESCRIPTION_MAX_CHAR_LENGTH}
          disabled={isInactive}
          onInputEnter={onInputEnter}
        />
      }
      trailing={
        <DropdownRoot dropdownId={SELECT_ACTIONS_DROPDOWN_ID} type="menu">
          <Dropdown.Trigger
            render={
              <LightIconButton emphasis="subtle" aria-label={t`More options`}>
                <IconDotsVertical />
              </LightIconButton>
            }
            disabled={!hasActions}
          />
          <DropdownContent side="right" align="start">
            <Dropdown.Section>
              {canActivate && (
                <Dropdown.ActionItem
                  startIcon={<IconArchiveOff />}
                  onClick={() => onActivate()}
                >{t`Activate`}</Dropdown.ActionItem>
              )}
              {canRemoveAsDefault && (
                <Dropdown.ActionItem
                  startIcon={<IconX />}
                  onClick={() => onRemoveAsDefault?.()}
                >{t`Remove as default`}</Dropdown.ActionItem>
              )}
              {canSetAsDefault && (
                <Dropdown.ActionItem
                  startIcon={<IconCheck />}
                  onClick={() => onSetAsDefault?.()}
                >{t`Set as default`}</Dropdown.ActionItem>
              )}
              {canDeactivate && (
                <Dropdown.ActionItem
                  startIcon={<IconArchive />}
                  onClick={() => onDeactivate()}
                >{t`Deactivate`}</Dropdown.ActionItem>
              )}
              {canRemove && (
                <Dropdown.ActionItem
                  color="danger"
                  startIcon={<IconTrash />}
                  onClick={() => onRemove()}
                >{t`Remove option`}</Dropdown.ActionItem>
              )}
            </Dropdown.Section>
          </DropdownContent>
        </DropdownRoot>
      }
    />
  );
};
