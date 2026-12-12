import { type FollowUpAttendee } from 'src/logic-functions/types/follow-up-attendee.type';
import { type ProposableFollowUpTool } from 'src/logic-functions/types/proposable-follow-up-tool.type';

export const ALEX_WORKSPACE_MEMBER_ID = '6f1c0b52-4d9e-4b8a-9f7e-1a2b3c4d5e01';
export const SAM_WORKSPACE_MEMBER_ID = '6f1c0b52-4d9e-4b8a-9f7e-1a2b3c4d5e02';
export const ANA_PERSON_ID = '0a8d3e2f-7b6c-4a5d-8e9f-0a1b2c3d4e03';

export const ATTENDEES: FollowUpAttendee[] = [
  {
    name: 'Alex Kim',
    email: 'alex@acme.com',
    isOrganizer: true,
    workspaceMemberId: ALEX_WORKSPACE_MEMBER_ID,
  },
  {
    name: 'Sam Lee',
    email: 'sam@acme.com',
    isOrganizer: false,
    workspaceMemberId: SAM_WORKSPACE_MEMBER_ID,
  },
  {
    name: 'Ana Ruiz',
    email: 'ana@customer.com',
    isOrganizer: false,
    personId: ANA_PERSON_ID,
  },
];

export const RECIPIENT_WORKSPACE_MEMBER_IDS = new Set([
  ALEX_WORKSPACE_MEMBER_ID,
]);

export const SEND_EMAIL_TOOL: ProposableFollowUpTool = {
  name: 'send_email',
  description: 'Send an email.',
  inputSchema: {
    type: 'object',
    properties: {
      recipients: {
        type: 'object',
        properties: {
          to: { type: 'string' },
          cc: { type: 'string' },
          bcc: { type: 'string' },
        },
        required: ['to'],
      },
      subject: { type: 'string' },
      body: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['text', 'html'] },
          text: { type: 'string' },
        },
        required: ['type'],
      },
      connectedAccountId: { type: 'string' },
    },
    required: ['recipients', 'subject', 'body'],
  },
};

export const CREATE_ONE_TASK_TOOL: ProposableFollowUpTool = {
  name: 'create_one_task',
  description: 'Create a new Task record.',
  inputSchema: {
    type: 'object',
    properties: {
      title: { type: 'string' },
      assigneeId: { type: 'string' },
      status: { $ref: '#/$defs/taskStatus' },
    },
    required: ['title'],
    $defs: {
      taskStatus: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'DONE'] },
    },
  },
};

export const TRANSCRIPT = [
  {
    participant: { name: 'Ana Ruiz' },
    words: [
      { text: 'Can you send', start_timestamp: { relative: 61 } },
      { text: 'the pricing?' },
    ],
  },
  {
    participant: { name: 'Alex Kim' },
    words: [
      { text: 'Yes, I will', start_timestamp: { relative: 64 } },
      { text: 'send it today.' },
    ],
  },
];

export const FOLLOW_UP_EMAIL_ARGUMENTS = {
  recipients: { to: 'ana@customer.com', cc: '', bcc: '' },
  subject: 'Pricing from today',
  body: {
    type: 'text',
    text: 'Hi Ana,\n\nHere is the pricing. Reach me at alex@acme.com.\n\nAlex',
  },
};
