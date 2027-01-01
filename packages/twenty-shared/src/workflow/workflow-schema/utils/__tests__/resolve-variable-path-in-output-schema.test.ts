import { OUTPUT_SCHEMA_MAX_COLLECTED_PATHS } from '@/workflow/workflow-schema/constants/OutputSchemaMaxCollectedPaths';
import { VARIABLE_PATH_MAX_LENGTH } from '@/workflow/workflow-schema/constants/VariablePathMaxLength';

import {
  collectOutputSchemaVariablePaths,
  resolveVariablePathInOutputSchema,
} from '../resolve-variable-path-in-output-schema';

const databaseEventTriggerSchema = {
  object: {
    label: 'Task',
    objectMetadataId: 'object-1',
    fieldIdName: 'properties.after.id',
  },
  fields: {
    'properties.after.status': {
      isLeaf: true,
      type: 'SELECT',
      label: 'Status',
      value: 'My text',
      fieldMetadataId: 'field-status',
    },
    'properties.after.name': {
      isLeaf: false,
      type: 'FULL_NAME',
      label: 'Name',
      fieldMetadataId: 'field-name',
      value: {
        firstName: {
          isLeaf: true,
          type: 'TEXT',
          label: 'First Name',
          value: 'Tim',
          fieldMetadataId: 'field-name',
          isCompositeSubField: true,
        },
      },
    },
  },
  _outputSchemaType: 'RECORD',
};

describe('resolveVariablePathInOutputSchema', () => {
  describe('database event record schema', () => {
    it('should resolve a dotted event-prefixed field path', () => {
      const result = resolveVariablePathInOutputSchema({
        schema: databaseEventTriggerSchema,
        propertyPath: ['properties', 'after', 'status'],
      });

      expect(result.found).toBe(true);
      expect(result.type).toBe('SELECT');
      expect(result.label).toBe('Status');
    });

    it('should resolve a composite sub-field under an event prefix', () => {
      const result = resolveVariablePathInOutputSchema({
        schema: databaseEventTriggerSchema,
        propertyPath: ['properties', 'after', 'name', 'firstName'],
      });

      expect(result.found).toBe(true);
      expect(result.type).toBe('TEXT');
    });

    it('should not resolve an "object.*" path that does not match the real keys', () => {
      const result = resolveVariablePathInOutputSchema({
        schema: databaseEventTriggerSchema,
        propertyPath: ['object', 'status'],
      });

      expect(result.found).toBe(false);
    });

    it('should not resolve an unknown field', () => {
      const result = resolveVariablePathInOutputSchema({
        schema: databaseEventTriggerSchema,
        propertyPath: ['properties', 'after', 'statuss'],
      });

      expect(result.found).toBe(false);
    });
  });

  it('should resolve the whole record of a database event', () => {
    expect(
      resolveVariablePathInOutputSchema({
        schema: databaseEventTriggerSchema,
        propertyPath: ['properties', 'after'],
      }).found,
    ).toBe(true);
  });

  it.each([
    ['RAW_JSON', ['value', 'key'], true],
    ['unknown', ['value', 'key'], true],
    ['array', ['value', '0', 'key'], true],
    ['array', ['value', 'length'], true],
    ['array', ['value', 'key'], false],
    ['TEXT', ['value', 'key'], false],
  ])(
    'should resolve a path inside a %s leaf at %j: %s',
    (type, propertyPath, expected) => {
      expect(
        resolveVariablePathInOutputSchema({
          schema: { value: { isLeaf: true, type, label: 'Value', value: '' } },
          propertyPath,
        }).found,
      ).toBe(expected);
    },
  );

  describe('base output schema', () => {
    const baseSchema = {
      success: { isLeaf: true, type: 'boolean', label: 'Success', value: true },
    };

    it('should resolve a top-level leaf', () => {
      expect(
        resolveVariablePathInOutputSchema({
          schema: baseSchema,
          propertyPath: ['success'],
        }).found,
      ).toBe(true);
    });

    it('should not resolve a missing leaf', () => {
      expect(
        resolveVariablePathInOutputSchema({
          schema: baseSchema,
          propertyPath: ['failure'],
        }).found,
      ).toBe(false);
    });
  });

  describe('find records schema', () => {
    const findRecordsSchema = {
      first: {
        isLeaf: false,
        label: 'First Task',
        value: {
          object: {
            label: 'Task',
            objectMetadataId: 'object-1',
            fieldIdName: 'id',
          },
          fields: {
            title: {
              isLeaf: true,
              type: 'TEXT',
              label: 'Title',
              value: 'My text',
              fieldMetadataId: 'field-title',
            },
          },
          _outputSchemaType: 'RECORD',
        },
      },
      all: {
        isLeaf: true,
        type: 'array',
        label: 'All Records',
        value: 'Returns an array of records',
      },
      totalCount: {
        isLeaf: true,
        type: 'number',
        label: 'Total Count',
        value: 'Count of matching records',
      },
    };

    it('should resolve a field under "first"', () => {
      expect(
        resolveVariablePathInOutputSchema({
          schema: findRecordsSchema,
          propertyPath: ['first', 'title'],
        }).found,
      ).toBe(true);
    });

    it('should resolve the terminal "first" node', () => {
      const result = resolveVariablePathInOutputSchema({
        schema: findRecordsSchema,
        propertyPath: ['first'],
      });

      expect(result.found).toBe(true);
      expect(result.label).toBe('First Task');
    });

    it('should resolve totalCount', () => {
      expect(
        resolveVariablePathInOutputSchema({
          schema: findRecordsSchema,
          propertyPath: ['totalCount'],
        }).found,
      ).toBe(true);
    });

    it('should not resolve a missing field under "first"', () => {
      expect(
        resolveVariablePathInOutputSchema({
          schema: findRecordsSchema,
          propertyPath: ['first', 'missing'],
        }).found,
      ).toBe(false);
    });
  });

  describe('code step schema that mimics find records keys', () => {
    // A CODE step can return an arbitrary object whose keys happen to match
    // "first" and "totalCount". Because "first.value" is not a RECORD output
    // schema, it must be treated as a generic map, not a Find Records schema.
    const codeStepSchema = {
      first: { isLeaf: true, type: 'string', label: 'First', value: 'a' },
      totalCount: { isLeaf: true, type: 'number', label: 'Count', value: 1 },
      foo: { isLeaf: true, type: 'string', label: 'Foo', value: 'bar' },
    };

    it('should resolve the terminal "first" leaf', () => {
      expect(
        resolveVariablePathInOutputSchema({
          schema: codeStepSchema,
          propertyPath: ['first'],
        }).found,
      ).toBe(true);
    });

    it('should resolve other top-level fields not handled by find records logic', () => {
      expect(
        resolveVariablePathInOutputSchema({
          schema: codeStepSchema,
          propertyPath: ['foo'],
        }).found,
      ).toBe(true);
    });
  });
});

describe('path limits', () => {
  const leaf = { isLeaf: true, type: 'TEXT', label: 'Leaf', value: '' };

  it('should resolve a dotted key up to the maximum path length', () => {
    const longestSegments = Array.from(
      { length: VARIABLE_PATH_MAX_LENGTH / 2 },
      (_, index) => (index === 0 ? 'ab' : 'a'),
    );
    const tooLongSegments = [...longestSegments, 'a'];
    const schema = {
      fields: {
        [longestSegments.join('.')]: { ...leaf, isLeaf: false, value: {} },
        [tooLongSegments.join('.')]: leaf,
      },
      _outputSchemaType: 'RECORD',
    };

    expect(longestSegments.join('.')).toHaveLength(VARIABLE_PATH_MAX_LENGTH);
    expect(
      resolveVariablePathInOutputSchema({
        schema,
        propertyPath: longestSegments,
      }).found,
    ).toBe(true);
    expect(
      resolveVariablePathInOutputSchema({
        schema,
        propertyPath: tooLongSegments,
      }).found,
    ).toBe(false);
  });

  it('should answer quickly for a path with many segments', () => {
    const startedAt = performance.now();

    expect(
      resolveVariablePathInOutputSchema({
        schema: { fields: {}, _outputSchemaType: 'RECORD' },
        propertyPath: Array.from({ length: 100_000 }, () => 'a'),
      }).found,
    ).toBe(false);
    expect(performance.now() - startedAt).toBeLessThan(5_000);
  });

  it('should collect the nested paths of a record in schema order', () => {
    expect(
      collectOutputSchemaVariablePaths(databaseEventTriggerSchema),
    ).toEqual([
      'properties.after.status',
      'properties.after.name',
      'properties.after.name.firstName',
    ]);
  });

  it('should stop collecting at the maximum number of paths', () => {
    const buildFields = (count: number) =>
      Object.fromEntries(
        Array.from({ length: count }, (_, index) => [`field${index}`, leaf]),
      );

    expect(
      collectOutputSchemaVariablePaths({
        first: { ...leaf, isLeaf: false, value: buildFields(6_000) },
        second: { ...leaf, isLeaf: false, value: buildFields(6_000) },
      }),
    ).toHaveLength(OUTPUT_SCHEMA_MAX_COLLECTED_PATHS);
  });

  it('should not collect paths above the maximum length', () => {
    const deepSchema = Array.from({ length: 2_000 }).reduce<
      Record<string, unknown>
    >((value) => ({ a: { ...leaf, isLeaf: false, value } }), { a: leaf });

    const paths = collectOutputSchemaVariablePaths(deepSchema);

    expect(paths).toHaveLength(VARIABLE_PATH_MAX_LENGTH / 2);
    expect(paths[paths.length - 1]!.length).toBeLessThanOrEqual(
      VARIABLE_PATH_MAX_LENGTH,
    );
  });
});
