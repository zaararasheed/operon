"use client";

import { useEffect, useState } from "react";

import OrganizationSwitcher from "@/components/organization/OrganizationSwitcher";
import OrganizationMembers from "@/components/organization/OrganizationMembers";
import InviteMemberForm from "@/components/organization/InviteMemberForm";

import { useSharedOrganization } from "@/context/OrganizationContext";

import {
    getCurrentUserOrganizationRole,
} from "@/lib/members";

import type {
    OrganizationRole,
} from "@/types/organization";

export default function MembersPage() {
    const {
        organizations,
        activeOrganization,
        isLoading: isLoadingOrganization,
        selectOrganization,
    } = useSharedOrganization();

    const [organizationRole, setOrganizationRole] =
        useState<OrganizationRole | null>(null);

    const [isLoadingRole, setIsLoadingRole] = useState(true);
    const [roleError, setRoleError] = useState<Error | null>(null);

    useEffect(() => {
        let isMounted = true;

        const loadRole = async () => {
            if (!activeOrganization) {
                if (isMounted) {
                    setOrganizationRole(null);
                    setRoleError(null);
                    setIsLoadingRole(false);
                }
                return;
            }

            setIsLoadingRole(true);
            setRoleError(null);

            const { data, error } =
                await getCurrentUserOrganizationRole(
                    activeOrganization.id
                );

            if (!isMounted) return;

            if (error) {
                setOrganizationRole(null);
                setRoleError(error);
            } else {
                setOrganizationRole(data);
            }

            setIsLoadingRole(false);
        };

        void loadRole();

        return () => {
            isMounted = false;
        };
    }, [activeOrganization]);

    return (
        <div className="mx-auto w-full max-w-7xl space-y-8">

            <section className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-500">
                        Organization management
                    </p>

                    <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                        Members
                    </h1>

                    <p className="mt-2 text-sm text-gray-400">
                        Manage membership, roles, and invitations.
                    </p>
                </div>

                <div className="w-full sm:w-auto">
                    <OrganizationSwitcher
                        organizations={organizations}
                        activeOrganization={activeOrganization}
                        onSelectOrganization={selectOrganization}
                        isLoading={isLoadingOrganization}
                    />
                </div>
            </section>

            {!activeOrganization ? (
                <div className="rounded-xl border border-white/10 bg-white/3 p-8 text-center">
                    <p className="text-sm text-gray-400">
                        Select an organization to manage its members.
                    </p>
                </div>
            ) : (
                <>
                    <section className="space-y-4">
                        <div>
                            <h2 className="text-xl font-semibold">
                                Organization members
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                People who currently belong to this organization.
                            </p>
                        </div>

                        <OrganizationMembers
                            organizationId={activeOrganization.id}
                        />
                    </section>

                    <section className="space-y-4">
                        <div>
                            <h2 className="text-xl font-semibold">
                                Invite a member
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Invite someone to join this organization.
                            </p>
                        </div>

                        {roleError && (
                            <div
                                role="alert"
                                className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
                            >
                                {roleError.message}
                            </div>
                        )}

                        {isLoadingRole ? (
                            <div className="rounded-xl border border-white/10 bg-white/3 p-6 text-sm text-gray-400">
                                Checking permissions...
                            </div>
                        ) : organizationRole ? (
                            <InviteMemberForm
                                organizationId={activeOrganization.id}
                                actorRole={organizationRole}
                            />
                        ) : null}
                    </section>
                </>
            )}
        </div>
    );
}