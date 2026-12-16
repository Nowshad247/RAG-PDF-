import type { CollectionConfig } from "payload"

export const Messages: CollectionConfig = {
  slug: "messages",
  access: {
    read: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    { name: "conversation", type: "relationship", relationTo: "conversations", required: true },
    { name: "role", type: "select", required: true, options: ["user", "assistant"] },
    { name: "content", type: "textarea", required: true },
    { name: "sources", type: "json" },
  ],
}
