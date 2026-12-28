import { type DocumentNode, visit } from 'graphql';

export const countWrittenGraphqlFields = (document: DocumentNode): number => {
  let writtenFieldsCount = 0;

  visit(document, {
    Field: ({ name }) => {
      if (!name.value.startsWith('__')) {
        writtenFieldsCount++;
      }
    },
  });

  return writtenFieldsCount;
};
