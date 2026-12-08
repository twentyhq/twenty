import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { getAccountGroupApplicationSettingsTabs } from '@/settings/app-preferences/utils/getAccountGroupApplicationSettingsTabs';
import { IconAdjustments, IconSettings } from 'twenty-ui/icon';
import { SettingsMenuItemScope } from '~/generated-metadata/graphql';

const RECORD_MY_MEETINGS_VARIABLE = {
  __typename: 'UserApplicationVariableValue' as const,
  key: 'RECORD_MY_MEETINGS',
  value: 'always',
  label: 'Record my meetings',
  description: '',
  isSecret: false,
  isDeprecated: false,
  isRequired: false,
  type: 'STRING',
  options: null,
};

const buildApplicationWithPreferences = ({
  name,
  settingsMenuItemTitles = [],
  hasVariable = false,
}: {
  name: string;
  settingsMenuItemTitles?: string[];
  hasVariable?: boolean;
}): ApplicationWithPreferences => ({
  application: {
    id: `${name}-id`,
    name,
    universalIdentifier: `${name}-universal-identifier`,
    logoUrl: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    runHealthCheckOnUserPreferences: false,
  },
  settingsMenuItems: settingsMenuItemTitles.map((title, position) => ({
    __typename: 'SettingsMenuItem',
    id: `${name}-${position}-id`,
    universalIdentifier: `${name}-${position}-universal-identifier`,
    applicationId: `${name}-id`,
    frontComponentId: `${name}-${position}-front-component-id`,
    title,
    icon: 'IconSettings',
    position,
    scope: SettingsMenuItemScope.USER,
    slug: null,
  })),
  variables: hasVariable ? [RECORD_MY_MEETINGS_VARIABLE] : [],
  missingRequiredVariables: [],
  connectionProviders: [],
});

const getIcon = (iconKey?: string | null) =>
  iconKey === 'IconSettings' ? IconSettings : IconAdjustments;

describe('getAccountGroupApplicationSettingsTabs', () => {
  it('gives an app without a settings page one tab listing its variables', () => {
    const [variablesTab] = getAccountGroupApplicationSettingsTabs({
      applicationsWithSettings: [
        buildApplicationWithPreferences({ name: 'Meet', hasVariable: true }),
      ],
      currentWorkspace: null,
      getIcon,
    });

    expect(variablesTab.frontComponentId).toBeNull();
    expect(variablesTab.tab).toEqual({
      id: 'Meet-universal-identifier',
      title: 'Meet',
      Icon: IconAdjustments,
    });
  });

  it('gives an app one tab per settings page, named after the app and the page', () => {
    const tabs = getAccountGroupApplicationSettingsTabs({
      applicationsWithSettings: [
        buildApplicationWithPreferences({
          name: 'Recorder',
          settingsMenuItemTitles: ['Recording'],
          hasVariable: true,
        }),
        buildApplicationWithPreferences({
          name: 'Notetaker',
          settingsMenuItemTitles: ['Notes', 'Sharing'],
        }),
      ],
      currentWorkspace: null,
      getIcon,
    });

    expect(
      tabs.map(({ tab, frontComponentId }) => ({
        title: tab.title,
        Icon: tab.Icon,
        frontComponentId,
      })),
    ).toEqual([
      {
        title: 'Recorder',
        Icon: IconSettings,
        frontComponentId: 'Recorder-0-front-component-id',
      },
      {
        title: 'Notetaker: Notes',
        Icon: IconSettings,
        frontComponentId: 'Notetaker-0-front-component-id',
      },
      {
        title: 'Notetaker: Sharing',
        Icon: IconSettings,
        frontComponentId: 'Notetaker-1-front-component-id',
      },
    ]);
  });
});
