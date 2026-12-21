# Project Rules

## Backend Environment (`dotenvx`)
- `backend/.env` is encrypted with `dotenvx`.
- Whenever `backend/.env` is modified (or after pulling changes to it), re-run the decrypt command from `backend/`:
  - **Windows (PowerShell 5.1 — avoid bare `>`, which writes UTF-16 LE BOM that Spring Boot cannot parse):**
    ```powershell
    cd backend
    cmd /c "npx dotenvx decrypt --stdout > .env.local"
    ```
  - **macOS / Linux / Git Bash:**
    ```bash
    cd backend
    npx dotenvx decrypt --stdout > .env.local
    ```
- Spring Boot (`backend/src/main/resources/application.properties`) and VS Code's Spring Boot Dashboard load only `backend/.env.local`, not the encrypted `backend/.env`.
- Never commit `backend/.env.local` (keep it ignored in `.gitignore`).
