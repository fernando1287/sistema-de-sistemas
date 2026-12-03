# Sistema de Sistemas

Herramientas de trabajo para 201 tipos de negocio, instalable como app (PWA) y con modo sin internet.

- `public/`: la app completa. Es **una sola app** para clientes y para el administrador.
- `CAMBIOS.txt`: los errores corregidos y las mejoras de esta versión.

## Modo administrador

El Control administrativo viene dentro de la misma app, escondido para los clientes:

1. Toca **5 veces seguidas el logo SSB** (arriba a la izquierda o en la pantalla de cuenta).
2. La primera vez en cada dispositivo pides crear tu contraseña; después solo se escribe.
3. Dentro tienes el panel de control, las demostraciones privadas (5 por categoría), el respaldo y "Salir del modo administrador".

Los datos del administrador se guardan aparte de las cuentas de clientes y nunca se mezclan. La contraseña se revisa en el dispositivo; cuando la app tenga servidor, la revisión del permiso se pasa ahí.

## Publicación

Se publica con Cloudflare (Worker con archivos estáticos, ver `wrangler.jsonc`) conectado a este repositorio. Cada cambio que se sube aquí se publica solo.

Los datos de cada persona se guardan en el navegador de su dispositivo y no se sincronizan entre dispositivos. Para guardarlos o pasarlos a otro dispositivo está la opción **Descargar respaldo / Restaurar respaldo**.
