import { isNull } from '@sniptt/guards';
import satisfies from 'semver/functions/satisfies';
import validRange from 'semver/ranges/valid';

import { CliError } from '@/output/cli-error';

// An invalid range is left to the server, which reads it as requiredServerVersionRange
export const assertCliSatisfiesEngineRange = ({
  cliVersion,
  engineRange,
}: {
  cliVersion: string;
  engineRange: string | null;
}) => {
  if (isNull(engineRange) || isNull(validRange(engineRange))) {
    return;
  }

  if (satisfies(cliVersion, engineRange, { includePrerelease: true })) {
    return;
  }

  throw new CliError({
    code: 'CLI_VERSION_UNSUPPORTED',
    message: `This app requires twenty ${engineRange} in engines.twenty; this is twenty ${cliVersion}.`,
    hint: 'Install a twenty CLI version that satisfies engines.twenty, then try again.',
    details: { cliVersion, engineRange },
  });
};
