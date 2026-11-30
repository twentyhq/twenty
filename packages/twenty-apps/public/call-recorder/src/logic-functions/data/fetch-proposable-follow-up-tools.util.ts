import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-sdk/utils';

import { SEND_EMAIL_TOOL_NAME } from 'src/constants/send-email-tool-name';
import { buildFollowUpToolArgumentsSchema } from 'src/logic-functions/domain/build-follow-up-tool-arguments-schema.util';
import { type ProposableFollowUpTool } from 'src/logic-functions/types/proposable-follow-up-tool.type';
import { asRecord } from 'src/logic-functions/utils/as-record.util';
import { getBatches } from 'src/logic-functions/utils/get-batches.util';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

type ToolIndexEntry = {
  name: string;
  description: string;
  category: string;
  objectName?: string | null;
};

const SEND_EMAIL_TOOL_FALLBACK_ENTRY: ToolIndexEntry = {
  name: SEND_EMAIL_TOOL_NAME,
  description:
    "Send an email from the member's connected account. The member reviews it in the email composer before it is sent.",
  category: 'ACTION',
};
const DATABASE_CRUD_TOOL_CATEGORY = 'DATABASE_CRUD';
// Only create_one gets the inbox's record card; updates and deletes are never proposed.
const RECORD_CREATE_TOOL_NAME_PREFIX = 'create_one_';
const OBJECT_METADATA_PAGE_SIZE = 1000;
const TOOL_INPUT_SCHEMA_FETCH_CONCURRENCY = 5;

const isProposable = ({
  entry,
  systemObjectNames,
}: {
  entry: ToolIndexEntry;
  systemObjectNames: ReadonlySet<string>;
}): boolean =>
  entry.name === SEND_EMAIL_TOOL_NAME ||
  (entry.category === DATABASE_CRUD_TOOL_CATEGORY &&
    entry.name.startsWith(RECORD_CREATE_TOOL_NAME_PREFIX) &&
    isNonEmptyString(entry.objectName) &&
    !systemObjectNames.has(entry.objectName));

const fetchProposableFollowUpTool = async ({
  client,
  entry,
}: {
  client: Pick<MetadataApiClient, 'query'>;
  entry: ToolIndexEntry;
}): Promise<ProposableFollowUpTool | undefined> => {
  const { getToolInputSchema } = await client.query({
    getToolInputSchema: { __args: { toolName: entry.name } },
  });
  const inputSchema = asRecord(getToolInputSchema);

  if (!isDefined(inputSchema)) {
    return undefined;
  }

  const tool = {
    name: entry.name,
    description: entry.description,
    inputSchema,
  };

  return isDefined(buildFollowUpToolArgumentsSchema(tool)) ? tool : undefined;
};

export const fetchProposableFollowUpTools = async ({
  client,
  isToolEnabled,
}: {
  client: Pick<MetadataApiClient, 'query'>;
  isToolEnabled: (toolName: string) => boolean;
}): Promise<ProposableFollowUpTool[]> => {
  const [{ getToolIndex }, { objects }] = await Promise.all([
    client.query({
      getToolIndex: {
        name: true,
        description: true,
        category: true,
        objectName: true,
      },
    }),
    client.query({
      objects: {
        __args: {
          filter: { isSystem: { is: true } },
          paging: { first: OBJECT_METADATA_PAGE_SIZE },
        },
        edges: { node: { nameSingular: true } },
      },
    }),
  ]);
  const systemObjectNames = new Set(
    objects.edges.map(({ node }) => node.nameSingular),
  );
  const indexedCandidates = getToolIndex.filter(
    (entry) =>
      isProposable({ entry, systemObjectNames }) && isToolEnabled(entry.name),
  );
  const isEmailToolIndexed = indexedCandidates.some(
    ({ name }) => name === SEND_EMAIL_TOOL_NAME,
  );
  // An app may propose an email without the email tool in its own index.
  const shouldAddEmailTool =
    isToolEnabled(SEND_EMAIL_TOOL_NAME) && !isEmailToolIndexed;
  const candidates = shouldAddEmailTool
    ? [...indexedCandidates, SEND_EMAIL_TOOL_FALLBACK_ENTRY]
    : indexedCandidates;

  const tools: ProposableFollowUpTool[] = [];

  for (const concurrentCandidates of getBatches(
    candidates,
    TOOL_INPUT_SCHEMA_FETCH_CONCURRENCY,
  )) {
    const fetchedTools = await Promise.all(
      concurrentCandidates.map((entry) =>
        fetchProposableFollowUpTool({ client, entry }),
      ),
    );

    tools.push(...fetchedTools.filter(isDefined));
  }

  return tools;
};
