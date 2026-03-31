// lib/api-client.ts
import { getSession } from "next-auth/react"; // ✅ Client-side session

let sessionExpiredHandled = false;

async function getAccessToken(): Promise<string | null> {
  try {
    const session = await getSession(); // ✅ Uses NextAuth's built-in /api/auth/session

    if (!session || session.error === "RefreshAccessTokenError") {
      return null;
    }

    // ⚠️ SECURITY NOTE: This only works if you keep tokens in session callback
    // Otherwise you need Option 2
    return session.accessToken || null;
  } catch (error) {
    console.error("Error fetching access token:", error);
    return null;
  }
}

export async function fetchWithAuth(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const makeRequest = async (token: string | null) => {
    if (!token) {
      throw new Error("No access token available");
    }

    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${token}`);

    return fetch(url, {
      ...options,
      headers,
    });
  };

  // First attempt
  let token = await getAccessToken();

  if (!token) {
    if (!sessionExpiredHandled) {
      sessionExpiredHandled = true;
      window.dispatchEvent(new Event("show-session-expired-modal"));
      setTimeout(() => { sessionExpiredHandled = false; }, 2000);
    }
    throw new Error("No access token available");
  }

  let response = await makeRequest(token);

  // Retry once on 401
  if (response.status === 401) {
    // Force NextAuth to refetch session
    token = await getAccessToken();

    if (!token) {
      if (!sessionExpiredHandled) {
        sessionExpiredHandled = true;
        window.dispatchEvent(new Event("show-session-expired-modal"));
        setTimeout(() => { sessionExpiredHandled = false; }, 2000);
      }
      throw new Error("Authentication failed after refresh");
    }

    response = await makeRequest(token);

    // If still 401, session is truly invalid
    if (response.status === 401) {
      if (!sessionExpiredHandled) {
        sessionExpiredHandled = true;
        console.error("[fetchWithAuth] Still 401 after retry - session invalid");
        window.dispatchEvent(new Event("show-session-expired-modal"));
        setTimeout(() => { sessionExpiredHandled = false; }, 2000);
      }
      throw new Error("Authentication failed - session expired");
    }
  }

  return response;
}

export async function fetchJsonWithAuth<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetchWithAuth(url, options);

  if (!response.ok) {
    const errorText = await response.text();
    const safeMessage = errorText.length > 200
      ? errorText.slice(0, 200) + "..."
      : errorText;
    throw new Error(`Request failed (${response.status}): ${safeMessage}`);
  }

  return response.json();
}