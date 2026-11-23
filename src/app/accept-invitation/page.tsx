"use client";

import {
    Suspense,
    useEffect,
    useState,
} from "react";

import { useSearchParams } from "next/navigation";

import {
    acceptOrganizationInvitation,
} from "@/lib/members";

import type { OrganizationMember } from "@/types/organization";

function AcceptInvitationContent() {
    const searchParams = useSearchParams();
    const token = searchParams.get("token");

    const [isLoading, setIsLoading] = useState(true);

    const [membership, setMembership] =
        useState<OrganizationMember | null>(null);

    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        let isMounted = true;

        const acceptInvitation = async () => {
            if (!token) {
                if (isMounted) {
                    setError(
                        new Error(
                            "No invitation token was provided."
                        )
                    );
                    setIsLoading(false);
                }

                return;
            }

            const {
                data,
                error: acceptanceError,
            } = await acceptOrganizationInvitation(token);

            if (!isMounted) {
                return;
            }

            if (acceptanceError) {
                setError(acceptanceError);
                setIsLoading(false);
                return;
            }

            setMembership(data);
            setIsLoading(false);
        };

        void acceptInvitation();

        return () => {
            isMounted = false;
        };
    }, [token]);

    return (
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
            <div className="w-full max-w-lg">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-gray-500">
                    Operon
                </p>

                {isLoading ? (
                    <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-8">
                        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />

                        <p className="mt-4 text-center text-sm text-gray-400">
                            Accepting your invitation...
                        </p>
                    </div>
                ) : error ? (
                    <div className="mt-8 rounded-2xl border border-red-500/20 bg-red-500/10 p-8">
                        <h1 className="text-2xl font-bold text-white">
                            Invitation could not be accepted
                        </h1>

                        <p
                            role="alert"
                            className="mt-3 text-sm text-red-400"
                        >
                            {error.message}
                        </p>
                    </div>
                ) : (
                    <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-8">
                        <h1 className="text-3xl font-bold">
                            Invitation accepted
                        </h1>

                        <p className="mt-3 text-gray-400">
                            You are now a{" "}
                            <span className="font-medium text-white">
                                {membership?.role}
                            </span>{" "}
                            of the organization.
                        </p>

                        <a
                            href="/dashboard"
                            className="mt-6 inline-flex rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:opacity-90"
                        >
                            Go to dashboard
                        </a>
                    </div>
                )}
            </div>
        </main>
    );
}

function InvitationLoading() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
            <div className="w-full max-w-lg">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-gray-500">
                    Operon
                </p>

                <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-8">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />

                    <p className="mt-4 text-center text-sm text-gray-400">
                        Loading invitation...
                    </p>
                </div>
            </div>
        </main>
    );
}

export default function AcceptInvitationPage() {
    return (
        <Suspense fallback={<InvitationLoading />}>
            <AcceptInvitationContent />
        </Suspense>
    );
}