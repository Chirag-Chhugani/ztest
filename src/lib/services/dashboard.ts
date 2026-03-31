import { GET as getDashboardData } from "@/app/api/dashboard/route";

export async function fetchDashboardData() {
    const res = await getDashboardData();

    if (!res.ok) {
        let message = "Failed to fetch dashboard data";
        try {
            const body = (await res.json()) as { error?: string };
            if (body?.error) {
                message = body.error;
            }
        } catch {
            // Ignore JSON parse errors and fall back to default message
        }
        throw new Error(message);
    }

    return res.json();
}
