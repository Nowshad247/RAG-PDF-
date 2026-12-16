import { generatePageMetadata, RootPage } from "@payloadcms/next/views"
import config from "../../../../payload.config"
import { importMap } from "../../importMap"

export const generateMetadata = ({ params, searchParams }: any) =>
  generatePageMetadata({ config, importMap, params, searchParams })

export default function Page(props: any) {
  return <RootPage config={config} importMap={importMap} {...props} />
}
