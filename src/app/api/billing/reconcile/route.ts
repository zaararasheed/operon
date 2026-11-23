import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { syncStripeSubscription } from "@/lib/billing";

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
                            cookiesToSet.forEach(({ name, value, options }) => {
                                cookieStore.set(name, value, options);
                            });
                        } catch {
                            // Cookie writes may not be available in this context.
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

        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { error: "A valid JSON request body is required." },
                { status: 400 }
            );
        }

        if (
            typeof body !== "object" ||
            body === null ||
            Array.isArray(body)
        ) {
            return NextResponse.json(
                { error: "A valid JSON request body is required." },
                { status: 400 }
            );
        }

        const organizationId =
            "organizationId" in body &&
            typeof body.organizationId === "string"
                ? body.organizationId.trim()
                : "";

        if (!organizationId) {
            return NextResponse.json(
                { error: "Organization ID is required." },
                { status: 400 }
            );
        }

        const { data: membership, error: membershipError } =
            await supabaseAdmin
                .from("organization_members")
                .select("role")
                .eq("organization_id", organizationId)
                .eq("user_id", user.id)
                .maybeSingle();

        if (membershipError) {
            console.error(
                "Failed to verify organization access:",
                membershipError
            );

            return NextResponse.json(
                { error: "Unable to verify organization access." },
                { status: 500 }
            );
        }

        if (!membership || !["owner", "admin"].includes(membership.role)) {
            return NextResponse.json(
                {
                    error:
                        "Only organization owners and admins can reconcile billing.",
                },
                { status: 403 }
            );
        }

        const { data: billingCustomer, error: billingCustomerError } =
            await supabaseAdmin
                .from("billing_customers")
                .select("stripe_customer_id")
                .eq("organization_id", organizationId)
                .maybeSingle();

        if (billingCustomerError) {
            console.error(
                "Failed to retrieve billing customer:",
                billingCustomerError
            );

            return NextResponse.json(
                { error: "Unable to retrieve the billing customer." },
                { status: 500 }
            );
        }

        if (!billingCustomer) {
            return NextResponse.json(
                {
                    error:
                        "No Stripe customer is mapped to this organization. Reconciliation cannot proceed safely.",
                },
                { status: 404 }
            );
        }

        const stripeCustomerId = billingCustomer.stripe_customer_id;
        const stripeCustomer =
            await stripe.customers.retrieve(stripeCustomerId);

        if (stripeCustomer.deleted) {
            return NextResponse.json(
                { error: "The mapped Stripe customer has been deleted." },
                { status: 409 }
            );
        }

        const subscriptions = await stripe.subscriptions.list({
            customer: stripeCustomerId,
            status: "all",
            limit: 100,
        });

        // The mapped customer is authoritative. If subscription metadata
        // specifies an organization, it must agree with this organization.
        const matchingSubscriptions = subscriptions.data.filter(
            (subscription) => {
                const metadataOrganizationId =
                    subscription.metadata?.organization_id?.trim();

                return (
                    !metadataOrganizationId ||
                    metadataOrganizationId === organizationId
                );
            }
        );

        if (matchingSubscriptions.length === 0) {
            return NextResponse.json({
                synchronized: false,
                message:
                    "No matching Stripe subscriptions were found for this organization's mapped customer.",
            });
        }

        const eligibleSubscriptions = matchingSubscriptions.filter(
            (subscription) =>
                subscription.status === "active" ||
                subscription.status === "trialing"
        );

        // Never choose arbitrarily between multiple paid/trial subscriptions.
        if (eligibleSubscriptions.length > 1) {
            return NextResponse.json(
                {
                    error:
                        "Multiple active or trialing subscriptions were found. Reconciliation was stopped to prevent selecting the wrong subscription.",
                },
                { status: 409 }
            );
        }

        let subscription: Stripe.Subscription;

        if (eligibleSubscriptions.length === 1) {
            subscription = eligibleSubscriptions[0];
        } else if (matchingSubscriptions.length === 1) {
            subscription = matchingSubscriptions[0];
        } else {
            return NextResponse.json(
                {
                    error:
                        "Multiple non-active subscriptions were found. Reconciliation was stopped because the correct subscription could not be determined safely.",
                },
                { status: 409 }
            );
        }

        const result = await syncStripeSubscription(subscription);

        if (result.ignored || result.organizationId !== organizationId) {
            return NextResponse.json(
                {
                    error:
                        "The subscription could not be safely associated with this organization.",
                },
                { status: 409 }
            );
        }

        const currentPeriodEnd =
            subscription.items.data[0]?.current_period_end;

        return NextResponse.json({
            synchronized: true,
            subscription: {
                id: subscription.id,
                status: subscription.status,
                cancelAtPeriodEnd: subscription.cancel_at_period_end,
                currentPeriodEnd: currentPeriodEnd
                    ? new Date(currentPeriodEnd * 1000).toISOString()
                    : null,
            },
        });
    } catch (error) {
        console.error("Billing reconciliation failed:", error);

        return NextResponse.json(
            { error: "Unable to reconcile the existing subscription." },
            { status: 500 }
        );
    }
}