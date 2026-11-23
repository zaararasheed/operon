import { supabase } from "@/lib/supabase";

import type {
    OrganizationMember,
    OrganizationRole,
} from "@/types/organization";

export type CreateInvitationInput = {
    organizationId: string;
    email: string;
    role?: "admin" | "member";
};

export type OrganizationInvitation = {
    invitationId: string;
    invitationToken: string;
    invitationExpiresAt: string;
};

export type OrganizationMemberWithProfile =
    OrganizationMember & {
    profile: {
        email: string;
        display_name: string | null;
    } | null;
};

export async function getCurrentUserOrganizationRole(
    organizationId: string
): Promise<{
    data: OrganizationRole | null;
    error: Error | null;
}> {
    if (!organizationId) {
        return {
            data: null,
            error: new Error(
                "Organization ID is required."
            ),
        };
    }

    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
        return {
            data: null,
            error: userError,
        };
    }

    if (!user) {
        return {
            data: null,
            error: new Error(
                "No authenticated user."
            ),
        };
    }

    const { data, error } = await supabase
        .from("organization_members")
        .select("role")
        .eq(
            "organization_id",
            organizationId
        )
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        return {
            data: null,
            error,
        };
    }

    if (!data) {
        return {
            data: null,
            error: new Error(
                "You are not a member of this organization."
            ),
        };
    }

    return {
        data: data.role as OrganizationRole,
        error: null,
    };
}

export async function getOrganizationMembers(
    organizationId: string
): Promise<{
    data: OrganizationMemberWithProfile[] | null;
    error: Error | null;
}> {
    if (!organizationId) {
        return {
            data: null,
            error: new Error(
                "Organization ID is required."
            ),
        };
    }

    const {
        data: members,
        error: membersError,
    } = await supabase
        .from("organization_members")
        .select("*")
        .eq(
            "organization_id",
            organizationId
        )
        .order("created_at", {
            ascending: true,
        });

    if (membersError) {
        return {
            data: null,
            error: membersError,
        };
    }

    const organizationMembers =
        (members ?? []) as OrganizationMember[];

    if (organizationMembers.length === 0) {
        return {
            data: [],
            error: null,
        };
    }

    const userIds = organizationMembers.map(
        (member) => member.user_id
    );

    const {
        data: profiles,
        error: profilesError,
    } = await supabase
        .from("profiles")
        .select(
            "id, email, display_name"
        )
        .in("id", userIds);

    if (profilesError) {
        return {
            data: null,
            error: profilesError,
        };
    }

    const profileMap = new Map(
        (profiles ?? []).map((profile) => [
            profile.id,
            {
                email: profile.email,
                display_name:
                profile.display_name,
            },
        ])
    );

    const enrichedMembers =
        organizationMembers.map(
            (member) => ({
                ...member,
                profile:
                    profileMap.get(
                        member.user_id
                    ) ?? null,
            })
        );

    return {
        data: enrichedMembers,
        error: null,
    };
}

export async function createOrganizationInvitation(
    input: CreateInvitationInput
): Promise<{
    data: OrganizationInvitation | null;
    error: Error | null;
}> {
    const organizationId =
        input.organizationId.trim();

    const email = input.email
        .trim()
        .toLowerCase();

    const role = input.role ?? "member";

    if (!organizationId) {
        return {
            data: null,
            error: new Error(
                "Organization ID is required."
            ),
        };
    }

    if (!email) {
        return {
            data: null,
            error: new Error(
                "Email address is required."
            ),
        };
    }

    if (
        !email.includes("@") ||
        email.startsWith("@") ||
        email.endsWith("@")
    ) {
        return {
            data: null,
            error: new Error(
                "Please provide a valid email address."
            ),
        };
    }

    if (
        role !== "admin" &&
        role !== "member"
    ) {
        return {
            data: null,
            error: new Error(
                "Invalid invitation role."
            ),
        };
    }

    const { data, error } = await supabase.rpc(
        "create_organization_invitation",
        {
            target_organization_id:
            organizationId,
            target_email: email,
            target_role: role,
        }
    );

    if (error) {
        return {
            data: null,
            error,
        };
    }

    const invitation =
        data?.[0] as
            | {
            invitation_id: string;
            invitation_token: string;
            invitation_expires_at: string;
        }
            | undefined;

    if (!invitation) {
        return {
            data: null,
            error: new Error(
                "Invitation was created but no invitation data was returned."
            ),
        };
    }

    return {
        data: {
            invitationId:
            invitation.invitation_id,
            invitationToken:
            invitation.invitation_token,
            invitationExpiresAt:
            invitation.invitation_expires_at,
        },
        error: null,
    };
}

export async function changeOrganizationMemberRole(
    organizationId: string,
    userId: string,
    role: "admin" | "member"
): Promise<{
    data: OrganizationMember | null;
    error: Error | null;
}> {
    const trimmedOrganizationId =
        organizationId.trim();

    const trimmedUserId = userId.trim();

    if (!trimmedOrganizationId) {
        return {
            data: null,
            error: new Error(
                "Organization ID is required."
            ),
        };
    }

    if (!trimmedUserId) {
        return {
            data: null,
            error: new Error(
                "User ID is required."
            ),
        };
    }

    if (
        role !== "admin" &&
        role !== "member"
    ) {
        return {
            data: null,
            error: new Error(
                "Invalid organization role."
            ),
        };
    }

    const { data, error } = await supabase.rpc(
        "change_organization_member_role",
        {
            target_organization_id:
            trimmedOrganizationId,
            target_user_id: trimmedUserId,
            new_role: role,
        }
    );

    if (error) {
        return {
            data: null,
            error,
        };
    }

    if (!data) {
        return {
            data: null,
            error: new Error(
                "Member role was changed but no membership was returned."
            ),
        };
    }

    return {
        data: data as OrganizationMember,
        error: null,
    };
}

export async function removeOrganizationMember(
    organizationId: string,
    userId: string
): Promise<{
    data: OrganizationMember | null;
    error: Error | null;
}> {
    const trimmedOrganizationId =
        organizationId.trim();

    const trimmedUserId = userId.trim();

    if (!trimmedOrganizationId) {
        return {
            data: null,
            error: new Error(
                "Organization ID is required."
            ),
        };
    }

    if (!trimmedUserId) {
        return {
            data: null,
            error: new Error(
                "User ID is required."
            ),
        };
    }

    const { data, error } = await supabase.rpc(
        "remove_organization_member",
        {
            target_organization_id:
            trimmedOrganizationId,
            target_user_id: trimmedUserId,
        }
    );

    if (error) {
        return {
            data: null,
            error,
        };
    }

    if (!data) {
        return {
            data: null,
            error: new Error(
                "Member was removed but no membership was returned."
            ),
        };
    }

    return {
        data: data as OrganizationMember,
        error: null,
    };
}

export async function acceptOrganizationInvitation(
    invitationToken: string
): Promise<{
    data: OrganizationMember | null;
    error: Error | null;
}> {
    const token = invitationToken.trim();

    if (!token) {
        return {
            data: null,
            error: new Error(
                "Invitation token is required."
            ),
        };
    }

    const { data, error } = await supabase.rpc(
        "accept_organization_invitation",
        {
            invitation_token: token,
        }
    );

    if (error) {
        return {
            data: null,
            error,
        };
    }

    if (!data) {
        return {
            data: null,
            error: new Error(
                "Invitation was accepted but no membership was returned."
            ),
        };
    }

    return {
        data: data as OrganizationMember,
        error: null,
    };
}

export function canManageOrganizationMembers(
    role: OrganizationRole
): boolean {
    return (
        role === "owner" ||
        role === "admin"
    );
}

export function canChangeMemberRoles(
    role: OrganizationRole
): boolean {
    return role === "owner";
}

export function canRemoveMember(
    actorRole: OrganizationRole,
    targetRole: OrganizationRole
): boolean {
    if (targetRole === "owner") {
        return false;
    }

    return actorRole === "owner";
}