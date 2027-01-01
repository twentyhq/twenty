import { APPLICATION_TOOLS_WRITE_ACCESS_POLICY } from 'src/engine/core-modules/application/application-tools/constants/application-tools-access-policies.constant';
import { FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-builder-tool-access-policy.constant';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

export const PUBLISH_FRONT_COMPONENT_TOOL_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: APPLICATION_TOOLS_WRITE_ACCESS_POLICY.authPrincipals,
  requiredPermissionFlags:
    FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY.requiredPermissionFlags,
};
