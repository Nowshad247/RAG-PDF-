"use client"

import { FormEvent, useEffect, useState } from "react"

type DocumentItem = {
  id: string
  title: string
  original_file_name: string
  status: string
  file_size: number
  page_count: number
  error_message?: string
}

type Source = { page_number: number }

type Message = { role: "user" | "assistant"; content: string; sources?: Source[] }

export default function Home() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [selected, setSelected] = useState<DocumentItem | null>(null)
  const [summary, setSummary] = useState("")
  const [question, setQuestion] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function loadDocuments() {
    const response = await fetch("/api/proxy/documents")
    if (response.status === 401) {
      setAuthed(false)
      return
    }
    if (!response.ok) throw new Error("Could not load documents")
    setAuthed(true)
    setDocuments(await response.json())
  }

  useEffect(() => {
    loadDocuments().catch((err) => setError(err.message))
  }, [])

  async function authenticate(mode: "login" | "register", event: FormEvent) {
    event.preventDefault()
    setError("")
    const response = await fetch(`/api/users/${mode}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, name: email.split("@")[0], role: "user" }),
    })
    if (!response.ok) {
      setError((await response.json()).errors?.[0]?.message || "Authentication failed")
      return
    }
    setAuthed(true)
    await loadDocuments()
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const input = form.elements.namedItem("pdf") as HTMLInputElement
    if (!input.files?.length) return
    setBusy(true)
    setError("")
    const body = new FormData()
    body.append("file", input.files[0])
    const response = await fetch("/api/proxy/documents/upload", { method: "POST", body })
    if (!response.ok) setError((await response.json()).detail || "Upload failed")
    else await loadDocuments()
    setBusy(false)
    form.reset()
  }

  async function selectDocument(document: DocumentItem) {
    setSelected(document)
    setSummary("")
    setMessages([])
    if (document.status === "completed") {
      const response = await fetch(`/api/proxy/documents/${document.id}/summary`)
      if (response.ok) setSummary((await response.json()).summary)
    }
  }

  async function ask(event: FormEvent) {
    event.preventDefault()
    if (!selected || !question.trim()) return
    setBusy(true)
    setError("")
    const response = await fetch(`/api/proxy/documents/${selected.id}/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question }),
    })
    if (!response.ok) {
      setError((await response.json()).detail || "Could not answer")
      setBusy(false)
      return
    }
    const data = await response.json()
    setMessages((items) => [...items, { role: "user", content: question }, { role: "assistant", content: data.answer, sources: data.sources }])
    setQuestion("")
    setBusy(false)
  }

  async function deleteDocument(document: DocumentItem) {
    if (!confirm(`Delete ${document.original_file_name}?`)) return
    await fetch(`/api/proxy/documents/${document.id}`, { method: "DELETE" })
    setSelected(null)
    await loadDocuments()
  }

  if (authed === false) {
    return (
      <main className="auth-shell">
        <section>
          <p className="eyebrow">Private document workspace</p>
          <h1>PDF Summary Chat</h1>
          <form onSubmit={(event) => authenticate("login", event)}>
            <label>Email<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required /></label>
            <label>Password<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required /></label>
            {error && <p className="error">{error}</p>}
            <div className="auth-actions">
              <button className="primary" type="submit">Sign in</button>
              <button type="button" onClick={(event) => authenticate("register", event)}>Create account</button>
            </div>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="workspace">
      <header>
        <div><p className="eyebrow">Document workspace</p><h1>PDF Summary Chat</h1></div>
        <a href="/admin">Admin</a>
      </header>

      {error && <p className="error global">{error}</p>}

      <div className="layout">
        <aside>
          <div className="panel-heading"><h2>Library</h2><span>{documents.length}</span></div>
          <form className="upload" onSubmit={upload}>
            <input name="pdf" type="file" accept="application/pdf,.pdf" required />
            <button className="primary" disabled={busy}>{busy ? "Uploading" : "Upload PDF"}</button>
          </form>
          <div className="documents">
            {documents.map((document) => (
              <button key={document.id} className={`document ${selected?.id === document.id ? "active" : ""}`} onClick={() => selectDocument(document)}>
                <span className="document-title">{document.title}</span>
                <span className={`status ${document.status}`}>{document.status}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="reader">
          {!selected ? (
            <div className="empty"><h2>Select a PDF</h2><p>Upload or choose a document to view its summary and chat.</p></div>
          ) : (
            <>
              <div className="document-head">
                <div><p className="eyebrow">{selected.page_count} pages</p><h2>{selected.title}</h2></div>
                <button className="danger" onClick={() => deleteDocument(selected)}>Delete</button>
              </div>
              {selected.status === "failed" && <p className="error">{selected.error_message}</p>}
              {selected.status !== "completed" && <p className="status-note">Processing status: {selected.status}</p>}
              {summary && <article className="summary"><h3>Summary</h3><p>{summary}</p></article>}

              {selected.status === "completed" && (
                <div className="chat">
                  <div className="messages">
                    {messages.map((message, index) => (
                      <article key={index} className={`message ${message.role}`}>
                        <p>{message.content}</p>
                        {message.sources?.length ? <div className="sources">Sources: {message.sources.map((source) => `Page ${source.page_number}`).join(", ")}</div> : null}
                      </article>
                    ))}
                  </div>
                  <form className="question" onSubmit={ask}>
                    <textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about this PDF" />
                    <button className="primary" disabled={busy}>{busy ? "Answering" : "Ask"}</button>
                  </form>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <style jsx>{`
        .auth-shell { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
        .auth-shell section { width: min(420px, 100%); background: var(--panel); border: 1px solid var(--line); padding: 36px; }
        h1, h2, h3, p { margin-top: 0; }
        h1 { font-size: clamp(32px, 5vw, 52px); margin-bottom: 24px; }
        .eyebrow { color: var(--muted); text-transform: uppercase; font-size: 12px; letter-spacing: 2px; }
        form label { display: grid; gap: 8px; margin-bottom: 16px; }
        input, textarea { width: 100%; border: 1px solid var(--line); background: #fff; padding: 12px; color: var(--ink); }
        button, .auth-shell a { border: 1px solid var(--line); background: var(--panel); color: var(--ink); padding: 10px 14px; }
        .primary { background: var(--green); border-color: var(--green); color: white; }
        .danger { color: #9a3838; }
        .auth-actions { display: flex; gap: 8px; }
        .error { color: #9a3838; }
        .workspace { min-height: 100vh; }
        header { height: 92px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--line); padding: 16px 28px; background: rgba(255,253,247,.78); }
        header h1 { font-size: 28px; margin: 4px 0 0; }
        header a { text-decoration: none; }
        .global { margin: 12px 28px 0; }
        .layout { display: grid; grid-template-columns: 300px minmax(0, 1fr); min-height: calc(100vh - 92px); }
        aside { border-right: 1px solid var(--line); padding: 20px; }
        .panel-heading, .document-head { display: flex; justify-content: space-between; align-items: center; }
        .panel-heading h2 { margin: 0; }
        .upload { display: grid; gap: 8px; margin: 18px 0; }
        .documents { display: grid; gap: 6px; }
        .document { width: 100%; min-height: 74px; text-align: left; display: grid; align-content: center; gap: 7px; }
        .document.active { border-left: 4px solid var(--green); background: #edf3ed; }
        .document-title { font-weight: 700; }
        .status { width: fit-content; text-transform: uppercase; color: var(--muted); font-size: 11px; letter-spacing: 1px; }
        .status.completed { color: var(--green); }
        .status.failed { color: #9a3838; }
        .reader { padding: 28px; max-width: 980px; width: 100%; margin: 0 auto; }
        .empty { margin-top: 20vh; text-align: center; color: var(--muted); }
        .document-head h2 { font-size: 30px; }
        .status-note { color: var(--amber); }
        .summary { border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: 22px 0; line-height: 1.65; }
        .chat { margin-top: 24px; }
        .messages { display: grid; gap: 12px; min-height: 180px; }
        .message { max-width: 82%; padding: 14px 16px; border: 1px solid var(--line); background: var(--panel); }
        .message p { margin: 0; line-height: 1.55; }
        .message.user { justify-self: end; background: #edf3ed; }
        .sources { margin-top: 10px; color: var(--muted); font-size: 12px; }
        .question { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: 8px; margin-top: 18px; }
        .question textarea { min-height: 84px; resize: vertical; }
        @media (max-width: 760px) {
          .layout { grid-template-columns: 1fr; }
          aside { border-right: 0; border-bottom: 1px solid var(--line); }
          .reader { padding: 20px; }
          .message { max-width: 94%; }
          .question { grid-template-columns: 1fr; }
        }
      `}</style>
    </main>
  )
}
