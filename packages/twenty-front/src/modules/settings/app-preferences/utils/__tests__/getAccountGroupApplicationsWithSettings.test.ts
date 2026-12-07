import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { getAccountGroupApplicationsWithSettings } from '@/settings/app-preferences/utils/getAccountGroupApplicationsWithSettings';
import { SettingsMenuItemScope } from '~/generated-metadata/graphql';

const buildApplicationWithPreferences = ({
  applicationId,
  hasSettingsMenuItem,
  hasVariable = false,
}: {
  applicationId: string;
  hasSettingsMenuItem: boolean;
  hasVariable?: boolean;
}): ApplicationWithPreferences => ({
  application: {
    id: applicationId,
    name: applicationId,
    universalIdentifier: `${applicationId}-universal-identifier`,
    logoUrl: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    runHealthCheckOnUserPreferences: false,
  },
  settingsMenuItems: hasSettingsMenuItem
    ? [
        {
          __typename: 'SettingsMenuItem',
          id: `${applicationId}-settings-menu-item-id`,
          universalIdentifier: `${applicationId}-settings-menu-item`,
          applicationId,
          frontComponentId: `${applicationId}-front-component-id`,
          title: 'My settings',
          icon: null,
          position: 0,
          scope: SettingsMenuItemScope.USER,
          slug: null,
        },
      ]
    : [],
  variables: hasVariable
    ? [
        {
          __typename: 'UserApplicationVariableValue',
          key: 'AI_SUMMARY_ENABLED',
          value: 'true',
          label: 'AI summaries',
          description: '',
          isSecret: false,
          isDeprecated: false,
          isRequired: false,
          type: 'BOOLEAN',
          options: null,
        },
      ]
    : [],
  missingRequiredVariables: [],
  connectionProviders: [],
});

const applicationsWithPreferences = [
  buildApplicationWithPreferences({
    applicationId: 'recorder',
    hasSettingsMenuItem: true,
  }),
  buildApplicationWithPreferences({
    applicationId: 'notetaker',
    hasSettingsMenuItem: true,
  }),
  buildApplicationWithPreferences({
    applicationId: 'archived-notetaker',
    hasSettingsMenuItem: true,
  }),
  buildApplicationWithPreferences({
    applicationId: 'without-settings',
    hasSettingsMenuItem: false,
  }),
  buildApplicationWithPreferences({
    applicationId: 'variables-only',
    hasSettingsMenuItem: false,
    hasVariable: true,
  }),
];

describe('getAccountGroupApplicationsWithSettings', () => {
  it('keeps applications connected with the account that have settings', () => {
    const applicationsWithSettings = getAccountGroupApplicationsWithSettings({
      group: {
        appAccounts: [
          { applicationId: 'recorder', archivedAt: null },
          {
            applicationId: 'archived-notetaker',
            archivedAt: '2026-09-02T00:00:00.000Z',
          },
          { applicationId: 'without-settings', archivedAt: null },
          { applicationId: 'variables-only', archivedAt: null },
        ],
      },
      applicationsWithPreferences,
    });

    expect(
      applicationsWithSettings.map(({ application }) => application.id),
    ).toEqual(['recorder', 'variables-only']);
  });

  it('returns nothing for an account without app connections', () => {
    expect(
      getAccountGroupApplicationsWithSettings({
        group: { appAccounts: [] },
        applicationsWithPreferences,
      }),
    ).toEqual([]);
  });
});
