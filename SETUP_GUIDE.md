# Implementing RAG Learning - Setup and Run Guide

This project is a Spring Boot application that demonstrates a simple Retrieval-Augmented Generation (RAG) workflow. It allows you to upload PDF or DOCX files, extract content, store embeddings in PostgreSQL with PGVector, and ask questions against the uploaded documents.

## 1. Project Overview

### What this app does
- Uploads PDF/DOCX files through the web interface
- Extracts document content
- Splits documents into chunks
- Stores chunks in a vector database
- Uses Ollama models for embedding and chat generation
- Answers questions based on uploaded content

### Main technologies
- Java 21
- Spring Boot 3.5
- Maven
- PostgreSQL + PGVector
- Ollama
- Spring AI

---

## 2. Prerequisites

Install the following before running the app:

1. Java 21
   - Verify with:
     ```bash
     java -version
     ```

2. Maven
   - The project already includes Maven wrapper files:
     - `mvnw` for Linux/macOS
     - `mvnw.cmd` for Windows
   - Verify with:
     ```bash
     ./mvnw -version
     ```

3. PostgreSQL
   - Install PostgreSQL and make sure it is running
   - Create a database named `ragdb`

4. Ollama
   - Install Ollama from https://ollama.com/
   - Make sure the Ollama server is running on port `11434`
   - Pull the required models:
     ```bash
     ollama pull phi4-mini:latest
     ollama pull nomic-embed-text:latest
     ```

5. PGVector extension for PostgreSQL
   - Enable the extension in your PostgreSQL database:
     ```sql
     CREATE EXTENSION IF NOT EXISTS vector;
     ```

---

## 3. Environment Variables

The application reads database credentials from environment variables in [src/main/resources/application.properties](src/main/resources/application.properties).

### Required variables
- `DB_USERNAME`
- `DB_PASSWORD`

### Set them on Windows PowerShell
```powershell
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="your_password"
```

### Set them permanently on Windows PowerShell
```powershell
[Environment]::SetEnvironmentVariable("DB_USERNAME", "postgres", "User")
[Environment]::SetEnvironmentVariable("DB_PASSWORD", "your_password", "User")
```

### Set them on macOS/Linux (bash/zsh)
```bash
export DB_USERNAME=postgres
export DB_PASSWORD=your_password
```

### Set them permanently on macOS/Linux
Add these lines to your shell profile:
```bash
export DB_USERNAME=postgres
export DB_PASSWORD=your_password
```

> Note: The app currently uses the database name `ragdb` and localhost port `5432` from the configuration file. If you want a different database host, port, or name, update [src/main/resources/application.properties](src/main/resources/application.properties).

---

## 4. Database Setup

Create the PostgreSQL database and enable PGVector:

```sql
CREATE DATABASE ragdb;
\c ragdb
CREATE EXTENSION IF NOT EXISTS vector;
```

Make sure your PostgreSQL user has permission to create tables and insert data.

---

## 5. Run Ollama

Start the Ollama service:

### Windows
```powershell
ollama serve
```

### macOS/Linux
```bash
ollama serve
```

If you want to confirm the models are available:
```bash
ollama list
```

---

## 6. Run the Application

### From the project root

#### Windows
```powershell
mvnw.cmd spring-boot:run
```

#### macOS/Linux
```bash
./mvnw spring-boot:run
```

### Expected startup message
The app should start on:
```text
http://localhost:8080
```

---

## 7. Access the App

Once the app is running:
- Open your browser at http://localhost:8080
- Upload a PDF or DOCX file
- Ask questions about the uploaded document

### Main endpoints
- `POST /api/upload` - Upload a file
- `POST /api/ask` - Ask a question about uploaded documents

---

## 8. Build the Project

To build the application:

#### Windows
```powershell
mvnw.cmd clean package
```

#### macOS/Linux
```bash
./mvnw clean package
```

The built JAR file will be created in the `target` folder.

---

## 9. Common Issues and Fixes

### Problem: PostgreSQL connection failed
- Check that PostgreSQL is running
- Confirm the database `ragdb` exists
- Verify `DB_USERNAME` and `DB_PASSWORD` are set correctly

### Problem: Ollama connection failed
- Make sure Ollama is running with `ollama serve`
- Check that the model names are installed
- Confirm the base URL is correct: `http://localhost:11434`

### Problem: PGVector errors
- Ensure the `vector` extension is installed in the database
- Run:
  ```sql
  CREATE EXTENSION IF NOT EXISTS vector;
  ```

### Problem: File upload fails
- Only PDF and DOCX files are supported
- Make sure the file is not empty

---

## 10. Useful Commands

### Run tests
```bash
./mvnw test
```

### Clean build artifacts
```bash
./mvnw clean
```

### View logs
Logs will appear in the terminal where the app is running.

---

## 11. Recommended Development Flow

1. Start PostgreSQL
2. Start Ollama
3. Set environment variables
4. Run the Spring Boot app
5. Open the web UI
6. Upload a document and test questions

---

## 12. Notes

- This project is designed as a learning/demo RAG project
- The current configuration uses local services, so it is best suited for local development
- For production, you should move secrets and credentials to a safer configuration approach
