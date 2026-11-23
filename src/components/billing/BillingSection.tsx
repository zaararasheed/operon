"use client";

import { useEffect, useState } from "react";

import { useSharedOrganization } from "@/context/OrganizationContext";
import { getCurrentUserOrganizationRole } from "@/lib/members";

type BillingSubscription = {
    stripe_subscription_id: string;
    stripe_price_id: string;
    status: string;
    current_period_start: string | null;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
    canceled_at: string | null;
};

type BillingStatusResponse = {
    subscription?: BillingSubscription | null;
    error?: string;
};

type BillingLoadResult = {
    organizationId: string;
    subscription: BillingSubscription | null;
    error: string | null;
};

function formatDate(value: string | null): string {
    if (!value) {
        return "Unavailable";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Unavailable";
    }

    return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    }).format(date);
}

function getStatusLabel(status: string): string {
    switch (status) {
        case "active":
            return "Active";
        case "trialing":
            return "Trial";
        case "past_due":
            return "Payment past due";
        case "incomplete":
            return "Payment incomplete";
        case "incomplete_expired":
            return "Checkout expired";
        case "unpaid":
            return "Unpaid";
        case "canceled":
            return "Canceled";
        case "paused":
            return "Paused";
        default:
            return status.replaceAll("_", " ");
    }
}

export default function BillingSection() {
    const {
        activeOrganization,
        isLoading: organizationLoading,
    } = useSharedOrganization();

    const organizationId: string | null =
        activeOrganization?.id ?? null;

    const [billingResult, setBillingResult] =
        useState<BillingLoadResult | null>(null);

    const [checkoutLoading, setCheckoutLoading] =
        useState(false);

    const [checkoutError, setCheckoutError] =
        useState<string | null>(null);

    const [checkoutSuccess, setCheckoutSuccess] =
        useState(false);

    useEffect(() => {
        if (organizationId === null) {
            return;
        }

        let cancelled = false;

        const requestedOrganizationId = organizationId;

        async function loadBillingStatus(): Promise<void> {
            try {
                const response = await fetch(
                    `/api/billing/status?organizationId=${encodeURIComponent(requestedOrganizationId)}`,
                    {
                        method: "GET",
                        cache: "no-store",
                    }
                );

                const data =
                    (await response.json()) as BillingStatusResponse;

                if (cancelled) {
                    return;
                }

                if (!response.ok) {
                    setBillingResult({
                        organizationId: requestedOrganizationId,
                        subscription: null,
                        error:
                            data.error ??
                            "Unable to load billing status.",
                    });
                    return;
                }

                setBillingResult({
                    organizationId: requestedOrganizationId,
                    subscription: data.subscription ?? null,
                    error: null,
                });
            } catch (error) {
                if (cancelled) {
                    return;
                }

                console.error(
                    "Failed to load billing status:",
                    error
                );

                setBillingResult({
                    organizationId: requestedOrganizationId,
                    subscription: null,
                    error: "Unable to load billing status. Please try again.",
                });
            }
        }

        void loadBillingStatus();

        return () => {
            cancelled = true;
        };
    }, [organizationId]);

    const resultMatchesOrganization =
        organizationId !== null &&
        billingResult?.organizationId === organizationId;

    const statusLoading =
        organizationId !== null && !resultMatchesOrganization;

    const statusError = resultMatchesOrganization
        ? billingResult.error
        : null;

    const subscription =
        resultMatchesOrganization && billingResult.error === null
            ? billingResult.subscription
            : null;

    const handleSubscribe = async (): Promise<void> => {
        if (
            organizationId === null ||
            !resultMatchesOrganization ||
            billingResult.error !== null ||
            subscription !== null ||
            statusLoading ||
            checkoutLoading
        ) {
            return;
        }

        setCheckoutLoading(true);
        setCheckoutError(null);
        setCheckoutSuccess(false);

        try {
            const {
                data: role,
                error: roleError,
            } = await getCurrentUserOrganizationRole(organizationId);

            if (roleError) {
                setCheckoutError(
                    roleError.message ??
                    "Unable to verify your billing permissions."
                );
                return;
            }

            if (role !== "owner" && role !== "admin") {
                setCheckoutError(
                    "Only organization owners and admins can manage billing."
                );
                return;
            }

            const response = await fetch("/api/billing/checkout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ organizationId }),
            });

            const data = (await response.json()) as {
                url?: string;
                error?: string;
            };

            if (!response.ok) {
                setCheckoutError(
                    data.error ?? "Unable to start Checkout."
                );
                return;
            }

            if (!data.url) {
                setCheckoutError(
                    "Stripe did not return a Checkout URL."
                );
                return;
            }

            setCheckoutSuccess(true);
            window.location.href = data.url;
        } catch (error) {
            console.error("Billing Checkout failed:", error);

            setCheckoutError(
                error instanceof Error
                    ? error.message
                    : "Unable to start Checkout."
            );
        } finally {
            setCheckoutLoading(false);
        }
    };

    if (organizationLoading) {
        return (
            <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
                <h2 className="text-xl font-semibold">Billing</h2>
                <p className="mt-2 text-sm text-white/60">
                    Loading organization information...
                </p>
            </section>
        );
    }

    if (activeOrganization === null) {
        return (
            <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
                <h2 className="text-xl font-semibold">Billing</h2>
                <p className="mt-2 text-sm text-white/60">
                    Select an organization to manage billing.
                </p>
            </section>
        );
    }

    return (
        <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
            <div>
                <h2 className="text-xl font-semibold">Billing</h2>
                <p className="mt-2 text-sm text-white/60">
                    Manage the subscription for{" "}
                    <span className="text-white">
                        {activeOrganization.name}
                    </span>
                    .
                </p>
            </div>

            <div className="mt-6 rounded-xl border border-white/10 bg-black/10 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h3 className="font-semibold">Operon Pro</h3>
                        <p className="mt-1 text-sm text-white/60">
                            $10 USD / month
                        </p>
                        <p className="mt-2 text-xs text-white/40">
                            Test mode subscription
                        </p>
                    </div>

                    {statusLoading ? (
                        <p className="text-sm text-white/60">
                            Checking subscription...
                        </p>
                    ) : statusError !== null ? (
                        <p className="text-sm text-red-400">
                            Subscription status unavailable
                        </p>
                    ) : subscription !== null ? (
                        <span className="rounded-lg border border-white/15 px-3 py-2 text-sm font-medium">
                            {getStatusLabel(subscription.status)}
                        </span>
                    ) : (
                        <button
                            type="button"
                            onClick={handleSubscribe}
                            disabled={checkoutLoading}
                            className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {checkoutLoading
                                ? "Opening Checkout..."
                                : "Subscribe"}
                        </button>
                    )}
                </div>

                {statusError !== null && (
                    <p className="mt-4 text-sm text-red-400">
                        {statusError}
                    </p>
                )}

                {subscription !== null && (
                    <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
                        <p className="text-white/70">
                            Current period starts:{" "}
                            <span className="text-white">
                                {formatDate(subscription.current_period_start)}
                            </span>
                        </p>

                        <p className="text-white/70">
                            Current period ends:{" "}
                            <span className="text-white">
                                {formatDate(subscription.current_period_end)}
                            </span>
                        </p>

                        {subscription.cancel_at_period_end && (
                            <p className="text-amber-300">
                                Cancellation is scheduled for the end of the current period.
                            </p>
                        )}

                        {subscription.status === "past_due" && (
                            <p className="text-amber-300">
                                Payment is past due. Review the existing subscription in Stripe.
                            </p>
                        )}

                        {subscription.status === "incomplete" && (
                            <p className="text-amber-300">
                                The initial payment is incomplete. Review the existing subscription before retrying.
                            </p>
                        )}
                    </div>
                )}

                {checkoutSuccess && (
                    <p className="mt-4 text-sm text-white/70">
                        Redirecting to Stripe Checkout...
                    </p>
                )}

                {checkoutError !== null && (
                    <p className="mt-4 text-sm text-red-400">
                        {checkoutError}
                    </p>
                )}
            </div>
        </section>
    );
}