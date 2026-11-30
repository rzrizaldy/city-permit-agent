import type { CollectionConfig } from 'payload'

/**
 * Compatibility registration for existing app-user records.
 * The demo exposes no signup, login, or user-facing account workflow.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    hidden: true,
    useAsTitle: 'email',
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    maxLoginAttempts: 8,
    lockTime: 10 * 60 * 1000,
  },
  access: {
    admin: () => false,
    create: () => false,
    read: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [{ name: 'name', type: 'text', required: true, maxLength: 120 }],
}
