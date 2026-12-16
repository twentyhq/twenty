import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { OPTION_VALUE_MAXIMUM_LENGTH } from '@/settings/data-model/constants/OptionValueMaximumLength';
import { SettingsDataModelFieldSelectFormOptionColumns } from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectFormOptionColumns';
import { type SelectOptionInputColumn } from '@/settings/data-model/fields/forms/select/types/SelectOptionInputColumn';
import { getSelectOptionInputId } from '@/settings/data-model/fields/forms/select/utils/getSelectOptionInputId';
import { parseSelectOptionLabelsFromText } from '@/settings/data-model/fields/forms/select/utils/parseSelectOptionLabelsFromText';
import { renameSelectOption } from '@/settings/data-model/fields/forms/select/utils/renameSelectOption';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { ThemeColorPickerMenu } from '@/ui/input/components/ThemeColorPickerMenu';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type ClipboardEvent, type KeyboardEvent, useState } from 'react';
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
  onLabelsPaste?: (params: {
    labels: string[];
    shouldReplaceLabel: boolean;
  }) => void;
  onMoveFocus?: (params: {
    direction: 'previous' | 'next';
    column: SelectOptionInputColumn;
  }) => void;
  option: FieldMetadataItemOption;
  isNewRow?: boolean;
  fieldIsNullable?: boolean;
  isApiValueReadOnly?: boolean;
};

const StyledRow = styled.div`
  padding: ${themeCssVariables.spacing[1]} 0;
`;

const StyledIconGripVerticalContainer = styled.span<{ isHidden: boolean }>`
  align-items: center;
  display: flex;
  visibility: ${({ isHidden }) => (isHidden ? 'hidden' : 'visible')};
`;

export const SettingsDataModelFieldSelectFormOptionRow = ({
  className,
  isDefault = false,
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
  fieldIsNullable = false,
  isApiValueReadOnly = false,
}: SettingsDataModelFieldSelectFormOptionRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const [backspaceStartedHere, setBackspaceStartedHere] = useState(false);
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
  const canRemoveAsDefault = !isInactive && isDefault && fieldIsNullable;
  const canSetAsDefault = !isInactive && !isDefault;
  const canDeactivate = !isInactive && !isDefault && isDefined(onDeactivate);
  const canRemove = !isDefault && isDefined(onRemove);
  const hasActions =
    canActivate ||
    canRemoveAsDefault ||
    canSetAsDefault ||
    canDeactivate ||
    canRemove;

  const handleMoveFocusKeyDown = ({
    event,
    column,
  }: {
    event: KeyboardEvent<HTMLInputElement>;
    column: SelectOptionInputColumn;
  }) => {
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

    if (event.key !== Key.Backspace) {
      handleMoveFocusKeyDown({ event, column: 'label' });
      return;
    }

    if (event.repeat) {
      if (!backspaceStartedHere) {
        event.preventDefault();
      }
      return;
    }

    setBackspaceStartedHere(true);

    if (option.label === '' && !isDefault && isDefined(onEmptyLabelBackspace)) {
      event.preventDefault();
      onEmptyLabelBackspace();
    }
  };

  const handleDescriptionKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isKeyboardEventComposing(event.nativeEvent)) {
      return;
    }

    handleMoveFocusKeyDown({ event, column: 'description' });
  };

  const handleLabelPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pastedLabels = parseSelectOptionLabelsFromText(
      event.clipboardData.getData('text'),
    );

    if (pastedLabels.length < 2 || !isDefined(onLabelsPaste)) {
      return;
    }

    event.preventDefault();

    const { selectionStart, selectionEnd, value } = event.currentTarget;

    onLabelsPaste({
      labels: pastedLabels,
      shouldReplaceLabel: selectionStart === 0 && selectionEnd === value.length,
    });
  };

  return (
    <StyledRow className={className}>
      <SettingsDataModelFieldSelectFormOptionColumns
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
                  <LightIconButton size="md" aria-label={t`Color`}>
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
            onChange={(label) =>
              onChange(
                renameSelectOption({ option, label, isApiValueReadOnly }),
              )
            }
            onKeyDown={handleLabelKeyDown}
            onBlur={() => setBackspaceStartedHere(false)}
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
    </StyledRow>
  );
};
