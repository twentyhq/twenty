import { type RecordSummary } from './RecordSummary';

export type RecordFieldValue = {
  name: string;
  label: string;
  icon: string | null;
  value: string;
  linkedRecord: RecordSummary | null;
};

export type RecordRelationList = {
  name: string;
  label: string;
  icon: string | null;
  records: RecordSummary[];
  totalCount: number;
};

export type RecordDetails = {
  summary: RecordSummary;
  createdAt: string | null;
  emails: string[];
  phones: string[];
  fields: RecordFieldValue[];
  relations: RecordRelationList[];
};
