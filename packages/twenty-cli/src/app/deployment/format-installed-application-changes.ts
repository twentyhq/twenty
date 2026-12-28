import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type InstalledApplicationChange } from '@/app/deployment/types/installed-application-change.type';
import { formatDataValue } from '@/data/format-data-value';
import { boldText, colorText } from '@/output/style';

const STYLE_BY_TYPE = {
  INSTALL: { sign: '+', color: 'green', verb: 'will be installed' },
  UPGRADE: { sign: '~', color: 'yellow', verb: 'will be upgraded' },
  UNINSTALL: {
    sign: '-',
    color: 'red',
    verb: 'will be uninstalled, with all its objects, fields and data',
  },
  ENABLE_AUTO_UPGRADE: {
    sign: '~',
    color: 'yellow',
    verb: 'will have auto-upgrade turned on',
  },
  DISABLE_AUTO_UPGRADE: {
    sign: '~',
    color: 'yellow',
    verb: 'will have auto-upgrade turned off',
  },
} as const;

const formatVersions = ({
  type,
  currentVersion,
  targetVersion,
}: InstalledApplicationChange) =>
  (type === 'UPGRADE'
    ? [currentVersion ?? 'unknown version', targetVersion ?? 'latest version']
    : [currentVersion ?? targetVersion]
  )
    .filter(isDefined)
    .map(formatDataValue)
    .join(' -> ');

const formatRequestLines = ({
  requestedCapabilities,
  requestedIframeMediaPermissions,
}: InstalledApplicationChange) => [
  ...(isNonEmptyArray(requestedCapabilities)
    ? [
        `      gets the capabilities: ${requestedCapabilities.map(formatDataValue).join(', ')}`,
      ]
    : []),
  ...requestedIframeMediaPermissions.map(
    ({ origin, microphone, camera }) =>
      `      gets access to: ${[
        ...(microphone ? ['microphone'] : []),
        ...(camera ? ['camera'] : []),
      ].join(', ')} (${formatDataValue(origin)})`,
  ),
];

export const formatInstalledApplicationChanges = ({
  applicationChanges,
  stream = process.stdout,
}: {
  applicationChanges: InstalledApplicationChange[];
  stream?: NodeJS.WriteStream;
}) =>
  [
    boldText('Applications:', stream),
    ...applicationChanges.flatMap((change) => {
      const { sign, color, verb } = STYLE_BY_TYPE[change.type];
      const label = [formatDataValue(change.name), formatVersions(change)]
        .filter((part) => part.length > 0)
        .join(' ');

      return [
        colorText(color, `  ${sign} ${label} ${verb}`, stream),
        ...formatRequestLines(change),
      ];
    }),
  ].join('\n');
