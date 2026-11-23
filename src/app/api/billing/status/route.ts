import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(request: Request) {
    try {
        const cookieStore = await cookies();

        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll();
                    },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(
                                ({ name, value, options }) => {
                                    cookieStore.set(
                                        name,
                                        value,
                                        options
                                    );
                                }
                            );
                        } catch {
                            // Cookie writes may not be available
                            // in every request context.
                        }
                    },
                },
            }
        );

        const {
            data: { user },
            error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
            return NextResponse.json(
                { error: "Authentication required." },
                { status: 401 }
            );
        }

        const url = new URL(request.url);
        const organizationId =
            url.searchParams.get("organizationId")?.trim() ?? "";

        if (!organizationId) {
            return NextResponse.json(
                { error: "Organization ID is required." },
                { status: 400 }
            );
        }

        const {
            data: membership,
            error: membershipError,
        } = await supabaseAdmin
            .from("organization_members")
            .select("role")
            .eq("organization_id", organizationId)
            .eq("user_id", user.id)
            .maybeSingle();

        if (membershipError) {
            console.error(
                "Failed to verify billing status access:",
                membershipError
            );

            return NextResponse.json(
                { error: "Unable to verify organization access." },
                { status: 500 }
            );
        }

        if (!membership) {
            return NextResponse.json(
                {
                    error:
                        "You do not have access to this organization.",
                },
                { status: 403 }
            );
        }

        const {
            data: subscription,
            error: subscriptionError,
        } = await supabaseAdmin
            .from("billing_subscriptions")
            .select(
                [
                    "stripe_subscription_id",
                    "stripe_price_id",
                    "status",
                    "current_period_start",
                    "current_period_end",
                    "cancel_at_period_end",
                    "canceled_at",
                ].join(",")
            )
            .eq("organization_id", organizationId)
            .maybeSingle();

        if (subscriptionError) {
            console.error(
                "Failed to retrieve billing subscription:",
                subscriptionError
            );

            return NextResponse.json(
                { error: "Unable to retrieve billing status." },
                { status: 500 }
            );
        }

        return NextResponse.json(
            { subscription: subscription ?? null },
            {
                headers: {
                    "Cache-Control": "no-store",
                },
            }
        );
    } catch (error) {
        console.error("Billing status request failed:", error);

        return NextResponse.json(
            { error: "Unable to retrieve billing status." },
            { status: 500 }
        );
    }
}