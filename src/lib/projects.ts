export type Project = {
    id: string;
    organization_id: string;
    name: string;
    status: string;
    tasks: number;
    created_at: string;
};

export type CreateProjectInput = {
    organizationId: string;
    name: string;
    status: string;
    tasks?: number;
};

type ProjectResult<T> = {
    data: T | null;
    error: Error | null;
};

async function readApiResponse<T>(
    response: Response
): Promise<ProjectResult<T>> {
    let body: unknown;

    try {
        body = await response.json();
    } catch {
        return {
            data: null,
            error: new Error(
                "The server returned an invalid response."
            ),
        };
    }

    if (
        typeof body !== "object" ||
        body === null ||
        Array.isArray(body)
    ) {
        return {
            data: null,
            error: new Error(
                "The server returned an invalid response."
            ),
        };
    }

    const result = body as Record<string, unknown>;

    if (!response.ok) {
        return {
            data: null,
            error: new Error(
                typeof result.error === "string"
                    ? result.error
                    : "The request failed."
            ),
        };
    }

    if (!("data" in result)) {
        return {
            data: null,
            error: new Error(
                "The server response is missing project data."
            ),
        };
    }

    return {
        data: result.data as T,
        error: null,
    };
}

export async function getOrganizationProjects(
    organizationId: string
): Promise<ProjectResult<Project[]>> {
    const normalizedOrganizationId =
        organizationId.trim();

    if (!normalizedOrganizationId) {
        return {
            data: null,
            error: new Error(
                "Organization ID is required."
            ),
        };
    }

    try {
        const params = new URLSearchParams({
            organizationId: normalizedOrganizationId,
        });

        const response = await fetch(
            `/api/projects?${params.toString()}`,
            {
                method: "GET",
                cache: "no-store",
            }
        );

        return await readApiResponse<Project[]>(response);
    } catch {
        return {
            data: null,
            error: new Error(
                "Unable to connect to the server."
            ),
        };
    }
}

export async function createProject(
    input: CreateProjectInput
): Promise<ProjectResult<Project>> {
    const organizationId =
        input.organizationId.trim();

    const name = input.name.trim();

    if (!organizationId) {
        return {
            data: null,
            error: new Error(
                "Organization ID is required."
            ),
        };
    }

    if (name.length < 2) {
        return {
            data: null,
            error: new Error(
                "Project name must contain at least 2 characters."
            ),
        };
    }

    if (name.length > 100) {
        return {
            data: null,
            error: new Error(
                "Project name cannot exceed 100 characters."
            ),
        };
    }

    const tasks = input.tasks ?? 0;

    if (!Number.isInteger(tasks) || tasks < 0) {
        return {
            data: null,
            error: new Error(
                "Project tasks must be a non-negative integer."
            ),
        };
    }

    try {
        const response = await fetch("/api/projects", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                organizationId,
                name,
                status: input.status,
                tasks,
            }),
        });

        return await readApiResponse<Project>(response);
    } catch {
        return {
            data: null,
            error: new Error(
                "Unable to connect to the server."
            ),
        };
    }
}