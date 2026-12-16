import { buildConfig } from "payload"
import { postgresAdapter } from "@payloadcms/db-postgres"
import { lexicalEditor } from "@payloadcms/richtext-lexical"

import { Users } from "./collections/Users"
import { Documents } from "./collections/Documents"
import { DocumentSummaries } from "./collections/DocumentSummaries"
import { Conversations } from "./collections/Conversations"
import { Messages } from "./collections/Messages"

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || "replace_with_a_long_random_secret",
  serverURL: process.env.APP_URL || "http://localhost:3000",
  admin: { user: "users" },
  editor: lexicalEditor(),
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI },
  }),
  collections: [Users, Documents, DocumentSummaries, Conversations, Messages],
})
