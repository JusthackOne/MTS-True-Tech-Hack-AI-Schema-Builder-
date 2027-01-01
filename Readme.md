# AI Schema Builder

A hackathon prototype for editing integration workflows through a chat interface. The Next.js editor sends a message and the current workflow to FastAPI. The backend asks MTS GPT for a JSON Patch, applies the change and stores the revision in SQLite.

## Example request

> Rename the workflow to “Order review”. Keep the existing steps.

An illustrative patch for a document with a top-level title

```json
[{ "op": "add", "path": "/title", "value": "Order review" }]
```

[Chat and revision handling](backend/app/routes/chat.py) · [Editor state](frontend/shared/store/workflowEditorStore.ts) · [Model instructions](backend/promt.txt)

## Run locally

1. Install Docker with Compose. Copy `.env.example` to `.env` and set your own `MTS_GPT_SECRET` locally.
2. Run `docker compose up --build` from the repository root.
3. Open [the editor](http://localhost:3000) or [the API reference](http://localhost:8000/docs). Start with a test workspace and a new chat. Use synthetic data only.

The backend creates an empty database on startup. The chat sends workflow content to the configured model provider. Keep the key on the server and use this prototype locally.
