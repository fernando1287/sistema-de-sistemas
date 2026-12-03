# Sistema de Sistemas

Herramientas de trabajo para 201 tipos de negocio, instalable como app (PWA) y con modo sin internet.

- `public/`: la app completa. Es **una sola app** para clientes y para el administrador.
- `public/modulos/inventario/`: módulos **Mis Herramientas** y **Mis Materiales** (un solo motor para todos los oficios). Ver su `LEEME.md`.
- `CAMBIOS.txt`: los errores corregidos y las mejoras de esta versión.

## Módulos por oficio

En el sistema de **Carpintería** aparecen los botones **🧰 Mis Herramientas** y **🪵 Mis Materiales** (100 herramientas y 100 materiales con foto). Para dárselos a otro oficio se agrega una línea en `INVENTORY_MODULES` dentro de `public/index.html` y, si hace falta, su catálogo en `modulos/inventario/catalogos/`.

## Modo administrador

El Control administrativo viene dentro de la misma app, escondido para los clientes:

1. Toca **5 veces seguidas el logo SSB** (arriba a la izquierda o en la pantalla de cuenta).
2. La primera vez en cada dispositivo pides crear tu contraseña; después solo se escribe.
3. Dentro tienes el panel de control, las demostraciones privadas (5 por categoría), el respaldo y "Salir del modo administrador".

Los datos del administrador se guardan aparte de las cuentas de clientes y nunca se mezclan. La contraseña se revisa en el dispositivo; cuando la app tenga servidor, la revisión del permiso se pasa ahí.

## Publicación

Se publica con Cloudflare (Worker con archivos estáticos, ver `wrangler.jsonc`) conectado a este repositorio. Cada cambio que se sube aquí se publica solo.

Los datos de cada persona se guardan en el navegador de su dispositivo y no se sincronizan entre dispositivos. Para guardarlos o pasarlos a otro dispositivo está la opción **Descargar respaldo / Restaurar respaldo**.
