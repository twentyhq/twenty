import { isDefined } from 'twenty-shared/utils';

import { getLogContext } from 'src/engine/core-modules/logger/storage/log-context.storage';

type UpgradeLogScalar = string | number | boolean;

type UpgradeLogFields = Record<string, UpgradeLogScalar | null | undefined>;

type FormatUpgradeLogParams = {
  humanMessage: string;
  event: string;
  logFields?: UpgradeLogFields;
};

const UPGRADE_LOG_PREFIX = '[upgrade]';

const NEEDS_QUOTING = /[\s"=]/;
const CONTROL_CHARACTERS = /[\n\r\t]/;

const escapeLogValue = (value: UpgradeLogScalar): string => {
  const raw = String(value);

  if (!NEEDS_QUOTING.test(raw) && !CONTROL_CHARACTERS.test(raw)) {
    return raw;
  }

  const escaped = raw
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');

  return `"${escaped}"`;
};

export const formatUpgradeLog = ({
  humanMessage,
  event,
  logFields = {},
}: FormatUpgradeLogParams): string => {
  const tailParts: string[] = [`event=${escapeLogValue(event)}`];
  const workerId = getLogContext()?.workerId;

  if (isDefined(workerId)) {
    tailParts.push(`workerId=${workerId}`);
  }

  for (const [key, value] of Object.entries(logFields)) {
    tailParts.push(
      `${key}=${isDefined(value) ? escapeLogValue(value) : String(value)}`,
    );
  }

  return `${humanMessage}\n${UPGRADE_LOG_PREFIX} ${tailParts.join(' ')}`;
};
