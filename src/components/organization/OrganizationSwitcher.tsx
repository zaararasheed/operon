"use client";

import type { Organization } from "@/types/organization";

type OrganizationSwitcherProps = {
    organizations: Organization[];
    activeOrganization: Organization | null;
    onSelectOrganization: (
        organization: Organization
    ) => void;
    isLoading?: boolean;
};

export default function OrganizationSwitcher({
                                                 organizations,
                                                 activeOrganization,
                                                 onSelectOrganization,
                                                 isLoading = false,
                                             }: OrganizationSwitcherProps) {
    if (isLoading) {
        return (
            <div className="h-10 w-56 animate-pulse rounded-lg bg-white/5" />
        );
    }

    if (organizations.length === 0) {
        return null;
    }

    return (
        <div className="relative">
            <label
                htmlFor="organization-switcher"
                className="sr-only"
            >
                Select organization
            </label>

            <select
                id="organization-switcher"
                value={activeOrganization?.id ?? ""}
                onChange={(event) => {
                    const selectedOrganization =
                        organizations.find(
                            (organization) =>
                                organization.id ===
                                event.target.value
                        );

                    if (selectedOrganization) {
                        onSelectOrganization(
                            selectedOrganization
                        );
                    }
                }}
                className="w-56 appearance-none rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 pr-10 text-sm font-medium text-white outline-none transition focus:border-white/30"
            >
                {organizations.map(
                    (organization) => (
                        <option
                            key={organization.id}
                            value={organization.id}
                            className="bg-neutral-900 text-white"
                        >
                            {organization.name}
                        </option>
                    )
                )}
            </select>

            <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-gray-500"
                >
                    <path d="m6 9 6 6 6-6" />
                </svg>
            </div>
        </div>
    );
}