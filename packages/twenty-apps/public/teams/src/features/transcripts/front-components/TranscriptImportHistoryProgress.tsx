import { useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { MetricRow } from 'twenty-ui/components';
import { Card } from 'twenty-ui/primitives/surfaces';
import { Text } from 'twenty-ui/primitives/typography';

import { type TeamsTranscriptHistoryView } from 'src/features/transcripts/front-components/types/teams-transcript-history-view.type';
import { formatTeamsTranscriptHistoryDate } from 'src/features/transcripts/front-components/utils/format-teams-transcript-history-date';

type TranscriptImportHistoryProgressProps = {
  view: Extract<TeamsTranscriptHistoryView, { kind: 'importing' | 'imported' }>;
};

export const TranscriptImportHistoryProgress = ({
  view,
}: TranscriptImportHistoryProgressProps) => {
  const { t, locale } = useTranslate();

  const title =
    view.kind === 'importing'
      ? t('Importing transcripts...')
      : t('Import finished.');

  return (
    <Card.Root aria-label={title}>
      <Card.Header>
        <Text size="sm" weight="medium" color="primary">
          {title}
        </Text>
      </Card.Header>
      <Card.Content>
        <MetricRow
          value={
            isDefined(view.toImportCount)
              ? t('{importedCount} of {toImportCount}', {
                  importedCount: view.importedCount,
                  toImportCount: view.toImportCount,
                })
              : view.importedCount
          }
        >
          {t('Imported')}
        </MetricRow>
        <MetricRow value={view.skippedCount}>
          {t('Already in Twenty or deleted')}
        </MetricRow>
        <MetricRow value={view.unavailableCount}>
          {t('Not available from Microsoft')}
        </MetricRow>
        {!isDefined(view.toImportCount) && isDefined(view.checkedThrough) && (
          <Text size="xs" color="tertiary">
            {t('Checked back to {date}', {
              date: formatTeamsTranscriptHistoryDate({
                date: view.checkedThrough,
                locale,
              }),
            })}
          </Text>
        )}
      </Card.Content>
    </Card.Root>
  );
};
