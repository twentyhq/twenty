import { gql } from '@apollo/client';

export const EXPORT_RECORDS_FROM_QUERY = gql`
  subscription ExportRecordsFromQuery($input: CreateRecordQueryExportInput!) {
    exportRecordsFromQuery(input: $input) {
      id
      filename
      progress
      errorMessage
      downloadPath
    }
  }
`;
