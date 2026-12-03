# Inventario: Mis Herramientas y Mis Materiales

Un solo motor (`app.js`, `style.css`, `index.html`) para los dos módulos y para cualquier oficio. El tipo se elige por la dirección:

- `?tipo=herramientas` → **Mis Herramientas** (La tengo / Descompuesta / No la tengo)
- `?tipo=materiales` → **Mis Materiales** (Disponible / Poco stock / Sin stock)

En los dos módulos, todo empieza como **Sin revisar**: el catálogo no da por hecho que el negocio ya tiene algo.

## Carpetas

```
modulos/inventario/
  index.html, app.js, style.css    ← el código (igual para todos los oficios)
  catalogos/herramientas/carpinteria.json + fotos/   ← 100 herramientas
  catalogos/materiales/carpinteria.json  + fotos/    ← 100 materiales
  plantilla-catalogo.json          ← plantilla vacía para otros oficios
```

## Formato de un catálogo (JSON)

```json
{
  "schemaVersion": 1,
  "tipo": "herramientas",            // o "materiales"
  "catalogId": "jardineria",         // identificador estable, sin espacios
  "name": "Jardinería",
  "icon": "🌿",
  "version": "1",
  "currency": "USD",
  "categories": ["Corte", "Riego"],  // orden de las categorías
  "items": [
    { "id": "jard-001", "priority": 1, "category": "Corte", "name": "Tijera de podar",
      "image": "catalogos/herramientas/fotos/jard-001.jpg",   // o una imagen data:image/...;base64
      "size": "", "unit": "",          // solo materiales: medida y unidad
      "search": "pruning shears", "imageSource": "https://…" }
  ]
}
```

Reglas: `id`, `name` y `category` son obligatorios; los `id` no se repiten. Al importar se valida todo, se muestra una vista previa y se puede cancelar. Importar el mismo archivo otra vez actualiza los registros sin duplicarlos.

### Agregar un oficio nuevo
- **Sin programar:** dentro de la app, ⚙ Catálogos → **＋ Nuevo catálogo** (empieza vacío) o **Importar catálogo** (un archivo con el formato de arriba).
- **Como catálogo incluido** (para todos los negocios): copia el JSON y sus fotos a `catalogos/<tipo>/` y regístralo en `BUILTIN` dentro de `app.js`.

## Datos: catálogo maestro e inventario separados

- **Catálogo maestro**: los archivos JSON. Son de solo lectura.
- **Cambios del negocio al catálogo**: los nombres, categorías y prioridades editados, las fichas archivadas y los artículos propios se guardan aparte (`catalogs[id].edits` y `extra`). Actualizar el catálogo maestro no borra esos cambios.
- **Inventario del negocio**: estado, cantidad, precio, marca, modelo, series, ubicación, notas, foto propia, componentes y mantenimiento (herramientas), y mínimo, reservado, proveedor y movimientos (materiales). Se guarda por clave `catálogo/artículo`.
- La foto de referencia del catálogo y la **foto propia** se muestran por separado. Las fotos propias se guardan en IndexedDB para no llenar el almacenamiento principal.

Clave de almacenamiento: `<scope>inventario:<tipo>:<negocio>`.

## Integración con un sistema empresarial (contrato)

El sistema anfitrión abre el módulo (en un iframe o una pantalla) con estos parámetros:

| Parámetro   | Qué es | Ejemplo |
|-------------|--------|---------|
| `tipo`      | herramientas o materiales | `herramientas` |
| `negocio`   | identificador del negocio o sistema (businessId) | `carpentry` |
| `nombre`    | nombre que se muestra | `Carpintería` |
| `catalogos` | catálogos activos por defecto, separados por coma | `carpinteria` |
| `scope`     | prefijo de almacenamiento del usuario o cuenta | `ssb-account:ana%40x.com:` |
| `embed`     | `1` muestra "← Volver al sistema" y llama a `parent.closeInventoryModule()` | `1` |

Así cada cuenta y cada negocio tienen su propio inventario, sin mezclarse. En **Sistema de Sistemas** el `scope` es el mismo de la cuenta del cliente (o de la demo del administrador), por eso el respaldo general de la app también incluye este inventario. Las fotos propias van en el respaldo del propio módulo.

Desde la ventana del módulo hay una interfaz de lectura: `window.inventario` (`tipo`, `negocio`, `key`, `data`, `render()`, `importAny(json)`).

**Cuando haya servidor:** cambiar `load()` y `persist()` (y las fotos) por llamadas a la API, que deberá revisar en el servidor el usuario, el negocio y los permisos que dé el sistema anfitrión. Hoy el permiso solo se revisa en el dispositivo.

## Respaldo y migración

- **⤓ Respaldo → Descargar**: inventario, catálogos propios y fotos propias en un solo archivo.
- **Importar**: muestra una vista previa, no duplica y reemplaza solo los registros con el mismo identificador.
- **Versiones anteriores**:
  - Acepta el respaldo de *Mis Materiales v1* (`misMateriales.v1`).
  - Acepta el arreglo de *Mis Herramientas V2* (`misHerramientas`).
  - Si esos datos existen en el mismo navegador y sitio, aparece un aviso para importarlos. Los datos originales no se borran.
  - Las fichas de la V2 que nunca se tocaron se omiten, porque la V2 las marcaba todas como "No la tengo" al inicio.

## Qué está implementado y qué depende del futuro

**Implementado**
- Catálogos:
  - Crear, editar, activar, archivar, eliminar (solo los propios), exportar e importar catálogos con validación y vista previa.
  - Categorías: crear, renombrar y ordenar.
- Fichas:
  - Agregar, editar, archivar y restaurar fichas; eliminar artículos propios.
  - Semáforo con texto e ícono (no solo color), cantidad y precio que distinguen "sin registrar" de 0, y moneda configurable.
- Resúmenes:
  - Herramientas: valor de lo que tienes y presupuesto pendiente de compra, en totales separados.
  - Materiales: valor registrado (cantidad × costo) y alertas de stock mínimo.
- Movimientos de materiales (entrada, salida y ajuste) con historial.
- Componentes y mantenimiento de herramientas, con fotos de referencia y fotos propias por separado.
- Respaldo, importación sin duplicados y migración desde las versiones anteriores.
- Separación de datos por negocio y por cuenta.

**Pendiente (necesita servidor o integración)**
- Sincronizar entre dispositivos y usuarios.
- Permisos revisados en un servidor.
- Conectar costos con cotizaciones, órdenes de trabajo y compras.
- Estado por unidad cuando hay varias unidades de la misma herramienta: hoy hay cantidad y un estado general.
- Las fotos de referencia vienen de tiendas en línea (cada ficha enlaza su fuente). Antes de distribuir el catálogo al público hay que revisar los permisos o reemplazarlas por fotos propias.
