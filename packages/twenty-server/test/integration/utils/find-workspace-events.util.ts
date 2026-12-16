import { ClickHouseLogLevel, createClient } from '@clickhouse/client';

type WorkspaceEventRow<TProperties> = {
  event: string;
  userId: string;
  workspaceId: string;
  properties: TProperties;
};

export const findWorkspaceEvents = async <TProperties>({
  event,
}: {
  event: string;
}): Promise<WorkspaceEventRow<TProperties>[]> => {
  const clickHouseClient = createClient({
    url: process.env.CLICKHOUSE_URL,
    log: { level: ClickHouseLogLevel.OFF },
  });

  try {
    const result = await clickHouseClient.query({
      query: `
        SELECT event, userId, workspaceId, properties
        FROM workspaceEvent
        WHERE event = {event:String}
      `,
      query_params: { event },
      format: 'JSONEachRow',
    });

    return await result.json<WorkspaceEventRow<TProperties>>();
  } finally {
    await clickHouseClient.close();
  }
};
