# SPEC: configuración y flujos básicos

**Versión:** 0.1 · **Estado:** borrador

## Objetivo

Permitir que una persona configure su situación inicial, registre ingresos y gastos, controle un presupuesto y consulte la información sin una cuenta en línea.

## 1. Primera visita: «Conoce tu dinero»

La pantalla inicial pregunta:

- cuánto tiene en efectivo;
- cuánto tiene en sus cuentas bancarias;
- si tiene un presupuesto mensual y, en caso afirmativo, su importe;
- cuánto quiere reservar para ahorrar, de forma opcional.

El total actual se calcula como efectivo + cuentas. No se pide como un tercer importe independiente para evitar balances contradictorios. Si en el futuro se permiten cuentas bancarias individuales, el total será la suma de sus saldos.

El presupuesto es independiente del saldo. La meta de ahorro es opcional y no se descuenta del balance automáticamente.

## 2. Registrar un movimiento

Campos: tipo (ingreso o gasto), concepto, importe, categoría, fecha, método de pago y notas opcionales. Las categorías iniciales incluyen comida, transporte, entretenimiento, servicios, hogar, salud y otros.

Cada movimiento se asocia a efectivo o a una cuenta. Un gasto reduce el saldo correspondiente y un ingreso lo aumenta. El balance se obtiene de los saldos y movimientos, sin sumar el presupuesto.

## 3. Comprobantes

La persona podrá importar una foto, una captura o un PDF, o usar la cámara para fotografiar un ticket. Tesseract.js procesará el archivo localmente. La app presentará establecimiento, fecha, productos e importe detectados para corregirlos antes de guardar.

Un comprobante podrá vincularse a un movimiento existente o crear uno tras la revisión. La relación será única por movimiento para evitar duplicar el gasto. Nunca se llama a una API externa para leer un comprobante.

## 4. Guardado local y funcionamiento offline

- Los registros estructurados se almacenan en IndexedDB mediante Dexie.js.
- Los campos y archivos financieros se cifran en el cliente antes de persistirlos.
- El Service Worker guarda únicamente archivos estáticos de la aplicación y ofrece la interfaz sin conexión.
- Se solicita almacenamiento persistente al navegador cuando está disponible. Si no lo concede, la app informa que el navegador puede liberar espacio.
- El navegador puede borrar datos por decisión de la persona, modo privado, falta de espacio, limpieza del sitio o pérdida del dispositivo. Un respaldo cifrado es la vía de recuperación.

## 5. Actualizaciones de la PWA

La app se publica como web bajo un mismo origen HTTPS. La PWA instalada consulta ese origen cuando hay conexión; el navegador descarga los archivos y el Service Worker actualizados. La persona no necesita reinstalarla para recibir una versión nueva. Si una versión nueva requiere recargar, MoneyTrack debe indicarlo y proteger cualquier edición sin guardar.

La instalación no crea una cuenta ni una copia remota. Los datos pertenecen al origen del sitio y permanecen en el almacenamiento local del navegador.

## 6. Eliminar datos

MoneyTrack no tiene cuenta remota que eliminar. La acción se llama **«Borrar mis datos de este dispositivo»** y borra el perfil local, saldos, presupuesto, movimientos, comprobantes y configuración de desbloqueo de la base financiera. No borra los archivos estáticos de la PWA ni respaldos cifrados que la persona haya exportado fuera de la app.

Antes de borrar, mostrar una confirmación clara, por ejemplo:

> **¿Borrar todos tus datos de MoneyTrack en este dispositivo?** Se eliminarán tus saldos, movimientos, presupuesto y comprobantes guardados aquí. No se puede deshacer. Si no tienes un respaldo cifrado, no podrás recuperarlos.

La acción exige confirmación explícita. Tras borrarlos, la app vuelve al formulario «Conoce tu dinero».

## 7. Respaldo y recuperación

El respaldo es un archivo cifrado exportado a una ubicación elegida por la persona. Restaurarlo requiere la clave o frase de recuperación definida para ese respaldo. MoneyTrack no puede recuperar una contraseña olvidada a través de un servidor; debe explicar esta limitación antes de activar el cifrado y antes de que la persona dependa del respaldo.

## 8. Avisos locales (fuera del primer corte)

Los recordatorios —por ejemplo, revisar el presupuesto— se guardan localmente y se evalúan cuando la app está abierta o cuando la persona la vuelve a abrir. Se puede ofrecer una notificación del sistema mediante el Service Worker sólo después de que la persona active los avisos y acepte el permiso del navegador.

MoneyTrack no usa Push API ni un servidor de notificaciones. Por eso no promete que un recordatorio programado se muestre a una hora exacta con la PWA cerrada: los navegadores no ofrecen un programador local uniforme y fiable para ese caso. Si se habilita una función experimental de programación local, se detecta por capacidad y se explica su compatibilidad; no sustituye el comportamiento básico al volver a abrir la app.

El texto por defecto de un aviso será genérico (por ejemplo, «Tienes un recordatorio de MoneyTrack») y no incluirá saldos, compras ni nombres de comercios, para evitar exponerlos en la pantalla bloqueada.

## Criterios de aceptación

- La primera visita abre el formulario inicial; efectivo y cuentas producen un total calculado.
- El presupuesto no cambia el balance.
- Un ingreso o gasto actualiza el saldo del método de pago seleccionado.
- Los datos persisten después de cerrar y abrir la PWA una vez implementado el almacén cifrado.
- La app puede abrir su interfaz sin conexión después de haber descargado la versión.
- Los tickets no se guardan como movimientos hasta que la persona los revise y confirme.
- Borrar datos muestra la advertencia anterior y elimina sólo la base financiera local.
- No hay solicitudes de red que contengan importes, transacciones, comprobantes ni claves.
- Los avisos son optativos, usan permiso solicitado tras una acción explícita y nunca dependen de Push API.

