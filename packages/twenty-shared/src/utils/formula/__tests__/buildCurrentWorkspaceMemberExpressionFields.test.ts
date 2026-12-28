import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from '@/metadata/constants/standard-object-universal-identifiers.constant';
import { buildCurrentWorkspaceMemberExpressionFields } from '@/utils/formula/buildCurrentWorkspaceMemberExpressionFields';

const findFieldNames = (objectUniversalIdentifier: string) =>
  buildCurrentWorkspaceMemberExpressionFields({
    objectUniversalIdentifier,
    workspaceMemberFields: [],
  }).map(({ name }) => name);

describe('buildCurrentWorkspaceMemberExpressionFields', () => {
  it('should leave the workspace member object without one, as its records are cached without a reader', () => {
    expect(
      findFieldNames(STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person),
    ).toEqual(['$currentWorkspaceMember']);
    expect(
      findFieldNames(STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember),
    ).toEqual([]);
  });
});
