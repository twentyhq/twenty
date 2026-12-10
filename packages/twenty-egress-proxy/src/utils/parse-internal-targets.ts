import { isIP } from 'node:net';

import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { formatInternalTarget } from './format-internal-target';
import { normalizeOutboundHost } from './normalize-outbound-host';
import { parseConnectTarget } from './parse-connect-target';

const HOSTNAME_PATTERN = /^[a-z0-9_-]+(\.[a-z0-9_-]+)*$/;

export const parseInternalTargets = (value: string): string[] =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter(isNonEmptyString)
    .map((entry) => {
      const target = parseConnectTarget(entry);
      const hostname = normalizeOutboundHost(target?.host ?? '');

      if (
        !isDefined(target) ||
        (isIP(hostname) === 0 && !HOSTNAME_PATTERN.test(hostname))
      ) {
        throw new Error(
          `EGRESS_PROXY_INTERNAL_TARGETS entries must be host:port pairs, got ${entry}`,
        );
      }

      return formatInternalTarget({ hostname, port: target.port });
    });
