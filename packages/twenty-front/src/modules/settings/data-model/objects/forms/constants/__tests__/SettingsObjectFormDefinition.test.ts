import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SETTINGS_OBJECT_FORM_DEFINITION } from '@/settings/data-model/objects/forms/constants/SettingsObjectFormDefinition';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

const buildIntegration = (onUpdate = jest.fn()) =>
  buildSettingsFormAiIntegration<{
    values: SettingsDataModelObjectAboutFormValues;
  }>({
    definition: SETTINGS_OBJECT_FORM_DEFINITION,
    form: {
      values: {
        labelSingular: 'Invoice',
        labelPlural: '',
        nameSingular: 'invoice',
        namePlural: '',
        color: 'gray',
        isLabelSyncedWithName: true,
      },
    },
    formType: SettingsFormAiFormType.OBJECT,
    examplePrompt: '',
    validationErrors: [],
    context: {},
    onUpdate,
  });

describe('SETTINGS_OBJECT_FORM_DEFINITION', () => {
  it('should expose the unsaved values, empty ones as null', () => {
    expect(buildIntegration().values).toEqual({
      labelSingular: 'Invoice',
      labelPlural: null,
      icon: null,
      color: 'gray',
      description: null,
      skipNameField: 'false',
    });
  });

  it('should turn an update into form values', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({
      labelSingular: 'sales contract',
      labelPlural: 'sales contracts',
      icon: 'IconFileText',
      color: 'blue',
      description: 'Signed deals',
      skipNameField: 'true',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      labelSingular: 'Sales contract',
      labelPlural: 'Sales contracts',
      icon: 'IconFileText',
      color: 'blue',
      description: 'Signed deals',
      skipNameField: true,
    });
  });

  it('should cut a label to the length the form accepts', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({ labelSingular: 'A'.repeat(100) });

    expect(onUpdate).toHaveBeenCalledWith({ labelSingular: 'A'.repeat(63) });
  });

  it('should clear the description', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({ description: null });

    expect(onUpdate).toHaveBeenCalledWith({ description: null });
  });

  it('should leave out what it cannot use', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({
      labelSingular: '',
      color: 'magenta',
      icon: null,
    });

    expect(onUpdate).toHaveBeenCalledWith({});
  });
});
