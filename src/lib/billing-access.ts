import "server-only";

import { supabaseAdmin } from "@/lib/supabaseAdmin";

const PAID_ACCESS_STATUSES = new Set([
    "active",
    "trialing",
]);

export type BillingAccessResult =
    | {
    allowed: true;
    organizationId: string;
    subscriptionStatus: string;
}
    | {
    allowed: false;
    reason:
        | "unauthenticated"
        | "invalid_organization"
        | "not_a_member"
        | "subscription_required"
        | "database_error";
    error?: Error;
};

type BillingAccessOptions = {
    userId: string | null | undefined;
    organizationId: string;
};

export async function checkBillingAccess({
                                             userId,
                                             organizationId,
                                         }: BillingAccessOptions): Promise<BillingAccessResult> {
    if (!userId) {
        return {
            allowed: false,
            reason: "unauthenticated",
        };
    }

    const normalizedOrganizationId = organizationId.trim();

    if (!normalizedOrganizationId) {
        return {
            allowed: false,
            reason: "invalid_organization",
        };
    }

    try {
        const {
            data: membership,
            error: membershipError,
        } = await supabaseAdmin
            .from("organization_members")
            .select("organization_id")
            .eq("organization_id", normalizedOrganizationId)
            .eq("user_id", userId)
            .maybeSingle();

        if (membershipError) {
            throw membershipError;
        }

        if (!membership) {
            return {
                allowed: false,
                reason: "not_a_member",
            };
        }

        const {
            data: subscription,
            error: subscriptionError,
        } = await supabaseAdmin
            .from("billing_subscriptions")
            .select("status")
            .eq("organization_id", normalizedOrganizationId)
            .maybeSingle();

        if (subscriptionError) {
            throw subscriptionError;
        }

        if (
            !subscription ||
            !PAID_ACCESS_STATUSES.has(subscription.status)
        ) {
            console.error("[Billing Access Debug]", {
                organizationId: normalizedOrganizationId,
                subscriptionFound: Boolean(subscription),
                subscriptionStatus: subscription?.status ?? null,
            });

            return {
                allowed: false,
                reason: "subscription_required",
            };
        }

        return {
            allowed: true,
            organizationId: normalizedOrganizationId,
            subscriptionStatus: subscription.status,
        };
    } catch (error) {
        console.error("Failed to check billing access.", {
            organizationId: normalizedOrganizationId,
            error,
        });

        return {
            allowed: false,
            reason: "database_error",
            error: error instanceof Error
                ? error
                : new Error("Unable to verify billing access."),
        };
    }
}