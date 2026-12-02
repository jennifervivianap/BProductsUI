# BProductsUI — Módulo de productos financieros

Aplicación Angular (standalone components, SSR/prerender) para consultar y administrar
productos financieros, con un respaldo local en `localStorage` cuando el servicio remoto
no está disponible.

## 1. Descripción general y arquitectura

El módulo vive en `src/app/features/products` y separa responsabilidades así:

| Capa | Archivo | Responsabilidad |
| --- | --- | --- |
| Listado | `components/product-list/product-list.ts` / `.html` / `.scss` | Búsqueda, paginación, menú contextual, modal de eliminación y estados de carga/error. |
| Formulario | `components/product-form/product-form.ts` / `.html` / `.validators.ts` | Crear y editar productos; validaciones reutilizables en funciones puras. |
| Servicio HTTP | `services/financial-products.service.ts` | `getProducts`, `createProduct`, `updateProduct`, `deleteProduct`, verificación de ID y mapeo de errores. |
| Respaldo local | `services/product-local-fallback.service.ts` | 22 productos semilla, persistencia en `localStorage` y bandera `isLocalMode`. |
| Modelo | `src/app/core/models/financial-product.model.ts` | Interfaz `FinancialProduct`. |
| Configuración | `src/app/core/config/api.config.ts` | `baseUrl` de la API. |
| Raíz | `src/app/app.ts` | `App`: cabecera (`HeaderComponent`) y `router-outlet`. |

Principios aplicados (SOLID):

- **Responsabilidad única:** los componentes no hacen HTTP ni acceden a `localStorage`
  directamente; delegan en los servicios. Las reglas de validación están en
  `product-form.validators.ts`.
- **Inversión de dependencias:** los componentes reciben los servicios por inyección y
  el validador de ID único recibe la función de comprobación (`checkExists`).
- **Abierto/cerrado:** el respaldo local se añade como una capa aparte sin modificar el
  contrato del servicio HTTP.

## 2. Funcionalidades implementadas

### Listado con búsqueda y paginación
- Búsqueda en tiempo real por `id`, nombre y descripción (sin distinguir mayúsculas);
  al buscar se vuelve a la página 1.
- Paginación con tamaños `[5, 10, 20]` (por defecto 5), navegación anterior/siguiente e
  indicador «Página X de Y» y contador de resultados.
- Si el servicio falla (503, sin conexión o más de 10 s) se muestra un error con
  «Reintentar» y «Usar datos de respaldo». No hay cambio automático a datos locales.

### Creación de productos (F4)
- El botón «Agregar» navega a `/products/new`.
- Si el servicio falla o la app está en modo local, el producto se guarda en el
  respaldo local y se navega a `/`.

### Edición de productos (F5)
- Ruta `/products/edit/:id`; el producto se busca en el servicio y, si falla o se está en
  modo local, en el respaldo local.
- El campo `id` aparece deshabilitado.
- Se mantienen todas las validaciones. Una fecha de liberación histórica (anterior a
  hoy) se acepta si **no se modifica**; si se cambia, debe ser `>= hoy`.
- Se actualiza vía `updateProduct` y, si falla o está en modo local, en el respaldo local.

### Menú contextual y eliminación (D3, D4, F6)
- Cada fila tiene un menú desplegable (⋮) con **Editar** (navega a
  `/products/edit/:id`) y **Eliminar**. Se cierra al hacer clic fuera, con Escape o al
  pulsar de nuevo el botón.
- «Eliminar» abre un modal de confirmación con los botones **Cancelar** y **Confirmar**.
- Al confirmar: en modo normal se llama a `deleteProduct(id)`; si falla, o en modo local,
  se llama a `deleteLocalProduct(id)`. La lista se actualiza sin alterar búsqueda ni
  paginación. Si falla el almacenamiento se muestra un mensaje y el producto se conserva.
- Los productos semilla no se guardan en `localStorage`: al eliminarlos desaparecen de
  la vista pero reaparecen al volver a cargar los datos locales.

## 3. Reglas de validación del formulario

| Campo | Regla | Mensaje |
| --- | --- | --- |
| `id` | Obligatorio, 3–10 caracteres, único (se valida al salir del campo) | `ID requerido!`, `ID debe tener entre 3 y 10 caracteres!`, `ID no válido! Ya existe.`, `No se pudo validar el ID en este momento!` |
| `name` | Obligatorio, 5–100 caracteres | `Nombre requerido!`, `Nombre debe tener entre 5 y 100 caracteres!` |
| `description` | Obligatoria, 10–200 caracteres | `Descripción requerida!`, `Descripción debe tener entre 10 y 200 caracteres!` |
| `logo` | Obligatorio (no se valida formato URL) | `Logo requerido!` |
| `date_release` | Obligatoria, `>= hoy` en creación o al modificarla en edición | `Fecha de liberación requerida!`, `La fecha debe ser igual o mayor a la fecha actual!` |
| `date_revision` | Obligatoria, exactamente +1 año respecto a la liberación (se recalcula automáticamente) | `Fecha de revisión requerida!`, `Debe ser exactamente un año posterior a la fecha de liberación!` |

El botón «Enviar» se deshabilita mientras el formulario sea inválido, esté pendiente de
validación asíncrona o se esté enviando.

## 4. Respaldo local (`localStorage`)

`ProductLocalFallbackService` administra los datos locales:

- **Clave:** `b_products_ui_local_fallback_v1` (arreglo JSON de `FinancialProduct`).
- **Datos mostrados en modo local:** los productos guardados (primero) más los 22
  productos semilla que no tengan el mismo `id`.
- **Guardar:** `saveLocalProduct(product)` inserta o reemplaza por `id`.
- **Eliminar:** `deleteLocalProduct(id)` quita el producto del almacenamiento.
- **Lectura:** `getSavedProducts()` lanza error si el formato guardado es inválido;
  los componentes lo informan al usuario.
- **Modo local (`isLocalMode`):** se activa al elegir «Usar datos de respaldo» o al
  guardar localmente. Mientras esté activo no se llama al servicio remoto. «Reintentar
  conexión» lo desactiva y consulta de nuevo el servicio.
- Los datos locales no se sincronizan con la API.

## 5. Rutas y configuración SSR/Prerender

| Ruta | Componente | Render del servidor |
| --- | --- | --- |
| `''` | `ProductListComponent` | Prerender |
| `products/new` | `ProductFormComponent` (lazy) | Prerender |
| `products/edit/:id` | `ProductFormComponent` (lazy) | `RenderMode.Client` |
| `**` | Redirige a `''` | Prerender |

En `src/app/app.routes.server.ts`, `products/edit/:id` usa `RenderMode.Client` porque es
una ruta dinámica que depende de datos del navegador; así se evita el error
«`getPrerenderParams` is missing» durante el build. El resto usa `RenderMode.Prerender`.
En el servidor el listado no consulta la API (solo en el navegador).

## 6. Pruebas unitarias y compilación

El proyecto usa **Jest** (`jest-preset-angular`). Hay 5 suites con 39 pruebas pasando:

| Suite | Cobertura funcional |
| --- | --- |
| `product-list.spec.ts` | Carga, error 503/timeout, respaldo local, persistencia, búsqueda, paginación, navegación de «Agregar», menú contextual, modal y eliminación (servicio, local y error). |
| `product-form.spec.ts` | Creación y edición, guardado local ante fallo, modo local, ID deshabilitado, fecha histórica, validaciones y errores de almacenamiento. |
| `product-local-fallback.service.spec.ts` | `deleteLocalProduct`: eliminación, ID inexistente, almacenamiento vacío, formato inválido y error de escritura. |
| `header.spec.ts` | Renderizado de `HeaderComponent`. |
| `app.spec.ts` | Creación del componente raíz, cabecera y `router-outlet`. |

Comandos:

```bash
npm test          # ejecuta todas las pruebas (Jest)
npm run build     # compilación de producción con prerender
npm start         # servidor de desarrollo (ng serve -o)
```

Escenarios de prueba manual con datos listos para usar: ver [`ejemplo.txt`](./ejemplo.txt).

## Configuración de la API

La URL base está centralizada en `src/app/core/config/api.config.ts` (`baseUrl`). Para
usar un mock local configura `baseUrl` como
`http://localhost:3000/ipf-msa-productosfinancieros` con el mock en el puerto `3000`. El
cambio es manual; la aplicación no cambia automáticamente a un mock. Al probar el endpoint
remoto se obtuvo `503 Service Unavailable`, razón del respaldo local.

## Recursos adicionales

[Angular CLI Overview and Command Reference](https://angular.dev/tools/cli)
