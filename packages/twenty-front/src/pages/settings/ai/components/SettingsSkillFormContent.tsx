import { styled } from '@linaria/react';
import { useState } from 'react';
import {
  computeSkillNameFromLabel,
  isValidSkillName,
  SKILL_NAME_MAX_LENGTH,
} from 'twenty-shared/ai';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconInfoCircle, IconRefresh } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Card, Tooltip } from 'twenty-ui/primitives/surfaces';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

import { FormAdvancedTextFieldInput } from '@/advanced-text-editor/components/FormAdvancedTextFieldInput';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { AI_INSTRUCTIONS_EDITOR_PROFILE } from '@/settings/ai/constants/AiInstructionsEditorProfile';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { SettingsEditableTitle } from '@/settings/components/SettingsEditableTitle';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { IconPicker } from '@/ui/input/components/IconPicker';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { TextArea } from '@/ui/input/components/TextArea';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import {
  type FindOneSkillQuery,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { SettingsSkillDangerZone } from '~/pages/settings/ai/components/SettingsSkillDangerZone';
import { SETTINGS_SKILL_FORM_DEFINITION } from '~/pages/settings/ai/constants/SettingsSkillFormDefinition';
import { useSettingsSkillSave } from '~/pages/settings/ai/hooks/useSettingsSkillSave';
import { type SettingsSkillFormValues } from '~/pages/settings/ai/types/SettingsSkillFormValues';
import { getSettingsAiBreadcrumbLinks } from '@/settings/ai/utils/getSettingsAiBreadcrumbLinks';
import { getSettingsSkillInitialFormValues } from '~/pages/settings/ai/utils/getSettingsSkillInitialFormValues';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useLingui } from '@lingui/react/macro';

const StyledFormContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledIconNameRow = styled.div`
  align-items: flex-start;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledNameContainer = styled.div`
  flex: 1;
`;

const StyledApiNameInputContainer = styled.div`
  padding-top: ${themeCssVariables.spacing[4]};
`;

type SettingsSkillFormContentProps = {
  skill?: NonNullable<FindOneSkillQuery['skill']>;
};

export const SettingsSkillFormContent = ({
  skill,
}: SettingsSkillFormContentProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { getIcon } = useIcons();
  const navigate = useNavigateSettings();

  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  const isCreateMode = !isDefined(skill);
  const isReadonlyMode = isDefined(skill) && !getIsMetadataItemCustom(skill);

  const [initialFormValues] = useState(() =>
    getSettingsSkillInitialFormValues(skill),
  );
  const [formValues, setFormValues] = useState(initialFormValues);

  // Skills named before the name rule existed must stay editable until renamed
  const isNameValid =
    formValues.name === skill?.name || isValidSkillName(formValues.name);

  const validateForm = (): boolean => {
    return (
      formValues.name.trim().length > 0 &&
      isNameValid &&
      formValues.label.trim().length > 0 &&
      formValues.content.trim().length > 0
    );
  };

  const { handleSave, isSubmitting, scheduleAutoSave } = useSettingsSkillSave({
    skill,
    formValues,
    initialFormValues,
    isReadonlyMode,
    validateForm,
  });

  const handleFieldChange = <TField extends keyof SettingsSkillFormValues>(
    fieldName: TField,
    value: SettingsSkillFormValues[TField],
  ) => {
    setFormValues((previousValues) => {
      const newValues = { ...previousValues, [fieldName]: value };

      if (fieldName === 'label' && previousValues.isLabelSyncedWithName) {
        newValues.name = computeSkillNameFromLabel(value as string);
      }

      if (fieldName === 'isLabelSyncedWithName' && value === true) {
        newValues.name = computeSkillNameFromLabel(previousValues.label);
      }

      return newValues;
    });

    if (isDefined(skill)) {
      scheduleAutoSave();
    }
  };

  const handleAiUpdate = (update: Partial<SettingsSkillFormValues>) => {
    for (const [fieldName, value] of typedObjectEntries(update)) {
      if (isDefined(value)) {
        handleFieldChange(fieldName, value);
      }
    }
  };

  const canSave = !isReadonlyMode && validateForm() && !isSubmitting;

  const handleCancel = () => {
    setFormValues(initialFormValues);
    navigate(SettingsPath.AI);
  };

  const breadcrumbText = isDefined(skill) ? skill.label : t`New Skill`;

  const title = isCreateMode ? (
    t`New Skill`
  ) : (
    <SettingsEditableTitle
      instanceId="skill-label-input"
      disabled={isReadonlyMode}
      value={formValues.label}
      onChange={(value) => handleFieldChange('label', value)}
      placeholder={t`Skill name`}
    />
  );

  const SkillIcon = getIcon(formValues.icon || 'IconBook');

  return (
    <SettingsPageLayout
      title={title}
      icon={<SkillIcon size={theme.icon.size.md} color={theme.color.blue9} />}
      actionButton={
        isCreateMode ? (
          <SaveAndCancelButtons
            onSave={handleSave}
            onCancel={handleCancel}
            isSaveDisabled={!canSave}
            isLoading={isSubmitting}
            isCancelDisabled={isSubmitting}
          />
        ) : undefined
      }
      links={getSettingsAiBreadcrumbLinks({ currentPageLabel: breadcrumbText })}
      floatingContent={
        isCreateMode ? (
          <SettingsFormAi
            integration={buildSettingsFormAiIntegration<{
              values: SettingsSkillFormValues;
            }>({
              definition: SETTINGS_SKILL_FORM_DEFINITION,
              form: { values: formValues },
              formType: SettingsFormAiFormType.SKILL,
              examplePrompt: t`What should this skill teach agents?`,
              validationErrors: [],
              context: {},
              onUpdate: handleAiUpdate,
            })}
          />
        ) : undefined
      }
    >
      <SettingsPageContainer>
        <Section.Root>
          <Section.Header
            title={t`About`}
            description={t`Define the name and instructions for this skill`}
          />
          <StyledFormContainer>
            <StyledIconNameRow>
              <IconPicker
                selectedIconKey={formValues.icon || 'IconBook'}
                onChange={({ iconKey }) => handleFieldChange('icon', iconKey)}
                disabled={isReadonlyMode}
              />
              <StyledNameContainer>
                <SettingsTextInput
                  instanceId="skill-label-field-input"
                  placeholder={t`Skill name`}
                  value={formValues.label}
                  onChange={(value) => handleFieldChange('label', value)}
                  disabled={isReadonlyMode}
                  fullWidth
                />
              </StyledNameContainer>
            </StyledIconNameRow>

            <TextArea
              textAreaId="skill-description-textarea"
              placeholder={t`Write a description`}
              minRows={3}
              maxRows={5}
              value={formValues.description}
              onChange={(value) =>
                handleFieldChange('description', value ?? '')
              }
              disabled={isReadonlyMode}
            />

            <FormAdvancedTextFieldInput
              label={t(SETTINGS_SKILL_FORM_DEFINITION.content.label)}
              readonly={isReadonlyMode}
              value={formValues.content}
              profile={AI_INSTRUCTIONS_EDITOR_PROFILE}
              onChange={(content: string) =>
                handleFieldChange('content', content)
              }
              enableFullScreen={true}
              fullScreenBreadcrumbs={[
                {
                  children: formValues.label || t`Skill`,
                  href: '#',
                },
                {
                  children: t`Instructions Editor`,
                },
              ]}
              minHeight={300}
            />

            {!isReadonlyMode && (
              <div>
                <Card.Root>
                  <SettingsOptionCardContentSwitch
                    Icon={IconRefresh}
                    title={t(
                      SETTINGS_SKILL_FORM_DEFINITION.isLabelSyncedWithName
                        .label,
                    )}
                    description={t`Should changing the label also change the API name?`}
                    checked={formValues.isLabelSyncedWithName}
                    onChange={(value) =>
                      handleFieldChange('isLabelSyncedWithName', value)
                    }
                  />
                </Card.Root>
                <Collapsible.Root open={!formValues.isLabelSyncedWithName}>
                  <Collapsible.Panel
                    dimension="height"
                    containAnimation={false}
                  >
                    <StyledApiNameInputContainer>
                      <SettingsTextInput
                        instanceId="skill-api-name"
                        label={t(SETTINGS_SKILL_FORM_DEFINITION.name.label)}
                        placeholder={t`my-skill`}
                        value={formValues.name}
                        onChange={(value) => handleFieldChange('name', value)}
                        error={
                          isNameValid
                            ? undefined
                            : t`Use lowercase letters, digits and single hyphens`
                        }
                        fullWidth
                        RightIcon={() => (
                          <Tooltip
                            content={t`Lowercase letters, digits and single hyphens, up to ${SKILL_NAME_MAX_LENGTH} characters`}
                            sideOffset={5}
                            side="bottom"
                            positionMethod="fixed"
                            delay={TooltipDelay.shortDelay}
                          >
                            <IconInfoCircle
                              size={theme.icon.size.md}
                              color={theme.font.color.tertiary}
                            />
                          </Tooltip>
                        )}
                      />
                    </StyledApiNameInputContainer>
                  </Collapsible.Panel>
                </Collapsible.Root>
              </div>
            )}
          </StyledFormContainer>
        </Section.Root>

        {isDefined(skill) && <SettingsSkillDangerZone skill={skill} />}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
