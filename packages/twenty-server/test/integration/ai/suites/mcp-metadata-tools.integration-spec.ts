import { randomUUID } from 'node:crypto';

import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { getMcpToolCatalog } from 'test/integration/graphql/suites/application-role-intersection/utils/get-mcp-tool-catalog.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { ToolCategory } from 'twenty-shared/ai';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

const OBJECT_AND_FIELD_TOOL_NAMES = [
  'list_objects',
  'create_objects',
  'update_objects',
  'delete_object',
  'list_fields',
  'create_fields',
  'update_fields',
  'delete_field',
  'validate_formula_expression',
];

const VALIDATION_RULE_TOOL_NAMES = [
  'list_validation_rules',
  'validate_validation_rule_expression',
  'create_validation_rule',
  'update_validation_rule',
  'delete_validation_rule',
];

const TRIGGER_TOOL_NAMES = [
  'list_triggers',
  'create_trigger',
  'update_trigger',
  'delete_trigger',
];

const METADATA_TOOL_NAMES = [
  ...TRIGGER_TOOL_NAMES,
  ...OBJECT_AND_FIELD_TOOL_NAMES,
  ...VALIDATION_RULE_TOOL_NAMES,
];

const METADATA_READ_TOOL_NAMES = [
  'list_objects',
  'list_fields',
  'list_validation_rules',
];

const OBJECT_NAME_PREFIX = 'mcpMetadataTools';
const PET_NAME_SINGULAR = `${OBJECT_NAME_PREFIX}Pet`;
const PET_NAME_PLURAL = `${OBJECT_NAME_PREFIX}Pets`;
const VISIT_NAME_SINGULAR = `${OBJECT_NAME_PREFIX}Visit`;
const VISIT_NAME_PLURAL = `${OBJECT_NAME_PREFIX}Visits`;
const PETS_ON_COMPANY_FIELD_NAME = 'mcpMetadataToolsPets';
const PARCEL_NAME_SINGULAR = `${OBJECT_NAME_PREFIX}Parcel`;
const PARCEL_NAME_PLURAL = `${OBJECT_NAME_PREFIX}Parcels`;
const CRATE_NAME_SINGULAR = `${OBJECT_NAME_PREFIX}Crate`;
const CRATE_NAME_PLURAL = `${OBJECT_NAME_PREFIX}Crates`;
const SKIPPED_NAME_SINGULAR = `${OBJECT_NAME_PREFIX}Skipped`;
const TICKET_NAME_SINGULAR = `${OBJECT_NAME_PREFIX}Ticket`;
const TICKET_NAME_PLURAL = `${OBJECT_NAME_PREFIX}Tickets`;

type FieldSummary = {
  id: string;
  name: string;
  type: string;
  label?: string;
  settings?: Record<string, unknown>;
  formula?: Record<string, unknown>;
};
type ObjectSummary = {
  id: string;
  nameSingular: string;
  namePlural: string;
  labelIdentifierFieldMetadataId?: string;
  fields?: FieldSummary[];
};
type ValidationRuleSummary = { id: string; name: string };

const callMetadataTool = async ({
  toolName,
  toolArguments,
  token = API_KEY_ACCESS_TOKEN,
}: {
  toolName: string;
  toolArguments: Record<string, unknown>;
  token?: string;
}) => {
  await waitForDeferredWorkspaceOperationsOrThrow();

  return callMcpTool({
    toolName: 'execute_tool',
    toolArguments: { toolName, arguments: toolArguments },
    token,
  });
};

const runMetadataTool = async <TResult>(
  call: Parameters<typeof callMetadataTool>[0],
): Promise<TResult | undefined> => {
  const result = await callMetadataTool(call);

  expect(result.isError).toBe(false);

  const output: ToolOutput<TResult> = JSON.parse(result.content[0].text);

  expect(output.success).toBe(true);

  return output.result;
};

const runFailingMetadataTool = async (
  call: Parameters<typeof callMetadataTool>[0],
): Promise<ToolOutput> => {
  const result = await callMetadataTool(call);

  expect(result.isError).toBe(true);

  return JSON.parse(result.content[0].text);
};

const listObjects = async (
  toolArguments: Record<string, unknown>,
): Promise<ObjectSummary[]> => {
  const result = await runMetadataTool<{ objects: ObjectSummary[] }>({
    toolName: 'list_objects',
    toolArguments,
  });

  jestExpectToBeDefined(result);

  return result.objects;
};

const listFields = async (
  toolArguments: Record<string, unknown>,
): Promise<FieldSummary[]> => {
  const result = await runMetadataTool<{ fields: FieldSummary[] }>({
    toolName: 'list_fields',
    toolArguments,
  });

  jestExpectToBeDefined(result);

  return result.fields;
};

const createObject = async (
  object: Record<string, unknown>,
): Promise<ObjectSummary> => {
  const result = await runMetadataTool<{ objects: ObjectSummary[] }>({
    toolName: 'create_objects',
    toolArguments: { objects: [object] },
  });

  jestExpectToBeDefined(result);

  return result.objects[0];
};

const createField = async (
  field: Record<string, unknown>,
): Promise<FieldSummary> => {
  const result = await runMetadataTool<{ fields: FieldSummary[] }>({
    toolName: 'create_fields',
    toolArguments: { fields: [field] },
  });

  jestExpectToBeDefined(result);

  return result.fields[0];
};

const findObjectOrThrow = async (objectName: string) => {
  const [object] = await listObjects({ objectName });

  jestExpectToBeDefined(object);

  return object;
};

const findFieldOrThrow = async ({
  objectName,
  fieldName,
}: {
  objectName: string;
  fieldName: string;
}) => {
  const field = (await listFields({ objectName })).find(
    ({ name }) => name === fieldName,
  );

  jestExpectToBeDefined(field);

  return field;
};

describe('MCP metadata tools (integration)', () => {
  afterAll(async () => {
    const { objects } = await findManyObjectMetadata({
      expectToFail: false,
      input: { filter: {}, paging: { first: 1000 } },
      gqlFields: 'id nameSingular',
    });

    for (const { id, nameSingular } of objects ?? []) {
      if (!nameSingular.startsWith(OBJECT_NAME_PREFIX)) {
        continue;
      }

      await updateOneObjectMetadata({
        expectToFail: false,
        input: { idToUpdate: id, updatePayload: { isActive: false } },
      });
      await deleteOneObjectMetadata({
        expectToFail: false,
        input: { idToDelete: id },
      });
    }
  });

  it('should describe the metadata tools to the model', async () => {
    const result = await callMcpTool({
      toolName: 'learn_tools',
      toolArguments: { toolNames: METADATA_TOOL_NAMES },
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(result.isError).toBe(false);

    const payload = JSON.parse(result.content[0].text);

    expect(payload.notFound).toEqual([]);
    expect(payload.tools).toMatchSnapshot();
  });

  it('should list the metadata tools in the metadata category', async () => {
    const catalog = await getMcpToolCatalog({ token: API_KEY_ACCESS_TOKEN });

    expect(catalog[ToolCategory.METADATA].map(({ name }) => name)).toEqual(
      METADATA_TOOL_NAMES,
    );
  });

  it('should build, edit and delete a custom object', async () => {
    const createdPet = await createObject({
      nameSingular: PET_NAME_SINGULAR,
      namePlural: PET_NAME_PLURAL,
      labelSingular: 'MCP metadata tools pet',
      labelPlural: 'MCP metadata tools pets',
      icon: 'paw',
    });

    expect(createdPet).toEqual({
      id: expect.any(String),
      nameSingular: PET_NAME_SINGULAR,
      labelSingular: 'MCP metadata tools pet',
    });

    const petId = createdPet.id;

    jestExpectToBeDefined(petId);

    expect(
      await listObjects({ objectName: PET_NAME_PLURAL, includeFields: true }),
    ).toEqual([
      expect.objectContaining({
        id: petId,
        nameSingular: PET_NAME_SINGULAR,
        namePlural: PET_NAME_PLURAL,
        labelPlural: 'MCP metadata tools pets',
        icon: 'IconPaw',
        fields: expect.arrayContaining([
          { id: expect.any(String), name: 'name', type: 'TEXT', label: 'Name' },
        ]),
      }),
    ]);

    expect(
      await runMetadataTool({
        toolName: 'update_objects',
        toolArguments: {
          objects: [
            {
              id: petId,
              labelSingular: 'MCP metadata tools animal',
              description: 'Animals followed by the clinic',
            },
          ],
        },
      }),
    ).toEqual({
      objects: [
        {
          id: petId,
          nameSingular: PET_NAME_SINGULAR,
          labelSingular: 'MCP metadata tools animal',
        },
      ],
    });

    const nicknameField = await createField({
      objectName: PET_NAME_SINGULAR,
      type: 'TEXT',
      name: 'nickname',
      label: 'Nickname',
    });

    expect(nicknameField).toEqual({
      id: expect.any(String),
      name: 'nickname',
      label: 'Nickname',
      type: 'TEXT',
      objectMetadataId: petId,
    });

    expect(
      await runMetadataTool({
        toolName: 'update_fields',
        toolArguments: {
          fields: [{ id: nicknameField.id, label: 'Pet nickname' }],
        },
      }),
    ).toEqual({
      fields: [
        {
          id: nicknameField.id,
          name: 'nickname',
          label: 'Pet nickname',
          type: 'TEXT',
        },
      ],
    });

    for (const labelIdentifierFieldName of ['nickname', 'name']) {
      await runMetadataTool({
        toolName: 'update_objects',
        toolArguments: { objects: [{ id: petId, labelIdentifierFieldName }] },
      });

      const [pet] = await listObjects({ id: petId, includeFields: true });

      expect(
        pet.fields?.find(({ id }) => id === pet.labelIdentifierFieldMetadataId)
          ?.name,
      ).toBe(labelIdentifierFieldName);
    }

    expect(
      await runMetadataTool({
        toolName: 'create_fields',
        toolArguments: {
          fields: [
            {
              objectMetadataId: petId,
              type: 'NUMBER',
              name: 'age',
              label: 'Age',
            },
            {
              objectName: PET_NAME_PLURAL,
              type: 'SELECT',
              name: 'species',
              label: 'Species',
              options: [
                { label: 'Dog', value: 'DOG', position: 0, color: 'blue' },
                { label: 'Cat', value: 'CAT', position: 1, color: 'green' },
              ],
            },
          ],
        },
      }),
    ).toEqual({
      fields: [
        expect.objectContaining({ name: 'age', type: 'NUMBER' }),
        expect.objectContaining({ name: 'species', type: 'SELECT' }),
      ],
    });

    const ageField = await findFieldOrThrow({
      objectName: PET_NAME_SINGULAR,
      fieldName: 'age',
    });

    expect(
      await runMetadataTool({
        toolName: 'update_fields',
        toolArguments: {
          fields: [{ id: ageField.id, label: 'Age in years' }],
        },
      }),
    ).toEqual({
      fields: [
        {
          id: ageField.id,
          name: 'age',
          label: 'Age in years',
          type: 'NUMBER',
        },
      ],
    });

    const petFields = await listFields({ objectMetadataId: petId });

    expect(petFields).toEqual(
      expect.arrayContaining([
        { id: expect.any(String), name: 'id', type: 'UUID' },
        expect.objectContaining({
          id: ageField.id,
          name: 'age',
          type: 'NUMBER',
          label: 'Age in years',
        }),
        expect.objectContaining({
          name: 'species',
          type: 'SELECT',
          label: 'Species',
        }),
        expect.objectContaining({
          id: nicknameField.id,
          name: 'nickname',
          label: 'Pet nickname',
        }),
      ]),
    );
    expect(petFields.map(({ name }) => name)).not.toContain('position');

    const company = await findObjectOrThrow('company');

    expect(
      await runMetadataTool({
        toolName: 'create_fields',
        toolArguments: {
          fields: [
            {
              objectName: PET_NAME_SINGULAR,
              type: 'RELATION',
              name: 'company',
              label: 'Company',
              relationCreationPayload: {
                type: 'MANY_TO_ONE',
                targetObjectName: 'company',
                targetFieldLabel: 'MCP metadata tools pets',
                targetFieldIcon: 'IconPaw',
              },
            },
          ],
        },
      }),
    ).toEqual({
      fields: [expect.objectContaining({ name: 'company', type: 'RELATION' })],
    });

    expect(
      await findFieldOrThrow({
        objectName: PET_NAME_SINGULAR,
        fieldName: 'company',
      }),
    ).toMatchObject({ type: 'RELATION', label: 'Company' });
    expect(
      await findFieldOrThrow({
        objectName: 'company',
        fieldName: PETS_ON_COMPANY_FIELD_NAME,
      }),
    ).toMatchObject({ type: 'RELATION', label: 'MCP metadata tools pets' });

    expect(
      await runMetadataTool({
        toolName: 'create_objects',
        toolArguments: {
          objects: [
            {
              nameSingular: VISIT_NAME_SINGULAR,
              namePlural: VISIT_NAME_PLURAL,
              labelSingular: 'MCP metadata tools visit',
              labelPlural: 'MCP metadata tools visits',
              icon: 'IconStethoscope',
            },
          ],
        },
      }),
    ).toEqual({
      objects: [
        {
          id: expect.any(String),
          nameSingular: VISIT_NAME_SINGULAR,
          labelSingular: 'MCP metadata tools visit',
        },
      ],
    });

    const visit = await findObjectOrThrow(VISIT_NAME_SINGULAR);

    expect(
      await runMetadataTool({
        toolName: 'update_objects',
        toolArguments: {
          objects: [{ id: visit.id, description: 'Visits to the clinic' }],
        },
      }),
    ).toMatchObject({ objects: [{ id: visit.id }] });
    expect(await findObjectOrThrow(VISIT_NAME_SINGULAR)).toMatchObject({
      description: 'Visits to the clinic',
    });

    expect(
      await createField({
        objectMetadataId: visit.id,
        type: 'RELATION',
        name: 'pet',
        label: 'Pet',
        relationCreationPayload: {
          type: 'MANY_TO_ONE',
          targetObjectMetadataId: petId,
          targetFieldLabel: 'Visits',
        },
      }),
    ).toMatchObject({
      name: 'pet',
      type: 'RELATION',
      objectMetadataId: visit.id,
    });
    expect(
      await findFieldOrThrow({
        objectName: PET_NAME_SINGULAR,
        fieldName: 'visits',
      }),
    ).toMatchObject({ type: 'RELATION', label: 'Visits' });

    expect(
      await runMetadataTool({
        toolName: 'list_validation_rules',
        toolArguments: { objectName: PET_NAME_SINGULAR },
      }),
    ).toEqual([]);

    expect(
      await runMetadataTool({
        toolName: 'validate_validation_rule_expression',
        toolArguments: {
          objectName: PET_NAME_SINGULAR,
          expression: 'age >= 0',
        },
      }),
    ).toBeUndefined();

    const validationRule = await runMetadataTool<ValidationRuleSummary>({
      toolName: 'create_validation_rule',
      toolArguments: {
        objectName: PET_NAME_PLURAL,
        name: 'Non-negative age',
        expression: 'age >= 0',
        message: 'Age cannot be negative',
        errorFieldMetadataId: ageField.id,
      },
    });

    jestExpectToBeDefined(validationRule);
    expect(validationRule).toMatchObject({
      name: 'Non-negative age',
      expression: 'age >= 0',
      message: 'Age cannot be negative',
      errorFieldMetadataId: ageField.id,
      objectMetadataId: petId,
      isActive: true,
    });

    expect(
      await runMetadataTool({
        toolName: 'update_validation_rule',
        toolArguments: {
          id: validationRule.id,
          message: 'An age cannot be negative',
          isActive: false,
        },
      }),
    ).toMatchObject({
      id: validationRule.id,
      message: 'An age cannot be negative',
      isActive: false,
    });

    expect(
      await runMetadataTool<ValidationRuleSummary[]>({
        toolName: 'list_validation_rules',
        toolArguments: { objectName: PET_NAME_SINGULAR },
      }),
    ).toEqual([expect.objectContaining({ id: validationRule.id })]);

    expect(
      await runMetadataTool({
        toolName: 'delete_validation_rule',
        toolArguments: { id: validationRule.id },
      }),
    ).toMatchObject({ id: validationRule.id });
    expect(
      await runMetadataTool({
        toolName: 'list_validation_rules',
        toolArguments: { objectName: PET_NAME_SINGULAR },
      }),
    ).toEqual([]);

    expect(
      await runMetadataTool({
        toolName: 'delete_field',
        toolArguments: { id: nicknameField.id },
      }),
    ).toEqual({ id: nicknameField.id, deleted: true });
    expect(
      (await listFields({ objectMetadataId: petId })).map(({ id }) => id),
    ).not.toContain(nicknameField.id);

    for (const objectId of [visit.id, petId]) {
      expect(
        await runMetadataTool({
          toolName: 'delete_object',
          toolArguments: { id: objectId },
        }),
      ).toEqual({ id: objectId, deleted: true });
    }

    expect(await listObjects({ objectName: PET_NAME_SINGULAR })).toEqual([]);
    expect(
      (await listFields({ objectMetadataId: company.id })).map(
        ({ name }) => name,
      ),
    ).not.toContain(PETS_ON_COMPANY_FIELD_NAME);
  });

  it.each([
    {
      toolName: 'list_fields',
      toolArguments: { objectName: 'unknownObject' },
    },
    {
      toolName: 'list_validation_rules',
      toolArguments: { objectName: 'unknownObject' },
    },
    {
      toolName: 'create_validation_rule',
      toolArguments: {
        objectName: 'unknownObject',
        name: 'Rule',
        expression: 'true',
        message: 'Message',
      },
    },
  ])(
    'should refuse $toolName on an unknown object name',
    async ({ toolName, toolArguments }) => {
      expect(await runFailingMetadataTool({ toolName, toolArguments })).toEqual(
        {
          success: false,
          message: `Failed to execute ${toolName}`,
          error:
            'Object "unknownObject" not found. Use list_objects to list available objects.',
        },
      );
    },
  );

  it.each([
    { expression: 'count(people)', evaluation: 'STORED' },
    {
      expression:
        "sum(opportunities.amount.amountMicros, opportunities.stage == 'CUSTOMER') / count(people)",
      evaluation: 'STORED',
    },
    { expression: 'employees * 2', evaluation: 'QUERY_TIME' },
  ])(
    'should validate the formula $expression as $evaluation',
    async ({ expression, evaluation }) => {
      expect(
        await runMetadataTool({
          toolName: 'validate_formula_expression',
          toolArguments: {
            objectName: 'company',
            type: 'NUMBER',
            expression,
            evaluation,
          },
        }),
      ).toEqual({ evaluation });
    },
  );

  it.each([
    'count(people)',
    'arrayLength(people)',
    "dateDiff(max(opportunities.closeDate), now, 'DAY')",
    'unknownField * 2',
  ])('should refuse the formula %s', async (expression) => {
    expect(
      await runFailingMetadataTool({
        toolName: 'validate_formula_expression',
        toolArguments: { objectName: 'company', type: 'NUMBER', expression },
      }),
    ).toMatchObject({
      success: false,
      message: 'Failed to execute validate_formula_expression',
      error: expect.stringContaining('Invalid formula'),
    });
  });

  it('should create a formula field and keep its formula when its settings change', async () => {
    const parcel = await createObject({
      nameSingular: PARCEL_NAME_SINGULAR,
      namePlural: PARCEL_NAME_PLURAL,
      labelSingular: 'MCP metadata tools parcel',
      labelPlural: 'MCP metadata tools parcels',
    });

    await createField({
      objectMetadataId: parcel.id,
      type: 'NUMBER',
      name: 'weight',
      label: 'Weight',
    });

    const doubleWeightField = await createField({
      objectMetadataId: parcel.id,
      type: 'NUMBER',
      name: 'doubleWeight',
      label: 'Double weight',
      formula: { expression: 'weight * 2' },
    });

    await runMetadataTool({
      toolName: 'update_fields',
      toolArguments: {
        fields: [{ id: doubleWeightField.id, settings: { decimals: 1 } }],
      },
    });

    expect(
      await findFieldOrThrow({
        objectName: PARCEL_NAME_SINGULAR,
        fieldName: 'doubleWeight',
      }),
    ).toMatchObject({
      settings: { decimals: 1 },
      formula: { expression: 'weight * 2' },
    });
  });

  it('should create a morph relation field pointing to several objects', async () => {
    await createObject({
      nameSingular: TICKET_NAME_SINGULAR,
      namePlural: TICKET_NAME_PLURAL,
      labelSingular: 'MCP metadata tools ticket',
      labelPlural: 'MCP metadata tools tickets',
    });

    await runMetadataTool({
      toolName: 'create_fields',
      toolArguments: {
        fields: [
          {
            objectName: TICKET_NAME_SINGULAR,
            type: 'MORPH_RELATION',
            name: 'requester',
            label: 'Requester',
            morphRelationsCreationPayload: [
              {
                type: 'MANY_TO_ONE',
                targetObjectName: 'person',
                targetFieldLabel: 'MCP metadata tools tickets',
                targetFieldIcon: 'IconTicket',
              },
              {
                type: 'MANY_TO_ONE',
                targetObjectName: 'company',
                targetFieldLabel: 'MCP metadata tools tickets',
              },
            ],
          },
        ],
      },
    });

    const ticketFields = await listFields({ objectName: TICKET_NAME_SINGULAR });

    expect(ticketFields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'requesterPerson',
          type: 'MORPH_RELATION',
          label: 'Requester',
        }),
        expect.objectContaining({
          name: 'requesterCompany',
          type: 'MORPH_RELATION',
          label: 'Requester',
        }),
      ]),
    );

    for (const targetObjectName of ['person', 'company']) {
      expect(
        (await listFields({ objectName: targetObjectName })).find(
          ({ label }) => label === 'MCP metadata tools tickets',
        ),
      ).toMatchObject({ type: 'RELATION' });
    }
  });

  it('should stop a batch at the failed item and return what it applied', async () => {
    const crateObject = {
      nameSingular: CRATE_NAME_SINGULAR,
      namePlural: CRATE_NAME_PLURAL,
      labelSingular: 'MCP metadata tools crate',
      labelPlural: 'MCP metadata tools crates',
    };

    const createObjectsOutput = await runFailingMetadataTool({
      toolName: 'create_objects',
      toolArguments: {
        objects: [
          crateObject,
          crateObject,
          {
            nameSingular: SKIPPED_NAME_SINGULAR,
            namePlural: `${SKIPPED_NAME_SINGULAR}s`,
            labelSingular: 'MCP metadata tools skipped',
            labelPlural: 'MCP metadata tools skipped items',
          },
        ],
      },
    });

    expect(createObjectsOutput).toMatchObject({
      success: false,
      message: `Created 1 of 3 object(s); "${CRATE_NAME_SINGULAR}" failed.`,
      error: expect.any(String),
      result: {
        objects: [
          expect.objectContaining({ nameSingular: CRATE_NAME_SINGULAR }),
        ],
      },
    });
    expect(await listObjects({ objectName: SKIPPED_NAME_SINGULAR })).toEqual(
      [],
    );

    const [width, height] = await Promise.all(
      ['width', 'height'].map((name) =>
        createField({
          objectName: CRATE_NAME_SINGULAR,
          type: 'NUMBER',
          name,
          label: name,
        }),
      ),
    );
    const unknownFieldId = '20202020-0000-4000-8000-000000000000';

    expect(
      await runFailingMetadataTool({
        toolName: 'update_fields',
        toolArguments: {
          fields: [
            { id: width.id, label: 'Width (cm)' },
            { id: unknownFieldId, label: 'Unknown' },
            { id: height.id, label: 'Height (cm)' },
          ],
        },
      }),
    ).toMatchObject({
      success: false,
      message: `Updated 1 of 3 field(s); field ${unknownFieldId} failed.`,
      error: expect.any(String),
      result: { fields: [{ id: width.id, label: 'Width (cm)' }] },
    });
    expect(
      await findFieldOrThrow({
        objectName: CRATE_NAME_SINGULAR,
        fieldName: 'height',
      }),
    ).toMatchObject({ label: 'height' });
  });

  it('should accept the old single-item tool names with their old arguments', async () => {
    const result = await callMcpTool({
      toolName: 'create_field_metadata',
      toolArguments: {
        objectName: 'company',
        type: 'TEXT',
        name: 'mcpMetadataToolsLegacyName',
        label: 'MCP metadata tools legacy name',
      },
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(result.isError).toBe(false);

    const field = await findFieldOrThrow({
      objectName: 'company',
      fieldName: 'mcpMetadataToolsLegacyName',
    });

    await runMetadataTool({
      toolName: 'update_field_metadata',
      toolArguments: { id: field.id, label: 'MCP metadata tools old name' },
    });

    expect(
      await findFieldOrThrow({
        objectName: 'company',
        fieldName: 'mcpMetadataToolsLegacyName',
      }),
    ).toMatchObject({ label: 'MCP metadata tools old name' });

    await runMetadataTool({
      toolName: 'update_fields',
      toolArguments: { fields: [{ id: field.id, isActive: false }] },
    });
    await runMetadataTool({
      toolName: 'delete_field',
      toolArguments: { id: field.id },
    });
  });

  it('should refuse an expression on an unknown field', async () => {
    expect(
      await runFailingMetadataTool({
        toolName: 'validate_validation_rule_expression',
        toolArguments: {
          objectName: 'company',
          expression: 'unknownField > 1',
        },
      }),
    ).toMatchObject({
      success: false,
      message: 'Failed to execute validate_validation_rule_expression',
    });
  });

  // The seeded member and guest roles cannot update settings, so they lack DATA_MODEL
  describe.each([
    { caller: 'a member', token: APPLE_JONY_MEMBER_ACCESS_TOKEN },
    { caller: 'a guest', token: APPLE_PHIL_GUEST_ACCESS_TOKEN },
  ])('for $caller without DATA_MODEL', ({ token }) => {
    it('should list only the read tools and the trigger tools of the metadata category', async () => {
      const catalog = await getMcpToolCatalog({ token });

      expect(
        catalog[ToolCategory.METADATA].map(({ name }) => name).sort(),
      ).toEqual([...METADATA_READ_TOOL_NAMES, ...TRIGGER_TOOL_NAMES].sort());
    });

    it('should run the read tools', async () => {
      const [company] =
        (
          await runMetadataTool<{ objects: ObjectSummary[] }>({
            toolName: 'list_objects',
            toolArguments: { objectName: 'company' },
            token,
          })
        )?.objects ?? [];

      expect(company).toMatchObject({ nameSingular: 'company' });

      expect(
        (
          await runMetadataTool<{ fields: FieldSummary[] }>({
            toolName: 'list_fields',
            toolArguments: { objectName: 'company' },
            token,
          })
        )?.fields.map(({ name }) => name),
      ).toContain('name');

      expect(
        await runMetadataTool({
          toolName: 'list_validation_rules',
          toolArguments: { objectName: 'company' },
          token,
        }),
      ).toEqual(expect.any(Array));
    });

    it.each(
      METADATA_TOOL_NAMES.filter(
        (toolName) =>
          !METADATA_READ_TOOL_NAMES.includes(toolName) &&
          !TRIGGER_TOOL_NAMES.includes(toolName),
      ),
    )('should refuse %s', async (toolName) => {
      expect(
        await runFailingMetadataTool({ toolName, toolArguments: {}, token }),
      ).toMatchObject({
        success: false,
        message: `Tool "${toolName}" needs the "Data Model" permission`,
      });
    });

    // The permission a trigger needs depends on what it starts, so the tool is listed and refuses the call
    it('should refuse to create a trigger', async () => {
      expect(
        await runFailingMetadataTool({
          toolName: 'create_trigger',
          toolArguments: {
            logicFunctionId: randomUUID(),
            definition: { type: 'CRON', pattern: '0 * * * *' },
          },
          token,
        }),
      ).toMatchObject({
        success: false,
        error: 'Entity performing the request does not have permission',
      });
    });
  });
});
