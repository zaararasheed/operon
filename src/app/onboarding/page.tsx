"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import CreateOrganizationForm from "@/components/organization/CreateOrganizationForm";
import { useOrganization } from "@/hooks/useOrganization";

export default function OnboardingPage() {
    const router = useRouter();

    const {
        organizations,
        createNewOrganization,
        isLoading,
        error,
    } = useOrganization();

    useEffect(() => {
        if (
            !isLoading &&
            organizations.length > 0
        ) {
            router.replace("/dashboard");
        }
    }, [
        isLoading,
        organizations.length,
        router,
    ]);

    const handleCreateOrganization = async (
        name: string
    ) => {
        return await createNewOrganization(name);
    };

    if (isLoading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
                <div className="text-center">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />

                    <p className="mt-4 text-sm text-gray-400">
                        Loading your workspace...
                    </p>
                </div>
            </main>
        );
    }

    if (organizations.length > 0) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
                <p className="text-sm text-gray-400">
                    Redirecting to your dashboard...
                </p>
            </main>
        );
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
            <div className="w-full max-w-lg">
                <div className="mb-10">
                    <p className="text-sm font-medium uppercase tracking-[0.2em] text-gray-500">
                        Operon
                    </p>

                    <h1 className="mt-4 text-4xl font-bold tracking-tight">
                        Create your workspace
                    </h1>

                    <p className="mt-3 max-w-md text-gray-400">
                        Your organization is the
                        foundation for your projects,
                        team members, permissions,
                        and billing.
                    </p>
                </div>

                <CreateOrganizationForm
                    onCreateOrganization={
                        handleCreateOrganization
                    }
                    isLoading={isLoading}
                    error={error}
                />
            </div>
        </main>
    );
}