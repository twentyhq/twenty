import { buildSettingsPageBrowsingContext } from '@/ai-chat/utils/buildSettingsPageBrowsingContext';

const path = '/settings/objects/companies/validation-rules/rule-id';
const forms = [
  {
    label: 'Validation rule',
    fields: [
      {
        name: 'expression',
        label: 'Condition',
        value: 'amount > 0',
        isChanged: true,
      },
    ],
  },
];

describe('buildSettingsPageBrowsingContext', () => {
  it('should leave forms out when the flag is off', () => {
    expect(
      buildSettingsPageBrowsingContext({
        path,
        forms,
        isFormContextEnabled: false,
      }),
    ).toEqual({ type: 'settingsPage', path });
  });

  it('should include the forms open on the page', () => {
    expect(
      buildSettingsPageBrowsingContext({
        path,
        forms,
        isFormContextEnabled: true,
      }),
    ).toEqual({ type: 'settingsPage', path, forms });
  });

  it('should leave forms out when none has a change or focus', () => {
    expect(
      buildSettingsPageBrowsingContext({
        path,
        forms: [],
        isFormContextEnabled: true,
      }),
    ).toEqual({ type: 'settingsPage', path });
  });
});
