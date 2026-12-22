import { OUTPUT_SCHEMA_MAX_COLLECTED_PATHS } from '@/workflow/workflow-schema/constants/OutputSchemaMaxCollectedPaths';
import { VARIABLE_PATH_MAX_LENGTH } from '@/workflow/workflow-schema/constants/VariablePathMaxLength';

import { type BaseOutputSchemaV2 } from '../../types/BaseOutputSchema';
import { collectOutputSchemaPaths } from '../collect-output-schema-paths';

describe('collectOutputSchemaPaths', () => {
  const testSchema: BaseOutputSchemaV2 = {
    user: {
      isLeaf: false,
      type: 'object',
      label: 'user',
      value: {
        name: {
          isLeaf: true,
          type: 'string',
          label: 'name',
          value: 'Test',
        },
      },
    },
    id: {
      isLeaf: true,
      type: 'string',
      label: 'id',
      value: '1',
    },
  };

  it('should enumerate both intermediate nodes and leaves', () => {
    expect(collectOutputSchemaPaths(testSchema)).toEqual([
      'user',
      'user.name',
      'id',
    ]);
  });

  it('should return an empty array for an empty schema', () => {
    expect(collectOutputSchemaPaths({})).toEqual([]);
  });

  it('should not throw when a non-leaf node has a null value', () => {
    const schemaWithNullNode: BaseOutputSchemaV2 = {
      // @ts-expect-error persisted schemas can hold a null node
      data: {
        isLeaf: false,
        type: 'object',
        label: 'Data',
        value: null,
      },
      id: {
        isLeaf: true,
        type: 'string',
        label: 'id',
        value: '1',
      },
    };

    expect(collectOutputSchemaPaths(schemaWithNullNode)).toEqual([
      'data',
      'id',
    ]);
  });

  it('should stop at the maximum number of paths', () => {
    const wideSchema: BaseOutputSchemaV2 = Object.fromEntries(
      Array.from(
        { length: OUTPUT_SCHEMA_MAX_COLLECTED_PATHS + 1 },
        (_, index) => [
          `key${index}`,
          { isLeaf: true, type: 'string', label: 'key', value: '' },
        ],
      ),
    );

    expect(collectOutputSchemaPaths(wideSchema)).toHaveLength(
      OUTPUT_SCHEMA_MAX_COLLECTED_PATHS,
    );
  });

  it('should skip paths above the maximum length', () => {
    expect(
      collectOutputSchemaPaths({
        ...testSchema,
        ['a'.repeat(VARIABLE_PATH_MAX_LENGTH + 1)]: {
          isLeaf: true,
          type: 'string',
          label: 'too long',
          value: '',
        },
      }),
    ).toEqual(['user', 'user.name', 'id']);
  });
});
