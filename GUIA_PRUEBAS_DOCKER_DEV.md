# Guía de pruebas — Entorno de desarrollo con Docker

Esta guía explica qué se agregó para levantar el proyecto con Docker en desarrollo y cómo validar, paso a paso, que funciona y que cumple los criterios de aceptación de la issue. Está pensada para que otra persona del equipo la ejecute de punta a punta y reporte el resultado antes de aprobar el PR.

Rama: `feature/docker-desarrollo` (base: `develop`).

---

## 1. Qué se agregó

Se crearon **cinco archivos nuevos**. No se modificó ningún archivo existente: ni código fuente, ni CI, ni configuración del backend o del frontend.

| Archivo | Carpeta | Para qué sirve |
|---------|---------|----------------|
| `docker-compose.dev.yml` | raíz del repo | Define y conecta los tres servicios: `db`, `backend` y `frontend`. |
| `Dockerfile.dev` | `backend/` | Imagen de desarrollo del backend (Node 24 alpine, dependencias con `npm ci`). |
| `.dockerignore` | `backend/` | Evita enviar `node_modules`, `dist`, `.env`, etc. al construir la imagen. |
| `Dockerfile.dev` | `frontend/` | Imagen de desarrollo del frontend (Node 24 alpine, dependencias con `npm ci`). |
| `.dockerignore` | `frontend/` | Evita enviar `node_modules`, `.next`, `.env`, etc. al construir la imagen. |

### 1.1 Servicios

| Servicio | Imagen | Puerto en tu PC | Puerto interno |
|----------|--------|-----------------|----------------|
| `db` | `postgres:17-alpine` | `5433` | `5432` |
| `backend` | construida desde `backend/Dockerfile.dev` | `3000` | `3000` |
| `frontend` | construida desde `frontend/Dockerfile.dev` | `3001` | `3000` |

- **Dentro de la red de Docker**, los servicios se hablan por **nombre y puerto interno**: el backend usa `db:5432`, el frontend llama al backend como `backend:3000`. Los puertos de la tabla (`5433`, `3001`) son solo para acceder desde tu PC.
- El puerto de la base es `5433` y no `5432` para no chocar con un PostgreSQL instalado localmente.
- Credenciales de la base (solo desarrollo, descartables): usuario `sneaker`, contraseña `sneaker`, base `sneaker`.

### 1.2 Decisiones de configuración

- **Una sola instancia de PostgreSQL** con las dos bases lógicas del proyecto: `sneaker` (principal) y `sneaker_migrations` (historial de migraciones). La segunda la crea `scripts/migrations/migrate.js` la primera vez que se ejecuta; no hay scripts de inicialización.
- **El compose no ejecuta migraciones.** La base arranca vacía y se migra a mano (sección 4).
- **Código montado como volumen** (`./backend:/app` y `./frontend:/app`): lo que editás se ve dentro del contenedor al instante. Un volumen anónimo en `/app/node_modules` evita que el `node_modules` de tu PC (por ejemplo, el de Windows) tape las dependencias instaladas en la imagen.
- **Datos de la base** en el volumen nombrado `postgres_data`: sobreviven a `docker compose down`.
- **Healthcheck en la base** (`pg_isready`) y `depends_on` con `service_healthy`: el backend espera a que PostgreSQL esté listo.
- **Cliente de Prisma:** el backend ejecuta `npx prisma generate` cada vez que arranca el contenedor, porque `src/generated` está en `.gitignore` y el montaje de la carpeta taparía lo generado al construir la imagen.
- **Hot-reload con polling** (necesario en Windows con Docker Desktop, donde los eventos de archivos no llegan al contenedor):
  - Backend: `nest start --watch` con `TSC_WATCHFILE=DynamicPriorityPolling` y `TSC_WATCHDIRECTORY=RecursiveDirectoryUsingDynamicPriorityPolling`.
  - Frontend: `next dev --webpack` con `WATCHPACK_POLLING=true`. Se usa webpack en vez de Turbopack (el bundler por defecto de Next 16) porque Turbopack no respeta esa variable y no detectaba los cambios.
- Los contenedores corren como `root` (simplificación aceptable solo para desarrollo local).

---

## 2. Requisitos

- **Docker Desktop** instalado y **en ejecución** (abajo a la izquierda debe decir "Engine running").
- **Node.js 24 o superior** en tu PC, solo para ejecutar las migraciones (`node --version`). El backend y el frontend corren dentro de Docker y no lo necesitan.
- Los puertos **3000**, **3001** y **5433** libres en tu PC.

> Todos los comandos están escritos para **PowerShell** y se ejecutan **desde la raíz del repo** (la carpeta que contiene `docker-compose.dev.yml`), salvo donde se indique lo contrario. Para Linux/macOS, mirá la sección 10.

Traer la rama:

```powershell
git fetch origin
git checkout feature/docker-desarrollo
```

---

## 3. Levantar el entorno

```powershell
docker compose -f docker-compose.dev.yml up -d --build
```

- La primera vez descarga imágenes y ejecuta `npm ci` en backend y frontend: puede tardar varios minutos.
- Crea la red `sneaker_default`, el volumen `sneaker_postgres_data` y tres contenedores.
- El backend tarda un rato extra en estar disponible: genera el cliente de Prisma y compila antes de escuchar en el puerto 3000.

Estado de los servicios:

```powershell
docker compose -f docker-compose.dev.yml ps
```

**Resultado esperado:** `db`, `backend` y `frontend` en `Up`, con `db` en `(healthy)`.

---

## 4. Aplicar las migraciones

La base arranca vacía. Las migraciones se aplican con el script de `scripts/`, que corre en tu PC y se conecta al puerto publicado **5433**.

### 4.1 Archivo `.env`

Creá `scripts/.env` (está ignorado por Git, no se versiona):

```
DATABASE_URL="postgresql://sneaker:sneaker@localhost:5433/sneaker"
MIGRATIONS_DATABASE_URL="postgresql://sneaker:sneaker@localhost:5433/sneaker_migrations"
```

### 4.2 Ejecutar

```powershell
cd scripts
npm ci
npm run migrate
cd ..
```

> ⚠️ Usá `npm ci` y **no** `npm install`: `npm install` puede reescribir `scripts/package-lock.json` y ese cambio no debe commitearse.

**Resultado esperado:** el script crea la base `sneaker_migrations` y aplica las migraciones `001` a `004` sobre `sneaker`. Si una falla, se detiene con el error.

---

## 5. Pruebas

### Prueba 1 — El compose es válido

```powershell
docker compose -f docker-compose.dev.yml config
```

**Esperado:** imprime la configuración ya interpretada, sin errores.

### Prueba 2 — Base de datos accesible

Desde dentro del contenedor:

```powershell
docker compose -f docker-compose.dev.yml exec db psql -U sneaker -d sneaker -c "SELECT version();"
```

**Esperado:** una fila con `PostgreSQL 17.x`.

Desde tu PC, por el puerto publicado:

```powershell
Test-NetConnection localhost -Port 5433
```

**Esperado:** `TcpTestSucceeded : True`. Si tenés `psql` instalado, también podés conectarte con `psql -h localhost -p 5433 -U sneaker -d sneaker`.

### Prueba 3 — Backend responde

```powershell
curl.exe -i http://localhost:3000/
```

**Esperado:** `200 OK` y el cuerpo `Hello World!`.

> Si responde `Empty reply from server`, el backend todavía está arrancando: esperá 30–60 segundos y repetí. Podés seguir el arranque con `docker compose -f docker-compose.dev.yml logs -f --tail 20 backend` (`Ctrl+C` corta solo el seguimiento).

### Prueba 4 — Backend conectado a la base

```powershell
curl.exe -i http://localhost:3000/products
curl.exe -i "http://localhost:3000/products/search?q=nike"
```

**Esperado (con las migraciones aplicadas):** `200 OK`, con la lista vacía porque no hay productos cargados. El cuerpo tiene esta forma (los datos de `pagination` pueden variar):

```json
{"data":[],"pagination":{...}}
```

> Para `/products/search` se espera lo mismo que para `/products`: un `200` con `data` vacío. Si responde otra cosa, anotalo en el reporte con el mensaje completo.

> Antes de aplicar las migraciones, `GET /products` responde `500` con el mensaje ``The table `public.product` does not exist in the current database``. Es el comportamiento esperado de una base vacía y confirma que el backend sí llega a la base.

### Prueba 5 — Frontend responde

```powershell
curl.exe -i http://localhost:3001
```

**Esperado:** `200 OK` y un documento HTML. En el navegador, `http://localhost:3001` se ve en blanco: es normal, la página de inicio (`frontend/app/page.tsx`) todavía está vacía.

> La primera petición compila la página y puede tardar unos segundos.

### Prueba 6 — Frontend ve al backend dentro de la red de Docker

```powershell
docker compose -f docker-compose.dev.yml exec frontend wget -qO- http://backend:3000/
```

**Esperado:** `Hello World!`.

### Prueba 7 — Variables de entorno

```powershell
docker compose -f docker-compose.dev.yml exec backend printenv DATABASE_URL PORT
docker compose -f docker-compose.dev.yml exec frontend printenv NEXT_PUBLIC_API_URL HOSTNAME WATCHPACK_POLLING
```

**Esperado:**

```
postgresql://sneaker:sneaker@db:5432/sneaker?schema=public
3000
http://localhost:3000
0.0.0.0
true
```

### Prueba 8 — Hot-reload del backend

1. Dejá los logs a la vista en una terminal: `docker compose -f docker-compose.dev.yml logs -f --tail 5 backend`.
2. En `backend/src/app.service.ts`, cambiá `'Hello World!'` por `'Hello Docker!'` y guardá.
3. Esperá hasta unos 20 segundos. Los logs muestran una nueva compilación y el reinicio de Nest.
4. En otra terminal: `curl.exe http://localhost:3000/`.

**Esperado:** responde `Hello Docker!` sin haber reconstruido ni reiniciado nada a mano.

Restaurá el archivo y verificá que no quedó nada:

```powershell
git restore backend/src/app.service.ts
git diff backend/src/app.service.ts
```

(el `git diff` no debe mostrar nada).

### Prueba 9 — Hot-reload del frontend

1. Abrí `http://localhost:3001` en el navegador y dejalo visible.
2. En `frontend/app/page.tsx`, reemplazá `<div></div>` por `<div>Hola desde Docker</div>` y guardá.
3. Esperá hasta unos 20 segundos **sin recargar** la página.

**Esperado:** aparece el texto "Hola desde Docker" solo.

Restaurá el archivo:

```powershell
git restore frontend/app/page.tsx
git diff frontend/app/page.tsx
```

### Prueba 10 — Persistencia de la base

> Requiere haber aplicado las migraciones (sección 4).

```powershell
docker compose -f docker-compose.dev.yml down
docker compose -f docker-compose.dev.yml up -d
docker compose -f docker-compose.dev.yml ps
curl.exe -i http://localhost:3000/products
```

**Esperado:** los tres servicios vuelven a `Up` (con `db` en `(healthy)`) y `GET /products` sigue respondiendo `200`, **no** el `500` de tabla inexistente. Las tablas sobrevivieron a la eliminación de los contenedores.

> ⚠️ **No uses `down -v`** en esta prueba: el `-v` borra los volúmenes y, con ellos, toda la base.

---

## 6. Uso diario

| Qué querés hacer | Comando |
|------------------|---------|
| Levantar todo | `docker compose -f docker-compose.dev.yml up -d` |
| Ver el estado | `docker compose -f docker-compose.dev.yml ps` |
| Ver logs de un servicio | `docker compose -f docker-compose.dev.yml logs -f --tail 20 backend` |
| Entrar a un contenedor | `docker compose -f docker-compose.dev.yml exec backend sh` |
| Instalar una dependencia | `docker compose -f docker-compose.dev.yml exec backend npm install <paquete>` |
| Reconstruir tras cambiar `package.json` | `docker compose -f docker-compose.dev.yml up -d --build --renew-anon-volumes` |
| Detener todo (conserva los datos) | `docker compose -f docker-compose.dev.yml down` |

Los servicios se llaman `db`, `backend` y `frontend` (usalos en `logs` y `exec`).

---

## 7. Qué revisar en el código

- `docker-compose.dev.yml` define únicamente `db`, `backend` y `frontend`, sin redes propias ni servicios extra.
- Los puertos del host no se superponen (`3000`, `3001`, `5433`).
- El `DATABASE_URL` del backend usa el host `db` y el puerto interno `5432`.
- `NEXT_PUBLIC_API_URL` apunta a `http://localhost:3000`, porque lo usa el navegador.
- Los dos `Dockerfile.dev` copian solo `package.json` y `package-lock.json` antes de `npm ci` (aprovechan la caché) y no copian el código.
- Los `.dockerignore` excluyen `node_modules`, `.env` y `.env.*`.
- Los cinco archivos cumplen el `.editorconfig` (LF, 2 espacios, salto de línea final, sin espacios al final).
- No hay cambios en código fuente, CI ni dependencias.

---

## 8. Fuera de alcance (a propósito)

- Configuración de producción, CI/CD, monitoreo o gestión de secretos.
- Ejecución automática de las migraciones desde el compose.
- Habilitar CORS en el backend: hoy el frontend no llama a la API, pero cuando lo haga desde el navegador será necesario.
- Llamadas desde el servidor de Next (SSR) al backend: dentro del contenedor tendrán que usar `http://backend:3000` en vez de `localhost`.
- Sacar `backend/tsconfig.build.tsbuildinfo` del control de versiones (ver sección 9).

---

## 9. Si algo falla

| Síntoma | Causa probable y solución |
|---------|---------------------------|
| `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine` | Docker Desktop no está abierto o todavía arranca. Abrilo y esperá a "Engine running". |
| `curl: (52) Empty reply from server` en el puerto 3000 | El backend sigue arrancando (genera Prisma y compila). Esperá y repetí; mirá los logs. |
| `GET /products` responde `500` con "table does not exist" | Faltan aplicar las migraciones (sección 4). |
| `no such service: ...` | Error de tipeo en el nombre del servicio (por ejemplo, un punto de más). Los nombres son `db`, `backend` y `frontend`. |
| Un puerto ya está en uso | Cambiá el lado izquierdo del puerto en el compose (por ejemplo, `"5434:5432"`) o liberá el puerto. |
| El hot-reload no detecta cambios | Verificá las variables con la Prueba 7. En el frontend, el comando debe ser `npm run dev -- --webpack`. |
| El primer `up` tarda varios minutos | Con el repo dentro de OneDrive, el arranque de los contenedores con carpetas montadas fue muy lento en una de las máquinas probadas. Si te pasa, probá con el repo fuera de OneDrive. |
| `git status` muestra `backend/tsconfig.build.tsbuildinfo` modificado | Es esperado: ese archivo de caché de compilación está versionado y el contenedor lo reescribe. **No lo incluyas en el commit.** |
| `git status` muestra `scripts/package-lock.json` modificado | Se usó `npm install` en vez de `npm ci`. Restauralo con `git restore scripts/package-lock.json`. |
| Tu editor marca en rojo imports o JSX en `frontend/` o `backend/` | Las dependencias viven dentro del contenedor. Para el editor, ejecutá `npm install` dentro de esa carpeta en tu PC (no interfiere con el contenedor). |

---

## 10. Notas para Linux / macOS

Esta configuración se probó **únicamente en Windows con Docker Desktop (PowerShell)**. En Linux o macOS los comandos de Docker son los mismos; cambian estas cosas:

- Usá `curl` en lugar de `curl.exe`.
- En vez de `Test-NetConnection`, podés probar el puerto con `nc -zv localhost 5433` o con `psql`.
- Los contenedores corren como `root`: en Linux, los archivos que generan dentro de las carpetas montadas (`dist/`, `src/generated/`, `.next/`) pueden quedar con ese dueño.

Si lo probás en otro sistema, anotá el resultado en el reporte.

---

## 11. Checklist de aprobación

- [ ] `docker compose config` valida sin errores.
- [ ] Los tres servicios levantan y `db` queda `(healthy)`.
- [ ] La base responde desde dentro del contenedor y desde la PC (puerto 5433).
- [ ] El backend responde en `http://localhost:3000/`.
- [ ] Con las migraciones aplicadas, `GET /products` y `GET /products/search?q=nike` responden `200`.
- [ ] El frontend responde en `http://localhost:3001`.
- [ ] El frontend ve al backend por la red de Docker (`http://backend:3000/`).
- [ ] Las variables de entorno coinciden con las esperadas.
- [ ] El hot-reload funciona en el backend.
- [ ] El hot-reload funciona en el frontend.
- [ ] Los datos de la base persisten tras `down` y `up`.
- [ ] La rama solo agrega los cinco archivos descriptos en la sección 1.

---

## 12. Reporte de resultados

Al terminar, comentá en el PR:

- Sistema operativo y versión de Docker (`docker --version`).
- Para cada prueba (1 a 10): OK / falló, y en caso de falla, el mensaje de error completo.
- Cualquier comportamiento inesperado, aunque no sea un fallo.

| Prueba | Resultado | Notas |
|--------|-----------|-------|
| 1. Compose válido | | |
| 2. Base accesible | | |
| 3. Backend responde | | |
| 4. Backend conectado a la base | | |
| 5. Frontend responde | | |
| 6. Frontend ve al backend | | |
| 7. Variables de entorno | | |
| 8. Hot-reload del backend | | |
| 9. Hot-reload del frontend | | |
| 10. Persistencia de la base | | |
