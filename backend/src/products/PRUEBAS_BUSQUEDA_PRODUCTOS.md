# Guía de pruebas — Búsqueda de productos y autocompletado

Esta guía sirve para probar la rama `feature/endpoint_busqueda` **antes de aprobar el merge a `develop`**.
Lleva unos 15 minutos y no modifica ningún archivo del repositorio.

## 1. Qué se agregó

Un único endpoint nuevo:

```
GET /products/search?q=<texto>[&page=<n>][&limit=<n>]
```

- Busca en el **modelo** y en el **nombre de la marca** del producto, sin distinguir mayúsculas.
- Separa `q` en palabras: **cada palabra** debe aparecer en el modelo o en la marca. Por eso `nike air` encuentra
  "Nike Air Max 90" (marca "Nike" + modelo "Air Max 90").
- Devuelve el mismo formato que `GET /products`: `{ data: [...], pagination: {...} }`. Cada producto incluye su
  `brand` (`id` y `name`).
- **Autocompletado:** es el mismo endpoint con un `limit` chico (por ejemplo `limit=5`). No hay un endpoint aparte.
- **Sin resultados:** responde `200` con `data: []`, sin error.
- **`q` ausente o vacío** (o solo espacios): responde `400`.

No incluye frontend: el componente de autocompletado queda para otra issue.

## 2. Preparación

Necesitás: Node.js 24 (la versión que usa el CI), npm y PostgreSQL con `psql`.

### 2.1 Traer la rama e instalar

```bash
git fetch origin
git checkout feature/endpoint_busqueda
cd backend
npm install
```

### 2.2 Base de datos de prueba

Conviene usar una base **nueva y vacía** para no tocar tus datos. Desde la carpeta `backend/`
(ajustá usuario y host si hace falta; `psql` te va a pedir la contraseña):

```bash
psql -h localhost -U postgres -c "CREATE DATABASE sneaker_dev;"
psql -h localhost -U postgres -d sneaker_dev -f ../migrations/001_product_table.sql
psql -h localhost -U postgres -d sneaker_dev -f ../migrations/002_usage_table.sql
psql -h localhost -U postgres -d sneaker_dev -f ../migrations/003_brand_table.sql
psql -h localhost -U postgres -d sneaker_dev -f ../migrations/004_category_tag.sql
```

Las migraciones se aplican **en ese orden** y no deben mostrar ningún `ERROR`.

Después cargá los datos de ejemplo (entrá con `psql -h localhost -U postgres -d sneaker_dev` y pegá el bloque):

```sql
INSERT INTO brand (name) VALUES ('Nike'), ('Adidas'), ('Puma'), ('New Balance');

INSERT INTO product (model, description, price, type, material, brand_id)
SELECT v.model, v.description, v.price, v.type::product_type, v.material, b.id
FROM (VALUES
  ('Nike', 'Air Max 90', 'Zapatilla clasica', 120.00, 'SHOE', 'cuero'),
  ('Nike', 'Air Force 1', 'Zapatilla urbana', 110.00, 'SHOE', 'cuero'),
  ('Nike', 'Pegasus 40', 'Zapatilla de running', 130.00, 'SHOE', 'malla'),
  ('Nike', 'Everyday Cushion', 'Medias deportivas', 15.00, 'SOCK', 'algodon'),
  ('Adidas', 'Ultraboost 22', 'Zapatilla de running', 180.00, 'SHOE', 'malla'),
  ('Adidas', 'Superstar', 'Zapatilla clasica', 95.00, 'SHOE', 'cuero'),
  ('Puma', 'Suede Classic', 'Zapatilla urbana', 85.00, 'SHOE', 'gamuza'),
  ('New Balance', '574 Core', 'Zapatilla casual', 100.00, 'SHOE', 'gamuza')
) AS v(brand, model, description, price, type, material)
JOIN brand b ON b.name = v.brand;

SELECT p.id, b.name AS brand, p.model FROM product p JOIN brand b ON b.id = p.brand_id ORDER BY p.id;
```

El `SELECT` final tiene que mostrar **8 filas**. Salí con `\q`.

### 2.3 Variables de entorno y cliente de Prisma

Creá `backend/.env` (el archivo está ignorado por Git, no se sube) con tu conexión:

```
DATABASE_URL="postgresql://USUARIO:CONTRASENA@localhost:5432/sneaker_dev?schema=public"
```

Si la contraseña tiene caracteres especiales (`@`, `:`, `/`, `#`, `%`), escribilos codificados en la URL
(por ejemplo `@` → `%40`). Luego generá el cliente de Prisma, una sola vez:

```bash
npx prisma generate
```

## 3. Pruebas automáticas

Desde `backend/`:

```bash
npm test
npm run lint
npx prettier --check "src/**/*.ts" "test/**/*.ts"
```

Resultado esperado:
- `npm test`: **6 suites y 56 tests en verde**. Los mensajes `ERROR [HttpExceptionFilter]` que aparecen en la consola
  son normales: el spec del filtro de errores los provoca a propósito.
- `npm run lint`: `0 warnings and 0 errors`.
- `prettier --check`: `All matched files use Prettier code style!`.

> Usá siempre `npm test` y no `npx jest`: el script del proyecto activa una bandera de Node necesaria para
> cargar los paquetes de NestJS.

## 4. Pruebas manuales del endpoint

Levantá el servidor y dejalo corriendo en esa terminal:

```bash
npm run start:dev
```

Tiene que terminar con `Nest application successfully started` (puerto 3000 por defecto).
En **otra terminal** probá las siguientes consultas:

```bash
curl -s "http://localhost:3000/products/search?q=nike"
```

> En PowerShell de Windows usá `curl.exe` en lugar de `curl`. Si tenés `jq`, podés agregar `| jq` para ver el JSON
> con formato. Los espacios de `q` van como `%20`.

### 4.1 Resultados de búsqueda

Se arma la URL como `http://localhost:3000/products/search?<consulta>`.

| # | Caso | Consulta | Resultado esperado |
|---|------|----------|--------------------|
| 1 | Nombre completo | `q=Nike%20Air%20Max%2090` | Solo `Nike Air Max 90`. `total: 1` |
| 2 | Parcial del nombre | `q=air` | `Nike Air Force 1` y `Nike Air Max 90`. `total: 2` |
| 3 | Parcial del nombre | `q=max` | Solo `Nike Air Max 90` |
| 4 | Marca | `q=nike` | 4 productos de Nike: Air Force 1, Air Max 90, Everyday Cushion, Pegasus 40. `total: 4` |
| 5 | Sin distinguir mayúsculas | `q=NIKE` | El mismo resultado que el caso 4 |
| 6 | Modelo | `q=Superstar` | Solo `Adidas Superstar` |
| 7 | Parcial de marca + modelo | `q=nik%2090` | Solo `Nike Air Max 90` |
| 8 | Marca de dos palabras | `q=new%20bal` | Solo `New Balance 574 Core` |
| 9 | Todas las palabras deben cumplirse | `q=nike%20adidas` | `data: []`, `total: 0` |

### 4.2 Autocompletado y paginación

| # | Caso | Consulta | Resultado esperado |
|---|------|----------|--------------------|
| 10 | Sugerencias con límite | `q=a&limit=3` | Exactamente 3 productos; `total: 8`, `totalPages: 3`, `limit: 3` |
| 11 | Segunda página | `q=nike&limit=2&page=2` | `Nike Everyday Cushion` y `Nike Pegasus 40`; `total: 4`, `page: 2`, `totalPages: 2` |

### 4.3 Códigos de estado y errores

Estas pruebas necesitan ver el código HTTP, por eso usan `-i`:

```bash
curl -i "http://localhost:3000/products/search?q=zzzz"
curl -i "http://localhost:3000/products/search?q="
curl -i "http://localhost:3000/products/search"
curl -i "http://localhost:3000/products/search?q=%20%20"
curl -i "http://localhost:3000/products/search?q=nike&limit=0"
```

| Consulta | Resultado esperado |
|----------|--------------------|
| `q=zzzz` (sin coincidencias) | `HTTP/1.1 200 OK` y `{"data":[],"pagination":{"total":0,"page":1,"limit":10,"totalPages":0}}` |
| `q=` (vacío) | `HTTP/1.1 400` con `"q should not be empty"` |
| sin `q` | `HTTP/1.1 400` con `"q should not be empty"` y `"q must be a string"` |
| `q=%20%20` (solo espacios) | `HTTP/1.1 400` con `"q should not be empty"` |
| `limit=0` | `HTTP/1.1 400` con `"limit must not be less than 1"` |

### 4.4 Formato de la respuesta

```bash
curl -s "http://localhost:3000/products/search?q=superstar"
```

Debe tener esta forma (`price` llega como texto, igual que en `GET /products`):

```json
{
  "data": [
    {
      "id": 6,
      "model": "Superstar",
      "description": "Zapatilla clasica",
      "price": "95",
      "type": "SHOE",
      "material": "cuero",
      "brand_id": 2,
      "brand": { "id": 2, "name": "Adidas" }
    }
  ],
  "pagination": { "total": 1, "page": 1, "limit": 10, "totalPages": 1 }
}
```

Fijate que cada producto trae el objeto `brand` y que `pagination` tiene `total`, `page`, `limit` y `totalPages`.

### 4.5 Que no se rompió nada existente

```bash
curl -i "http://localhost:3000/products"
curl -i "http://localhost:3000/products/1"
```

Ambas deben responder `200 OK` como antes. En particular, `/products/search` **no** debe responder
"numeric string is expected": eso indicaría que la ruta quedó después de `/products/:id`.

## 5. Qué revisar en el código

Cambios de la rama respecto de `develop` (6 archivos, todos en `backend/src/products/`):

| Archivo | Qué mirar |
|---------|-----------|
| `dto/search-products-query.dto.ts` | `q` obligatorio y recortado (`trim`); `page` y `limit` con los mismos defaults que `ProductsQueryDto` |
| `products.service.ts` | `buildSearchFilter` (AND entre palabras, OR entre modelo y marca) y `search` (`findMany` + `count` en `$transaction`, con `include: { brand: true }`) |
| `products.controller.ts` | El handler `@Get('search')` está declarado **antes** de `@Get(':id')` |
| `*.spec.ts` (3 archivos) | Tests nuevos del DTO, el service y el controller |

Puntos de la guía de desarrollo (`docs/DEV_GUIDE.md`) a verificar: tres capas respetadas, Prisma solo en el service,
JSDoc en lo nuevo, tests incluidos, sin SQL crudo ni dependencias nuevas.

En los specs de productos también se ajustaron los fixtures `price` y `size` para que tipen con `Decimal`.
No afecta el comportamiento.

## 6. Fuera de alcance (a propósito)

No se incluye: filtros adicionales, ranking por stock, historial de búsquedas, recomendaciones, componente de frontend,
cambios de esquema ni dependencias nuevas.

Limitaciones conocidas: la búsqueda no ignora tildes (`Pegasus` no encuentra `Pégasus`) y no se probaron los
caracteres especiales `%` y `_`.

## 7. Checklist de aprobación

- [ ] Las migraciones `001` a `004` se aplican sin errores y los datos de ejemplo cargan (8 filas).
- [ ] `npm test` en verde (6 suites, 56 tests).
- [ ] `npm run lint` y `prettier --check` sin errores.
- [ ] Casos 1 a 9 de la sección 4.1 con el resultado esperado.
- [ ] Autocompletado y paginación (casos 10 y 11) correctos.
- [ ] Sin resultados → `200` con `data: []` (no hay error).
- [ ] `q` vacío, ausente o solo espacios → `400`.
- [ ] `GET /products` y `GET /products/:id` siguen funcionando.
- [ ] El código cumple la guía de desarrollo y no agrega nada fuera de la issue.

## 8. Si algo falla

Anotá en el PR: la consulta exacta que hiciste, la respuesta que obtuviste (código HTTP y cuerpo) y la que esperabas.
Si es un error 500, sumá las últimas líneas de la terminal del servidor.

Cuando termines de probar, podés borrar la base de prueba con
`psql -h localhost -U postgres -c "DROP DATABASE sneaker_dev;"` y quitar tu `backend/.env` si ya no lo usás.
