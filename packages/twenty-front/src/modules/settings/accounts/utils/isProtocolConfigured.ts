import { isNonEmptyString } from '@sniptt/guards';
import { type ConnectionParametersInput } from '~/generated-metadata/graphql';

type ProtocolConnectionFields = Partial<
  Pick<ConnectionParametersInput, 'host' | 'password'>
>;

export const isProtocolConfigured = (
  config: ProtocolConnectionFields | undefined,
): boolean => {
  return (
    isNonEmptyString(config?.host?.trim()) &&
    isNonEmptyString(config?.password?.trim())
  );
};

export const isProtocolConfiguredForUpdate = (
  config: ProtocolConnectionFields | undefined,
): boolean => {
  return isNonEmptyString(config?.host?.trim());
};
