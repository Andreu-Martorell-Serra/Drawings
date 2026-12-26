# DRAWINGS

A web application for creating, editing, and sharing geometric drawings. The interface supports Catalan and English and the application is built with Java, Spring Boot, Thymeleaf, and MySQL.

## Features

- Draw circles, squares, triangles, stars, freehand strokes, and point paths.
- Select, move, resize, reorder, copy, and paste figures; undo and redo changes.
- Change colors, reuse recent colors, and pick colors from the canvas.
- Zoom and pan around the canvas.
- Pinch to zoom and pan with two fingers on touch screens; single-finger drawing remains available.
- Save drawing versions, browse history, create copies, and restore drawings from the trash.
- Synchronize the latest drawing version between authorized sessions with authenticated SSE and keep-alive heartbeats.
- Detect concurrent edits and keep local changes available when a newer version must be loaded.
- Share drawings with read or write permissions, or make them public.
- Import and export JSON files and export drawings as SVG.

## Public deployment

The public homelab deployment is available at
[https://amartorells.duckdns.org/drawings/](https://amartorells.duckdns.org/drawings/).

## Requirements

- Docker and Docker Compose to run the complete environment.
- To run the application outside Docker: Java 25, Maven, and a MySQL 8.4 server.

## Run with Docker

From the project root, create a local `.env` file from the template and set two long, unique passwords. In PowerShell:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux, use `cp .env.example .env`. Edit `.env` before starting the services:

```text
docker compose up --build -d
```

- Application: <http://localhost:8080>
- phpMyAdmin: <http://localhost:8083>
- MySQL: `localhost:3306`

Compose creates a restricted MySQL user for the application; the root password is only used by the local database. Do not commit `.env` to GitHub. This configuration is for local development, not public deployment. Stop the services with `docker compose down`; add `-v` only if you also want to delete the local MySQL data.

For an HTTPS deployment, set `SESSION_COOKIE_SECURE=true` in `.env` so browsers only send the session cookie over HTTPS. Keep it `false` for local HTTP development.

Database migrations belong in `src/main/resources/db/migration` and are applied automatically with Flyway at startup. Existing non-empty databases are baselined at the initial schema version before later migrations run.

## Run locally with Maven

With Docker running and `.env` configured, start MySQL and export the credentials for Spring Boot. In PowerShell:

```powershell
docker compose up -d mysql
$env:SPRING_DATASOURCE_USERNAME = "drawings"
$env:SPRING_DATASOURCE_PASSWORD = (Get-Content .env | Where-Object { $_ -match '^DRAWINGS_DB_PASSWORD=' } | ForEach-Object { $_ -replace '^DRAWINGS_DB_PASSWORD=', '' })
mvn spring-boot:run
```

On macOS/Linux, run `export SPRING_DATASOURCE_USERNAME=drawings` and `export SPRING_DATASOURCE_PASSWORD="$(sed -n 's/^DRAWINGS_DB_PASSWORD=//p' .env)"` before `mvn spring-boot:run`.

Register an account from the application. There are no sample accounts or default passwords.

Override the connection settings with `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD`.

## Verification

Run the Maven verification and tests with:

```sh
mvn --batch-mode verify
```

GitHub Actions runs this check on every `push` and `pull request`.

## Publish to GitHub

Create an empty GitHub repository (do not initialize it with a README, license, or `.gitignore`; these files already exist here), then configure it as a remote:

```sh
git remote add origin https://github.com/<username>/<repository>.git
git push -u origin main
```

## License

See [LICENSE](LICENSE).
