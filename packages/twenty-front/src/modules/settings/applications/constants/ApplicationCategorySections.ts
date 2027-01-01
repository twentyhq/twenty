import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type ApplicationCategory } from 'twenty-shared/application';

export const APPLICATION_CATEGORY_SECTIONS: Record<
  ApplicationCategory,
  { title: MessageDescriptor; description: MessageDescriptor }
> = {
  'Talk to Twenty': {
    title: msg`Talk to Twenty`,
    description: msg`Ask questions and update records from the tools you already use`,
  },
  'Messaging channels': {
    title: msg`Messaging channels`,
    description: msg`Bring your conversations with customers into Twenty`,
  },
  'Calls & meetings': {
    title: msg`Calls & meetings`,
    description: msg`Recordings, transcripts and summaries`,
  },
  'Data & enrichment': {
    title: msg`Data & enrichment`,
    description: msg`Complete your records and search the web`,
  },
  Productivity: {
    title: msg`Productivity`,
    description: msg`Projects, documents and everyday work`,
  },
  'Customer insights': {
    title: msg`Customer insights`,
    description: msg`What your customers pay, ask and do`,
  },
  Other: {
    title: msg`Other`,
    description: msg`Everything else`,
  },
};
