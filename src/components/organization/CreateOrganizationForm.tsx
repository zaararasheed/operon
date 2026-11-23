"use client";

import {
    FormEvent,
    useState,
} from "react";

import type { Organization } from "@/types/organization";

type CreateOrganizationFormProps = {
    onCreateOrganization: (
        name: string
    ) => Promise<Organization | null>;
    isLoading?: boolean;
    error?: Error | null;
};

export default function CreateOrganizationForm({
                                                   onCreateOrganization,
                                                   isLoading = false,
                                                   error = null,
                                               }: CreateOrganizationFormProps) {
    const [name, setName] = useState("");

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        const trimmedName = name.trim();

        if (trimmedName.length < 2) {
            return;
        }

        const organization =
            await onCreateOrganization(
                trimmedName
            );

        if (organization) {
            setName("");
        }
    };

    const isSubmitDisabled =
        isLoading ||
        name.trim().length < 2;

    return (
        <form
            onSubmit={handleSubmit}
            className="w-full max-w-md space-y-6"
        >
            <div>
                <label
                    htmlFor="organization-name"
                    className="mb-2 block text-sm font-medium text-gray-300"
                >
                    Organization name
                </label>

                <input
                    id="organization-name"
                    type="text"
                    value={name}
                    onChange={(event) =>
                        setName(
                            event.target.value
                        )
                    }
                    placeholder="Operon Workspace"
                    maxLength={100}
                    autoComplete="organization"
                    disabled={isLoading}
                    className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 text-white outline-none transition placeholder:text-gray-600 focus:border-white/30 disabled:cursor-not-allowed disabled:opacity-50"
                />

                <p className="mt-2 text-xs text-gray-500">
                    Choose a name for your workspace.
                </p>
            </div>

            {error && (
                <div
                    role="alert"
                    className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
                >
                    {error.message}
                </div>
            )}

            <button
                type="submit"
                disabled={isSubmitDisabled}
                className="w-full rounded-lg bg-white px-4 py-3 font-medium text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {isLoading
                    ? "Creating organization..."
                    : "Create organization"}
            </button>
        </form>
    );
}