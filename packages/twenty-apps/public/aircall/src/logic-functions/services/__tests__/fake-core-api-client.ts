type FakeCall = { id: string; deletedAt?: string };

const calls = new Map<string, FakeCall>();
const failures: Error[] = [];

const throwNextFailure = () => {
  const failure = failures.shift();

  if (failure !== undefined) {
    throw failure;
  }
};

export const fakeCoreApi = {
  calls,
  failures,
  reset: () => {
    calls.clear();
    failures.length = 0;
  },
  module: {
    CoreApiClient: class {
      query = async ({
        calls: { __args },
      }: {
        calls: { __args: { filter: { id: { eq: string } } } };
      }) => {
        throwNextFailure();

        const call = calls.get(__args.filter.id.eq);

        return {
          calls: {
            edges:
              call?.deletedAt === undefined ? [] : [{ node: { id: call.id } }],
          },
        };
      };

      // Like Twenty, an upsert restores a deleted record
      mutation = async ({
        createCall: { __args },
      }: {
        createCall: { __args: { data: FakeCall; upsert: boolean } };
      }) => {
        throwNextFailure();

        if (calls.has(__args.data.id) && !__args.upsert) {
          throw new Error('duplicate key value violates unique constraint');
        }

        calls.set(__args.data.id, __args.data);

        return { createCall: { id: __args.data.id } };
      };
    },
  },
};
