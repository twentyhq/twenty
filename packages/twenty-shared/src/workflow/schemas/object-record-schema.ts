import { z } from 'zod';

export const objectRecordSchema = z
  .record(z.string(), z.any())
  .describe(
    'Record data object. Write a many-to-one relation through its join column, set to the related record id (e.g., "companyId": "{{reference}}"). Common patterns:\n' +
      '- Person: {"name": {"firstName": "John", "lastName": "Doe"}, "emails": {"primaryEmail": "john@example.com"}, "companyId": "{{trigger.properties.after.id}}"}\n' +
      '- Company: {"name": "Acme Corp", "domainName": {"primaryLinkUrl": "https://acme.com"}}\n' +
      '- Task: {"title": "Follow up", "status": "TODO", "assigneeId": "{{trigger.properties.after.ownerId}}"}',
  );
