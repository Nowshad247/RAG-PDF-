import type { CollectionConfig } from "payload"

export const Documents: CollectionConfig = {
  slug: "documents",
  admin: { useAsTitle: "title" },
  access: {
    read: ({ req: { user } }) => user?.role === "admin" ? true : { user: { equals: user?.id } },
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => user?.role === "admin" ? true : { user: { equals: user?.id } },
    delete: ({ req: { user } }) => user?.role === "admin" ? true : { user: { equals: user?.id } },
  },
  fields: [
    { name: "user", type: "relationship", relationTo: "users", required: true },
    { name: "title", type: "text", required: true },
    { name: "originalFileName", type: "text", required: true },
    { name: "filePath", type: "text", required: true },
    { name: "mimeType", type: "text", required: true },
    { name: "fileSize", type: "number", required: true },
    { name: "pageCount", type: "number", defaultValue: 0 },
    { name: "status", type: "select", defaultValue: "uploaded", options: ["uploaded", "queued", "processing", "completed", "failed"] },
    { name: "errorMessage", type: "textarea" },
  ],
}
