import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SETTINGS_WEBHOOK_FORM_DEFINITION } from '@/settings/developers/constants/SettingsWebhookFormDefinition';
import { WEBHOOK_EMPTY_OPERATION } from '@/settings/developers/constants/WebhookEmptyOperation';
import { type WebhookForm } from '@/settings/developers/types/WebhookForm';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

const buildIntegration = (onUpdate = jest.fn()) =>
  buildSettingsFormAiIntegration<WebhookForm>({
    definition: SETTINGS_WEBHOOK_FORM_DEFINITION,
    form: {
      values: {
        targetUrl: 'https://example.com/webhook',
        description: '',
        operations: [
          { object: 'person', action: 'created' },
          { object: 'retiredObject', action: 'updated' },
          WEBHOOK_EMPTY_OPERATION,
        ],
        roleId: 'role-id',
        secret: 'signing-secret',
      },
      objectMetadataItems: [
        { nameSingular: 'person', labelPlural: 'People' },
        { nameSingular: 'company', labelPlural: 'Companies' },
      ],
      roles: [
        { id: 'role-id', label: 'Integrations', canBeAssignedToApiKeys: true },
        { id: 'member-id', label: 'Member', canBeAssignedToApiKeys: false },
      ],
    },
    formType: SettingsFormAiFormType.WEBHOOK,
    examplePrompt: '',
    validationErrors: [],
    context: {},
    onUpdate,
  });

const getOptionValues = (fieldName: string) =>
  buildIntegration()
    .editableFields.find(({ name }) => name === fieldName)
    ?.options?.map(({ value }) => value);

describe('SETTINGS_WEBHOOK_FORM_DEFINITION', () => {
  it('should never send the secret, nor let the AI set it', () => {
    const onUpdate = jest.fn();
    const integration = buildIntegration(onUpdate);

    integration.onUpdate({ secret: 'other-secret' });

    expect(JSON.stringify(integration)).not.toContain('secret');
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('should give the events without the empty row', () => {
    expect(buildIntegration().values).toEqual({
      targetUrl: 'https://example.com/webhook',
      description: null,
      operations: ['person.created', 'retiredObject.updated'],
      roleId: 'role-id',
    });
  });

  it('should offer every object and metadata event, and the current ones', () => {
    expect(getOptionValues('operations')).toEqual(
      expect.arrayContaining([
        '*.*',
        'company.deleted',
        'metadata.view.updated',
        'retiredObject.updated',
      ]),
    );
  });

  it('should offer only the roles a webhook can have', () => {
    expect(getOptionValues('roleId')).toEqual(['role-id']);
  });

  it('should refuse an empty list of events, which the form cannot save', () => {
    const integration = buildIntegration();

    expect(integration.onUpdate({ operations: [] })).toEqual({
      appliedFieldNames: [],
    });
    expect(integration.onUpdate({ operations: ['company.created'] })).toEqual({
      appliedFieldNames: ['operations'],
    });
  });

  it('should turn events into rows, with an empty one to add more', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({
      operations: ['company.*', 'metadata.view.updated', 'company.*'],
    });

    expect(onUpdate).toHaveBeenCalledWith({
      operations: [
        { object: 'company', action: '*' },
        { object: 'metadata.view', action: 'updated' },
        WEBHOOK_EMPTY_OPERATION,
      ],
    });
  });
});
