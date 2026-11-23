"use client";

import type { Organization } from "@/types/organization";

import CreateOrganizationForm from "@/components/organization/CreateOrganizationForm";

type CreateOrganizationModalProps = {
    onClose: () => void;
    onCreateOrganization: (
        name: string
    ) => Promise<Organization | null>;
    isLoading?: boolean;
    error?: Error | null;
};

export default function CreateOrganizationModal({
                                                    onClose,
                                                    onCreateOrganization,
                                                    isLoading = false,
                                                    error = null,
                                                }: CreateOrganizationModalProps) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-organization-title"
                className="w-full max-w-lg rounded-2xl border border-white/10 bg-neutral-950 p-6 shadow-2xl"
            >
                <div className="mb-6 flex items-start justify-between gap-4">
                    <div>
                        <h2
                            id="create-organization-title"
                            className="text-2xl font-bold text-white"
                        >
                            Create organization
                        </h2>

                        <p className="mt-2 text-sm text-gray-400">
                            Create another workspace for
                            your Operon account.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-lg px-2 py-1 text-xl text-gray-500 transition hover:bg-white/5 hover:text-white"
                    >
                        ×
                    </button>
                </div>

                <CreateOrganizationForm
                    onCreateOrganization={
                        onCreateOrganization
                    }
                    isLoading={isLoading}
                    error={error}
                />

                <button
                    type="button"
                    onClick={onClose}
                    disabled={isLoading}
                    className="mt-4 w-full rounded-lg border border-white/10 px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Cancel
                </button>
            </div>
        </div>
    );
}