# ADR-001: almacenamiento local, cifrado y actualización PWA

**Estado:** propuesta · **Fecha:** 2026-11-14

## Contexto

MoneyTrack debe funcionar offline, no tener cuentas ni backend y conservar la información financiera en el dispositivo. Cache Storage del Service Worker está pensado para recursos web; la información estructurada pertenece a un almacén como IndexedDB. El navegador puede eliminar almacenamiento local y su política varía por plataforma.

## Decisión propuesta

1. **Datos financieros:** Dexie.js sobre IndexedDB. Guardar balances iniciales, movimientos, presupuesto y comprobantes localmente; cifrar el contenido en el cliente antes de cada escritura.
2. **Recursos de la PWA:** Cache Storage del Service Worker sólo para HTML, JavaScript, CSS, iconos y otros recursos públicos necesarios para abrir la interfaz offline. Nunca cachear rutas de API con datos privados, documentos financieros ni respuestas personalizadas.
3. **Cifrado:** usar Web Crypto API y cifrado autenticado (candidato: AES-GCM). La clave se deriva de una contraseña o frase mediante una KDF con salt aleatorio y parámetros versionados. No se guarda el secreto ni la clave descifrada en localStorage, IndexedDB, Cache Storage o Service Worker. La elección final de KDF, parámetros, rotación y bloqueo requiere un ADR de seguridad antes de persistir datos financieros reales.
4. **Persistencia del navegador:** solicitar `navigator.storage.persist()` cuando esté disponible y explicar que el navegador puede rechazar la solicitud. Esto reduce la posibilidad de expulsión automática; no impide que la persona borre los datos ni protege contra pérdida del dispositivo.
5. **Copia de seguridad:** respaldos cifrados explícitos, bajo una ubicación elegida por la persona. No subirlos a MoneyTrack.
6. **Borrado:** eliminar las tablas y claves locales de datos financieros mediante la opción «Borrar mis datos de este dispositivo». Conservar el shell estático de la PWA y los respaldos exportados fuera de la app.
7. **Actualización:** servir la aplicación bajo un origen HTTPS estable. Publicar una versión nueva del Service Worker y su precache de recursos con nombre de caché versionado. El navegador puede instalar la actualización en segundo plano; MoneyTrack debe coordinar su activación/recarga para no perder una edición abierta. No se reinstala la PWA para actualizarla.
8. **Avisos:** preferir recordatorios calculados a partir de datos locales cuando la app está abierta o se vuelve a abrir. Usar `showNotification()` sólo con permiso otorgado por acción de la persona. No usar Push API ni un backend. No prometer entregas exactas cuando la app esté cerrada; el soporte de disparadores temporizados locales no es uniforme ni una base estable para una función esencial.

## Consecuencias

- La app puede leer y escribir información sin conexión después de su primera carga.
- No hay sincronización ni recuperación remota. Perder dispositivo, clave y respaldo puede significar perder los datos definitivamente.
- IndexedDB y Cache Storage están sujetos a cuotas y políticas del navegador; el almacenamiento persistente ayuda, pero no sustituye al respaldo.
- La app debe descifrar datos mientras se usan. El cifrado local no protege contra XSS o código malicioso cuando la sesión está desbloqueada; por eso se prohíben scripts, fuentes, OCR y analítica de terceros en las pantallas financieras.
- Los avisos del sistema pueden aparecer en pantalla bloqueada; su contenido debe ser genérico y no revelar saldos, movimientos o comercios.
- Eliminar los datos locales no elimina el historial genérico de visitas del navegador ni copias que la persona haya exportado.

## Alternativas consideradas

- **Cache Storage para los datos financieros:** rechazada; mezcla recursos descargables con datos de usuario y no da un modelo adecuado de consulta estructurada.
- **localStorage:** rechazada para secretos y finanzas; no es una base estructurada ni una capa de cifrado.
- **Backend o sincronización:** rechazada porque contradice el requisito de mantener la información bajo control local.

## Fuentes técnicas

- [IndexedDB API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [Caché y estrategias PWA (MDN)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching)
- [Ciclo de actualización de Service Worker (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)
- [Cuotas y expulsión de almacenamiento del navegador (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- [Solicitud de almacenamiento persistente (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist)
- [Web Crypto: deriveKey y PBKDF2 (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey)
- [Notifications API y permisos (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API)
- [Service Worker `showNotification()` (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/showNotification)
- [Push API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [Notification Triggers: estado de implementación en Chrome](https://developer.chrome.com/docs/web-platform/notification-triggers/)
- [NIST SP 800-132, derivación de claves para almacenamiento](https://csrc.nist.gov/pubs/sp/800/132/final)

