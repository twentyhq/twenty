import {
  type RecordSharingFieldsFragment,
  type RecordSharingRoleDto,
} from '~/generated-metadata/graphql';

export type Sharing<TAccessLevel extends string> = Pick<
  RecordSharingFieldsFragment,
  'isShareable' | 'isPrivate' | 'canManageSharing' | 'hasManagedGeneralAccess'
> & {
  shares: (Pick<
    RecordSharingFieldsFragment['shares'][number],
    'id' | 'principalId' | 'principalType' | 'principalRoleId' | 'rowCause'
  > & { accessLevel: TAccessLevel })[];
  roles: (Pick<RecordSharingRoleDto, 'id' | 'label'> &
    Partial<Pick<RecordSharingRoleDto, 'canRead'>>)[];
};
