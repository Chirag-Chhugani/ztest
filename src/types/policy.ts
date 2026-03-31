export interface Policy {
    policyId: number;
    KC_id: string;
    policyName: string;
    description?: string | null;
    policyDocument: string;
    createdAt: string;
    updatedAt: string;
}

export interface PolicyListResponseItem {
    id: number;
    KC_id?: string;
    policyName: string;
    description?: string | null;
    document?: string;
    policyDocument?: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreatePolicyPayload {
    policyName: string;
    description?: string | null;
    policyDocument: string;
}

export type CreatePolicyResponse = Policy;

export interface DeletePolicyPayload {
    policyId: number;
}

export interface DeletePolicyResponse {
    message: string;
}

// ========== NEW ACCESS RULE TYPES (matches backend AccessRule model) ==========

export type GranteeType = "subuser" | "public" | "external";
export type EffectType = "Allow" | "Deny";
export type ScopeType = "bucket" | "prefix";
export type RuleStatus = "active" | "suspended" | "expired";
export type SyncStatus = "synced" | "pending" | "error";

export interface AccessRule {
    id: string;
    bucket_name: string;
    bucket_region: string;
    owner_KC_id: string;
    sid: string | null;
    grantee_type: GranteeType;
    grantee_id: string | null;
    grantee_display_name: string | null;
    effect: EffectType;
    actions: string[];
    permission_preset: string | null;
    scope_type: ScopeType;
    resources: string[] | null;
    conditions: Record<string, unknown> | null;
    status: RuleStatus;
    suspended_reason: string | null;
    policy_version: number;
    policy_hash: string | null;
    policy_sync_status: SyncStatus;
    policy_sync_error: string | null;
    created_by: string | null;
    source: string | null;
    notes: string | null;
    expires_at: string | null;
    createdAt: string;
    updatedAt: string;
    // Display helpers (from getDisplayData)
    permission_display?: string;
    scope_display?: string;
    restrictions_display?: string[];
    grantee_display?: string;
    effect_display?: string;
}

export interface AccessRulesListResponse {
    bucket_name: string;
    bucket_region: string;
    rules_count: number;
    rules: AccessRule[];
    external_policies?: {
        hasExternal: boolean;
        count: number;
    };
}

export interface CreateAccessRulePayload {
    bucket_name: string;
    bucket_region: string;
    grantee_type: GranteeType;
    grantee_id?: string;
    grantee_display_name?: string;
    effect?: EffectType;
    actions: string[];
    permission_preset?: string;
    resources?: string[];
    conditions?: Record<string, unknown>;
    notes?: string;
}
