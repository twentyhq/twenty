import { defineLogicFunction } from 'twenty-sdk/define';

import { PDL_IP_CONFIDENCE_VALUES } from 'src/constants/pdl-ip-confidence-values';
import { PDL_LOGIC_FUNCTION_CONSTANTS } from 'src/constants/universal-identifiers';
import { enrichIpCore } from 'src/logic-functions/handlers/enrich-ip';
import {
  type EnrichIpHandlerInput,
  toEnrichIpInput,
} from 'src/logic-functions/utils/to-enrich-ip-input';

const handler = (input: EnrichIpHandlerInput) =>
  enrichIpCore({ input: toEnrichIpInput(input) });

export default defineLogicFunction({
  universalIdentifier: PDL_LOGIC_FUNCTION_CONSTANTS.enrichIp.universalIdentifier,
  name: 'enrich-ip',
  description:
    'Identify the company behind an IPv4 or IPv6 address with People Data Labs (name, website, industry, size, location). Identifies an organization, never a person.',
  timeoutSeconds: 60,
  handler,
  httpRouteTriggerSettings: {
    path: PDL_LOGIC_FUNCTION_CONSTANTS.enrichIp.path,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
  workflowActionTriggerSettings: {
    label: 'Enrich IP',
    icon: 'IconWorld',
    inputSchema: [
      {
        type: 'object',
        properties: {
          ip: { type: 'string', label: 'IP address' },
          minConfidence: {
            type: 'string',
            label: 'Minimum confidence',
            enum: [...PDL_IP_CONFIDENCE_VALUES],
          },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean', label: 'Success' },
          ip: { type: 'string', label: 'IP address' },
          status: { type: 'string', label: 'Status' },
          company: {
            type: 'object',
            label: 'Company',
            properties: {
              pdlId: { type: 'string', label: 'PDL Id' },
              name: { type: 'string', label: 'Name' },
              website: { type: 'string', label: 'Website' },
              confidence: { type: 'string', label: 'Confidence' },
              industry: { type: 'string', label: 'Industry' },
              size: { type: 'string', label: 'Size' },
              employeeCount: { type: 'number', label: 'Employee Count' },
              inferredRevenue: { type: 'string', label: 'Inferred Revenue' },
              locality: { type: 'string', label: 'Locality' },
              region: { type: 'string', label: 'Region' },
              country: { type: 'string', label: 'Country' },
              tags: {
                type: 'array',
                items: { type: 'string' },
                label: 'Tags',
              },
            },
          },
          message: { type: 'string', label: 'Message' },
        },
      },
    ],
  },
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        ip: {
          type: 'string',
          description: 'The IPv4 or IPv6 address to identify.',
        },
        minConfidence: {
          type: 'string',
          enum: [...PDL_IP_CONFIDENCE_VALUES],
          description:
            'Only return (and bill) a company matched with at least this confidence. Omit to accept any confidence.',
        },
      },
      required: ['ip'],
      additionalProperties: false,
    },
  },
});
