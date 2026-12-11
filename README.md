# TP 13 - Salas: consultas web y MongoDB

Aplicación web de reservas de salas desarrollada con **Node.js, Express, EJS, Mongoose y MongoDB Atlas**. Continúa el TP 12 y agrega consulta web con búsqueda literal, filtro exacto, ordenamiento y paginación, compartiendo la misma lógica con la API.

## 1. Datos de entrega

- **Modalidad:** individual.
- **Base de datos:** MongoDB Atlas, base `reservas_salas_u13`, colección `reservas`.
- **Entrega:** URL pública de GitHub -> `PENDIENTE_DE_COMPLETAR` (reemplazar por la URL real del repositorio).
- **No subir:** `.env`, credenciales, URI real ni `node_modules` (solo se versiona `.env.example`).

## 2. Requisitos

- Node.js `>= 20.19.0`
- npm
- Cuenta/base en MongoDB Atlas con IP habilitada y usuario con permisos sobre la base.

## 3. Instalación y configuración

```bash
npm ci
```

Copiar `.env.example` como `.env` y completar los valores reales:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://USUARIO:CLAVE@HOST/reservas_salas_u13?retryWrites=true&w=majority
```

> No compartir ni subir el `.env`. `.gitignore` excluye `.env`, `.env.*` y `node_modules/`.

## 4. Ejecución y verificación

```bash
npm ci
npm run check
node --env-file=.env scripts/comprobar-conexion.js
node --env-file=.env src/index.js
```

- `npm start` inicia con `node --env-file-if-exists=.env src/index.js`.
- `npm run check` ejecuta Prettier + ESLint.

URLs locales:

- Inicio: `http://localhost:3000/`
- Listado/consulta web: `http://localhost:3000/reservas`
- Estado (conteo global real): `http://localhost:3000/estado`

## 5. Criterios de consulta (TP 13)

La función compartida `src/servicios/criterios-reservas.js` (`leerCriterios`) valida la entrada antes de consultar MongoDB. La web (`GET /reservas`) y la API (`GET /api/reservas` / `GET /api/reservas/consulta`) usan el mismo contrato.

| Parámetro | Regla                                                                                                                                                                                                                                                          |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `q`       | Búsqueda literal por `estudiante` (fragmento). Se aplica `trim`; vacío = todos. Máximo 60 caracteres. No distingue mayúsculas/minúsculas, **sí** distingue tildes. Los caracteres especiales (`+`, `[`, `.*`, etc.) se escapan y se tratan como texto literal. |
| `sala`    | Filtro por igualdad exacta (después de `trim`). Vacío = todas. Máximo 80 caracteres.                                                                                                                                                                           |
| `orden`   | `estudiante` (predeterminado), `personas-asc`, `personas-desc`. Desempate por `_id`.                                                                                                                                                                           |
| `pagina`  | Entero entre 1 y 1000. Predeterminado: 1.                                                                                                                                                                                                                      |
| `limite`  | Entero entre 1 y 20. Predeterminado: 2.                                                                                                                                                                                                                        |

Reglas importantes:

- `q` y `sala` se combinan con **AND** en el servidor.
- No se pasa `req.query` directo a MongoDB ni se aceptan operadores.
- Parámetros desconocidos, repetidos, tipos no textuales o valores fuera de rango => **400**.
- Sin coincidencias, o página válida fuera de rango => **200** con `datos: []` (no 404). `total` es el conteo global del filtro; `paginas = Math.ceil(total / limite)`.
- El formulario web no envía `pagina`: una nueva búsqueda vuelve a la página 1. Los enlaces Anterior/Siguiente conservan criterios con `URLSearchParams`.

Respuesta JSON de consulta:

```json
{
  "datos": [],
  "pagina": 1,
  "limite": 2,
  "total": 0,
  "paginas": 0
}
```

## 6. Rutas web

| Método | Ruta                     | Acción                                             |
| ------ | ------------------------ | -------------------------------------------------- |
| GET    | `/`                      | Inicio                                             |
| GET    | `/estado`                | Estado + conteo global real de MongoDB             |
| GET    | `/reservas`              | Listar/buscar/filtrar/ordenar/paginar              |
| GET    | `/reservas/nueva`        | Formulario de alta                                 |
| POST   | `/reservas`              | Crear reserva                                      |
| GET    | `/reservas/:id`          | Detalle                                            |
| GET    | `/reservas/:id/editar`   | Formulario de edición completa                     |
| POST   | `/reservas/:id/editar`   | Guardar edición completa                           |
| GET    | `/reservas/:id/estado`   | Formulario de cambio parcial de estado             |
| POST   | `/reservas/:id/estado`   | Guardar solo estado (303 al detalle)               |
| GET    | `/reservas/:id/eliminar` | Confirmación de eliminación                        |
| POST   | `/reservas/:id/eliminar` | Eliminar (requiere `confirmar=si`, 303 al listado) |

## 7. API REST

Prefijo `/api/reservas`. Respuestas JSON (incluye errores).

| Método | Ruta                     | Acción                                                |
| ------ | ------------------------ | ----------------------------------------------------- |
| GET    | `/api/reservas`          | Listar con criterios y paginación                     |
| GET    | `/api/reservas/consulta` | Consultar con criterios y paginación (mismo contrato) |
| GET    | `/api/reservas/:id`      | Obtener una reserva                                   |
| POST   | `/api/reservas`          | Crear reserva (`201` + `Location`)                    |
| PUT    | `/api/reservas/:id`      | Reemplazo completo (7 campos)                         |
| PATCH  | `/api/reservas/:id`      | Actualización parcial (`personas` y/o `estado`)       |
| DELETE | `/api/reservas/:id`      | Eliminar (`204`, o `404` si no existe)                |

Notas:

- `GET /api/reservas/consulta` está declarada antes de `/:id`.
- POST/PUT/PATCH esperan `Content-Type: application/json`.
- PUT requiere exactamente: `estudiante`, `email`, `sala`, `fecha`, `turno`, `personas`, `estado`.
- PATCH acepta solo `personas` y/o `estado`.
- El estado permitido es `pendiente`, `confirmada` o `rechazada` (minúsculas). El alta ignora `estado` enviado por el cliente y usa el default `pendiente`.

Ejemplos:

```text
/api/reservas/consulta
/api/reservas/consulta?q=ana
/api/reservas/consulta?q=ana&sala=Sala%20Norte&orden=personas-asc&pagina=2&limite=2
/api/reservas/consulta?q=A%2BB
```

## 8. Comprobación funcional (realizada)

Verificado sobre la base configurada en `.env`:

- `npm run check` (Prettier + ESLint): OK.
- `leerCriterios()`: defaults, trim, rangos/orden válidos y rechazos (`pagina=0`, `pagina=1.5`, `limite=21`, `orden` inválido/vacío, parámetro desconocido, `q` repetido, longitudes máximas) => OK.
- Consulta real en MongoDB (servicio `buscar`):
  - sin criterios: devuelve total/paginación/datos OK;
  - `q=ana`: filtra por fragmento literal (case-insensitive) OK;
  - `q=ana&sala=Sala Norte`: combinación AND OK;
  - `q=ana&orden=personas-asc&pagina=2&limite=2`: orden + paginación OK;
  - `q=A+B`, `q=[`, `q=.*`: tratados como texto literal (sin error, regex escapada) OK;
  - sin coincidencias / página fuera de rango: `200` lógico con `datos: []` y `total/paginas` correctos OK;
  - `contar()` (estado global): OK.

## 9. Evidencias sugeridas para entregar (Postman / web)

- Misma consulta en web y API: sin criterios, `q=ana`, `q=ana&sala=Sala%20Norte`.
- Página siguiente conservando criterios (`q=ana&orden=personas-asc&pagina=2&limite=2`).
- Búsqueda literal: `q=A%2BB` (encuentra) y `q=%5B` / `q=.*` (0 resultados, sin error).
- Sin coincidencias (`q=ZZZsincoincidencias`) y página válida fuera de resultados.
- Errores 400: `pagina=0`, `pagina=1.5`, `limite=21`, `orden=inventado`, `orden=` vacío, parámetro repetido, parámetro desconocido.
- Continuidad CRUD: alta (estado default pendiente), cambio de estado web (303), PATCH, DELETE (204/404) y `/estado` con conteo global.

## 10. Estructura relevante

```text
src/
  app.js
  index.js
  config/ (entorno, base-datos)
  controladores/reservas.js
  middleware/ (reservas, cambios-reservas, errores, solicitudes)
  modelos/reserva.js
  rutas/ (reservas.js, reservas-api.js)
  servicios/ (criterios-reservas.js, reservas-mongo.js)
views/reservas/ (lista, detalle, nueva, editar, estado, eliminar)
scripts/ (comprobar-conexion, crear-reserva, listar-reservas, validar-reserva)
```
