import { gql } from '@apollo/client';

export const CALL_RECORDING_ID_FOR_CALL = gql`
  query CallRecordingIdForCall($callId: UUID!) {
    callRecordingIdForCall(callId: $callId)
  }
`;
