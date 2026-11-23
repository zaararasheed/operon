import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { supabaseAdmin } from "@/lib/supabaseAdmin";

async function getAuthenticatedUser() {
    const cookieStore = await cookies();

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(
                            ({ name, value, options }) => {
                                cookieStore.set(name, value, options);
                            }
                        );
                    } catch {
                        // Cookie writes may not be available
                        // in every request context.
                    }
                },
            },
        }
    );

    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    if (error || !user) {
        return {
            user: null,
            response: NextResponse.json(
                { error: "Authentication required." },
                { status: 401 }
            ),
        };
    }

    return { user, response: null };
}

async function verifyOrganizationMembership(
    organizationId: string,
    userId: string
) {
    const { data: membership, error } = await supabaseAdmin
        .from("organization_members")
        .select("organization_id")
        .eq("organization_id", organizationId)
        .eq("user_id", userId)
        .maybeSingle();

    if (error) {
        console.error("Failed to verify organization membership:", error);

        return {
            organizationId: null,
            response: NextResponse.json(
                { error: "Unable to verify project access." },
                { status: 500 }
            ),
        };
    }

    if (!membership) {
        return {
            organizationId: null,
            response: NextResponse.json(
                {
                    error: "You do not have access to this organization.",
                },
                { status: 403 }
            ),
        };
    }

    return {
        organizationId: membership.organization_id,
        response: null,
    };
}

// GET: Organization members can view projects without a subscription.
export async function GET(request: Request) {
    try {
        const auth = await getAuthenticatedUser();

        if (!auth.user) {
            return auth.response!;
        }

        const url = new URL(request.url);
        const organizationId =
            url.searchParams.get("organizationId")?.trim() ?? "";

        if (!organizationId) {
            return NextResponse.json(
                { error: "Organization ID is required." },
                { status: 400 }
            );
        }

        const membership = await verifyOrganizationMembership(
            organizationId,
            auth.user.id
        );

        if (!membership.organizationId) {
            return membership.response!;
        }

        const { data, error } = await supabaseAdmin
            .from("projects")
            .select("*")
            .eq("organization_id", membership.organizationId)
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Failed to retrieve projects:", error);

            return NextResponse.json(
                { error: "Unable to retrieve projects." },
                { status: 500 }
            );
        }

        return NextResponse.json(
            { data: data ?? [] },
            {
                headers: {
                    "Cache-Control": "no-store",
                },
            }
        );
    } catch (error) {
        console.error("Projects GET request failed:", error);

        return NextResponse.json(
            { error: "Unable to retrieve projects." },
            { status: 500 }
        );
    }
}

// POST: Organization members can create projects without a subscription.
export async function POST(request: Request) {
    try {
        const auth = await getAuthenticatedUser();

        if (!auth.user) {
            return auth.response!;
        }

        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { error: "A valid JSON body is required." },
                { status: 400 }
            );
        }

        if (
            typeof body !== "object" ||
            body === null ||
            Array.isArray(body)
        ) {
            return NextResponse.json(
                { error: "Invalid project data." },
                { status: 400 }
            );
        }

        const input = body as Record<string, unknown>;

        const organizationId =
            typeof input.organizationId === "string"
                ? input.organizationId.trim()
                : "";

        const name =
            typeof input.name === "string"
                ? input.name.trim()
                : "";

        const status =
            typeof input.status === "string"
                ? input.status.trim()
                : "";

        const tasks =
            input.tasks === undefined ? 0 : input.tasks;

        if (!organizationId) {
            return NextResponse.json(
                { error: "Organization ID is required." },
                { status: 400 }
            );
        }

        if (name.length < 2 || name.length > 100) {
            return NextResponse.json(
                {
                    error:
                        "Project name must contain between 2 and 100 characters.",
                },
                { status: 400 }
            );
        }

        if (!status || status.length > 50) {
            return NextResponse.json(
                { error: "A valid project status is required." },
                { status: 400 }
            );
        }

        if (
            typeof tasks !== "number" ||
            !Number.isInteger(tasks) ||
            tasks < 0
        ) {
            return NextResponse.json(
                {
                    error:
                        "Project tasks must be a non-negative integer.",
                },
                { status: 400 }
            );
        }

        const membership = await verifyOrganizationMembership(
            organizationId,
            auth.user.id
        );

        if (!membership.organizationId) {
            return membership.response!;
        }

        const { data, error } = await supabaseAdmin
            .from("projects")
            .insert({
                organization_id: membership.organizationId,
                name,
                status,
                tasks,
            })
            .select("*")
            .single();

        if (error) {
            console.error("Failed to create project:", error);

            return NextResponse.json(
                { error: "Unable to create project." },
                { status: 500 }
            );
        }

        return NextResponse.json({ data }, { status: 201 });
    } catch (error) {
        console.error("Projects POST request failed:", error);

        return NextResponse.json(
            { error: "Unable to create project." },
            { status: 500 }
        );
    }
}