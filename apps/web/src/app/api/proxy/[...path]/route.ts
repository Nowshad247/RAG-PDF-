import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(request, await params)
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(request, await params)
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(request, await params)
}

async function proxy(request: NextRequest, { path }: { path: string[] }) {
  const apiUrl = process.env.API_URL || "http://localhost:8000"
  const url = `${apiUrl}/api/${path.join("/")}`
  const token = request.cookies.get("payload-token")?.value
  const headers = new Headers()
  if (token) headers.set("Authorization", `Bearer ${token}`)

  const contentType = request.headers.get("content-type")
  if (contentType) headers.set("content-type", contentType)

  const response = await fetch(url, {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "DELETE" ? undefined : await request.arrayBuffer(),
  })

  const text = await response.text()
  return new NextResponse(text, {
    status: response.status,
    headers: { "content-type": response.headers.get("content-type") || "application/json" },
  })
}
