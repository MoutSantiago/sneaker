# Guía de pruebas — Entorno de producción con Docker

Esta guía explica cómo levantar el proyecto en modo **producción** con Docker y cómo validar que funciona. Está pensada para que otra persona del equipo la ejecute de punta a punta y reporte el resultado antes de aprobar el PR.

Rama: `feature/docker-produccion` (base: `develop`).

---

## 1. Qué se agregó

Se crearon **cinco archivos nuevos**. No se modificó ningún archivo existente.

| Archivo | Carpeta | Para qué sirve |
|---------|---------|----------------|
| `docker-compose.yml` | raíz del repo | Define y conecta los tres servicios de producción: `db`, `backend` y `frontend`. |
| `Dockerfile` | `backend/` | Imagen de producción del backend (multi-stage build, Node 24 alpine). |
| `Dockerfile` | `frontend/` | Imagen de producción del frontend (multi-stage build, Node 24 alpine). |
| `.env.production.example` | `backend/` | Ejemplo de variables de entorno para el backend en producción. |
| `.env.production.example` | `frontend/` | Ejemplo de variables de entorno para el frontend en producción. |

### 1.1 Servicios

| Servicio | Imagen | Puerto en tu PC | Puerto interno |
|----------|--------|-----------------|----------------|
| `db` | `postgres:17-alpine` | `5432` | `5432` |
| `backend` | construida desde `backend/Dockerfile` | `3000` | `3000` |
| `frontend` | construida desde `frontend/Dockerfile` | `3001` | `3000` |

- Dentro de la red de Docker, los servicios se hablan por nombre y puerto interno: el backend usa `db:5432`, el frontend llama al backend como `http://localhost:3000` (desde el navegador) o `http://backend:3000` (desde el servidor).
- Credenciales de la base (solo desarrollo, descartables): usuario `sneaker`, contraseña `sneaker`, base `sneaker`.

### 1.2 Decisiones de configuración

- **Multi-stage builds** en ambos Dockerfile: se separan las etapas de dependencias, construcción y ejecución para reducir el tamaño final de la imagen y no incluir herramientas de desarrollo ni `node_modules` innecesarios.
- **El compose no ejecuta migraciones.** La base arranca vacía y se migra a mano (sección 4).
- **Código copiado en la imagen** (no montado como volumen): lo que está en el repo se construye dentro de la imagen; no hay hot-reload en producción.
- **Datos de la base** en el volumen nombrado `postgres_data`: sobreviven a `docker compose down`.
- **Healthcheck en la base** (`pg_isready`) y `depends_on` con `service_healthy`: el backend espera a que PostgreSQL esté listo.
- **Usuario no root:** los contenedores corren como usuario no privilegiado (`nestjs` / `nextjs`).
- **Política de reinicio:** `unless-stopped` en todos los servicios.
- **Red dedicada:** `sneaker-prod` para aislar los servicios.

---

## 2. Requisitos

- **Docker Desktop** instalado y **en ejecución** (abajo a la izquierda debe decir "Engine running").
- **Node.js 24 o superior** en tu PC, solo para ejecutar las migraciones (`node --version`). El backend y el frontend corren dentro de Docker y no lo necesitan.
- Los puertos **3000**, **3001** y **5432** libres en tu PC.

> Todos los comandos están escritos para **macOS/Linux (zsh/bash)** y se ejecutan **desde la raíz del repo** (la carpeta que contiene `docker-compose.yml`), salvo donde se indique lo contrario. Para Windows, usá `curl.exe` en lugar de `curl` y `Test-NetConnection` en lugar de `nc`.

Traer la rama:

```bash
git fetch origin
git checkout feature/docker-produccion
```

---

## 3. Preparar variables de entorno

Copiá los archivos de ejemplo a los archivos reales (estos archivos están ignorados por Git, no se suben):

```bash
cp backend/.env.production.example backend/.env.production
cp frontend/.env.production.example frontend/.env.production
```

Revisá `backend/.env.production` y ajustá `DATABASE_URL` si usás otro usuario, contraseña o host. Por defecto apunta al servicio `db` dentro de Docker:

```
DATABASE_URL="postgresql://sneaker:sneaker@db:5432/sneaker?schema=public"
```

---

## 4. Levantar el entorno

```bash
docker compose -f docker-compose.yml up -d --build
```

- La primera vez descarga imágenes y ejecuta `npm ci` en backend y frontend: puede tardar varios minutos.
- Crea la red `sneaker-prod`, el volumen `postgres_data` y tres contenedores.
- El backend tarda un rato extra en estar disponible: genera el cliente de Prisma y compila antes de escuchar en el puerto 3000.

Estado de los servicios:

```bash
docker compose -f docker-compose.yml ps
```

**Resultado esperado:** `db`, `backend` y `frontend` en `Up`, con `db` en `(healthy)`.

---

## 5. Aplicar las migraciones

La base arranca vacía. Las migraciones se aplican con el script de `scripts/`, que corre en tu PC y se conecta al puerto publicado **5432**.

### 5.1 Archivo `.env` para migraciones

Creá `scripts/.env` (está ignorado por Git, no se versiona):

```
DATABASE_URL="postgresql://sneaker:sneaker@localhost:5432/sneaker"
MIGRATIONS_DATABASE_URL="postgresql://sneaker:sneaker@localhost:5432/sneaker_migrations"
```

### 5.2 Ejecutar

```bash
cd scripts
npm ci
npm run migrate
cd ..
```

> ⚠️ Usá `npm ci` y **no** `npm install`: `npm install` puede reescribir `scripts/package-lock.json` y ese cambio no debe commitearse.

**Resultado esperado:** el script crea la base `sneaker_migrations` y aplica las migraciones `001` a `004` sobre `sneaker`. Si una falla, se detiene con el error.

---

## 6. Pruebas

### Prueba 1 — El compose es válido

```bash
docker compose -f docker-compose.yml config
```

**Esperado:** imprime la configuración ya interpretada, sin errores.

### Prueba 2 — Base de datos accesible

Desde dentro del contenedor:

```bash
docker compose -f docker-compose.yml exec db psql -U sneaker -d sneaker -c "SELECT version();"
```

**Esperado:** una fila con `PostgreSQL 17.x`.

Desde tu PC, por el puerto publicado:

```bash
nc -zv localhost 5432
```

**Esperado:** puerto abierto (`succeeded`). Si tenés `psql` instalado, también podés conectarte con `psql -h localhost -p 5432 -U sneaker -d sneaker`.

### Prueba 3 — Backend responde

```bash
curl -i http://localhost:3000/
```

**Esperado:** `200 OK` y el cuerpo `Hello World!`.

> Si responde `Empty reply from server`, el backend todavía está arrancando: esperá 30–60 segundos y repetí. Podés seguir el arranque con `docker compose -f docker-compose.yml logs -f --tail 20 backend` (`Ctrl+C` corta solo el seguimiento).

### Prueba 4 — Backend conectado a la base

```bash
curl -i http://localhost:3000/products
curl -i "http://localhost:3000/products/search?q=nike"
```

**Esperado (con las migraciones aplicadas):** `200 OK`, con la lista vacía porque no hay productos cargados. El cuerpo tiene esta forma:

```json
{"data":[],"pagination":{"total":0,"page":1,"limit":10,"totalPages":0}}
```

> Para `/products/search` se espera lo mismo que para `/products`: un `200` con `data` vacío.
>
> Antes de aplicar las migraciones, `GET /products` responde `500` con el mensaje ``The table `public.product` does not exist in the current database``. Es el comportamiento esperado de una base vacía y confirma que el backend sí llega a la base.

### Prueba 5 — Frontend responde

```bash
curl -i http://localhost:3001
```

**Esperado:** `200 OK` y un documento HTML. En el navegador, `http://localhost:3001` se ve en blanco: es normal, la página de inicio todavía está vacía.

> La primera petición compila la página y puede tardar unos segundos.

### Prueba 6 — Frontend ve al backend dentro de la red de Docker

```bash
docker compose -f docker-compose.yml exec frontend wget -qO- http://backend:3000/
```

**Esperado:** `Hello World!`.

### Prueba 7 — Variables de entorno

```bash
docker compose -f docker-compose.yml exec backend printenv DATABASE_URL PORT NODE_ENV
docker compose -f docker-compose.yml exec frontend printenv NEXT_PUBLIC_API_URL HOSTNAME NODE_ENV
```

**Esperado:**

```
postgresql://sneaker:sneaker@db:5432/sneaker?schema=public
3000
production
http://localhost:3000
0.0.0.0
production
```

### Prueba 8 — Persistencia de la base

> Requiere haber aplicado las migraciones (sección 5).

```bash
docker compose -f docker-compose.yml down
docker compose -f docker-compose.yml up -d
docker compose -f docker-compose.yml ps
curl -i http://localhost:3000/products
```

**Esperado:** los tres servicios vuelven a `Up` (con `db` en `(healthy)`) y `GET /products` sigue respondiendo `200`, **no** el `500` de tabla inexistente. Las tablas sobrevivieron a la eliminación de los contenedores.

> ⚠️ **No uses `down -v`** en esta prueba: el `-v` borra los volúmenes y, con ellos, toda la base.

---

## 7. Uso diario

| Qué querés hacer | Comando |
|------------------|---------|
| Levantar todo | `docker compose -f docker-compose.yml up -d` |
| Reconstruir tras cambiar código | `docker compose -f docker-compose.yml up -d --build` |
| Ver el estado | `docker compose -f docker-compose.yml ps` |
| Ver logs de un servicio | `docker compose -f docker-compose.yml logs -f --tail 20 backend` |
| Entrar a un contenedor | `docker compose -f docker-compose.yml exec backend sh` |
| Detener todo (conserva los datos) | `docker compose -f docker-compose.yml down` |
| Detener todo y borrar datos | `docker compose -f docker-compose.yml down -v` |

Los servicios se llaman `db`, `backend` y `frontend` (usalos en `logs` y `exec`).

---

## 8. Qué revisar en el código

- `docker-compose.yml` define únicamente `db`, `backend` y `frontend`, con red `sneaker-prod` y volumen `postgres_data`.
- Los puertos del host no se superponen (`3000`, `3001`, `5432`).
- El `DATABASE_URL` del backend usa el host `db` y el puerto interno `5432`.
- `NEXT_PUBLIC_API_URL` apunta a `http://localhost:3000`, porque lo usa el navegador.
- Ambos `Dockerfile` usan multi-stage build: separan `deps`, `builder` y `runner` para reducir el tamaño final.
- Los contenedores corren como usuario no root (`nestjs` / `nextjs`).
- Política de reinicio: `unless-stopped`.
- No hay cambios en código fuente, CI ni dependencias.

---

## 9. Fuera de alcance (a propósito)

- Configuración de CI/CD, monitoreo o gestión de secretos en producción.
- Ejecución automática de las migraciones desde el compose.
- Habilitar CORS en el backend: hoy el frontend no llama a la API, pero cuando lo haga desde el navegador será necesario.
- Llamadas desde el servidor de Next (SSR) al backend: dentro del contenedor tendrán que usar `http://backend:3000` en vez de `localhost`.
- Hot-reload: no aplica en producción; los cambios requieren reconstruir la imagen.

---

## 10. Si algo falla

| Síntoma | Causa probable y solución |
|---------|---------------------------|
| `failed to connect to the docker API` | Docker Desktop no está abierto o todavía arranca. Ablólo y esperá a "Engine running". |
| `curl: (52) Empty reply from server` en el puerto 3000 | El backend sigue arrancando (genera Prisma y compila). Esperá y repetí; mirá los logs. |
| `GET /products` responde `500` con "table does not exist" | Faltan aplicar las migraciones (sección 5). |
| `no such service: ...` | Error de tipeo en el nombre del servicio. Los nombres son `db`, `backend` y `frontend`. |
| Un puerto ya está en uso | Cambiá el lado izquierdo del puerto en el compose (por ejemplo, `"5433:5432"`) o liberá el puerto. |
| `git status` muestra archivos inesperados | Revisá que no estés commiteando `.env.production` ni `scripts/.env`. |

---

## 11. Checklist de aprobación

- [ ] `docker compose config` valida sin errores.
- [ ] Los tres servicios levantan y `db` queda `(healthy)`.
- [ ] La base responde desde dentro del contenedor y desde la PC (puerto 5432).
- [ ] El backend responde en `http://localhost:3000/`.
- [ ] Con las migraciones aplicadas, `GET /products` y `GET /products/search?q=nike` responden `200`.
- [ ] El frontend responde en `http://localhost:3001`.
- [ ] El frontend ve al backend por la red de Docker (`http://backend:3000/`).
- [ ] Las variables de entorno coinciden con las esperadas.
- [ ] Los datos de la base persisten tras `down` y `up`.
- [ ] La rama solo agrega los cinco archivos descriptos en la sección 1.

---

## 12. Reporte de resultados

Al terminar, comentá en el PR:

- Sistema operativo y versión de Docker (`docker --version`).
- Para cada prueba (1 a 8): OK / falló, y en caso de falla, el mensaje de error completo.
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
| 8. Persistencia de la base | | |
