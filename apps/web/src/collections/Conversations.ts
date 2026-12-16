import type { CollectionConfig } from "payload"

export const Conversations: CollectionConfig = {
  slug: "conversations",
  access: {
    read: ({ req: { user } }) => user?.role === "admin" ? true : { user: { equals: user?.id } },
  },
  fields: [
    { name: "user", type: "relationship", relationTo: "users", required: true },
    { name: "document", type: "relationship", relationTo: "documents", required: true },
    { name: "title", type: "text", required: true },
  ],
}
