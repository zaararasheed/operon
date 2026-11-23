"use client";

import { useEffect, useState } from "react";

import StatCard from "@/components/dashboard/StatCard";
import ProjectCard from "@/components/dashboard/ProjectCard";
import CreateProjectModal from "@/components/dashboard/CreateProjectModal";

import OrganizationSwitcher from "@/components/organization/OrganizationSwitcher";
import CreateOrganizationModal from "@/components/organization/CreateOrganizationModal";

import { useSharedOrganization } from "@/context/OrganizationContext";

import {
    createProject,
    getOrganizationProjects,
    type Project,
} from "@/lib/projects";

import {
    getOrganizationMembers,
} from "@/lib/members";

export default function DashboardPage() {
    const {
        organizations,
        activeOrganization,
        isLoading: isLoadingOrganization,
        error: organizationError,
        selectOrganization,
        createNewOrganization,
    } = useSharedOrganization();

    const [projects, setProjects] = useState<Project[]>([]);
    const [memberCount, setMemberCount] = useState<number | null>(null);

    const [isLoadingProjects, setIsLoadingProjects] = useState(true);
    const [isLoadingMembers, setIsLoadingMembers] = useState(true);

    const [projectError, setProjectError] = useState<Error | null>(null);
    const [memberError, setMemberError] = useState<Error | null>(null);

    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [isOrganizationModalOpen, setIsOrganizationModalOpen] = useState(false);

    const [organizationCreationError, setOrganizationCreationError] =
        useState<Error | null>(null);

    // Load projects for the selected organization.
    useEffect(() => {
        let isMounted = true;

        const loadProjects = async () => {
            if (!activeOrganization) {
                if (isMounted) {
                    setProjects([]);
                    setProjectError(null);
                    setIsLoadingProjects(false);
                }
                return;
            }

            setIsLoadingProjects(true);

            const { data, error } = await getOrganizationProjects(
                activeOrganization.id
            );

            if (!isMounted) return;

            if (error) {
                setProjects([]);
                setProjectError(error);
            } else {
                setProjects(data ?? []);
                setProjectError(null);
            }

            setIsLoadingProjects(false);
        };

        void loadProjects();

        return () => {
            isMounted = false;
        };
    }, [activeOrganization]);

    // Load actual membership count for the selected organization.
    useEffect(() => {
        let isMounted = true;

        const loadMembers = async () => {
            if (!activeOrganization) {
                if (isMounted) {
                    setMemberCount(null);
                    setMemberError(null);
                    setIsLoadingMembers(false);
                }
                return;
            }

            setIsLoadingMembers(true);
            setMemberError(null);

            const { data, error } = await getOrganizationMembers(
                activeOrganization.id
            );

            if (!isMounted) return;

            if (error) {
                setMemberCount(null);
                setMemberError(error);
            } else {
                setMemberCount(data?.length ?? 0);
            }

            setIsLoadingMembers(false);
        };

        void loadMembers();

        return () => {
            isMounted = false;
        };
    }, [activeOrganization]);

    const handleCreateProject = async (
        project: {
            name: string;
            status: string;
            tasks: number;
        }
    ) => {
        if (!activeOrganization) {
            const error = new Error("No active organization selected.");
            setProjectError(error);
            throw error;
        }

        const { data, error } = await createProject({
            organizationId: activeOrganization.id,
            name: project.name,
            status: project.status,
            tasks: project.tasks,
        });

        if (error) {
            setProjectError(error);
            throw error;
        }

        if (!data) {
            const resultError = new Error(
                "Project was created but no project was returned."
            );

            setProjectError(resultError);
            throw resultError;
        }

        setProjects((current) => [data, ...current]);
        setProjectError(null);
        setIsProjectModalOpen(false);
    };

    const handleSelectOrganization = (
        organization: Parameters<typeof selectOrganization>[0]
    ) => {
        setProjects([]);
        setMemberCount(null);

        setProjectError(null);
        setMemberError(null);

        setIsLoadingProjects(true);
        setIsLoadingMembers(true);

        selectOrganization(organization);
    };

    const handleCreateOrganization = async (name: string) => {
        setOrganizationCreationError(null);

        const organization = await createNewOrganization(name);

        if (!organization) {
            setOrganizationCreationError(
                new Error("Unable to create the organization.")
            );
            return null;
        }

        setIsOrganizationModalOpen(false);
        setOrganizationCreationError(null);

        return organization;
    };

    const inProgressProjects = projects.filter(
        (project) =>
            project.status.trim().toLowerCase() === "in progress"
    ).length;

    const stats = [
        {
            title: "Total Projects",
            value: isLoadingProjects ? "—" : String(projects.length),
        },
        {
            title: "In Progress",
            value: isLoadingProjects ? "—" : String(inProgressProjects),
        },
        {
            title: "Team Members",
            value: isLoadingMembers || memberCount === null
                ? "—"
                : String(memberCount),
        },
    ];

    return (
        <div className="mx-auto w-full max-w-7xl space-y-8 sm:space-y-10">

            {/* Dashboard heading */}
            <section className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-500">
                        Organization overview
                    </p>

                    <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                        Dashboard
                    </h1>

                    <p className="mt-2 text-sm text-gray-400 sm:text-base">
                        Welcome to Operon.
                    </p>
                </div>

                <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
                    <OrganizationSwitcher
                        organizations={organizations}
                        activeOrganization={activeOrganization}
                        onSelectOrganization={handleSelectOrganization}
                        isLoading={isLoadingOrganization}
                    />

                    <button
                        type="button"
                        onClick={() => {
                            setOrganizationCreationError(null);
                            setIsOrganizationModalOpen(true);
                        }}
                        className="rounded-lg border border-white/10 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/5"
                    >
                        New Organization
                    </button>
                </div>
            </section>

            {/* Summary statistics */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {stats.map((stat) => (
                    <StatCard
                        key={stat.title}
                        title={stat.title}
                        value={stat.value}
                    />
                ))}
            </section>

            {/* Projects overview */}
            <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-semibold sm:text-2xl">
                            Projects
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            Projects belonging to this organization.
                        </p>
                    </div>

                    {activeOrganization && (
                        <button
                            type="button"
                            onClick={() => setIsProjectModalOpen(true)}
                            className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-gray-200"
                        >
                            New Project
                        </button>
                    )}
                </div>

                {organizationError && (
                    <div
                        role="alert"
                        className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
                    >
                        {organizationError.message}
                    </div>
                )}

                {projectError && (
                    <div
                        role="alert"
                        className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
                    >
                        {projectError.message}
                    </div>
                )}

                {isLoadingProjects ? (
                    <div className="rounded-xl border border-white/10 bg-white/3 p-8 text-sm text-gray-400">
                        Loading projects...
                    </div>
                ) : projects.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-white/3 px-6 py-12 text-center">
                        <h3 className="font-semibold text-white">
                            No projects yet
                        </h3>

                        <p className="mt-2 text-sm text-gray-400">
                            Create your first project to get started.
                        </p>
                    </div>
                ) : (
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
                )}
            </section>

            {memberError && (
                <p role="alert" className="text-sm text-red-400">
                    Unable to load team member count: {memberError.message}
                </p>
            )}

            {/* Modals */}
            {isProjectModalOpen && activeOrganization && (
                <CreateProjectModal
                    onClose={() => setIsProjectModalOpen(false)}
                    onCreateProject={handleCreateProject}
                />
            )}

            {isOrganizationModalOpen && (
                <CreateOrganizationModal
                    onClose={() => setIsOrganizationModalOpen(false)}
                    onCreateOrganization={handleCreateOrganization}
                    isLoading={isLoadingOrganization}
                    error={organizationCreationError}
                />
            )}
        </div>
    );
}