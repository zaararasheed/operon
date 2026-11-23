"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useOrganization } from "@/hooks/useOrganization";

const ACTIVE_ORGANIZATION_STORAGE_KEY =
    "operon.activeOrganizationId";

type OrganizationContextValue =
    ReturnType<typeof useOrganization>;

const OrganizationContext =
    createContext<OrganizationContextValue | null>(null);

export function OrganizationProvider({
                                       children,
                                     }: {
  children: ReactNode;
}) {
  const organization = useOrganization();

  const restorationStarted = useRef(false);

  const [selectionRestored, setSelectionRestored] =
      useState(false);

  // Restore the previously selected organization once
  // the user's organization list has loaded.
  useEffect(() => {
    if (
        organization.isLoading ||
        restorationStarted.current
    ) {
      return;
    }

    restorationStarted.current = true;

    try {
      const savedOrganizationId =
          window.localStorage.getItem(
              ACTIVE_ORGANIZATION_STORAGE_KEY
          );

      if (savedOrganizationId) {
        const savedOrganization =
            organization.organizations.find(
                (item) => item.id === savedOrganizationId
            );

        if (savedOrganization) {
          organization.selectOrganization(
              savedOrganization
          );
        } else {
          window.localStorage.removeItem(
              ACTIVE_ORGANIZATION_STORAGE_KEY
          );
        }
      }
    } catch (error) {
      console.error(
          "Unable to restore active organization:",
          error
      );
    }

    setSelectionRestored(true);
  }, [
    organization.isLoading,
    organization.organizations,
    organization.selectOrganization,
  ]);

  // Persist the selected organization after restoration.
  useEffect(() => {
    if (!selectionRestored) {
      return;
    }

    try {
      if (organization.activeOrganization) {
        window.localStorage.setItem(
            ACTIVE_ORGANIZATION_STORAGE_KEY,
            organization.activeOrganization.id
        );
      } else {
        window.localStorage.removeItem(
            ACTIVE_ORGANIZATION_STORAGE_KEY
        );
      }
    } catch (error) {
      console.error(
          "Unable to persist active organization:",
          error
      );
    }
  }, [
    organization.activeOrganization,
    selectionRestored,
  ]);

  return (
      <OrganizationContext.Provider value={organization}>
        {children}
      </OrganizationContext.Provider>
  );
}

export function useSharedOrganization() {
  const context = useContext(OrganizationContext);

  if (!context) {
    throw new Error(
        "useSharedOrganization must be used within OrganizationProvider."
    );
  }

  return context;
}
