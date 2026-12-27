import { type Person } from '@/people/types/Person';
import { type WorkspaceMember } from '~/generated-metadata/graphql';

export type AvatarGroupParticipant = {
  handle: string | null;
  displayName: string | null;
  person?: Pick<Person, 'id' | 'name' | 'avatarUrl'> | null;
  workspaceMember?: Pick<WorkspaceMember, 'id' | 'name' | 'avatarUrl'> | null;
};
