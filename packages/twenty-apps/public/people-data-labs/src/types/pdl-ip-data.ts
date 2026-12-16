export type PdlIpData = {
  ip?: { address?: string | null } | null;
  company?: {
    confidence?: string | null;
    id?: string | null;
    name?: string | null;
    display_name?: string | null;
    website?: string | null;
    industry?: string | null;
    size?: string | null;
    employee_count?: number | null;
    inferred_revenue?: string | null;
    tags?: string[] | null;
    location?: {
      locality?: string | null;
      region?: string | null;
      country?: string | null;
    } | null;
  } | null;
};
