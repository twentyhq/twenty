import { isString } from '@sniptt/guards';
import { describe, expect, it, vi } from 'vitest';

import {
  CREATE_ONE_TASK_TOOL,
  SEND_EMAIL_TOOL,
} from 'src/logic-functions/__tests__/follow-up-planner-fixtures';
import { fetchProposableFollowUpTools } from 'src/logic-functions/data/fetch-proposable-follow-up-tools.util';
import { asRecord } from 'src/logic-functions/utils/as-record.util';

const UNSUPPORTED_SCHEMA = {
  type: 'object',
  if: { properties: { kind: { const: 'a' } } },
  then: { required: ['a'] },
};

const buildClient = ({
  toolIndex,
  inputSchemaByToolName,
  schemaQueriesInFlight = { current: 0, max: 0 },
}: {
  toolIndex: object[];
  inputSchemaByToolName: Record<string, object>;
  schemaQueriesInFlight?: { current: number; max: number };
}) => ({
  query: vi.fn().mockImplementation(async (query: Record<string, unknown>) => {
    if ('getToolIndex' in query) {
      return { getToolIndex: toolIndex };
    }

    if ('objects' in query) {
      return {
        objects: { edges: [{ node: { nameSingular: 'callRecording' } }] },
      };
    }

    const toolName = asRecord(
      asRecord(query.getToolInputSchema)?.__args,
    )?.toolName;

    schemaQueriesInFlight.current += 1;
    schemaQueriesInFlight.max = Math.max(
      schemaQueriesInFlight.max,
      schemaQueriesInFlight.current,
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    schemaQueriesInFlight.current -= 1;

    return {
      getToolInputSchema: isString(toolName)
        ? (inputSchemaByToolName[toolName] ?? null)
        : null,
    };
  }),
});

const buildRecordToolEntry = ({
  name,
  objectName,
}: {
  name: string;
  objectName: string;
}) => ({
  name,
  description: `${name} description`,
  category: 'DATABASE_CRUD',
  objectName,
});

describe('fetchProposableFollowUpTools', () => {
  it('offers record creates on business objects, and email', async () => {
    const client = buildClient({
      toolIndex: [
        buildRecordToolEntry({ name: 'create_one_task', objectName: 'task' }),
        buildRecordToolEntry({ name: 'create_many_tasks', objectName: 'task' }),
        buildRecordToolEntry({
          name: 'update_one_opportunity',
          objectName: 'opportunity',
        }),
        buildRecordToolEntry({ name: 'delete_one_task', objectName: 'task' }),
        buildRecordToolEntry({
          name: 'create_one_call_recording',
          objectName: 'callRecording',
        }),
        {
          name: 'create_view',
          description: 'Create a view',
          category: 'VIEW',
          objectName: null,
        },
        {
          name: 'send_email',
          description: 'Send an email.',
          category: 'ACTION',
          objectName: null,
        },
      ],
      inputSchemaByToolName: {
        create_one_task: CREATE_ONE_TASK_TOOL.inputSchema,
        create_many_tasks: { type: 'object', properties: {} },
        update_one_opportunity: { type: 'object', properties: {} },
        create_one_call_recording: { type: 'object', properties: {} },
        send_email: SEND_EMAIL_TOOL.inputSchema,
      },
    });

    expect(
      (
        await fetchProposableFollowUpTools({
          client,
          isToolEnabled: () => true,
        })
      ).map(({ name }) => name),
    ).toEqual(['create_one_task', 'send_email']);
  });

  it('tries email even when the app does not list it', async () => {
    const client = buildClient({
      toolIndex: [],
      inputSchemaByToolName: { send_email: SEND_EMAIL_TOOL.inputSchema },
    });

    expect(
      await fetchProposableFollowUpTools({ client, isToolEnabled: () => true }),
    ).toEqual([
      expect.objectContaining({
        name: 'send_email',
        inputSchema: SEND_EMAIL_TOOL.inputSchema,
      }),
    ]);
  });

  it('leaves out only the tools whose schema is missing or cannot be checked', async () => {
    const client = buildClient({
      toolIndex: [
        buildRecordToolEntry({ name: 'create_one_task', objectName: 'task' }),
        buildRecordToolEntry({ name: 'create_one_note', objectName: 'note' }),
        buildRecordToolEntry({
          name: 'create_one_company',
          objectName: 'company',
        }),
      ],
      inputSchemaByToolName: {
        create_one_task: CREATE_ONE_TASK_TOOL.inputSchema,
        create_one_note: UNSUPPORTED_SCHEMA,
      },
    });

    expect(
      (
        await fetchProposableFollowUpTools({
          client,
          isToolEnabled: () => true,
        })
      ).map(({ name }) => name),
    ).toEqual(['create_one_task']);
  });

  it('leaves out the tools no member wants', async () => {
    const client = buildClient({
      toolIndex: [
        buildRecordToolEntry({ name: 'create_one_task', objectName: 'task' }),
      ],
      inputSchemaByToolName: {
        create_one_task: CREATE_ONE_TASK_TOOL.inputSchema,
        send_email: SEND_EMAIL_TOOL.inputSchema,
      },
    });

    expect(
      (
        await fetchProposableFollowUpTools({
          client,
          isToolEnabled: (toolName) => toolName !== 'send_email',
        })
      ).map(({ name }) => name),
    ).toEqual(['create_one_task']);
  });

  it('fetches at most five schemas at a time', async () => {
    const objectNames = Array.from(
      { length: 12 },
      (_, index) => `object${index}`,
    );
    const schemaQueriesInFlight = { current: 0, max: 0 };
    const client = buildClient({
      toolIndex: objectNames.map((objectName) =>
        buildRecordToolEntry({ name: `create_one_${objectName}`, objectName }),
      ),
      inputSchemaByToolName: Object.fromEntries(
        objectNames.map((objectName) => [
          `create_one_${objectName}`,
          CREATE_ONE_TASK_TOOL.inputSchema,
        ]),
      ),
      schemaQueriesInFlight,
    });

    expect(
      await fetchProposableFollowUpTools({ client, isToolEnabled: () => true }),
    ).toHaveLength(12);
    expect(schemaQueriesInFlight.max).toBe(5);
  });
});
