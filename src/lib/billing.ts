import "server-only";

import Stripe from "stripe";

import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

type CustomerResult = {
    customerId: string | null;
    error: Error | null;
};

type SubscriptionSyncResult = {
    organizationId: string | null;
    ignored: boolean;
};

export async function getOrCreateStripeCustomer(
    organizationId: string
): Promise<CustomerResult> {
    if (!organizationId) {
        return {
            customerId: null,
            error: new Error("Organization ID is required."),
        };
    }

    try {
        const { data: existingCustomer, error: lookupError } =
            await supabaseAdmin
                .from("billing_customers")
                .select("stripe_customer_id")
                .eq("organization_id", organizationId)
                .maybeSingle();

        if (lookupError) {
            throw lookupError;
        }

        if (existingCustomer) {
            return {
                customerId: existingCustomer.stripe_customer_id,
                error: null,
            };
        }

        const customer = await stripe.customers.create(
            {
                metadata: {
                    organization_id: organizationId,
                },
            },
            {
                idempotencyKey: `operon-customer-${organizationId}`,
            }
        );

        const { error: insertError } = await supabaseAdmin
            .from("billing_customers")
            .insert({
                organization_id: organizationId,
                stripe_customer_id: customer.id,
            });

        if (insertError) {
            // Another concurrent request may have created the mapping.
            const {
                data: concurrentCustomer,
                error: concurrentLookupError,
            } = await supabaseAdmin
                .from("billing_customers")
                .select("stripe_customer_id")
                .eq("organization_id", organizationId)
                .maybeSingle();

            if (concurrentLookupError) {
                throw concurrentLookupError;
            }

            if (concurrentCustomer) {
                return {
                    customerId: concurrentCustomer.stripe_customer_id,
                    error: null,
                };
            }

            throw insertError;
        }

        return {
            customerId: customer.id,
            error: null,
        };
    } catch (error) {
        return {
            customerId: null,
            error: error instanceof Error
                ? error
                : new Error(
                    "Unable to retrieve or create the Stripe customer."
                ),
        };
    }
}

/**
 * Synchronizes a Stripe subscription only after verifying its
 * customer-to-organization association.
 *
 * An unrelated Stripe test event is ignored when neither its customer
 * nor its metadata identifies an Operon organization.
 */
export async function syncStripeSubscription(
    subscription: Stripe.Subscription
): Promise<SubscriptionSyncResult> {
    const customerId =
        typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer.id;

    const metadataOrganizationId =
        subscription.metadata?.organization_id?.trim() || null;

    const {
        data: billingCustomer,
        error: customerLookupError,
    } = await supabaseAdmin
        .from("billing_customers")
        .select("organization_id")
        .eq("stripe_customer_id", customerId)
        .maybeSingle();

    if (customerLookupError) {
        throw customerLookupError;
    }

    // Unknown Stripe customers that are not associated with Operon
    // are unrelated events, such as synthetic Stripe CLI fixtures.
    if (!billingCustomer) {
        if (metadataOrganizationId) {
            throw new Error(
                "Subscription metadata references an organization, but its Stripe customer has no Operon billing mapping."
            );
        }

        return {
            organizationId: null,
            ignored: true,
        };
    }

    const organizationId = billingCustomer.organization_id;

    // Metadata is useful for tracing, but must agree with the
    // authoritative customer-to-organization mapping.
    if (
        metadataOrganizationId &&
        metadataOrganizationId !== organizationId
    ) {
        throw new Error(
            "Stripe subscription metadata does not match its customer organization mapping."
        );
    }

    const subscriptionItem = subscription.items.data[0];

    if (!subscriptionItem) {
        throw new Error(
            "Stripe subscription contains no subscription items."
        );
    }

    const currentPeriodStart = subscriptionItem.current_period_start
        ? new Date(
            subscriptionItem.current_period_start * 1000
        ).toISOString()
        : null;

    const currentPeriodEnd = subscriptionItem.current_period_end
        ? new Date(
            subscriptionItem.current_period_end * 1000
        ).toISOString()
        : null;

    const canceledAt = subscription.canceled_at
        ? new Date(
            subscription.canceled_at * 1000
        ).toISOString()
        : null;

    const { error: subscriptionError } = await supabaseAdmin
        .from("billing_subscriptions")
        .upsert(
            {
                organization_id: organizationId,
                stripe_subscription_id: subscription.id,
                stripe_customer_id: customerId,
                stripe_price_id: subscriptionItem.price.id,
                status: subscription.status,
                current_period_start: currentPeriodStart,
                current_period_end: currentPeriodEnd,
                cancel_at_period_end: subscription.cancel_at_period_end,
                canceled_at: canceledAt,
                updated_at: new Date().toISOString(),
            },
            {
                onConflict: "organization_id",
            }
        );

    if (subscriptionError) {
        throw subscriptionError;
    }

    return {
        organizationId,
        ignored: false,
    };
}