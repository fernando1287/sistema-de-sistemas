# Sistema de Sistemas

Herramientas de trabajo para 201 tipos de negocio, instalable como app (PWA) y con modo sin internet.

- `public/`: la **app para clientes**. Es lo único que se publica en internet.
- `admin/app/`: el **Control administrativo** (panel privado del operador). **No se publica** porque todavía no tiene contraseña. Para usarlo en tu computadora, abre una terminal dentro de `admin/app` y ejecuta `python3 -m http.server 8000`; después entra a http://localhost:8000
- `CAMBIOS.txt`: los errores corregidos y las mejoras de esta versión.

## Publicación

Se publica con Cloudflare (Worker con archivos estáticos, ver `wrangler.jsonc`) conectado a este repositorio. Cada cambio que se sube aquí se publica solo.

Los datos de cada persona se guardan en el navegador de su dispositivo y no se sincronizan entre dispositivos. Para guardarlos o pasarlos a otro dispositivo está la opción **Descargar respaldo / Restaurar respaldo**.
