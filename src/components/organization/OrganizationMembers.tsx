"use client";

import {
    useEffect,
    useState,
} from "react";

import {
    changeOrganizationMemberRole,
    getCurrentUserOrganizationRole,
    getOrganizationMembers,
    removeOrganizationMember,
    type OrganizationMemberWithProfile,
} from "@/lib/members";

import type {
    OrganizationRole,
} from "@/types/organization";

type OrganizationMembersProps = {
    organizationId: string;
};

export default function OrganizationMembers({
                                                organizationId,
                                            }: OrganizationMembersProps) {
    const [members, setMembers] =
        useState<OrganizationMemberWithProfile[]>(
            []
        );

    const [currentUserRole, setCurrentUserRole] =
        useState<OrganizationRole | null>(null);

    const [isLoading, setIsLoading] =
        useState(true);

    const [error, setError] =
        useState<Error | null>(null);

    const [actionError, setActionError] =
        useState<Error | null>(null);

    const [processingMemberId, setProcessingMemberId] =
        useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;

        const loadMembers = async () => {
            const [
                membersResult,
                roleResult,
            ] = await Promise.all([
                getOrganizationMembers(
                    organizationId
                ),
                getCurrentUserOrganizationRole(
                    organizationId
                ),
            ]);

            if (!isMounted) {
                return;
            }

            if (membersResult.error) {
                setMembers([]);
                setError(membersResult.error);
            } else {
                setMembers(
                    membersResult.data ?? []
                );
                setError(null);
            }

            if (roleResult.error) {
                setCurrentUserRole(null);

                if (!membersResult.error) {
                    setError(roleResult.error);
                }
            } else {
                setCurrentUserRole(
                    roleResult.data
                );
            }

            setIsLoading(false);
        };

        void loadMembers();

        return () => {
            isMounted = false;
        };
    }, [organizationId]);

    const handleRoleChange = async (
        member: OrganizationMemberWithProfile,
        newRole: "admin" | "member"
    ) => {
        if (currentUserRole !== "owner") {
            return;
        }

        if (member.role === "owner") {
            return;
        }

        if (member.role === newRole) {
            return;
        }

        setProcessingMemberId(member.id);
        setActionError(null);

        const result =
            await changeOrganizationMemberRole(
                organizationId,
                member.user_id,
                newRole
            );

        if (result.error) {
            setActionError(result.error);
            setProcessingMemberId(null);
            return;
        }

        if (!result.data) {
            setActionError(
                new Error(
                    "Member role was changed but no membership was returned."
                )
            );

            setProcessingMemberId(null);
            return;
        }

        setMembers((currentMembers) =>
            currentMembers.map(
                (currentMember) => {
                    if (
                        currentMember.id !==
                        member.id
                    ) {
                        return currentMember;
                    }

                    return {
                        ...currentMember,
                        role: result.data!.role,
                    };
                }
            )
        );

        setProcessingMemberId(null);
    };

    const handleRemoveMember = async (
        member: OrganizationMemberWithProfile
    ) => {
        if (currentUserRole !== "owner") {
            return;
        }

        if (member.role === "owner") {
            return;
        }

        const memberName =
            member.profile?.display_name ??
            member.profile?.email ??
            "this member";

        const confirmed = window.confirm(
            "Remove " +
            memberName +
            " from this organization?"
        );

        if (!confirmed) {
            return;
        }

        setProcessingMemberId(member.id);
        setActionError(null);

        const result =
            await removeOrganizationMember(
                organizationId,
                member.user_id
            );

        if (result.error) {
            setActionError(result.error);
            setProcessingMemberId(null);
            return;
        }

        if (!result.data) {
            setActionError(
                new Error(
                    "Member was removed but no membership was returned."
                )
            );

            setProcessingMemberId(null);
            return;
        }

        setMembers((currentMembers) =>
            currentMembers.filter(
                (currentMember) =>
                    currentMember.id !==
                    member.id
            )
        );

        setProcessingMemberId(null);
    };

    const canManageMembers =
        currentUserRole === "owner";

    return (
        <section className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-white">
                    Members
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                    Manage the people who belong to
                    this organization.
                </p>
            </div>

            {error ? (
                <div
                    role="alert"
                    className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
                >
                    {error.message}
                </div>
            ) : null}

            {actionError ? (
                <div
                    role="alert"
                    className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
                >
                    {actionError.message}
                </div>
            ) : null}

            {isLoading ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-gray-400">
                    Loading members...
                </div>
            ) : members.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-gray-400">
                    No members found.
                </div>
            ) : (
                <div className="overflow-hidden rounded-xl border border-white/10">
                    <div className="divide-y divide-white/10">
                        {members.map(
                            (member) => {
                                const isOwner =
                                    member.role ===
                                    "owner";

                                const isProcessing =
                                    processingMemberId ===
                                    member.id;

                                const displayName =
                                    member.profile
                                        ?.display_name ??
                                    "Unnamed member";

                                const email =
                                    member.profile
                                        ?.email ??
                                    "No email available";

                                const roleInputId =
                                    "role-" +
                                    member.id;

                                const removeButtonText =
                                    isProcessing
                                        ? "Processing..."
                                        : "Remove";

                                return (
                                    <div
                                        key={
                                            member.id
                                        }
                                        className="flex flex-col gap-4 bg-white/2 p-5 md:flex-row md:items-center md:justify-between"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-3">
                                                <p className="truncate font-medium text-white">
                                                    {
                                                        displayName
                                                    }
                                                </p>

                                                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium capitalize text-gray-300">
                                                    {
                                                        member.role
                                                    }
                                                </span>
                                            </div>

                                            <p className="mt-1 truncate text-sm text-gray-500">
                                                {
                                                    email
                                                }
                                            </p>
                                        </div>

                                        {canManageMembers &&
                                        !isOwner ? (
                                            <div className="flex flex-wrap items-center gap-2">
                                                <label
                                                    htmlFor={
                                                        roleInputId
                                                    }
                                                    className="sr-only"
                                                >
                                                    Member role
                                                </label>

                                                <select
                                                    id={
                                                        roleInputId
                                                    }
                                                    value={
                                                        member.role
                                                    }
                                                    disabled={
                                                        isProcessing
                                                    }
                                                    onChange={(
                                                        event
                                                    ) => {
                                                        const selectedRole =
                                                            event
                                                                .target
                                                                .value;

                                                        if (
                                                            selectedRole ===
                                                            "admin"
                                                        ) {
                                                            void handleRoleChange(
                                                                member,
                                                                "admin"
                                                            );
                                                        }

                                                        if (
                                                            selectedRole ===
                                                            "member"
                                                        ) {
                                                            void handleRoleChange(
                                                                member,
                                                                "member"
                                                            );
                                                        }
                                                    }}
                                                    className="rounded-lg border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none transition focus:border-white/30 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <option value="member">
                                                        Member
                                                    </option>

                                                    <option value="admin">
                                                        Admin
                                                    </option>
                                                </select>

                                                <button
                                                    type="button"
                                                    disabled={
                                                        isProcessing
                                                    }
                                                    onClick={() => {
                                                        void handleRemoveMember(
                                                            member
                                                        );
                                                    }}
                                                    className="rounded-lg border border-red-500/20 px-3 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {
                                                        removeButtonText
                                                    }
                                                </button>
                                            </div>
                                        ) : null}

                                        {isOwner ? (
                                            <span className="text-sm text-gray-500">
                                                Organization
                                                owner
                                            </span>
                                        ) : null}
                                    </div>
                                );
                            }
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}