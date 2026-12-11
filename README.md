# DRAWINGS

Aplicació web per crear, editar i compartir dibuixos amb figures geomètriques. La interfície és en català i està construïda amb Java, Spring Boot, Thymeleaf i MySQL.

## Funcionalitats

- Dibuixar cercles, quadrats, triangles, estrelles, traços lliures i línies de punts.
- Seleccionar, moure, redimensionar, reordenar, copiar i enganxar figures; desfer i refer canvis.
- Canviar colors, recuperar colors recents i utilitzar el comptagotes.
- Ajustar el zoom i la posició del llenç.
- Desar versions, consultar l'historial, crear còpies i recuperar dibuixos de la paperera.
- Compartir dibuixos amb permisos de lectura o escriptura, o publicar-los.
- Importar i exportar JSON i exportar SVG.

## Requisits

- Docker i Docker Compose per executar l'entorn complet.
- Per executar l'aplicació fora de Docker: Java 25, Maven i un servidor MySQL 8.4.

## Arrencada amb Docker

Des de l'arrel del projecte, crea un fitxer `.env` local a partir de la plantilla i defineix-hi dues contrasenyes llargues i úniques. A PowerShell:

```powershell
Copy-Item .env.example .env
```

Amb macOS/Linux, fes servir `cp .env.example .env`. Edita `.env` abans d'arrencar els serveis. Després:

```text
docker compose up --build -d
```

- Aplicació: <http://localhost:8080>
- phpMyAdmin: <http://localhost:8083>
- MySQL: `localhost:3306`

Compose crea un usuari MySQL restringit per a l'aplicació; la contrasenya de root només s'utilitza per a la base de dades local. El fitxer `.env` no s'ha de pujar a GitHub. Aquesta configuració és per a desenvolupament local, no per a un desplegament públic. Atura els serveis amb `docker compose down`; afegeix `-v` només si també vols eliminar les dades locals de MySQL.

## Execució local amb Maven

Amb Docker arrencat i el fitxer `.env` configurat, inicia MySQL i exporta les credencials per a Spring Boot. A PowerShell:

```powershell
docker compose up -d mysql
$env:SPRING_DATASOURCE_USERNAME = "drawings"
$env:SPRING_DATASOURCE_PASSWORD = (Get-Content .env | Where-Object { $_ -match '^DRAWINGS_DB_PASSWORD=' } | ForEach-Object { $_ -replace '^DRAWINGS_DB_PASSWORD=', '' })
mvn spring-boot:run
```

Amb macOS/Linux, usa `export SPRING_DATASOURCE_USERNAME=drawings` i `export SPRING_DATASOURCE_PASSWORD="$(sed -n 's/^DRAWINGS_DB_PASSWORD=//p' .env)"` abans d'executar `mvn spring-boot:run`.

Per registrar-te, obre l'aplicació i crea un compte des de la pantalla de registre. No hi ha comptes de mostra ni contrasenyes predefinides.

La configuració de connexió es pot substituir amb `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` i `SPRING_DATASOURCE_PASSWORD`.

## Verificació

Executa les comprovacions i els tests de Maven amb:

```sh
mvn --batch-mode verify
```

GitHub Actions executa aquesta verificació en cada `push` i `pull request`.

## Publicar a GitHub

Crea un repositori buit a GitHub (sense README, llicència ni `.gitignore`, perquè ja existeixen aquí) i configura'l com a remot:

```sh
git remote add origin https://github.com/<usuari>/<repositori>.git
git push -u origin main
```

## Llicència

Consulta [LICENSE](LICENSE).
