import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getObjectReferenceIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-object-reference-issues.util';

const getIssues = (objectName: string) =>
  getObjectReferenceIssues({
    step: { id: 'step-1', name: 'Create record' },
    path: 'settings.input.objectName',
    value: objectName,
    flatObjectMetadata: undefined,
    objectIdByNameSingular: { company: 'company-id', person: 'person-id' },
    flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
    flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
    application: null,
  });

describe('getObjectReferenceIssues', () => {
  it('accepts an object of the workspace', () => {
    expect(getIssues('company')).toEqual([]);
  });

  it('flags an unknown object and suggests the closest names', () => {
    expect(getIssues('compny')).toEqual([
      expect.objectContaining({
        severity: 'error',
        code: 'OBJECT_NOT_FOUND',
        stepId: 'step-1',
        path: 'settings.input.objectName',
        suggestions: ['company'],
      }),
    ]);
  });
});
