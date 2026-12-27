# StudyDesk

Chat with your PDFs. Upload study material, ask a question in English or Hinglish, and get a short answer with page numbers.

**Live demo:** https://rag-project-umber.vercel.app/

## Features

- PDF upload (up to 10 MB) by click or drag and drop
- Live progress while the file is read and indexed
- Questions in English or Hinglish, answers in English
- Page chips that jump to that page in the PDF preview (desktop)
- A separate document list for each browser

## Tech Stack

| Part | Tools |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express |
| Database | MongoDB Atlas with Vector Search |
| AI | Gemini (`gemini-embedding-2`, `gemini-3.5-flash-lite`) |
| File storage | Cloudinary |
| Hosting | Vercel (frontend), Render (backend) |

## How It Works

1. The PDF is uploaded to Cloudinary.
2. Text is extracted page by page and split into 500-character chunks with 100 characters of overlap.
3. Each chunk is converted into an embedding and stored in MongoDB.
4. A question is embedded the same way, and the 8 closest chunks are retrieved.
5. Gemini answers using only those chunks.

## Run Locally

**You need:** Node.js 24, a MongoDB Atlas cluster, a Gemini API key and a Cloudinary account.

### 1. Clone

```bash
git clone https://github.com/akash-s-hub/RAG-project.git
cd RAG-project
```

### 2. Environment variables

Create `backend/.env`:

```env
MONGODB_URI=
GEMINI_API_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
PORT=3000
```

### 3. Vector search index

In Atlas, create a Vector Search index named `vector_index` on database `rag`, collection `pdf chunks`:

```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 3072, "similarity": "cosine" },
    { "type": "filter", "path": "documentId" }
  ]
}
```

### 4. Start the backend

```bash
cd backend
npm install
npm run dev
```

### 5. Start the frontend

In `frontend/vite.config.js`, change the three proxy URLs to `http://localhost:3000`. Then, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

## API

All three routes use an `x-user-id` header.

| Method | Route | Purpose |
|---|---|---|
| POST | `/upload` | Upload a PDF (form field `file`) |
| POST | `/ask` | Ask a question (`question`, `documentId`) |
| GET | `/documents` | List your documents |

## Limitations

- No login. Users are identified by a random ID saved in the browser, so this is not secure authentication.
- Scanned PDFs with no selectable text are not supported.

## Author

**Akash Sahoo** ([@akash-s-hub](https://github.com/akash-s-hub))
