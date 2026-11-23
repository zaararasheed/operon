export type OrganizationRole =
    | "owner"
    | "admin"
    | "member";

export type Organization = {
    id: string;
    name: string;
    owner_id: string;
    created_at: string;
};

export type OrganizationMember = {
    id: string;
    organization_id: string;
    user_id: string;
    role: OrganizationRole;
    created_at: string;
};