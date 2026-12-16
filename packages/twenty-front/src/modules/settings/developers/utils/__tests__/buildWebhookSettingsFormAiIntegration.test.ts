import { WEBHOOK_EMPTY_OPERATION } from '@/settings/developers/constants/WebhookEmptyOperation';
import { buildWebhookSettingsFormAiIntegration } from '@/settings/developers/utils/buildWebhookSettingsFormAiIntegration';

const FORM_VALUES = {
  targetUrl: 'https://example.com/webhook',
  description: '',
  operations: [
    { object: 'person', action: 'created' },
    { object: 'retiredObject', action: 'updated' },
    WEBHOOK_EMPTY_OPERATION,
  ],
  roleId: 'role-id',
  secret: 'signing-secret',
};

const buildIntegration = (onUpdate = jest.fn()) =>
  buildWebhookSettingsFormAiIntegration({
    values: FORM_VALUES,
    isNewWebhook: false,
    objectMetadataItems: [
      { nameSingular: 'person', labelPlural: 'People' },
      { nameSingular: 'company', labelPlural: 'Companies' },
    ],
    roles: [
      { id: 'role-id', label: 'Integrations', canBeAssignedToApiKeys: true },
      { id: 'member-id', label: 'Member', canBeAssignedToApiKeys: false },
    ],
    validationErrors: [],
    onUpdate,
  });

const getOptionValues = (fieldName: string) =>
  buildIntegration()
    .editableFields.find(({ name }) => name === fieldName)
    ?.options?.map(({ value }) => value);

describe('buildWebhookSettingsFormAiIntegration', () => {
  it('should never send the secret', () => {
    expect(JSON.stringify(buildIntegration())).not.toContain('signing-secret');
  });

  it('should give the events without the empty row', () => {
    expect(buildIntegration().values).toEqual({
      targetUrl: 'https://example.com/webhook',
      description: null,
      events: ['person.created', 'retiredObject.updated'],
      roleId: 'role-id',
    });
  });

  it('should offer every object and metadata event, and the current ones', () => {
    expect(getOptionValues('events')).toEqual(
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

  it('should turn events into rows, with an empty one to add more', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({
      events: ['company.*', 'metadata.view.updated', 'company.*'],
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
