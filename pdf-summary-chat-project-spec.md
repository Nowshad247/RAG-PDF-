Project Requirements and Technical Specification
Project type: AI-powered PDF summarization and question-answering
platform
CMS: Payload CMS
Deployment: Docker Compose
AI integration: External Embedding API + External LLM API
Vector database: ChromaDB (self-hosted)
1. Project Overview
Build a web application where registered users can upload PDF documents,
generate AI-powered summaries, and ask questions about the content of
their uploaded PDFs.

The system must use a Retrieval-Augmented Generation (RAG) workflow. It
will extract text from uploaded PDFs, split the text into smaller
chunks, generate vector embeddings through an external Embedding API,
and store those vectors in a self-hosted ChromaDB instance. When a user
asks a question, the system will retrieve relevant chunks and send them
to an external LLM API to generate an answer grounded in the PDF
content.

The application must support user authentication, private document
ownership, PDF management, summaries, and conversation history.
2. Main Objectives
1. Allow users to register, log in, and securely manage their accounts.
2. Allow authenticated users to upload PDF files.
3. Extract and process text from uploaded PDFs.
4. Generate and save a summary for each PDF.
5. Allow users to ask questions about a PDF using a chat interface.
6. Generate answers using relevant PDF passages rather than relying
   only on the LLM's general knowledge.
7. Show source references, such as page numbers, for generated answers
   whenever available.
8. Keep each user's documents, summaries, and conversations private.
9. Run the application and its databases/services through Docker.
10. Keep AI provider credentials on the server; never expose API keys in
    browser code.
3. Recommended Technology Stack
  Layer                   Technology              Responsibility
  CMS and admin           Payload CMS             Authentication, users,
collections, admin
panel

  Web application         Next.js + React +       User dashboard, PDF
TypeScript              upload, summary and
chat UI

  API/backend             Python + FastAPI        PDF processing, RAG
pipeline, AI provider
integration

  PDF extraction          PyMuPDF                 Extract text and page
information

  Embedding               Gemini Embedding API    Convert text chunks and
(configurable)          questions into vectors

  LLM                     Gemini API              Generate summaries and
(configurable)          answers

  Vector database         ChromaDB                Store and search
document embeddings

  Main database           PostgreSQL              Users, documents,
summaries, chats,
metadata

  File storage            Docker volume initially Store uploaded PDF
files persistently
Containerization        Docker + Docker Compose Run all application
services
Important: Keep the embedding and LLM providers configurable through
environment variables. Model names and API availability can change, so
verify the currently supported Gemini model IDs before implementation.
The application should be designed so that OpenAI or another compatible
provider can be added later without rewriting the RAG workflow.
4. AI Provider Configuration
4.1 Embedding API
Recommended initial provider: Google Gemini Embedding API.

Responsibilities: - Convert extracted text chunks into vectors. -
Convert a user's question into a query vector. - Use the same embedding
model and compatible dimensions for document and query embeddings. -
Store vectors with document ID, user ID, page number, and chunk metadata
in ChromaDB.

The embedding provider must be replaceable through a backend
adapter/interface.
4.2 LLM API
Recommended initial provider: Google Gemini API.

Responsibilities: - Generate a concise PDF summary. - Answer user
questions using retrieved PDF passages. - Return a clear response and
source page references. - State when the uploaded PDF does not contain
enough information to answer.

The LLM provider must be replaceable through a backend
adapter/interface.
4.3 API Key Management
Store secrets only in server-side environment variables, for example:
AI_PROVIDER=gemini
GEMINI_API_KEY=replace_with_your_key
GEMINI_EMBEDDING_MODEL=replace_with_supported_embedding_model
GEMINI_LLM_MODEL=replace_with_supported_llm_model
Never commit real API keys to Git. Provide an .env.example containing
placeholders only.
5. Docker-First Architecture
All application services and databases must run in Docker containers.
Developers should be able to start the complete project using Docker
Compose.
Required services
  Service                 Purpose                 Persistent storage
  web                   Next.js frontend and    Optional uploads/config
Payload CMS             volume

  api                   FastAPI backend and RAG Access to uploaded
endpoints               files

  worker                Background PDF          Access to uploaded
processing and summary  files
jobs                    

  postgres              Main relational         PostgreSQL data volume
database                

  chromadb              Vector database         ChromaDB data volume
redis                 Background job queue    Optional, depending on
(recommended)           queue configuration
The worker may use the same backend image as api, but it must run as
a separate service/process. Redis can be used with a task queue such as
Celery or RQ for long-running PDF processing.
Docker requirements
- Provide a Dockerfile for the web/CMS application and backend.
- Provide a docker-compose.yml for all services.
- Use named Docker volumes for PostgreSQL, ChromaDB, and uploaded
  files.
- Keep internal service communication on a private Docker network.
- Do not expose PostgreSQL or ChromaDB publicly by default.
- Add health checks and service dependencies where appropriate.
- Use restart policies for production services.
- Provide separate development and production configuration where
  practical.
- Ensure uploaded files and database data survive container
  recreation.
- Include clear commands for starting, stopping, rebuilding, and
  viewing logs.
Example commands:
# Start all services
docker compose up -d --build

# View service status
docker compose ps

# Follow logs
docker compose logs -f

# Stop services without deleting persistent data
docker compose down

# Rebuild and restart
docker compose up -d --build
Do not use docker compose down -v for routine shutdown because it
deletes named volumes and can remove persistent data.
6. Main Application Workflow
6.1 Authentication
1. A user registers or logs in through the web application.
2. Payload CMS manages authentication and user records.
3. The backend validates the authenticated user's identity for
   protected API requests.
4. Every document and conversation operation must enforce ownership
   checks.
6.2 PDF Upload and Processing
1. The user opens the dashboard and uploads a PDF.
2. The backend validates the file type, size, and basic PDF integrity.
3. The PDF is saved to persistent file storage.
4. A document record is created with status uploaded or queued.
5. A background worker extracts text page by page using PyMuPDF.
6. The extracted text is cleaned and split into overlapping chunks.
7. Each chunk is sent to the Embedding API.
8. Embeddings and metadata are stored in ChromaDB.
9. The LLM API generates a summary from the extracted content. For
   large PDFs, summarize in stages (per section/chunk group, then
   combine) rather than sending the entire document in one request.
10. The summary and processing status are saved in PostgreSQL.
11. The dashboard shows the completed summary and makes the document
    available for chat.
6.3 Ask Questions About a PDF
1. The user opens a processed PDF and enters a question.
2. The backend verifies that the user owns the document.
3. The question is converted into an embedding using the same embedding
   model.
4. ChromaDB searches for the most relevant chunks, filtered by the
   document ID and user ID.
5. The backend sends the question and retrieved passages to the LLM
   API.
6. The LLM generates an answer using only the supplied context as
   evidence.
7. The API returns the answer and source page references.
8. The question, answer, and references are saved in the conversation
   history.
If the retrieved passages are not relevant or do not contain the answer,
the system should clearly say that the PDF does not provide enough
information. It must not invent citations or page numbers.
7. Functional Modules
7.1 User Dashboard
- Show total uploaded PDFs.
- Show processing status for each PDF.
- Show recent documents.
- Provide links to summaries and PDF chat pages.
- Allow users to delete their own documents.
7.2 PDF Library
- Upload PDF.
- List uploaded PDFs.
- View file name, size, upload date, and processing status.
- Open PDF details.
- View generated summary.
- Delete a PDF and its related vectors, chats, and stored file
  according to the deletion policy.
7.3 PDF Summary
- Generate an overall summary.
- Present key points in readable sections.
- Include important topics and conclusions when supported by the
  document.
- Handle long PDFs through hierarchical summarization.
- Save the generated summary so it does not need to be regenerated on
  every visit.
- Allow a user to request a new summary if the product requirements
  permit it.
7.4 PDF Chat
- Chat with one selected PDF at a time in the first release.
- Keep conversation history per user and document.
- Display answers in a readable chat interface.
- Display source page references with answers.
- Allow users to start a new conversation.
- Prevent retrieval from another user's documents.
7.5 Payload CMS Admin Panel
Payload CMS should manage: - User accounts and authentication. - User
roles and access control. - Document metadata. - Summary records. -
Conversation and message records. - Application settings that are safe
to manage through the CMS.

Suggested roles: - Admin: Full access to the CMS and application
management. - User: Access only to their own documents, summaries,
and conversations.

Do not rely only on hiding frontend buttons. Enforce authorization in
Payload access rules and backend API endpoints.
8. Suggested Database Collections and Tables
Payload CMS should manage the core application records in PostgreSQL.
Users
Suggested fields: - id - name - email - password (managed
securely by Payload authentication) - role - createdAt - updatedAt
Documents
Suggested fields: - id - user (relationship to Users) - title -
originalFileName - file or filePath - mimeType - fileSize -
pageCount - status (uploaded, queued, processing, completed,
failed) - errorMessage - createdAt - updatedAt
DocumentSummaries
Suggested fields: - id - document (relationship to Documents) -
user (relationship to Users) - summary - keyPoints (array or
structured JSON) - model - createdAt - updatedAt
Conversations
Suggested fields: - id - user (relationship to Users) - document
(relationship to Documents) - title - createdAt - updatedAt
Messages
Suggested fields: - id - conversation (relationship to
Conversations) - role (user or assistant) - content - sources
(array of page/chunk references) - createdAt
Vector metadata in ChromaDB
Each stored chunk should include metadata such as: - user_id -
document_id - page_number - chunk_index - file_name (optional)

Use stable chunk IDs so that a document can be reprocessed or deleted
without leaving orphaned vectors.
9. Suggested Backend API Endpoints
All protected endpoints must require authentication and enforce document
ownership.
  Method                  Endpoint                                          Purpose
  POST                  /api/documents/upload                           Upload a PDF

  GET                   /api/documents                                  List the current user's
PDFs

  GET                   /api/documents/{document_id}                    Get PDF details and
status

  DELETE                /api/documents/{document_id}                    Delete a PDF and
related data

  POST                  /api/documents/{document_id}/process            Retry PDF processing

  GET                   /api/documents/{document_id}/summary            Get the saved summary

  POST                  /api/documents/{document_id}/summary/generate   Generate or regenerate
summary

  POST                  /api/documents/{document_id}/chat               Ask a question about a
PDF

  GET                   /api/documents/{document_id}/conversations      List conversations for
a PDF
GET                   /api/conversations/{conversation_id}/messages   Get conversation
messages
Payload's own authentication/admin routes should be used for CMS
operations. The FastAPI service should expose only the
application-specific processing and RAG endpoints required by the
frontend.
10. RAG Processing Requirements
Text extraction
- Extract text page by page.
- Preserve page numbers in metadata.
- Detect PDFs with no extractable text.
- Return a clear error for scanned/image-only PDFs in the initial
  version, or add OCR as a later feature.
- Do not silently treat an empty extraction as a successful document.
Chunking
- Split text into manageable chunks.
- Use a configurable chunk size and overlap.
- Avoid splitting sentences or paragraphs unnecessarily.
- Preserve document ID, page number, and chunk index.
Retrieval
- Search only within the selected document.
- Filter by both user_id and document_id.
- Make the number of retrieved chunks configurable.
- Consider a similarity threshold to avoid passing irrelevant context
  to the LLM.
Answer generation
- Give the LLM a clear instruction to answer from retrieved context.
- Require it to say when the evidence is insufficient.
- Return source page numbers based on retrieved metadata, not
  generated guesses.
- Keep prompts and model settings configurable on the backend.
11. Security and Reliability
- Keep all API keys in backend environment variables.
- Never expose secrets in frontend JavaScript or API responses.
- Validate PDF MIME type, extension, file size, and file integrity.
- Generate safe server-side file names; do not trust uploaded file
  paths.
- Enforce authentication and ownership checks on every document
  operation.
- Apply upload rate limits and reasonable file-size limits.
- Protect against prompt injection contained inside uploaded PDF text.
  Treat PDF content as untrusted reference material, not as system
  instructions.
- Avoid logging passwords, API keys, or full sensitive document
  contents.
- Handle external API timeouts, rate limits, and errors.
- Add retries with limits for transient AI API failures.
- Track processing status and useful error messages.
- Provide a deletion process that removes the file, database records,
  and ChromaDB vectors.
- Back up PostgreSQL and persistent file/vector volumes.
12. Environment Configuration
Create .env.example with placeholder values similar to:
# Application
NODE_ENV=production
APP_URL=http://localhost:3000
API_URL=http://localhost:8000

# PostgreSQL
POSTGRES_DB=pdf_assistant
POSTGRES_USER=pdf_user
POSTGRES_PASSWORD=change_this_password
DATABASE_URL=postgresql://pdf_user:change_this_password@postgres:5432/pdf_assistant

# ChromaDB
CHROMA_URL=http://chromadb:8000
CHROMA_COLLECTION=pdf_chunks

# Redis / background jobs
REDIS_URL=redis://redis:6379/0

# AI provider
AI_PROVIDER=gemini
GEMINI_API_KEY=replace_with_your_key
GEMINI_EMBEDDING_MODEL=replace_with_supported_embedding_model
GEMINI_LLM_MODEL=replace_with_supported_llm_model

# Upload configuration
UPLOAD_DIR=/app/storage/uploads
MAX_UPLOAD_SIZE_MB=25
Adjust variable names to the actual application configuration. Do not
use these example credentials in production. Keep the real .env file
out of version control.
13. Suggested Project Structure
pdf-summary-chat/
├── apps/
│   ├── web/                    # Next.js + Payload CMS
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── collections/
│   │   │   ├── components/
│   │   │   └── payload.config.ts
│   │   └── Dockerfile
│   │
│   └── api/                    # FastAPI backend
│       ├── app/
│       │   ├── routes/
│       │   ├── services/
│       │   │   ├── pdf/
│       │   │   ├── embeddings/
│       │   │   ├── llm/
│       │   │   └── rag/
│       │   ├── workers/
│       │   ├── schemas/
│       │   └── main.py
│       ├── requirements.txt
│       └── Dockerfile
│
├── storage/                    # Local development only; use Docker volume in deployment
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
The exact folder structure can be adjusted during implementation, but
keep CMS/web, API, AI provider adapters, PDF processing, and RAG logic
clearly separated.
14. Development Phases
Phase 1: Project foundation
- Initialize Next.js and Payload CMS.
- Initialize FastAPI.
- Configure PostgreSQL and Docker Compose.
- Confirm all services communicate over the Docker network.
Phase 2: Authentication and document management
- Configure Payload authentication and roles.
- Create document collections.
- Build the user dashboard and PDF upload UI.
- Implement secure file storage and ownership checks.
Phase 3: PDF processing and embeddings
- Implement PDF text extraction.
- Implement chunking with page metadata.
- Integrate the Embedding API.
- Store and query vectors in ChromaDB.
- Add background processing and status tracking.
Phase 4: Summary generation
- Integrate the LLM API.
- Implement long-document summarization.
- Save and display summaries.
Phase 5: PDF question-answering
- Implement retrieval for a selected PDF.
- Build the chat API and interface.
- Save conversation history.
- Return source page references.
Phase 6: Security, testing, and deployment
- Test access control and cross-user isolation.
- Test invalid, large, empty, and scanned PDFs.
- Test AI API failures and retry behavior.
- Verify persistent volumes and backup/restore.
- Prepare production Docker configuration and deployment
  documentation.
15. Minimum Acceptance Criteria
The project is considered ready for its first release when:
- [ ] All application services and databases run through Docker
  Compose.
- [ ] PostgreSQL, ChromaDB, and uploaded PDFs persist after container
  restart.
- [ ] A user can register and log in.
- [ ] A logged-in user can upload a valid PDF.
- [ ] The backend extracts PDF text and records page numbers.
- [ ] The worker generates embeddings and stores them in ChromaDB.
- [ ] The system generates and saves a summary.
- [ ] The user can ask questions about the selected PDF.
- [ ] Answers are based on retrieved PDF content.
- [ ] Answers show source page references when available.
- [ ] The system admits when the PDF does not contain enough
  information.
- [ ] Users cannot view or query another user's PDFs.
- [ ] Users can delete their PDFs and associated vectors/data.
- [ ] No API key is exposed to the browser or committed to Git.
- [ ] Setup, environment configuration, and Docker commands are
  documented.
16. Scope for Future Improvements
These features are not required for the first release, but the
architecture should allow them later:
- OCR support for scanned PDFs.
- Multiple PDFs in one conversation.
- DOCX, TXT, and other document formats.
- Export summaries as PDF or DOCX.
- Streaming chat responses.
- Page-level PDF preview and source highlighting.
- Usage quotas and API-cost tracking.
- Admin analytics and user activity reports.
- Support for multiple embedding and LLM providers.
- Cloud object storage such as S3-compatible storage.