# TP13 - Salas: consultas web y MongoDB

Aplicación de gestión de reservas desarrollada con Node.js, Express, EJS, Mongoose y MongoDB Atlas. Continúa el TP 12 y agrega búsqueda literal, filtro exacto, ordenamiento y paginación compartidos entre la web y la API.

## 1. Modalidad y entrega

- Modalidad: individual.
- Base de datos: MongoDB Atlas Free, base `reservas_salas_u13`, colección `reservas`.
- Entrega: URL pública de GitHub → `PENDIENTE_DE_COMPLETAR` (reemplazar este marcador por la URL del repositorio una vez subido).
- No se incluyen `.env`, credenciales ni `node_modules`. El repositorio solo versiona `.env.example` con marcadores.

## 2. Requisitos

- Node.js 20.19 o superior.
- npm.
- Una base MongoDB Atlas accesible desde la computadora, con la IP habilitada en Network Access y un usuario con permisos sobre la base.

## 3. Instalación y configuración

Desde la raíz del proyecto:

```bash
npm ci
```

Copiar `.env.example` como `.env` y completar solo los marcadores:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://USUARIO:CLAVE@HOST/reservas_salas_u13?retryWrites=true&w=majority
```

Reemplazar `USUARIO`, `CLAVE` y `HOST` por los datos reales. **No compartir ni subir `.env`.** El `.gitignore` excluye `.env`, `.env.*` y `node_modules/`, y conserva `.env.example`.

## 4. Ejecutar y comprobar

```bash
npm ci
npm run check
node --env-file=.env scripts/comprobar-conexion.js
node --env-file=.env src/index.js
```

`npm start` es equivalente a iniciar con `node --env-file-if-exists=.env src/index.js`. `npm run check` ejecuta Prettier y ESLint y termina con `exit 0`. El script de conexión comprueba URI, red y permisos antes de levantar el servidor.

URLs locales:

- Aplicación: http://localhost:3000/
- Listado: http://localhost:3000/reservas
- Estado y conteo global: http://localhost:3000/estado → `{ "estado": "ok", "baseDatos": "conectada", "totalReservas": 6 }`

## 5. Datos de práctica

Si la colección estaba vacía se crearon seis reservas. No se duplicaron altas ni se vació la colección. IDs reales usados en las evidencias:

| ID                         | Estudiante    | Email                 | Sala       | Fecha      | Turno  | Personas | Estado      |
| -------------------------- | ------------- | --------------------- | ---------- | ---------- | ------ | -------- | ----------- |
| `6b0ae4910b7836555d3e62cf` | Ana Alba      | ana.alba@example.com  | Sala Norte | 2026-11-18 | Mañana | 1        | `pendiente` |
| `6b0ae4b50b7836555d3e62d0` | Ana Berta     | ana.berta@example.com | Sala Norte | 2026-11-18 | Mañana | 2        | `pendiente` |
| `6b0ae4dc0b7836555d3e62d1` | Ana Clara     | ana.clara@example.com | Sala Norte | 2026-11-18 | Mañana | 3        | `pendiente` |
| `6b0ae52211c7ade8a780f110` | Ana Diana     | ana.diana@example.com | Sala Sur   | 2026-11-18 | Mañana | 4        | `pendiente` |
| `6b0ae54b11c7ade8a780f112` | Bruno Ejemplo | bruno@example.com     | Sala Norte | 2026-11-18 | Mañana | 2        | `pendiente` |
| `6b0ae5ac11c7ade8a780f113` | Carla (A+B)   | carla@example.com     | Sala Sur   | 2026-11-18 | Mañana | 1        | `pendiente` |

Los seis estados están guardados en minúscula. Los formularios muestran `Pendiente`, `Confirmada` y `Rechazada`, pero envían el valor en minúscula.

## 6. Criterios de consulta

La función compartida `leerCriterios()` valida la entrada antes de tocar MongoDB:

| Parámetro | Regla                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `q`       | Fragmento literal del estudiante. `trim`; vacío significa todos; máximo 60 caracteres. Ignora mayúsculas, **no** ignora tildes. |
| `sala`    | Igualdad exacta después de `trim`; vacío significa todas; máximo 80 caracteres.                                                 |
| `orden`   | `estudiante` (predeterminado), `personas-asc` o `personas-desc`. Desempate por `_id`.                                           |
| `pagina`  | Entero entre 1 y 1000; predeterminado 1.                                                                                        |
| `limite`  | Entero entre 1 y 20; predeterminado 2.                                                                                          |

**Búsqueda vs. filtro.** `q` busca un fragmento dentro de `estudiante` usando una expresión regular escapada: `+`, `[`, `.*` y otros signos se tratan como texto literal. `sala` no busca un fragmento: exige que el valor sea exactamente igual al guardado. Ambos criterios se combinan con `AND` en el servidor. No se pasa `req.query` directamente a MongoDB, no se aceptan operadores y se rechazan claves desconocidas, valores repetidos y tipos no textuales con `400`.

La respuesta de `GET /api/reservas/consulta` es siempre un objeto:

```json
{
  "datos": [],
  "pagina": 1,
  "limite": 2,
  "total": 6,
  "paginas": 3
}
```

Sin coincidencias o con una página válida fuera del resultado el código es `200`, nunca `404`. `datos.length` es el tamaño de la página; `total` es el conteo global del filtro.

## 7. Rutas web

| Método | Ruta                     | Acción                                     |
| ------ | ------------------------ | ------------------------------------------ |
| GET    | `/`                      | Página de inicio                           |
| GET    | `/estado`                | Conteo global real de MongoDB              |
| GET    | `/reservas`              | Listar, buscar, filtrar, ordenar y paginar |
| GET    | `/reservas/nueva`        | Mostrar formulario de alta                 |
| POST   | `/reservas`              | Crear reserva                              |
| GET    | `/reservas/:id`          | Ver detalle                                |
| GET    | `/reservas/:id/editar`   | Mostrar edición completa                   |
| POST   | `/reservas/:id/editar`   | Guardar edición completa                   |
| GET    | `/reservas/:id/estado`   | Mostrar cambio parcial de estado           |
| POST   | `/reservas/:id/estado`   | Guardar solo el estado                     |
| GET    | `/reservas/:id/eliminar` | Mostrar confirmación de borrado            |
| POST   | `/reservas/:id/eliminar` | Confirmar eliminación                      |

El formulario de `/reservas` permite elegir `limite` y **no envía `pagina`**: un nuevo envío vuelve a la página 1. Los enlaces `Anterior` y `Siguiente` conservan `q`, `sala`, `orden` y `limite` mediante `URLSearchParams`.

## 8. API REST

| Método | Ruta                     | Acción                                |
| ------ | ------------------------ | ------------------------------------- |
| GET    | `/api/reservas`          | Listar con criterios y paginación     |
| GET    | `/api/reservas/consulta` | Consultar con criterios y paginación  |
| GET    | `/api/reservas/:id`      | Obtener una reserva (sin cambios)     |
| POST   | `/api/reservas`          | Crear una reserva                     |
| PUT    | `/api/reservas/:id`      | Reemplazar los siete campos editables |
| PATCH  | `/api/reservas/:id`      | Actualizar `personas` y/o `estado`    |
| DELETE | `/api/reservas/:id`      | Eliminar una reserva                  |

`GET /api/reservas/consulta` está declarada antes de `/api/reservas/:id`. Para POST, PUT y PATCH enviar `Content-Type: application/json`. PUT requiere exactamente `estudiante`, `email`, `sala`, `fecha`, `turno`, `personas` y `estado`.

Ejemplos:

```text
/api/reservas/consulta
/api/reservas/consulta?q=ana
/api/reservas/consulta?q=ana&sala=Sala%20Norte&orden=personas-asc&pagina=2&limite=2
/api/reservas/consulta?q=A%2BB
```

## 9. Correcciones heredadas del TP 12

1. **Cambio parcial de estado.** `GET /reservas/:id/estado` precarga el valor actual y ofrece `Cancelar y volver al detalle` como enlace de lectura. `POST /reservas/:id/estado` acepta únicamente `pendiente`, `confirmada` o `rechazada`, guarda `res.locals.formularioEstado` para recuperar errores en esa vista y usa `servicio.actualizar()`, la misma función de `PATCH /api/reservas/:id`. El `POST` válido responde `303` con `Location: /reservas/<ID>`. Cuerpo vacío, valor inventado, mayúsculas, campos extra o campo repetido → `400` sin escribir.
2. **Eliminación confirmada.** `GET /reservas/:id/eliminar` solo lee. `POST /reservas/:id/eliminar` exige exactamente `confirmar=si`: con cuerpo vacío, `confirmar=no`, repetidos o campos extra responde `400` sin borrar; con `confirmar=si` responde `303` a `/reservas`. Si el registro ya no existe, responde `404`. `DELETE /api/reservas/:id` comparte el servicio y devuelve `204` o `404`.
3. **Listado paginado y conteo global.** `GET /api/reservas` y `GET /api/reservas/consulta` usan el mismo contrato paginado. `GET /estado` devuelve el conteo real de MongoDB sin filtros.

Los estados permitidos son `pendiente`, `confirmada` y `rechazada` (en minúscula) y el valor inicial es `pendiente`, asignado por el default del esquema. `validarReserva` ignora cualquier `estado` enviado por el cliente, tanto en el formulario web como en `POST /api/reservas`.

Archivos heredados de referencia de clase (`disponibilidad.ejs`, `reservas_clase.js`, `errores1.js`, `reservas_old.js`) no están montados: la vista activa es `views/reservas/estado.ejs`.

## 10. Evidencias reproducibles

Colección sugerida en Postman: **TP 13 - Reservas**. Base: `http://localhost:3000`. Las respuestas siguientes corresponden a la ejecución final con los seis datos de la sección 5.

### 10.1 Misma consulta en web y API

| Consulta                    | Web                                 | API                                              | Resultado                                                       |
| --------------------------- | ----------------------------------- | ------------------------------------------------ | --------------------------------------------------------------- |
| Sin criterios               | `/reservas`                         | `/api/reservas/consulta`                         | `200`, `total=6`, `pagina=1`, `limite=2`, `paginas=3`, 2 fichas |
| `q=ana`                     | `/reservas?q=ana`                   | `/api/reservas/consulta?q=ana`                   | `200`, `total=4`, `paginas=2`, 2 fichas (Ana Alba y Ana Berta)  |
| `q=ana` + `sala=Sala Norte` | `/reservas?q=ana&sala=Sala%20Norte` | `/api/reservas/consulta?q=ana&sala=Sala%20Norte` | `200`, `total=3`, `paginas=2`, 2 fichas                         |

### 10.2 Página siguiente con criterios

- Web: http://localhost:3000/reservas?q=ana&orden=personas-asc&pagina=2&limite=2
- API: http://localhost:3000/api/reservas/consulta?q=ana&orden=personas-asc&pagina=2&limite=2
- Resultado: `200`, `total=4`, `pagina=2`, `limite=2`, `paginas=2`; `datos` contiene las reservas de 3 y 4 personas (Ana Clara y Ana Diana).
- La web muestra `Página 2 de 2` con `Anterior` y sin `Siguiente`. El enlace de `Anterior` conserva `q=ana`, `orden=personas-asc` y `limite=2`.
- Cambiando la búsqueda desde la página 2 y enviando el formulario, la respuesta vuelve a `pagina=1`.

### 10.3 Caso literal con signos

| URL API                          | Resultado                                            |
| -------------------------------- | ---------------------------------------------------- |
| `/api/reservas/consulta?q=A%2BB` | `200`, `total=1`, única ficha: Carla (A+B)           |
| `/api/reservas/consulta?q=%5B`   | `200`, `total=0`, `paginas=0`, `datos=[]`, sin error |
| `/api/reservas/consulta?q=.*`    | `200`, `total=0`, `paginas=0`, `datos=[]`, sin error |

Los corchetes y `.*` no se interpretan como patrones: solo se comparan como texto dentro de `estudiante`.

### 10.4 Sin coincidencias

- API: `/api/reservas/consulta?q=ZZZsincoincidencias` → `200`, `total=0`, `paginas=0`, `datos=[]`.
- API: `/api/reservas/consulta?sala=Inexistente` → `200`, `total=0`, `paginas=0`.
- Web: `/reservas?q=ZZZsincoincidencias` → `200`, muestra `No hay coincidencias para estos criterios`, mantiene `q` visible y ofrece `Limpiar criterios`.

### 10.5 Página válida fuera de resultados

- API: `/api/reservas/consulta?q=ana&sala=Sala%20Norte&pagina=3&limite=2` → `200`, `total=3`, `paginas=2`, `pagina=3`, `datos=[]`.
- Web: la misma consulta en `/reservas` → `200`, avisa `Esta página no tiene resultados. La consulta sí tiene coincidencias.` y ofrece `Volver a la primera página` con los mismos criterios. No muestra `Página 3 de 2`.

### 10.6 Error de entrada

Cada caso se probó por separado sobre la última solicitud válida. La API responde `400` con JSON `{"error":"Revisá los datos enviados.","campos":[]}`; la web responde `400` con HTML, mensaje seguro y `Volver al catálogo` con enlace a `/reservas`.

| Parámetro probado           | API   | Web   |
| --------------------------- | ----- | ----- |
| `pagina=0`                  | `400` | `400` |
| `pagina=1.5`                | `400` | `400` |
| `limite=21`                 | `400` | `400` |
| `orden=inventado`           | `400` | `400` |
| `orden=` (vacío)            | `400` | `400` |
| `q=ana&q=berta` (repetido)  | `400` | `400` |
| `campo=valor` (desconocido) | `400` | `400` |

Volver a `/api/reservas/consulta?q=ana` después de cualquier error devuelve `200`, `total=4`. No se exige conservar un texto inválido en el formulario; sí se conservan los criterios válidos al navegar.

### 10.7 Continuidad del CRUD

Con un registro descartable creado y borrado durante la verificación:

| Paso                                                      | Resultado                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `POST /api/reservas` con `estado=confirmada` en el cuerpo | `201`, `Location: /api/reservas/<ID>`, estado guardado `pendiente` (el cliente no fija el estado) |
| `GET /reservas/<ID>/estado`                               | `200`, `Pendiente` precargado, opción `Rechazada` visible                                         |
| `POST /reservas/<ID>/estado` con `estado=RECHAZADA`       | `400`, documento intacto                                                                          |
| `POST /reservas/<ID>/estado` con `estado=rechazada`       | `303` a `/reservas/<ID>`                                                                          |
| `PATCH /api/reservas/<ID>` con `{"estado":"rechazada"}`   | `200`                                                                                             |
| `PATCH /api/reservas/<ID>` con `{"estado":"Rechazada"}`   | `400`                                                                                             |
| `POST /reservas/<ID>/eliminar` con `confirmar=si`         | `303` a `/reservas`                                                                               |
| `GET /api/reservas/<ID>` posterior                        | `404`                                                                                             |
| `GET /estado` inicial y final                             | `totalReservas=6` → `totalReservas=6`                                                             |

El registro descartable se eliminó; los seis datos de práctica quedaron intactos.

## 11. Seguridad

- No subir `.env`, contraseñas ni URI reales de MongoDB.
- No subir `node_modules`; se recupera con `npm ci`.
- No se agregaron autenticación, nuevas entidades, índices avanzados ni frontend con `fetch`.
