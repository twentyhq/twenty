// A message stays visible unless every channel that holds it is hidden; messages held by no channel stay visible
export const buildVisibleMessageCondition = ({
  schemaName,
  messageAlias,
}: {
  schemaName: string;
  messageAlias: string;
}): string =>
  `(
    NOT EXISTS (
      SELECT 1
      FROM "${schemaName}"."messageChannelMessageAssociation" "hiddenAssociation"
      WHERE "hiddenAssociation"."messageId" = "${messageAlias}"."id"
        AND "hiddenAssociation"."deletedAt" IS NULL
        AND "hiddenAssociation"."messageChannelId" IN (:...hiddenMessageChannelIds)
    )
    OR EXISTS (
      SELECT 1
      FROM "${schemaName}"."messageChannelMessageAssociation" "sharedAssociation"
      WHERE "sharedAssociation"."messageId" = "${messageAlias}"."id"
        AND "sharedAssociation"."deletedAt" IS NULL
        AND "sharedAssociation"."messageChannelId" NOT IN (:...hiddenMessageChannelIds)
    )
  )`;
