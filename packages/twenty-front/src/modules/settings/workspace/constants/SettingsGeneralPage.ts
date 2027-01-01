import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconKey, IconSettings2 } from 'twenty-ui/icon';

import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { SETTINGS_GENERAL_SECTION_IDS } from '@/settings/workspace/constants/SettingsGeneralSectionIds';
import { SETTINGS_GENERAL_TABS } from '@/settings/workspace/constants/SettingsGeneralTabs';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const SETTINGS_GENERAL_PAGE = {
  path: SettingsPath.General,
  label: msg`General`,
  Icon: IconSettings2,
  tabs: {
    [SETTINGS_GENERAL_TABS.TABS_IDS.GENERAL]: {
      label: msg`General`,
      Icon: IconSettings2,
      sections: {
        [SETTINGS_GENERAL_SECTION_IDS.PICTURE]: {
          label: msg`Picture`,
          keywords: [msg`Workspace logo`],
        },
        [SETTINGS_GENERAL_SECTION_IDS.NAME]: {
          label: msg`Name`,
          keywords: [msg`Workspace name`],
        },
        [SETTINGS_GENERAL_SECTION_IDS.DANGER_ZONE]: {
          label: msg`Danger zone`,
          keywords: [msg`Delete workspace`],
        },
      },
    },
    [SETTINGS_GENERAL_TABS.TABS_IDS.SECURITY]: {
      label: msg`Security`,
      Icon: IconKey,
      requiredAccess: { permissionFlag: PermissionFlagType.SECURITY },
      sections: {
        [SETTINGS_GENERAL_SECTION_IDS.SSO]: {
          label: msg`SSO`,
          keywords: [msg`Single sign-on`],
        },
        [SETTINGS_GENERAL_SECTION_IDS.AUTHENTICATION]: {
          label: msg`Authentication`,
          keywords: [msg`Login`, msg`Password`],
        },
        [SETTINGS_GENERAL_SECTION_IDS.AUDIT_LOGS]: {
          label: msg`Audit Logs`,
          keywords: [msg`Log retention`],
        },
        [SETTINGS_GENERAL_SECTION_IDS.EMBEDDING]: {
          label: msg`Embedding this workspace`,
          keywords: [msg`Iframe`],
        },
        [SETTINGS_GENERAL_SECTION_IDS.IFRAME_MEDIA_PERMISSIONS]: {
          label: msg`Microphone and camera in iframes`,
        },
        [SETTINGS_GENERAL_SECTION_IDS.SECURITY_OTHER]: {
          label: msg`Other`,
          keywords: [
            msg`Default Role`,
            msg`Editable Profile Fields`,
            msg`Members can connect`,
            msg`Apps`,
            msg`Trash`,
          ],
        },
      },
    },
  },
} as const satisfies SettingsPageDefinition;
