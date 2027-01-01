import { type Sharing } from '@/object-record/record-sharing/types/Sharing';
import { type RecordSharePrincipalInput } from '~/generated-metadata/graphql';

export type SharingState<TAccessLevel extends string> = {
  sharing: Sharing<TAccessLevel> | undefined;
  loading: boolean;
  error: Error | undefined;
  saving: boolean;
  isUpgradeRequired?: boolean;
  // Each change resolves to undefined when it failed
  // Left out when access cannot be given to everyone
  setPrivate?: (isPrivate: boolean) => Promise<unknown>;
  // Left out when shares can only be removed
  setShare?: (share: {
    principal: RecordSharePrincipalInput;
    accessLevel: TAccessLevel;
  }) => Promise<Sharing<TAccessLevel> | undefined>;
  removeShare: (share: {
    principal: RecordSharePrincipalInput;
  }) => Promise<Sharing<TAccessLevel> | undefined>;
  refetch: () => Promise<unknown>;
};
