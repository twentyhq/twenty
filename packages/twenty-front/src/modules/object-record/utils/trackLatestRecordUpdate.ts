const latestUpdateByRecordId = new Map<string, symbol>();

export const trackLatestRecordUpdate = (recordId: string) => {
  const update = Symbol(recordId);

  latestUpdateByRecordId.set(recordId, update);

  let wasSupersededWhenSettled: boolean | undefined;

  const isSuperseded = () =>
    wasSupersededWhenSettled ?? latestUpdateByRecordId.get(recordId) !== update;

  return {
    isSuperseded,
    settle: () => {
      wasSupersededWhenSettled = isSuperseded();

      if (!wasSupersededWhenSettled) {
        latestUpdateByRecordId.delete(recordId);
      }
    },
  };
};
