'use server';

import { headers } from "next/headers";

export async function getRedirectPath() {
    const requestHeaders = headers();
    const pathname = requestHeaders.get("x-request-path")
        ?? requestHeaders.get("x-invoke-path")
        ?? requestHeaders.get("next-url");
    let redirectPath = pathname;

    if (pathname && !pathname.includes("?") && requestHeaders.has("x-request-search")) {
        redirectPath = `${pathname}${requestHeaders.get("x-request-search") ?? ""}`;
    }

    // Next's internal render headers keep the query string separately.
    if (pathname && !pathname.includes("?") && !requestHeaders.has("x-request-search")) {
        const encodedQuery = requestHeaders.get("x-invoke-query");

        if (encodedQuery) {
            try {
                const query = JSON.parse(decodeURIComponent(encodedQuery)) as Record<string, string | string[]>;
                const searchParams = new URLSearchParams();

                for (const [key, value] of Object.entries(query)) {
                    for (const item of Array.isArray(value) ? value : [value]) {
                        searchParams.append(key, item);
                    }
                }

                const queryString = searchParams.toString();
                redirectPath = queryString ? `${pathname}?${queryString}` : pathname;
            } catch {
                // Keep the pathname if the internal query header is unavailable.
            }
        }
    }

    return redirectPath || "/dashboard";
}
