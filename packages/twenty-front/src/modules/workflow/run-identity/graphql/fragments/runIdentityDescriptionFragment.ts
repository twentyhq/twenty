import { gql } from '@apollo/client';

export const RUN_IDENTITY_DESCRIPTION_FRAGMENT = gql`
  fragment RunIdentityDescriptionFragment on RunIdentityDescription {
    type
    workspaceMemberId
    name
    isAvailable
  }
`;
