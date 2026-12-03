# Constitution de MoneyTrack

**Versión:** 0.1 · **Estado:** borrador para revisión

## Propósito

MoneyTrack permite que una persona organice sus finanzas con herramientas privadas, sencillas y disponibles sin conexión. La persona conserva el control de la información y decide si la exporta o la elimina.

## Principios

1. **La persona conserva sus datos.** MoneyTrack ofrece herramientas para que cada quien gestione su información financiera desde su propio dispositivo, sin que quienes desarrollan la aplicación necesiten obtenerla.
2. **Sin extracción ni transmisión financiera.** El funcionamiento normal no envía movimientos, balances, tickets, contraseñas ni claves a servidores, analítica, servicios de OCR o terceros.
3. **Local-first y offline.** Las funciones esenciales deben funcionar sin conexión. No habrá cuenta de usuario, backend ni sincronización en la nube.
4. **Cifrar antes de persistir.** Los datos financieros y los comprobantes se cifran en el cliente antes de escribirlos en IndexedDB. No se almacena una contraseña ni una clave de descifrado recuperable desde el almacenamiento del navegador.
5. **Separar aplicación y datos.** El Service Worker puede guardar los archivos públicos de la interfaz para que la PWA abra offline. No debe guardar movimientos, balances, tickets ni respuestas con información financiera.
6. **Informar límites reales.** El almacenamiento local puede desaparecer si la persona borra los datos del sitio, usa navegación privada, pierde el dispositivo o el navegador libera espacio. El cifrado local reduce exposición en reposo, pero no protege frente a código malicioso que se ejecute mientras la app está desbloqueada.
7. **La persona decide sobre borrado y respaldo.** Exportar, restaurar y borrar datos deben ser acciones explícitas, comprensibles y confirmadas.
8. **Sencillez antes que amplitud.** La interfaz prioriza balance, presupuesto y movimientos cotidianos. Las funciones avanzadas aparecen sólo cuando aportan valor al uso personal.
9. **Avisos bajo control de la persona.** Los recordatorios son opcionales y locales. MoneyTrack no envía notificaciones push ni datos financieros a un servidor. La app pide permiso del sistema sólo después de que la persona active esa función.

## Reglas del producto

- El balance se calcula a partir del efectivo, las cuentas y sus movimientos; no se duplica un total manual.
- El presupuesto representa un límite para organizar gastos y nunca se suma al balance.
- Un ticket vinculado a un movimiento no crea un segundo gasto.
- La extracción OCR ocurre en el dispositivo y siempre requiere revisión antes de guardar.
- No se solicitarán datos que no sean necesarios para organizar las finanzas personales.

## Revisión

Una decisión que añada telemetría, transmisión de información financiera, una cuenta remota o dependencia de conexión contradice esta Constitution y requiere revisar explícitamente estos principios antes de implementarse.

