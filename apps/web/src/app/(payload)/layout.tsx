import type { ReactNode } from "react"
import { RootLayout } from "@payloadcms/next/layouts"
import config from "../../payload.config"
import { importMap } from "./importMap"

export default function PayloadLayout({ children }: { children: ReactNode }) {
  return <RootLayout config={config} importMap={importMap}>{children}</RootLayout>
}
