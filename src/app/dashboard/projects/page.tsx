"use client";

import { useCallback, useEffect, useState } from "react";
import OrganizationSwitcher from "@/components/organization/OrganizationSwitcher";
import ProjectCard from "@/components/dashboard/ProjectCard";
import CreateProjectModal from "@/components/dashboard/CreateProjectModal";
import { useSharedOrganization } from "@/context/OrganizationContext";
import {
    createProject,
    getOrganizationProjects,
    type Project,
} from "@/lib/projects";

type NewProjectInput = {
    name: string;
    status: string;
    tasks: number;
};

type ProjectState = {
    organizationId: string;
    projects: Project[];
    error: string | null;
};

export default function ProjectsPage() {
    const {
        organizations,
        activeOrganization,
        isLoading: isOrganizationLoading,
        selectOrganization,
    } = useSharedOrganization();

    const [projectState, setProjectState] =
        useState<ProjectState | null>(null);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    const activeOrganizationId = activeOrganization?.id ?? null;

    const isProjectsLoading =
        activeOrganizationId !== null &&
        projectState?.organizationId !== activeOrganizationId;

    const projects =
        projectState?.organizationId === activeOrganizationId
            ? projectState.projects
            : [];

    const projectError =
        projectState?.organizationId === activeOrganizationId
            ? projectState.error
            : null;

    const loadProjects = useCallback(async (organizationId: string) => {
        const result = await getOrganizationProjects(organizationId);

        setProjectState({
            organizationId,
            projects: result.data ?? [],
            error: result.error?.message ?? null,
        });
    }, []);

    useEffect(() => {
        if (!activeOrganizationId) return;

        const organizationId = activeOrganizationId;
        let isMounted = true;

        async function load() {
            const result = await getOrganizationProjects(organizationId);

            if (!isMounted) return;

            setProjectState({
                organizationId,
                projects: result.data ?? [],
                error: result.error?.message ?? null,
            });
        }

        void load();

        return () => {
            isMounted = false;
        };
    }, [activeOrganizationId]);

    const handleCreateProject = useCallback(
        async ({ name, status, tasks }: NewProjectInput) => {
            if (!activeOrganizationId) {
                throw new Error("Select an organization first.");
            }

            const organizationId = activeOrganizationId;

            const result = await createProject({
                organizationId,
                name,
                status,
                tasks,
            });

            if (result.error) {
                throw result.error;
            }

            if (result.data) {
                setProjectState((current) => {
                    if (current?.organizationId !== organizationId) {
                        return current;
                    }

                    return {
                        ...current,
                        projects: [result.data!, ...current.projects],
                    };
                });
            }

            setIsCreateModalOpen(false);
        },
        [activeOrganizationId]
    );

    const handleOrganizationChange = (
        organization: (typeof organizations)[number]
    ) => {
        selectOrganization(organization);
    };

    const handleRetry = () => {
        if (activeOrganizationId) {
            void loadProjects(activeOrganizationId);
        }
    };

    return (
        <main className="mx-auto w-full max-w-7xl space-y-8">
            <section className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm text-gray-500">Workspace</p>
                    <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
                        Projects
                    </h1>
                    <p className="mt-2 text-sm text-gray-400">
                        Create and manage your organization&apos;s projects.
                    </p>
                </div>

                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
                    <OrganizationSwitcher
                        organizations={organizations}
                        activeOrganization={activeOrganization}
                        onSelectOrganization={handleOrganizationChange}
                        isLoading={isOrganizationLoading}
                    />

                    <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        disabled={
                            !activeOrganizationId ||
                            isOrganizationLoading
                        }
                        className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Create project
                    </button>
                </div>
            </section>

            <section>
                {isOrganizationLoading ? (
                    <div className="rounded-xl border border-white/10 bg-white/5 p-8 text-sm text-gray-400">
                        Loading organizations...
                    </div>
                ) : !activeOrganization ? (
                    <div className="rounded-xl border border-white/10 bg-white/5 p-8">
                        <h2 className="text-lg font-medium text-white">
                            No organization selected
                        </h2>
                        <p className="mt-2 text-sm text-gray-400">
                            Select or create an organization to manage its projects.
                        </p>
                    </div>
                ) : isProjectsLoading ? (
                    <div className="rounded-xl border border-white/10 bg-white/5 p-8 text-sm text-gray-400">
                        Loading projects...
                    </div>
                ) : projectError ? (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-500/20 bg-red-500/5 p-6"
                    >
                        <p className="text-sm text-red-300">
                            {projectError}
                        </p>
                        <button
                            type="button"
                            onClick={handleRetry}
                            className="mt-4 text-sm font-medium text-white underline underline-offset-4"
                        >
                            Try again
                        </button>
                    </div>
                ) : projects.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 bg-white/2 px-6 py-16 text-center">
                        <h2 className="text-lg font-medium text-white">
                            No projects yet
                        </h2>
                        <p className="mx-auto mt-2 max-w-md text-sm text-gray-400">
                            Create your first project to start organizing work in this organization.
                        </p>
                        <button
                            type="button"
                            onClick={() => setIsCreateModalOpen(true)}
                            className="mt-6 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-gray-200"
                        >
                            Create your first project
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="mb-5 flex items-center justify-between">
                            <h2 className="text-lg font-medium text-white">
                                All projects
                            </h2>
                            <p className="text-sm text-gray-500">
                                {projects.length}{" "}
                                {projects.length === 1 ? "project" : "projects"}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {projects.map((project) => (
                                <ProjectCard
                                    key={project.id}
                                    name={project.name}
                                    status={project.status}
                                    tasks={project.tasks}
                                />
                            ))}
                        </div>
                    </>
                )}
            </section>

            {isCreateModalOpen && (
                <CreateProjectModal
                    onClose={() => setIsCreateModalOpen(false)}
                    onCreateProject={handleCreateProject}
                />
            )}
        </main>
    );
}