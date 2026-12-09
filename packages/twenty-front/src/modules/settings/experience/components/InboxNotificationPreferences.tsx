import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  INBOX_PREFERENCE_DEFINITIONS,
  INBOX_PREFERENCE_KEYS,
} from 'twenty-shared/ai';
import { IconRestore } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { InboxNotificationPreferenceTable } from '@/settings/experience/components/InboxNotificationPreferenceTable';
import { useSaveInboxMemberPreferences } from '@/settings/experience/hooks/useSaveInboxMemberPreferences';
import { inboxEffectivePreferencesSelector } from '@/settings/experience/states/inboxEffectivePreferencesSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

const StyledTableActions = styled.div`
  display: flex;
  margin-top: ${themeCssVariables.spacing[3]};
`;

export const InboxNotificationPreferences = () => {
  const { t } = useLingui();
  const inboxEffectivePreferences = useAtomStateValue(
    inboxEffectivePreferencesSelector,
  );
  const { saveInboxPreferenceChange, resetInboxMemberPreferences } =
    useSaveInboxMemberPreferences();

  const changedKeys = INBOX_PREFERENCE_KEYS.filter(
    (key) =>
      !isDeeplyEqual(
        inboxEffectivePreferences[key],
        INBOX_PREFERENCE_DEFINITIONS[key].defaultPreference,
      ),
  );

  return (
    <div>
      <InboxNotificationPreferenceTable
        preferences={inboxEffectivePreferences}
        changedKeys={changedKeys}
        onChange={(preferenceChange) =>
          void saveInboxPreferenceChange(preferenceChange)
        }
      />
      {changedKeys.length > 0 && (
        <StyledTableActions>
          <Button
            size="sm"
            startIcon={<IconRestore />}
            onClick={() => void resetInboxMemberPreferences()}
          >
            {t`Reset to defaults`}
          </Button>
        </StyledTableActions>
      )}
    </div>
  );
};
