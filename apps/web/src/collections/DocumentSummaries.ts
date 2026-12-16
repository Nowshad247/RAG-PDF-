import type { CollectionConfig } from "payload"

export const DocumentSummaries: CollectionConfig = {
  slug: "document-summaries",
  access: {
    read: ({ req: { user } }) => user?.role === "admin" ? true : { user: { equals: user?.id } },
  },
  fields: [
    { name: "document", type: "relationship", relationTo: "documents", required: true },
    { name: "user", type: "relationship", relationTo: "users", required: true },
    { name: "summary", type: "textarea", required: true },
    { name: "keyPoints", type: "json" },
    { name: "model", type: "text" },
  ],
}
