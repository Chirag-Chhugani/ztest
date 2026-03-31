import axios from "axios";

// Shape returned by backend /api/getBilling-address
type BillingProfile = {
    KC_id?: string;
    firstname: string;
    lastname: string;
    email: string;
    contact_no: string;
    address_line_1: string;
    city: string;
    state: string;
    zip_code: string;
    country: string;
    companyName?: string | null;
    gst_number?: string | null;
    prepaid?: boolean;
};

// Shape used by the frontend form
export type BillingProfileForm = {
    firstname: string;
    lastname: string;
    email: string;
    address_line_1: string;
    city: string;
    state: string;
    zip_code: string;
    country: string;
    contact_no: string;
    companyName?: string;
    gst_number?: string;
    prepaid?: boolean;
};

export type BillingProfileResponse = {
    message: string;
    data?: BillingProfile;
};

export type CreatedAtResponse = {
    createdAt: string;
    usage_exist: boolean;
    suspend_Status_Bandwidth: boolean;
};

export type UsageData = {
    id?: number;
    customer_id?: string;
    KC_id?: string;
    Account_Status?: string;
    Storage_Allocated?: number;
    totalQuantity?: number;
    periodStart?: string;
    endDate?: string;
    storageUsed?: number;
    last_usage_added?: string;
    first_payment?: boolean;
    planDuration?: number;
    createdAt?: string;
    updatedAt?: string;
    // Backwards compatibility fields
    plan_Name?: string;
    storage?: number;
    periodEnd?: string;
    [key: string]: unknown;
};

export type UsageResponse = {
    payement_type: string;
    data: UsageData;
    bandwidth_user_consuption: number;
};

export type InvoiceRecord = {
    id: number;
    firstname: string;
    lastname: string;
    companyname: string;
    invoicenum: string;
    date: string;
    datepaid: string;
    last_capture_attempt: string;
    date_refunded: string;
    date_cancelled: string;
    subtotal: string;
    credit: string;
    tax: string;
    tax2: string;
    total: string;
    taxrate: string;
    taxrate2: string;
    status: string;
    paymentmethod: string;
    paymethodid: number | null;
    notes: string;
    created_at: string;
    updated_at: string;
    currencycode: string;
    currencyprefix: string;
    currencysuffix: string;
    [key: string]: unknown;
};

export type TransactionsResponse = {
    success: boolean;
    invoices?: {
        invoice?: InvoiceRecord[];
        [key: string]: unknown;
    };
    message?: string;
};

export type InvoiceResponse = {
    success: boolean;
    message: string;
    data?: {
        result: string;
        [key: string]: unknown;
    };
};

export type RegionAccessStatus = {
    allowed: boolean;
    reason: string | null;
    endDate: string | null;
    accountStatus: string | null;
};

export type TrialStatus = {
    active: boolean;
    createdAt: string;
};

export type UserStatusResponse = {
    idr?: RegionAccessStatus;
    bom?: RegionAccessStatus;
    trial?: TrialStatus;
};

export type ProrationType = "new" | "renew" | "mid-cycled";

export type ProratedPlanResponse = {
    success: boolean;
    type: ProrationType;
    currentPlan: {
        name: string;
        size: number;
        price: number;
    } | null;
    newPlan: {
        name: string;
        size: number;
        originalPrice: number;
    };
    timing: {
        remainingDays: number;
        totalDays: number;
    };
    amounts: {
        unusedAmount: number;
        adjustedAmount: number;
        taxAmount: number;
        total: number;
    };
    message?: string;
};

export async function getBillingProfile() {
    const { data } =
        await axios.get<BillingProfileResponse>(`/api/billing/profile`);
    return data;
}

export async function createBillingProfile(profile: BillingProfileForm) {
    const backendPayload: BillingProfile = {
        firstname: profile.firstname,
        lastname: profile.lastname,
        email: profile.email,
        contact_no: profile.contact_no,
        address_line_1: profile.address_line_1,
        city: profile.city,
        state: profile.state,
        zip_code: profile.zip_code,
        country: profile.country,
        companyName: profile.companyName,
        gst_number: profile.gst_number,
        prepaid: profile.prepaid,
    };

    const { data } = await axios.post<BillingProfileResponse>(
        "/api/billing/profile",
        backendPayload
    );
    return data;
}

export async function updateBillingProfile(profile: BillingProfileForm) {
    const backendPayload: BillingProfile = {
        firstname: profile.firstname,
        lastname: profile.lastname,
        email: profile.email,
        contact_no: profile.contact_no,
        address_line_1: profile.address_line_1,
        city: profile.city,
        state: profile.state,
        zip_code: profile.zip_code,
        country: profile.country,
        companyName: profile.companyName,
        gst_number: profile.gst_number,
        prepaid: profile.prepaid,
    };

    const { data } = await axios.patch<BillingProfileResponse>(
        `/api/billing/profile`,
        backendPayload
    );
    return data;
}

export async function getCreatedAt(userId: string) {
    const { data } = await axios.get<CreatedAtResponse>(
        `/api/billing/users/${encodeURIComponent(userId)}`
    );
    return data;
}

export async function getUsage() {
    const { data } = await axios.get<UsageResponse>(
        `/api/billing/usage`
    );
    return data;
}

export async function getTransactions() {
    const { data } = await axios.get<TransactionsResponse>(
        `/api/billing/transactions`
    );
    return data;
}

export async function getInvoice(invoiceId: number) {
    const { data } = await axios.get<InvoiceResponse>(
        `/api/billing/invoice/${encodeURIComponent(invoiceId)}`
    );
    return data;
}

export async function getUserStatus() {
    const { data } = await axios.get<UserStatusResponse>(
        "/api/user-status"
    );
    return data;
}

type CalculateProratedPlanParams = {
    planSize: number;
    planPrice?: number;
    planName?: string;
};

export async function calculateProratedPlan(
    params: CalculateProratedPlanParams
) {
    const { data } = await axios.post<ProratedPlanResponse>(
        "/api/billing/calculate-prorated-plan",
        params
    );
    return data;
}

// New billing data types
export type BillingDataInvoice = {
    id: number;
    userid: number;
    firstname: string;
    lastname: string;
    companyname: string;
    invoicenum: string;
    date: string;
    duedate: string;
    datepaid: string;
    last_capture_attempt: string;
    date_refunded: string;
    date_cancelled: string;
    subtotal: string;
    credit: string;
    tax: string;
    tax2: string;
    total: string;
    taxrate: string;
    taxrate2: string;
    status: string;
    paymentmethod: string;
    paymethodid: number | null;
    notes: string;
    created_at: string;
    updated_at: string;
    currencycode: string;
    currencyprefix: string;
    currencysuffix: string;
};

export type BillingDataResponse = {
    success: boolean;
    data: {
        account_status: string;
        plan_name: string;
        plan_size: number; // TB
        plan_price: number;
        plan_tag: string;
        storage_used: string; // e.g., "32.43 GB"
        bandwidth_allocated: number; // TB
        bandwidth_used: number; // TB
        plan_startdate: string; // ISO date
        plan_enddate: string; // ISO date
    };
    billingTransactions: {
        invoice: BillingDataInvoice[];
    };
};

export async function getBillingData() {
    const { data } = await axios.get<BillingDataResponse>(
        `/api/billing/dashboard`
    );
    return data;
}
