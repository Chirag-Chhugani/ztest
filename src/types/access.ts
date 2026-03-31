// types/access.ts
/**
 * Canonical TypeScript types for Access Rules and Policies
 */

export type GranteeType = "subuser" | "public" | "external";
export type ScopeType = "bucket" | "prefix";
export type AccessStatus = "active" | "suspended" | "expired";
export type PolicySyncStatus = "synced" | "pending" | "error";
export type PermissionLevel =
  | "view"
  | "upload"
  | "view_upload"
  | "full"
  | "read_write"
  | "view_only"
  | "custom";

export interface AccessConditions {
  DateLessThan?: { "aws:CurrentTime": string };
  IpAddress?: { "aws:SourceIp": string[] };
  Bool?: { "aws:SecureTransport": "true" | "false" };
  [key: string]: unknown;
}

export interface AccessRule {
  id: string;
  bucket_name: string;
  bucket_region: string;
  owner_KC_id: string;
  grantee_type: GranteeType;
  grantee_id: string | null;
  grantee_display_name: string | null;
  effect: "Allow" | "Deny";
  actions: string[];
  permission_preset: string | null;
  scope_type: ScopeType;
  resources: string[] | null;
  conditions: AccessConditions | null;
  status: AccessStatus;
  suspended_reason: string | null;
  policy_version: number;
  policy_hash: string | null;
  policy_sync_status: PolicySyncStatus;
  policy_sync_error: string | null;
  source: string | null;
  notes: string | null;
  created_by: string | null;
  createdAt: string;
  updatedAt: string;

  // Derived fields from backend display helper
  permission_display?: string;
  scope_display?: string;
  restrictions_display?: string[];
  grantee_display?: string;
  effect_display?: string;
}

export interface PermissionPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  actions: string[];
  category: "safe" | "moderate" | "danger" | "dangerous";
  warning?: string;
  forPolicyTab?: boolean;
  forSubuser?: boolean;
}

export interface ConditionPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  conditionKey: string;
  operator: string;
  inputType: string;
  placeholder?: string;
  example?: string[];
  value?: string;
  note?: string;
}

export interface ResourcePattern {
  id: string;
  name: string;
  description: string;
  requiresPrefix?: boolean;
  requiresKey?: boolean;
}

export interface PermissionPresetsResponse {
  presets: PermissionPreset[];
  conditions: ConditionPreset[];
  resources: ResourcePattern[];
}

export interface ExternalStatement {
  sid: string;
  effect: string;
  principal: string | { AWS: string };
  actions: string[];
  resource: string | string[];
}

export interface ExternalPolicies {
  hasExternal: boolean;
  count: number;
  statements?: ExternalStatement[];
  message?: string | null;
}

export interface ListAccessRulesResponse {
  bucket_name: string;
  bucket_region: string;
  rules_count: number;
  rules: AccessRule[];
  external_policies?: ExternalPolicies;
}

export interface AccessListFilters {
  bucket_name?: string;
  bucket_region?: string;
  status?: AccessStatus | "all";
  q?: string;
  limit?: number;
}

export interface AccessCursor {
  value: string | null;
}

export interface AccessRulesPageResponse {
  items: AccessRule[];
  has_more: boolean;
  next_cursor: string | null;
  filters?: {
    bucket_name: string | null;
    bucket_region: string | null;
    status: string | null;
    q: string | null;
  };
}

export interface CreateAccessRulePayload {
  bucket_name: string;
  bucket_region: string;
  grantee_type: GranteeType;
  grantee_id?: string;
  grantee_display_name?: string;
  effect?: "Allow" | "Deny";
  permission_preset?: string;
  actions: string[];
  scope_type?: ScopeType;
  resources?: string[];
  conditions?: AccessConditions;
  notes?: string;
}

export interface UpdateAccessRulePayload {
  bucket_name: string;
  bucket_region: string;
  effect?: "Allow" | "Deny";
  permission_preset?: string;
  actions?: string[];
  scope_type?: ScopeType;
  resources?: string[] | null;
  conditions?: AccessConditions | null;
  notes?: string | null;
  grantee_display_name?: string;
}

export interface AccessRuleResponse {
  rule: AccessRule;
  message?: string;
}

export interface PublicAccessStatus {
  is_public: boolean;
  rule?: AccessRule;
  public_url?: string;
}

export type PolicyType = "ip_restricted" | "https_only" | "time_limited" | "referer_based" | "custom";

export interface PolicyTypeInfo {
  id: PolicyType;
  name: string;
  description: string;
  icon: string;
  conditions: string[];
}

export const POLICY_TYPES: PolicyTypeInfo[] = [
  {
    id: "ip_restricted",
    name: "IP Restricted",
    description: "Access from specific IPs or IP ranges",
    icon: "shield",
    conditions: ["ip_restriction"],
  },
  {
    id: "https_only",
    name: "HTTPS Only",
    description: "Require secure connections",
    icon: "lock",
    conditions: ["https_only"],
  },
  {
    id: "time_limited",
    name: "Time Limited",
    description: "Temporary access with expiration",
    icon: "clock",
    conditions: ["time_expiry"],
  },
  {
    id: "referer_based",
    name: "Referer Based",
    description: "Allow from specific websites",
    icon: "globe",
    conditions: ["referer_check"],
  },
  {
    id: "custom",
    name: "Custom Policy",
    description: "Combine multiple conditions",
    icon: "settings",
    conditions: [],
  },
];
