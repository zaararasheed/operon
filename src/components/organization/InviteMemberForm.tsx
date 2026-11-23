"use client";

import {
    FormEvent,
    useState,
} from "react";

import {
    createOrganizationInvitation,
} from "@/lib/members";

import type { OrganizationRole } from "@/types/organization";

type InviteMemberFormProps = {
    organizationId: string;
    actorRole: OrganizationRole;
};

export default function InviteMemberForm({
                                             organizationId,
                                             actorRole,
                                         }: InviteMemberFormProps) {
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<
        "admin" | "member"
    >("member");

    const [isLoading, setIsLoading] =
        useState(false);

    const [error, setError] =
        useState<Error | null>(null);

    const [invitationLink, setInvitationLink] =
        useState<string | null>(null);

    const [copied, setCopied] =
        useState(false);

    const canInvite =
        actorRole === "owner" ||
        actorRole === "admin";

    const canInviteAdmins =
        actorRole === "owner";

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        setError(null);
        setCopied(false);
        setInvitationLink(null);

        if (!organizationId) {
            setError(
                new Error(
                    "Organization ID is required."
                )
            );

            return;
        }

        if (!canInvite) {
            setError(
                new Error(
                    "You do not have permission to invite members."
                )
            );

            return;
        }

        setIsLoading(true);

        const {
            data,
            error: invitationError,
        } =
            await createOrganizationInvitation({
                organizationId,
                email,
                role,
            });

        if (invitationError) {
            setError(invitationError);
            setIsLoading(false);
            return;
        }

        if (!data) {
            setError(
                new Error(
                    "Invitation was created but no invitation data was returned."
                )
            );

            setIsLoading(false);
            return;
        }

        const invitationUrl = new URL(
            "/accept-invitation",
            window.location.origin
        );

        invitationUrl.searchParams.set(
            "token",
            data.invitationToken
        );

        setInvitationLink(
            invitationUrl.toString()
        );

        setEmail("");
        setRole("member");
        setIsLoading(false);
    };

    const handleCopy = async () => {
        if (!invitationLink) {
            return;
        }

        try {
            await navigator.clipboard.writeText(
                invitationLink
            );

            setCopied(true);

            window.setTimeout(() => {
                setCopied(false);
            }, 2000);
        } catch {
            setError(
                new Error(
                    "Unable to copy the invitation link."
                )
            );
        }
    };

    if (!canInvite) {
        return null;
    }

    return (
        <section className="space-y-4">
            <div>
                <h2 className="text-2xl font-bold text-white">
                    Invite member
                </h2>

                <p className="mt-1 text-sm text-gray-400">
                    Invite someone to join this
                    organization.
                </p>
            </div>

            <form
                onSubmit={handleSubmit}
                className="rounded-xl border border-white/10 bg-white/[0.02] p-5"
            >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_180px_auto] md:items-end">
                    <div>
                        <label
                            htmlFor="invite-email"
                            className="mb-2 block text-sm font-medium text-gray-300"
                        >
                            Email address
                        </label>

                        <input
                            id="invite-email"
                            type="email"
                            value={email}
                            onChange={(event) =>
                                setEmail(
                                    event.target.value
                                )
                            }
                            placeholder="member@example.com"
                            autoComplete="email"
                            disabled={isLoading}
                            required
                            className="w-full rounded-lg border border-white/10 bg-black px-4 py-2.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-white/30 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="invite-role"
                            className="mb-2 block text-sm font-medium text-gray-300"
                        >
                            Role
                        </label>

                        <select
                            id="invite-role"
                            value={role}
                            onChange={(event) =>
                                setRole(
                                    event.target
                                        .value as
                                        | "admin"
                                        | "member"
                                )
                            }
                            disabled={
                                isLoading ||
                                !canInviteAdmins
                            }
                            className="w-full rounded-lg border border-white/10 bg-black px-4 py-2.5 text-sm text-white outline-none transition focus:border-white/30 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <option value="member">
                                Member
                            </option>

                            {canInviteAdmins && (
                                <option value="admin">
                                    Admin
                                </option>
                            )}
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={
                            isLoading ||
                            !email.trim()
                        }
                        className="rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isLoading
                            ? "Creating..."
                            : "Create invitation"}
                    </button>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
                    >
                        {error.message}
                    </div>
                )}

                {invitationLink && (
                    <div className="mt-5 rounded-lg border border-white/10 bg-black p-4">
                        <p className="text-sm font-medium text-white">
                            Invitation created
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                            This link expires in 7
                            days.
                        </p>

                        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                            <input
                                type="text"
                                value={
                                    invitationLink
                                }
                                readOnly
                                aria-label="Invitation link"
                                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-300 outline-none"
                            />

                            <button
                                type="button"
                                onClick={
                                    handleCopy
                                }
                                className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/5"
                            >
                                {copied
                                    ? "Copied"
                                    : "Copy link"}
                            </button>
                        </div>
                    </div>
                )}
            </form>
        </section>
    );
}