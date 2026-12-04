import { type ImpersonationLevel } from 'src/engine/core-modules/impersonation/types/impersonation-level.type';

// Every kind and every variant is required, so a kind or variant added later
// fails to compile at every endpoint until someone decides for it.
export type AuthPrincipalGuardConfig = {
  userSession:
    | boolean
    | {
        standard: boolean;
        impersonated: boolean | Record<ImpersonationLevel, boolean>;
        playground: boolean;
        workspaceAgnostic: boolean;
      };
  apiKey: boolean;
  oauthClient: boolean | { withUser: boolean; withoutUser: boolean };
  application:
    | boolean
    | {
        withUser: boolean;
        withoutUser: boolean;
        // Tokens bound to an agent (the code interpreter's) also need this,
        // which `application: true` leaves out so new endpoints stay closed
        withAgent?: true;
        // Refuses the renewable tokens of a front component or a person's OAuth
        // grant, where that person rather than the application writes the request
        withClientHeldToken?: false;
      };
};
