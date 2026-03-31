import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import type {
    BillingProfileForm,
    BillingProfileResponse,
    ProratedPlanResponse,
} from "@/lib/services/billing-service";

export async function getBillingProfileServer(): Promise<BillingProfileForm | null> {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.userId || !session.accessToken) {
            return null;
        }

        const base = process.env.SERVER_BASE_URL;
        if (!base) {
            return null;
        }

        const origin = base.replace(/\/$/, "");
        const upstreamUrl = `${origin}/api/getBilling-address/${encodeURIComponent(
            session.userId,
        )}`;
        const authHeader = `Bearer ${session.accessToken}`;

        const res = await fetch(upstreamUrl, {
            headers: { authorization: authHeader },
            cache: "no-store",
        });

        if (!res.ok) {
            return null;
        }

        const json = (await res.json()) as BillingProfileResponse;
        if (!json.data) {
            return null;
        }

        const {
            firstname,
            lastname,
            email,
            contact_no,
            address_line_1,
            city,
            state,
            zip_code,
            country,
            companyName,
            gst_number,
            prepaid,
        } = json.data;

        const profile: BillingProfileForm = {
            firstname,
            lastname,
            email,
            contact_no,
            address_line_1,
            city,
            state,
            zip_code,
            country,
            companyName: companyName ?? undefined,
            gst_number: gst_number ?? undefined,
            prepaid,
        };

        return profile;
    } catch {
        return null;
    }
}

type CalculateProratedPlanServerParams = {
    planSize: number;
    planName: string;
};

export async function calculateProratedPlanServer(
    params: CalculateProratedPlanServerParams
): Promise<ProratedPlanResponse | null> {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.userId || !session.accessToken) {
            return null;
        }

        const base = process.env.SERVER_BASE_URL;
        if (!base) {
            return null;
        }

        const origin = base.replace(/\/$/, "");
        const upstreamUrl = `${origin}/api/calculate-prorated-plan`;
        const authHeader = `Bearer ${session.accessToken}`;

        const body = {
            planSize: params.planSize,
            planName: params.planName,
            KC_id: session.userId,
        };

        const res = await fetch(upstreamUrl, {
            method: "POST",
            headers: {
                authorization: authHeader,
                "content-type": "application/json",
            },
            body: JSON.stringify(body),
            cache: "no-store",
        });

        if (!res.ok) {
            return null;
        }

        const data = (await res.json()) as ProratedPlanResponse;
        return data;
    } catch {
        return null;
    }
}
