# Guía de pruebas — Entorno de producción con Docker

Esta guía explica cómo levantar el proyecto en modo **producción** con Docker y cómo validar que funciona.

Rama: `feature/docker-produccion` (base: `develop`).

---

## 1. Qué se agregó

Se crearon **cinco archivos nuevos**. No se modificó ningún archivo existente.

| Archivo | Carpeta | Para qué sirve |
|---------|---------|----------------|
| `docker-compose.yml` | raíz del repo | Define y conecta los dos servicios de producción: `backend` y `frontend`. |
| `Dockerfile` | `backend/` | Imagen de producción del backend (multi-stage build, Node 24 alpine). |
| `Dockerfile` | `frontend/` | Imagen de producción del frontend (multi-stage build, Node 24 alpine). |
| `.env` | `backend/` | Variables de entorno del backend en producción. |
| `.env` | `frontend/` | Variables de entorno del frontend en producción. |

### 1.1 Servicios

| Servicio | Puerto en tu PC | Puerto interno |
|----------|-----------------|----------------|
| `backend` | `3000` | `3000` |
| `frontend` | `3001` | `3000` |

- **La base de datos NO está dockerizada.** Solo se contenedorizan `backend` y `frontend`. La base debe estar disponible externamente (se conecta por `DATABASE_URL` en `backend/.env`).
- Dentro de la red de Docker, el frontend llama al backend como `http://backend:3000`.

### 1.2 Decisiones de configuración

- **Multi-stage builds** en ambos Dockerfile: separan `deps`, `builder` y `runner` para reducir el tamaño final.
- **Código copiado en la imagen** (no montado como volumen): no hay hot-reload en producción.
- **Usuario no root:** los contenedores corren como `nestjs` / `nextjs`.
- **Política de reinicio:** `unless-stopped`.
- **Red dedicada:** `sneaker-prod`.
- **Variables de entorno:** se leen desde `./backend/.env` y `./frontend/.env`.

---

## 2. Requisitos

- Docker Desktop instalado y en ejecución.
- Puertos **3000** y **3001** libres.
- Una base de datos PostgreSQL **externa** accesible (no dentro de Docker).

---

## 3. Preparar variables de entorno

Revisá que existan y estén bien configurados:

`backend/.env`:
```
DATABASE_URL="postgresql://USUARIO:CONTRASENA@HOST_EXTERNO:5432/sneaker?schema=public"
PORT=3000
NODE_ENV=production
```

`frontend/.env`:
```
NEXT_PUBLIC_API_URL=http://localhost:3000
HOSTNAME=0.0.0.0
NODE_ENV=production
```

---

## 4. Levantar el entorno

```bash
docker compose -f docker-compose.yml up -d --build
```

Verificá estado:

```bash
docker compose -f docker-compose.yml ps
```

Esperado: `backend` y `frontend` en `Up`.

---

## 5. Pruebas

| # | Comando | Resultado esperado |
|---|---------|-------------------|
| 1 | `docker compose -f docker-compose.yml config` | Imprime la config sin errores |
| 2 | `curl -i http://localhost:3000/` | `200 OK` + `Hello World!` |
| 3 | `curl -i http://localhost:3000/products` | `200 OK` (datos de la base externa o vacíos) |
| 4 | `curl -i "http://localhost:3000/products/search?q=nike"` | `200 OK` |
| 5 | `curl -i http://localhost:3001` | `200 OK` + HTML |
| 6 | `docker compose -f docker-compose.yml exec frontend wget -qO- http://backend:3000/` | `Hello World!` |
| 7 | `docker compose -f docker-compose.yml exec backend printenv PORT NODE_ENV` | `3000` + `production` |
| 8 | `docker compose -f docker-compose.yml exec frontend printenv NEXT_PUBLIC_API_URL HOSTNAME NODE_ENV` | `http://localhost:3000` + `0.0.0.0` + `production` |

---

## 6. Detener

```bash
docker compose -f docker-compose.yml down
```

---

## 7. Checklist de aprobación

- [ ] `docker compose config` válido.
- [ ] `backend` y `frontend` en `Up`.
- [ ] `GET /` en `:3000` responde `200`.
- [ ] `GET /products` y `GET /products/search?q=nike` responden `200`.
- [ ] `GET /` en `:3001` responde `200`.
- [ ] El frontend ve al backend por `http://backend:3000/`.
- [ ] Variables de entorno correctas.
- [ ] Solo se agregaron los 5 archivos nuevos.
