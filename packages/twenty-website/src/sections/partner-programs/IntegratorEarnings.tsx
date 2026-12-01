import { msg } from '@lingui/core/macro';

import { getServerI18n } from '@/platform/i18n/get-server-i18n';
import { Body, Eyebrow, Heading, SectionIntro, SectionShell } from '@/ui';

import { IntegratorLedger } from './IntegratorLedger';

export function IntegratorEarnings() {
  const i18n = getServerI18n();

  return (
    <SectionShell keepsTopRhythm rhythm="spacious" scheme="light">
      <IntegratorLedger
        // one line per line of the bill, each saying what the one beside
        // it rests on
        footnoteLines={[
          {
            icon: 'seats',
            text: i18n._(msg`Seats on the workspaces you set up`),
          },
          {
            icon: 'plan',
            text: i18n._(msg`Organization plan, billed yearly`),
          },
          {
            icon: 'share',
            text: i18n._(msg`On Organization and Enterprise plans`),
          },
          { icon: 'months', text: i18n._(msg`Every month for a year`) },
        ]}
        intro={
          <SectionIntro>
            <Eyebrow>{i18n._(msg`Commission`)}</Eyebrow>
            <Heading as="h2" size="lg" weight="light">
              {i18n._(msg`Earn from *day one*`)}
            </Heading>
            <Body muted size="md">
              {i18n._(
                msg`20% of seat revenue on every client you bring, every month for a year.`,
              )}
            </Body>
          </SectionIntro>
        }
      />
    </SectionShell>
  );
}
