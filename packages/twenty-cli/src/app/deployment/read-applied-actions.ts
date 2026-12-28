import { parseAppPlan } from '@/app/deployment/parse-app-plan';
import { CliError } from '@/output/cli-error';

export const readAppliedActions = ({
  value,
  applicationUniversalIdentifier,
}: {
  value: unknown;
  applicationUniversalIdentifier: string;
}) => {
  try {
    return parseAppPlan({ value, applicationUniversalIdentifier });
  } catch (error) {
    if (error instanceof CliError) {
      return undefined;
    }

    throw error;
  }
};
