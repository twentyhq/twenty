import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceMember } from '@/workspace-member/types/WorkspaceMember';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { type Role } from '~/generated-metadata/graphql';

export type CurrentWorkspaceMember = Omit<
  WorkspaceMember,
  'createdAt' | 'updatedAt' | 'userId' | 'userEmail' | '__typename'
> & {
  userEmail?: string;
  recordFields?: ObjectRecord | null;
  roles?: Pick<Role, 'universalIdentifier'>[] | null;
};

export const currentWorkspaceMemberState =
  createAtomState<CurrentWorkspaceMember | null>({
    key: 'currentWorkspaceMemberState',
    defaultValue: null,
    useLocalStorage: true,
    localStorageOptions: {
      getOnInit: true,
      project: (member, current) =>
        member && {
          ...member,
          recordFields:
            isDefined(current) &&
            current.id === member.id &&
            current.userWorkspaceId === member.userWorkspaceId
              ? current.recordFields
              : undefined,
        },
    },
  });
