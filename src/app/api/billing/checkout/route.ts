import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getOrCreateStripeCustomer } from "@/lib/billing";

export async function POST(request: Request) {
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
                                    cookieStore.set(name, value, options);
                                }
                            );
                        } catch {
                            // Cookie writes may not be available
                            // in this request context.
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

        let body: { organizationId?: unknown };

        try {
            body = (await request.json()) as {
                organizationId?: unknown;
            };
        } catch {
            return NextResponse.json(
                { error: "A valid JSON request body is required." },
                { status: 400 }
            );
        }

        const organizationId =
            typeof body.organizationId === "string"
                ? body.organizationId.trim()
                : "";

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
                "Failed to verify organization membership:",
                membershipError
            );

            return NextResponse.json(
                { error: "Unable to verify organization access." },
                { status: 500 }
            );
        }

        if (
            !membership ||
            !["owner", "admin"].includes(membership.role)
        ) {
            return NextResponse.json(
                {
                    error:
                        "You do not have permission to manage billing.",
                },
                { status: 403 }
            );
        }

        const {
            customerId,
            error: customerError,
        } = await getOrCreateStripeCustomer(organizationId);

        if (customerError || !customerId) {
            console.error(
                "Failed to retrieve or create Stripe customer:",
                customerError
            );

            return NextResponse.json(
                { error: "Unable to prepare billing customer." },
                { status: 500 }
            );
        }

        // Stripe is authoritative for whether this customer already
        // has a subscription that must be managed instead of replaced.
        const subscriptions = await stripe.subscriptions.list({
            customer: customerId,
            status: "all",
            limit: 100,
        });

        const existingSubscription = subscriptions.data.find(
            (subscription) =>
                subscription.status !== "canceled" &&
                subscription.status !== "incomplete_expired"
        );

        if (existingSubscription) {
            return NextResponse.json(
                {
                    error:
                        "This organization already has a subscription (" +
                        `${existingSubscription.status}). ` +
                        "Manage the existing subscription before starting another Checkout.",
                },
                { status: 409 }
            );
        }

        // Reuse an existing open subscription Checkout session rather
        // than creating another one for the same organization.
        const existingSessions = await stripe.checkout.sessions.list({
            customer: customerId,
            limit: 100,
        });

        const openSession = existingSessions.data.find(
            (session) =>
                session.mode === "subscription" &&
                session.status === "open" &&
                session.metadata?.organization_id === organizationId &&
                session.url !== null
        );

        if (openSession?.url) {
            return NextResponse.json({ url: openSession.url });
        }

        const priceId = process.env.STRIPE_PRO_PRICE_ID;
        const appUrl = process.env.NEXT_PUBLIC_APP_URL;

        if (!priceId) {
            throw new Error("STRIPE_PRO_PRICE_ID is not configured.");
        }

        if (!appUrl) {
            throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
        }

        const session = await stripe.checkout.sessions.create({
            mode: "subscription",
            customer: customerId,
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            success_url:
                `${appUrl}/dashboard/billing?billing=success`,
            cancel_url:
                `${appUrl}/dashboard/billing?billing=cancelled`,
            client_reference_id: organizationId,
            metadata: {
                organization_id: organizationId,
            },
            subscription_data: {
                metadata: {
                    organization_id: organizationId,
                },
            },
        });

        if (!session.url) {
            return NextResponse.json(
                { error: "Stripe did not return a Checkout URL." },
                { status: 500 }
            );
        }

        return NextResponse.json({ url: session.url });
    } catch (error) {
        console.error("Stripe Checkout creation failed:", error);

        return NextResponse.json(
            { error: "Unable to create Stripe Checkout session." },
            { status: 500 }
        );
    }
}