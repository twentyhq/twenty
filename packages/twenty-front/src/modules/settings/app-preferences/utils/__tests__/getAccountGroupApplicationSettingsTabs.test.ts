import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { getAccountGroupApplicationSettingsTabs } from '@/settings/app-preferences/utils/getAccountGroupApplicationSettingsTabs';
import {
  IconAdjustments,
  IconSettings,
  type IconComponent,
} from 'twenty-ui/icon';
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
  settingsMenuItemIcon = 'IconSettings',
  hasVariable = false,
}: {
  name: string;
  settingsMenuItemTitles?: string[];
  settingsMenuItemIcon?: string | null;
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
    icon: settingsMenuItemIcon,
    position,
    scope: SettingsMenuItemScope.USER,
    slug: null,
  })),
  variables: hasVariable ? [RECORD_MY_MEETINGS_VARIABLE] : [],
  missingRequiredVariables: [],
  connectionProviders: [],
});

const ICONS_BY_KEY: Record<string, IconComponent> = {
  IconSettings,
  IconAdjustments,
};

const getIcon = ({
  iconKey,
  defaultIconKey,
}: {
  iconKey: string | null;
  defaultIconKey: string;
}) => ICONS_BY_KEY[iconKey ?? defaultIconKey];

describe('getAccountGroupApplicationSettingsTabs', () => {
  it('gives an app without a settings page one tab listing its variables', () => {
    const [variablesTab] = getAccountGroupApplicationSettingsTabs({
      applicationsWithSettings: [
        buildApplicationWithPreferences({ name: 'Meet', hasVariable: true }),
      ],
      currentWorkspace: null,
      getIcon,
    });

    expect(variablesTab.kind).toBe('variables');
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

    expect(tabs).toMatchObject([
      {
        kind: 'customSettings',
        frontComponentId: 'Recorder-0-front-component-id',
        tab: { title: 'Recorder', Icon: IconSettings },
      },
      {
        kind: 'customSettings',
        frontComponentId: 'Notetaker-0-front-component-id',
        tab: { title: 'Notetaker: Notes', Icon: IconSettings },
      },
      {
        kind: 'customSettings',
        frontComponentId: 'Notetaker-1-front-component-id',
        tab: { title: 'Notetaker: Sharing', Icon: IconSettings },
      },
    ]);
  });

  it('falls back to the adjustments icon for a settings page without an icon', () => {
    const [settingsTab] = getAccountGroupApplicationSettingsTabs({
      applicationsWithSettings: [
        buildApplicationWithPreferences({
          name: 'Recorder',
          settingsMenuItemTitles: ['Recording'],
          settingsMenuItemIcon: null,
        }),
      ],
      currentWorkspace: null,
      getIcon,
    });

    expect(settingsTab.tab.Icon).toBe(IconAdjustments);
  });
});
