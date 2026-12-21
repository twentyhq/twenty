import { AggregateOperations } from 'twenty-shared/types';

import { getEmptyWorkspaceConversionArgumentsMock } from 'src/engine/core-modules/application/application-manifest/__mocks__/get-empty-workspace-conversion-arguments.mock';
import { fromViewFieldManifestToUniversalFlatViewField } from 'src/engine/core-modules/application/application-manifest/converters/from-view-field-manifest-to-universal-flat-view-field.util';

describe('fromViewFieldManifestToUniversalFlatViewField', () => {
  const now = '2026-01-01T00:00:00.000Z';
  const applicationUniversalIdentifier = 'app-uuid-1';
  const viewUniversalIdentifier = 'view-uuid-1';

  it('should convert a view field manifest with defaults', () => {
    const result = fromViewFieldManifestToUniversalFlatViewField({
      ...getEmptyWorkspaceConversionArgumentsMock(),
      viewFieldManifest: {
        universalIdentifier: 'vf-uuid-1',
        fieldMetadataUniversalIdentifier: 'field-uuid-1',
        position: 0,
      },
      viewUniversalIdentifier,
      applicationUniversalIdentifier,
      now,
    });

    expect(result.universalIdentifier).toBe('vf-uuid-1');
    expect(result.fieldMetadataUniversalIdentifier).toBe('field-uuid-1');
    expect(result.viewUniversalIdentifier).toBe(viewUniversalIdentifier);
    expect(result.isVisible).toBe(true);
    expect(result.size).toBe(0);
    expect(result.position).toBe(0);
    expect(result.aggregateOperation).toBeNull();
    expect(result.viewFieldGroupUniversalIdentifier).toBeNull();
    expect(result.label).toBeNull();
  });

  it('should respect explicit values', () => {
    const result = fromViewFieldManifestToUniversalFlatViewField({
      ...getEmptyWorkspaceConversionArgumentsMock(),
      viewFieldManifest: {
        universalIdentifier: 'vf-uuid-2',
        fieldMetadataUniversalIdentifier: 'field-uuid-2',
        position: 5,
        isVisible: false,
        size: 200,
        aggregateOperation: AggregateOperations.COUNT,
        viewFieldGroupUniversalIdentifier: 'vfg-uuid-1',
      },
      viewUniversalIdentifier,
      applicationUniversalIdentifier,
      now,
    });

    expect(result.isVisible).toBe(false);
    expect(result.size).toBe(200);
    expect(result.position).toBe(5);
    expect(result.aggregateOperation).toBe(AggregateOperations.COUNT);
    expect(result.viewFieldGroupUniversalIdentifier).toBe('vfg-uuid-1');
  });

  it.each([
    { label: '  Open   tasks ', expectedLabel: 'Open tasks' },
    { label: '   ', expectedLabel: null },
    { label: '', expectedLabel: null },
  ])(
    'should store the label "$label" as $expectedLabel',
    ({ label, expectedLabel }) => {
      const result = fromViewFieldManifestToUniversalFlatViewField({
        ...getEmptyWorkspaceConversionArgumentsMock(),
        viewFieldManifest: {
          universalIdentifier: 'vf-uuid-3',
          fieldMetadataUniversalIdentifier: 'field-uuid-3',
          position: 0,
          label,
        },
        viewUniversalIdentifier,
        applicationUniversalIdentifier,
        now,
      });

      expect(result.label).toBe(expectedLabel);
    },
  );
});
