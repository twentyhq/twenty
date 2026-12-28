import { isNonEmptyString } from '@sniptt/guards';
import { formatBytes, isDefined } from 'twenty-shared/utils';

import { formatAppDuration } from '@/app/format-app-duration';
import { type AppPlanSummary } from '@/app/deployment/types/app-plan.type';
import { type AppUploadProgress } from '@/app/deployment/types/app-upload-progress.type';
import { type InstalledApplicationChange } from '@/app/deployment/types/installed-application-change.type';
import { formatDataValue } from '@/data/format-data-value';
import { colorText, dimText, formatSuccessLine } from '@/output/style';

const formatChangeCount = ({
  count,
  label,
  color,
}: {
  count: number;
  label: string;
  color: 'green' | 'yellow' | 'red';
}) => {
  const text = `${count} ${label}`;

  return count === 0 ? dimText(text) : colorText(color, text);
};

const VERB_BY_CHANGE_TYPE = {
  INSTALL: 'Installed',
  UPGRADE: 'Upgraded',
  UNINSTALL: 'Uninstalled',
  ENABLE_AUTO_UPGRADE: 'Turned on auto-upgrade for',
  DISABLE_AUTO_UPGRADE: 'Turned off auto-upgrade for',
} as const;

export const formatApplySummary = ({
  applicationName,
  apiUrl,
  applicationChanges,
  summary,
  upload,
  isRegistrationCreated,
  clientGeneration,
  durationMilliseconds,
}: {
  applicationName: string;
  apiUrl: string;
  applicationChanges: InstalledApplicationChange[];
  summary: AppPlanSummary | undefined;
  upload: AppUploadProgress;
  isRegistrationCreated: boolean;
  clientGeneration: 'generated' | 'skipped';
  durationMilliseconds: number;
}) => {
  const changes = isDefined(summary)
    ? [
        formatChangeCount({
          count: summary.create,
          label: 'added',
          color: 'green',
        }),
        formatChangeCount({
          count: summary.update,
          label: 'changed',
          color: 'yellow',
        }),
        formatChangeCount({
          count: summary.delete,
          label: 'deleted',
          color: 'red',
        }),
      ].join(dimText(' · '))
    : dimText('changes not reported');
  const fileLabel = upload.fileCount === 1 ? 'file' : 'files';
  const unchangedLabel =
    upload.unchangedFileCount > 0
      ? `, ${upload.unchangedFileCount} unchanged`
      : '';

  return [
    formatSuccessLine(
      `Applied ${formatDataValue(applicationName)} to ${apiUrl} ${dimText(`in ${formatAppDuration(durationMilliseconds)}`)}`,
    ),
    `  ${changes}${dimText(` · ${upload.fileCount} ${fileLabel} uploaded (${formatBytes(upload.byteCount)})${unchangedLabel}`)}`,
    ...applicationChanges.map(({ type, name, targetVersion }) =>
      dimText(
        `  ${[VERB_BY_CHANGE_TYPE[type], name, targetVersion]
          .filter(isNonEmptyString)
          .map(formatDataValue)
          .join(' ')}.`,
      ),
    ),
    isRegistrationCreated
      ? dimText('  Registered the app and installed it in this workspace.')
      : '',
    clientGeneration === 'generated'
      ? dimText('  Regenerated the typed API client.')
      : '',
  ]
    .filter(isNonEmptyString)
    .join('\n');
};
