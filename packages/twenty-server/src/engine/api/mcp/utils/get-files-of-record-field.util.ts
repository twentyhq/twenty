import { z } from 'zod';

const findOneResultSchema = z.object({
  records: z.array(z.record(z.string(), z.unknown())).min(1),
});

const filesFieldValueSchema = z.array(
  z.object({ fileId: z.string(), label: z.string().nullish() }),
);

export const getFilesOfRecordField = ({
  findOneResult,
  fieldName,
}: {
  findOneResult: unknown;
  fieldName: string;
}): z.infer<typeof filesFieldValueSchema> | null => {
  const parsedResult = findOneResultSchema.safeParse(findOneResult);

  if (!parsedResult.success) {
    return null;
  }

  const parsedFieldValue = filesFieldValueSchema.safeParse(
    parsedResult.data.records[0][fieldName],
  );

  return parsedFieldValue.success ? parsedFieldValue.data : null;
};
