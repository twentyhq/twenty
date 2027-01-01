import { MetadataApiClient } from 'twenty-client-sdk/metadata';

export const saveApplicationVariableOrThrow = async ({
  key,
  value,
}: {
  key: string;
  value: string;
}): Promise<void> => {
  await new MetadataApiClient().mutation({
    updateOneApplicationVariable: { __args: { key, value } },
  });
};
