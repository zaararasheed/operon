import { supabase } from "@/lib/supabase";

import type {
    Organization,
    OrganizationMember,
} from "@/types/organization";

export async function getCurrentUserOrganizations(): Promise<{
    data: Organization[] | null;
    error: Error | null;
}> {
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

    const { data: memberships, error: membershipError } =
        await supabase
            .from("organization_members")
            .select("organization_id")
            .eq("user_id", user.id);

    if (membershipError) {
        return {
            data: null,
            error: membershipError,
        };
    }

    const organizationIds =
        memberships?.map(
            (membership) =>
                membership.organization_id
        ) ?? [];

    if (organizationIds.length === 0) {
        return {
            data: [],
            error: null,
        };
    }

    const { data, error } = await supabase
        .from("organizations")
        .select("*")
        .in("id", organizationIds)
        .order("created_at", {
            ascending: true,
        });

    if (error) {
        return {
            data: null,
            error,
        };
    }

    return {
        data: data as Organization[],
        error: null,
    };
}

export async function getOrganizationMembers(
    organizationId: string
): Promise<{
    data: OrganizationMember[] | null;
    error: Error | null;
}> {
    const { data, error } = await supabase
        .from("organization_members")
        .select("*")
        .eq(
            "organization_id",
            organizationId
        )
        .order("created_at", {
            ascending: true,
        });

    if (error) {
        return {
            data: null,
            error,
        };
    }

    return {
        data: data as OrganizationMember[],
        error: null,
    };
}

export async function createOrganization(
    name: string
): Promise<{
    data: Organization | null;
    error: Error | null;
}> {
    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
        return {
            data: null,
            error: new Error(
                "Organization name must contain at least 2 characters."
            ),
        };
    }

    if (trimmedName.length > 100) {
        return {
            data: null,
            error: new Error(
                "Organization name cannot exceed 100 characters."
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
        .from("organizations")
        .insert({
            name: trimmedName,
            owner_id: user.id,
        })
        .select("*")
        .single();

    if (error) {
        return {
            data: null,
            error,
        };
    }

    return {
        data: data as Organization,
        error: null,
    };
}