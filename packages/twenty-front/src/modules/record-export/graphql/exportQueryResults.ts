import { gql } from '@apollo/client';

export const EXPORT_QUERY_RESULTS = gql`
  subscription ExportQueryResults($input: ExportQueryResultsInput!) {
    exportQueryResults(input: $input) {
      id
      filename
      progress
      errorMessage
      downloadPath
    }
  }
`;
