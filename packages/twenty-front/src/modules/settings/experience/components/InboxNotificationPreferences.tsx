import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  INBOX_ATTENTION_LEVEL,
  INBOX_PREFERENCE_KEYS,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';
import { Switch } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { InboxBadgeLevelPreview } from '@/settings/experience/components/InboxBadgeLevelPreview';
import { INBOX_BADGE_LEVEL_LABELS } from '@/settings/experience/constants/InboxBadgeLevelLabels';
import { INBOX_PREFERENCE_KEY_ICONS } from '@/settings/experience/constants/InboxPreferenceKeyIcons';
import { INBOX_PREFERENCE_KEY_LABELS } from '@/settings/experience/constants/InboxPreferenceKeyLabels';
import { useSaveInboxPreferenceChange } from '@/settings/experience/hooks/useSaveInboxPreferenceChange';
import { inboxEffectivePreferencesSelector } from '@/settings/experience/states/inboxEffectivePreferencesSelector';
import { Select } from '@/ui/input/components/Select';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const BADGE_LEVELS: InboxAttentionLevel[] = [
  INBOX_ATTENTION_LEVEL.RED,
  INBOX_ATTENTION_LEVEL.GRAY,
  INBOX_ATTENTION_LEVEL.NONE,
];

const GRID_AUTO_COLUMNS = 'minmax(0, 1fr) 140px 56px';

const StyledLabel = styled.span`
  color: ${themeCssVariables.font.color.primary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledIconContainer = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  justify-content: center;
`;

export const InboxNotificationPreferences = () => {
  const { t, i18n } = useLingui();
  const theme = useTheme();
  const inboxEffectivePreferences = useAtomStateValue(
    inboxEffectivePreferencesSelector,
  );
  const { saveInboxPreferenceChange } = useSaveInboxPreferenceChange();
  const badgeOptions = BADGE_LEVELS.map((level) => ({
    value: level,
    label: i18n._(INBOX_BADGE_LEVEL_LABELS[level]),
    LeftComponent: <InboxBadgeLevelPreview level={level} />,
  }));

  return (
    <Table>
      <TableRow gridAutoColumns={GRID_AUTO_COLUMNS}>
        <TableHeader>{t`Notify me about`}</TableHeader>
        <TableHeader>{t`In app`}</TableHeader>
        <TableHeader align="center">{t`Push`}</TableHeader>
      </TableRow>
      <TableBody>
        {INBOX_PREFERENCE_KEYS.map((key) => {
          const label = i18n._(INBOX_PREFERENCE_KEY_LABELS[key]);
          const PreferenceIcon = INBOX_PREFERENCE_KEY_ICONS[key];

          return (
            <TableRow key={key} gridAutoColumns={GRID_AUTO_COLUMNS}>
              <TableCell gap={themeCssVariables.spacing[2]}>
                <StyledIconContainer>
                  <PreferenceIcon
                    size={theme.icon.size.md}
                    color={theme.font.color.primary}
                    stroke={theme.icon.stroke.sm}
                  />
                </StyledIconContainer>
                <StyledLabel>{label}</StyledLabel>
              </TableCell>
              <TableCell>
                <Select<InboxAttentionLevel>
                  dropdownId={`inbox-preference-badge-${key}`}
                  ariaLabel={t`In app for ${label}`}
                  dropdownWidthAuto
                  fullWidth
                  needIconCheck
                  selectSizeVariant="small"
                  options={badgeOptions}
                  value={inboxEffectivePreferences[key].badge}
                  onChange={(badge) =>
                    void saveInboxPreferenceChange({ key, change: { badge } })
                  }
                />
              </TableCell>
              <TableCell align="center">
                <Switch
                  size="sm"
                  aria-label={t`Push for ${label}`}
                  checked={inboxEffectivePreferences[key].push}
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
