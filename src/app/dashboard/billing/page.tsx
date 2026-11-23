import BillingSection from "@/components/billing/BillingSection";

export default function BillingPage() {
    return (
        <div>
            <h1 className="text-4xl font-bold">
                Billing
            </h1>

            <p className="mt-2 text-white/60">
                Manage your organization&apos;s
                subscription and billing.
            </p>

            <BillingSection />
        </div>
    );
}