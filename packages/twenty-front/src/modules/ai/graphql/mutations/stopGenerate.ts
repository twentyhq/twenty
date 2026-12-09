import { gql } from '@apollo/client';

export const STOP_GENERATE = gql`
  mutation StopGenerate($input: StopGenerateInput!) {
    stopGenerate(input: $input)
  }
`;
