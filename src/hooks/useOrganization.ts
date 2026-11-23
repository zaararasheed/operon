"use client";

import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    createOrganization,
    getCurrentUserOrganizations,
} from "@/lib/organizations";

import type { Organization } from "@/types/organization";

export function useOrganization() {
    const [organizations, setOrganizations] =
        useState<Organization[]>([]);

    const [activeOrganization, setActiveOrganization] =
        useState<Organization | null>(null);

    const [isLoading, setIsLoading] =
        useState(true);

    const [error, setError] =
        useState<Error | null>(null);

    const loadOrganizations = useCallback(
        async () => {
            setIsLoading(true);
            setError(null);

            const {
                data,
                error: fetchError,
            } =
                await getCurrentUserOrganizations();

            if (fetchError) {
                setError(fetchError);
                setOrganizations([]);
                setActiveOrganization(null);
                setIsLoading(false);
                return;
            }

            const nextOrganizations =
                data ?? [];

            setOrganizations(
                nextOrganizations
            );

            setActiveOrganization(
                nextOrganizations[0] ?? null
            );

            setIsLoading(false);
        },
        []
    );

    const createNewOrganization = useCallback(
        async (name: string) => {
            setError(null);

            const {
                data,
                error: createError,
            } =
                await createOrganization(name);

            if (createError) {
                setError(createError);
                return null;
            }

            if (!data) {
                const unexpectedError =
                    new Error(
                        "Organization was created but no organization was returned."
                    );

                setError(unexpectedError);

                return null;
            }

            setOrganizations(
                (current) => [
                    ...current,
                    data,
                ]
            );

            setActiveOrganization(data);

            return data;
        },
        []
    );

    const selectOrganization = useCallback(
        (organization: Organization) => {
            setActiveOrganization(
                organization
            );
        },
        []
    );

    useEffect(() => {
        let isMounted = true;

        const initializeOrganizations =
            async () => {
                const {
                    data,
                    error: fetchError,
                } =
                    await getCurrentUserOrganizations();

                if (!isMounted) {
                    return;
                }

                if (fetchError) {
                    setError(fetchError);
                    setOrganizations([]);
                    setActiveOrganization(null);
                    setIsLoading(false);
                    return;
                }

                const nextOrganizations =
                    data ?? [];

                setOrganizations(
                    nextOrganizations
                );

                setActiveOrganization(
                    nextOrganizations[0] ?? null
                );

                setIsLoading(false);
            };

        void initializeOrganizations();

        return () => {
            isMounted = false;
        };
    }, []);

    return {
        organizations,
        activeOrganization,
        isLoading,
        error,
        loadOrganizations,
        createNewOrganization,
        selectOrganization,
    };
}