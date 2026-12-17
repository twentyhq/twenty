import gql from 'graphql-tag';

export const FRONT_COMPONENT_RENDERER_FRAGMENT = gql`
  fragment FrontComponentRendererFields on FrontComponent {
    id
    name
    applicationId
    applicationName
    applicationFunctionsBaseUrl
    applicationGrantedCapabilities
    applicationGrantedIframeMediaPermissions {
      origin
      microphone
      camera
    }
    builtComponentChecksum
    isHeadless
    usesSdkClient
    frontComponentSharedDependenciesChecksum
    applicationVariables
  }
`;
