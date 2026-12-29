import { buildConvertAvatarFieldToIconStatements } from 'src/database/commands/upgrade-version-command/2-77/utils/build-convert-avatar-field-to-icon-statements.util';

describe('buildConvertAvatarFieldToIconStatements', () => {
  it('should add the JSON column, fill it for records that hold an icon, an emoji or an image, then drop the five columns', () => {
    expect(
      buildConvertAvatarFieldToIconStatements({
        schemaName: 'workspace_abc',
        tableName: '_pet',
        fieldName: 'badge',
      }),
    ).toEqual([
      'ALTER TABLE "workspace_abc"."_pet" ADD COLUMN "badge" jsonb',
      `UPDATE "workspace_abc"."_pet" SET "badge" = jsonb_build_object('iconName', NULLIF("badgeIconName", ''), 'iconColor', NULLIF("badgeIconColor", ''), 'emoji', NULLIF("badgeEmoji", ''), 'backgroundColor', NULLIF("badgeBackgroundColor", ''), 'files', CASE WHEN CASE WHEN jsonb_typeof("badgeFiles") = 'array' THEN jsonb_array_length("badgeFiles") > 0 ELSE false END THEN "badgeFiles" ELSE NULL END) WHERE NULLIF("badgeIconName", '') IS NOT NULL OR NULLIF("badgeEmoji", '') IS NOT NULL OR CASE WHEN jsonb_typeof("badgeFiles") = 'array' THEN jsonb_array_length("badgeFiles") > 0 ELSE false END`,
      'ALTER TABLE "workspace_abc"."_pet" DROP COLUMN "badgeIconName", DROP COLUMN "badgeIconColor", DROP COLUMN "badgeEmoji", DROP COLUMN "badgeBackgroundColor", DROP COLUMN "badgeFiles"',
    ]);
  });
});
