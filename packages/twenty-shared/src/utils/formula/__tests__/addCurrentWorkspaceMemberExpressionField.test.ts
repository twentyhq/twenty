import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { addCurrentWorkspaceMemberExpressionField } from '@/utils/formula/addCurrentWorkspaceMemberExpressionField';

describe('addCurrentWorkspaceMemberExpressionField', () => {
  it('should let a field of the object hide the current workspace member', () => {
    const fields: ExpressionFieldDescriptor[] = [
      {
        name: 'currentWorkspaceMember',
        type: FieldMetadataType.TEXT,
        universalIdentifier: 'opportunity-current-workspace-member',
      },
    ];

    expect(
      addCurrentWorkspaceMemberExpressionField({
        fields,
        workspaceMemberFields: [
          {
            name: 'userEmail',
            type: FieldMetadataType.TEXT,
            universalIdentifier: 'workspace-member-user-email',
          },
        ],
      }),
    ).toEqual(fields);
  });
});
