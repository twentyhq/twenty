export const WORKFLOW_COMMAND_EXPRESSION_CHANGES = [
  {
    universalIdentifier: '5015837b-1d6a-4106-8b6c-f195554c730c',
    from: 'pageType == "INDEX_PAGE" and permissionFlags.WORKFLOWS',
    to: 'pageType == "INDEX_PAGE" and (permissionFlags.WORKFLOWS or permissionFlags.WORKFLOW_CREATE_PRIVATE)',
  },
  {
    universalIdentifier: '44f19c85-0fd0-482f-a14e-da513c60b1b3',
    from: 'numberOfSelectedRecords == 1 and everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and (everyEquals(selectedRecords, "currentVersion.status", "DRAFT") or includesNone(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt")',
    to: 'numberOfSelectedRecords == 1 and everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and (everyEquals(selectedRecords, "currentVersion.status", "DRAFT") or includesNone(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)',
  },
  {
    universalIdentifier: '4c227f2e-03bb-4a66-9b13-49f263264f4a',
    from: 'every(selectedRecords, "lastPublishedVersionId") and everyEquals(selectedRecords, "currentVersion.status", "DRAFT") and noneDefined(selectedRecords, "deletedAt")',
    to: 'every(selectedRecords, "lastPublishedVersionId") and everyEquals(selectedRecords, "currentVersion.status", "DRAFT") and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)',
  },
  {
    universalIdentifier: 'f85d552a-87a3-4667-99f7-71b47917539c',
    from: 'numberOfSelectedRecords == 1 and everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and ((everyEquals(selectedRecords, "currentVersion.trigger.type", "MANUAL") and noneDefined(selectedRecords, "currentVersion.trigger.settings.objectType")) or everyEquals(selectedRecords, "currentVersion.trigger.type", "WEBHOOK") or everyEquals(selectedRecords, "currentVersion.trigger.type", "CRON")) and noneDefined(selectedRecords, "deletedAt")',
    to: 'numberOfSelectedRecords == 1 and everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and ((everyEquals(selectedRecords, "currentVersion.trigger.type", "MANUAL") and noneDefined(selectedRecords, "currentVersion.trigger.settings.objectType")) or everyEquals(selectedRecords, "currentVersion.trigger.type", "WEBHOOK") or everyEquals(selectedRecords, "currentVersion.trigger.type", "CRON")) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canRun", false)',
  },
  {
    universalIdentifier: '91094438-b4c2-46ad-a23b-8af4b23ba514',
    from: 'everyDefined(selectedRecords, "currentVersion") and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)',
    to: 'everyDefined(selectedRecords, "currentVersion") and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false) and (permissionFlags.WORKFLOWS or permissionFlags.WORKFLOW_CREATE or (permissionFlags.WORKFLOW_CREATE_PRIVATE and every(selectedRecords, "isPrivate")))',
  },
  {
    universalIdentifier: '37745922-ba18-4bea-a1da-8625ad22d233',
    from: 'numberOfSelectedRecords == 1 and every(selectedRecords, "isPrivate") and every(selectedRecords, "canChangeVisibility") and noneDefined(selectedRecords, "deletedAt")',
    to: 'numberOfSelectedRecords == 1 and every(selectedRecords, "isPrivate") and every(selectedRecords, "canChangeVisibility") and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false) and (permissionFlags.WORKFLOWS or permissionFlags.WORKFLOW_CREATE)',
  },
  {
    universalIdentifier: '4c186606-9515-4561-a1eb-9a072b4f5e58',
    from: 'isSelectAll or someEquals(selectedRecords, "status", "ENQUEUED") or someEquals(selectedRecords, "status", "RUNNING")',
    to: '(permissionFlags.WORKFLOWS or permissionFlags.WORKFLOW_RUN) and (isSelectAll or someEquals(selectedRecords, "status", "ENQUEUED") or someEquals(selectedRecords, "status", "RUNNING"))',
  },
  {
    universalIdentifier: '99b97c50-b31b-411a-a532-ec05402123c0',
    from: 'someEquals(selectedRecords, "status", "FAILED")',
    to: '(permissionFlags.WORKFLOWS or permissionFlags.WORKFLOW_RUN) and someEquals(selectedRecords, "status", "FAILED")',
  },
];
