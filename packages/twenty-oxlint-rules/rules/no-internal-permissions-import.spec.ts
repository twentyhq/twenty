import { RuleTester } from 'oxlint/plugins-dev';

import { rule, RULE_NAME } from './no-internal-permissions-import';

const ruleTester = new RuleTester();

const SERVER = '/project/packages/twenty-server';
const INTERNAL_IMPORT =
  "import { foo } from 'src/engine/permissions/internal/role/utils/foo.util';";

ruleTester.run(RULE_NAME, rule, {
  valid: [
    {
      code: "import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';",
      filename: `${SERVER}/src/engine/core-modules/foo/foo.service.ts`,
    },
    {
      code: INTERNAL_IMPORT,
      filename: `${SERVER}/src/engine/permissions/role-permissions.service.ts`,
    },
    {
      code: INTERNAL_IMPORT,
      filename: `${SERVER}/src/database/commands/upgrade-version-command/2-61/2-61-upgrade-version-command.module.ts`,
    },
    {
      code: INTERNAL_IMPORT,
      filename: `${SERVER}/src/engine/core-modules/foo/__tests__/foo.service.spec.ts`,
    },
    {
      code: INTERNAL_IMPORT,
      filename: `${SERVER}/test/integration/permissions/foo.integration-spec.ts`,
    },
  ],
  invalid: [
    {
      code: INTERNAL_IMPORT,
      filename: `${SERVER}/src/engine/core-modules/foo/foo.service.ts`,
      errors: [{ messageId: 'noInternalPermissionsImport' }],
    },
    {
      code: "import { type Foo } from 'src/engine/permissions/internal/role/types/foo.type';",
      filename: `${SERVER}/src/modules/foo/foo.service.ts`,
      errors: [{ messageId: 'noInternalPermissionsImport' }],
    },
    {
      code: "export { foo } from 'src/engine/permissions/internal/role/utils/foo.util';",
      filename: `${SERVER}/src/engine/core-modules/foo/foo.util.ts`,
      errors: [{ messageId: 'noInternalPermissionsImport' }],
    },
    {
      code: "const load = () => import('src/engine/permissions/internal/role/utils/foo.util');",
      filename: `${SERVER}/src/engine/core-modules/foo/foo.util.ts`,
      errors: [{ messageId: 'noInternalPermissionsImport' }],
    },
  ],
});
