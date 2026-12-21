# Website
Nutzy Craft Website

## Backend Environment Setup (`dotenvx`)
`backend/.env` is encrypted with `dotenvx`. Whenever `backend/.env` is updated (or pulled from git), re-run the decrypt command from `backend/`:

- **Windows (PowerShell 5.1):** use `cmd /c` so `.env.local` is written as UTF-8 (bare `>` in PowerShell 5.1 writes UTF-16 LE, which Spring Boot cannot parse):
  ```powershell
  cd backend
  cmd /c "npx dotenvx decrypt --stdout > .env.local"
  ```
- **macOS / Linux / Git Bash:**
  ```bash
  cd backend
  npx dotenvx decrypt --stdout > .env.local
  ```

> **Note:** Spring Boot (`application.properties`) and VS Code's Spring Boot Dashboard load the decrypted `backend/.env.local` file directly. Keep `backend/.env.local` untracked (in `.gitignore`).
