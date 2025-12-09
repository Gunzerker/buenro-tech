
### 1. Install Dependencies

```bash
npm install
```

### 2. Start Docker Services

Start Redis and MongoDB using Docker Compose:

```bash
docker-compose -f docker-compose.yml up -d
```

### 3. Start the NestJS Server

```bash
npm run start:dev
```

### 4. Start the Worker Process

In a **separate terminal**, run the worker:

```bash
npx ts-node src/workers/ingest.worker.ts
```

## Extending the Solution for New Data Structures

### Step 1: Update the Data Schema

### Step 2: Update the Field Mapping

### Step 3: Update the Normalization Function

### Step 4: Update Filtering Logic if needed