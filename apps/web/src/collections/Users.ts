import type { CollectionConfig } from "payload"

export const Users: CollectionConfig = {
  slug: "users",
  auth: true,
  admin: { useAsTitle: "email" },
  access: {
    read: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    { name: "name", type: "text" },
    { name: "role", type: "select", defaultValue: "user", required: true, options: ["admin", "user"] },
  ],
}
