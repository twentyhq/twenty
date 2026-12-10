import { useApolloClient } from '@apollo/client/react';
import { isDefined } from 'twenty-shared/utils';

import { COMPILE_EMAIL_DOCUMENT_HTML } from '@/activities/emails/graphql/metadata-queries/compileEmailDocumentHtml';
import {
  type CompileEmailDocumentHtmlQuery,
  type CompileEmailDocumentHtmlQueryVariables,
} from '~/generated-metadata/graphql';

export const useCompileEmailDocumentHtml = () => {
  const apolloClient = useApolloClient();

  const compileEmailDocumentHtml = async (body: string): Promise<string> => {
    const { data } = await apolloClient.query<
      CompileEmailDocumentHtmlQuery,
      CompileEmailDocumentHtmlQueryVariables
    >({
      query: COMPILE_EMAIL_DOCUMENT_HTML,
      variables: { body },
      fetchPolicy: 'no-cache',
    });

    if (!isDefined(data)) {
      throw new Error('compileEmailDocumentHtml returned no data');
    }

    return data.compileEmailDocumentHtml.html;
  };

  return { compileEmailDocumentHtml };
};
