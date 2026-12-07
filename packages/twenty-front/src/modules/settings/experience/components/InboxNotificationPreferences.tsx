import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  getEffectiveInboxPreferences,
  INBOX_PREFERENCE_DEFINITIONS,
  INBOX_PREFERENCE_KEYS,
} from 'twenty-shared/ai';
import { IconRestore } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { InboxNotificationPreferenceTable } from '@/settings/experience/components/InboxNotificationPreferenceTable';
import { useInboxMemberPreferences } from '@/settings/experience/hooks/useInboxMemberPreferences';
import { buildInboxPreferenceScopeWithChange } from '@/settings/experience/utils/buildInboxPreferenceScopeWithChange';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

const StyledTableActions = styled.div`
  display: flex;
  margin-top: ${themeCssVariables.spacing[3]};
`;

export const InboxNotificationPreferences = () => {
  const { t } = useLingui();
  const { memberPreferences, saveMemberPreferences } =
    useInboxMemberPreferences();

  const effectivePreferences = getEffectiveInboxPreferences({
    preferences: { member: memberPreferences },
    channelId: null,
  });
  const changedKeys = INBOX_PREFERENCE_KEYS.filter(
    (key) =>
      !isDeeplyEqual(
        effectivePreferences[key],
        INBOX_PREFERENCE_DEFINITIONS[key].defaultPreference,
      ),
  );

  return (
    <div>
      <InboxNotificationPreferenceTable
        preferences={effectivePreferences}
        changedKeys={changedKeys}
        onChange={(key, change) =>
          void saveMemberPreferences(
            buildInboxPreferenceScopeWithChange({
              scope: memberPreferences,
              key,
              change,
            }),
          )
        }
      />
      {changedKeys.length > 0 && (
        <StyledTableActions>
          <Button
            size="sm"
            startIcon={<IconRestore />}
            onClick={() => void saveMemberPreferences({})}
          >
            {t`Reset to defaults`}
          </Button>
        </StyledTableActions>
      )}
    </div>
  );
};
