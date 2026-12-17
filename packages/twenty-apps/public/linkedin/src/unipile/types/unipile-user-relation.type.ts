import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export type UnipileUserRelation = {
  id: string;
  created_at?: string;
  user: UnipileUser;
};
