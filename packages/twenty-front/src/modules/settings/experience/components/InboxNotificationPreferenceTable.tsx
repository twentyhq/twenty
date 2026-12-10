import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  INBOX_ATTENTION_LEVEL,
  INBOX_PREFERENCE_KEYS,
  type InboxAttentionLevel,
  type InboxEffectivePreferences,
  type InboxPreferenceKey,
} from 'twenty-shared/ai';
import { SegmentedControl } from 'twenty-ui/components/input';
import { Switch } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { INBOX_BADGE_LEVEL_LABELS } from '@/settings/experience/constants/InboxBadgeLevelLabels';
import { INBOX_PREFERENCE_KEY_LABELS } from '@/settings/experience/constants/InboxPreferenceKeyLabels';
import { useSaveInboxPreferenceChange } from '@/settings/experience/hooks/useSaveInboxPreferenceChange';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';

const BADGE_LEVELS: InboxAttentionLevel[] = [
  INBOX_ATTENTION_LEVEL.RED,
  INBOX_ATTENTION_LEVEL.GRAY,
  INBOX_ATTENTION_LEVEL.NONE,
];

const GRID_AUTO_COLUMNS = 'minmax(0, 1fr) 200px 48px';

const StyledLabel = styled.span`
  color: ${themeCssVariables.font.color.primary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledChangedDot = styled.span`
  background: ${themeCssVariables.color.blue};
  border-radius: ${themeCssVariables.border.radius.rounded};
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[1.5]};
  width: ${themeCssVariables.spacing[1.5]};
`;

type InboxNotificationPreferenceTableProps = {
  preferences: InboxEffectivePreferences;
  changedKeys: InboxPreferenceKey[];
};

export const InboxNotificationPreferenceTable = ({
  preferences,
  changedKeys,
}: InboxNotificationPreferenceTableProps) => {
  const { t, i18n } = useLingui();
  const { saveInboxPreferenceChange } = useSaveInboxPreferenceChange();
  const badgeOptions = BADGE_LEVELS.map((level) => ({
    value: level,
    label: i18n._(INBOX_BADGE_LEVEL_LABELS[level]),
  }));

  return (
    <Table>
      <TableRow gridAutoColumns={GRID_AUTO_COLUMNS}>
        <TableHeader>{t`Notify me about`}</TableHeader>
        <TableHeader>{t`Badge`}</TableHeader>
        <TableHeader align="center">{t`Push`}</TableHeader>
      </TableRow>
      <TableBody>
        {INBOX_PREFERENCE_KEYS.map((key) => {
          const label = i18n._(INBOX_PREFERENCE_KEY_LABELS[key]);

          return (
            <TableRow key={key} gridAutoColumns={GRID_AUTO_COLUMNS}>
              <TableCell gap={themeCssVariables.spacing[2]}>
                <StyledLabel>{label}</StyledLabel>
                {changedKeys.includes(key) && (
                  <StyledChangedDot role="img" aria-label={t`Changed`} />
                )}
              </TableCell>
              <TableCell>
                <SegmentedControl
                  aria-label={t`Badge for ${label}`}
                  size="sm"
                  fullWidth
                  options={badgeOptions}
                  value={preferences[key].badge}
                  onValueChange={(badge) =>
                    void saveInboxPreferenceChange({ key, change: { badge } })
                  }
                />
              </TableCell>
              <TableCell align="center">
                <Switch
                  aria-label={t`Push for ${label}`}
                  checked={preferences[key].push}
                  onCheckedChange={(push) =>
                    void saveInboxPreferenceChange({ key, change: { push } })
                  }
                />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
