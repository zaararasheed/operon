import { NextResponse } from "next/server";
import Stripe from "stripe";

import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { syncStripeSubscription } from "@/lib/billing";

export async function POST(request: Request) {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
        console.error("STRIPE_WEBHOOK_SECRET is not configured.");

        return NextResponse.json(
            {error: "Stripe webhook secret is not configured."},
            {status: 500}
        );
    }

    const signature = request.headers.get("stripe-signature");

    if (!signature) {
        return NextResponse.json(
            {error: "Missing Stripe signature."},
            {status: 400}
        );
    }

    let event: Stripe.Event;

    try {
        const rawBody = await request.text();

        event = stripe.webhooks.constructEvent(
            rawBody,
            signature,
            webhookSecret
        );
    } catch (error) {
        console.error(
            "Stripe webhook signature verification failed:",
            error
        );

        return NextResponse.json(
            {error: "Invalid Stripe webhook signature."},
            {status: 400}
        );
    }

    // Diagnostic: confirms that a signed Stripe event reached this route.
    console.info("Verified Stripe webhook event.", {
        eventId: event.id,
        eventType: event.type,
        livemode: event.livemode,
    });

    try {
        const {
            data: existingEvent,
            error: existingEventError,
        } = await supabaseAdmin
            .from("billing_webhook_events")
            .select("id")
            .eq("stripe_event_id", event.id)
            .maybeSingle();

        if (existingEventError) {
            throw existingEventError;
        }

        if (existingEvent) {
            console.info("Stripe webhook event already processed.", {
                eventId: event.id,
                eventType: event.type,
            });

            return NextResponse.json({
                received: true,
                duplicate: true,
            });
        }

        switch (event.type) {
            case "customer.subscription.created":
            case "customer.subscription.updated":
            case "customer.subscription.deleted": {
                const subscription =
                    event.data.object as Stripe.Subscription;

                const result =
                    await syncStripeSubscription(subscription);

                if (result.ignored) {
                    console.info(
                        "Ignored an unrelated Stripe subscription event.",
                        {
                            eventId: event.id,
                            subscriptionId: subscription.id,
                        }
                    );
                } else {
                    console.info(
                        "Stripe subscription synchronized.",
                        {
                            eventId: event.id,
                            eventType: event.type,
                            subscriptionId: subscription.id,
                            organizationId: result.organizationId,
                        }
                    );
                }

                break;
            }

            default:
                // Other event types are acknowledged and recorded.
                // Add explicit processing when Operon needs it.
                console.info("No dedicated handler for Stripe event.", {
                    eventId: event.id,
                    eventType: event.type,
                });

                break;
        }

        const {error: eventInsertError} = await supabaseAdmin
            .from("billing_webhook_events")
            .insert({
                stripe_event_id: event.id,
                event_type: event.type,
            });

        if (eventInsertError) {
            if (eventInsertError.code === "23505") {
                return NextResponse.json({
                    received: true,
                    duplicate: true,
                });
            }

            throw eventInsertError;
        }

        return NextResponse.json({received: true});
    } catch (error) {
        console.error("Stripe webhook processing failed.", {
            eventId: event.id,
            eventType: event.type,
            error,
        });

        return NextResponse.json(
            {error: "Webhook processing failed."},
            {status: 500}
        );
    }
}