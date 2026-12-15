const latestUpdateByRecordId = new Map<string, symbol>();

export const trackLatestRecordUpdate = (recordId: string) => {
  const update = Symbol(recordId);

  latestUpdateByRecordId.set(recordId, update);

  return {
    isSuperseded: () => latestUpdateByRecordId.get(recordId) !== update,
  };
};
