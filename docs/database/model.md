# Modelo de datos local

**Versión:** 0.1 · **Estado:** borrador; los registros financieros se cifrarán antes de persistirse.

## Tablas propuestas

| Tabla Dexie | Propósito | Campos principales propuestos |
| --- | --- | --- |
| `settings` | Configuración local y metadatos de cifrado/versionado | `id`, `currency`, `createdAt`, `cryptoVersion`, `salt`, `kdfParams` |
| `accounts` | Orígenes del dinero inicial y saldos | `id`, `name`, `type` (`cash` o `bank`), `openingBalance`, `createdAt` |
| `budgets` | Límite mensual de gasto | `id`, `period` (`YYYY-MM`), `amount` |
| `categories` | Categorías de ingresos/gastos | `id`, `name`, `kind`, `isDefault` |
| `transactions` | Ingresos y gastos | `id`, `kind`, `amount`, `categoryId`, `accountId`, `date`, `notes`, `receiptId?` |
| `receipts` | Archivo y datos revisados de un comprobante | `id`, `transactionId?`, `fileCiphertext`, `mimeType`, `merchant?`, `date?`, `total?`, `ocrStatus` |
| `receipt_items` | Productos detectados y corregidos | `id`, `receiptId`, `description`, `quantity`, `unitPrice?`, `total?` |
| `reminders` | Preferencias y vencimientos de recordatorios locales opcionales | `id`, `type`, `dueAt`, `enabled`, `lastShownAt?` |

Los importes usan unidades menores enteras (centavos) en vez de punto flotante. `openingBalance` no se actualiza al registrar movimientos: el saldo actual se calcula como saldo inicial + ingresos − gastos asociados a cada cuenta. El balance total suma los saldos actuales. El presupuesto no participa en esa suma.

## Relaciones e integridad

- `transactions.accountId` referencia `accounts.id`.
- `transactions.categoryId` referencia `categories.id`.
- `receipts.transactionId` puede referenciar como máximo un movimiento; un comprobante asociado no crea otro gasto.
- `receipt_items.receiptId` referencia `receipts.id`.
- Eliminar un movimiento permite conservar el comprobante como no asociado o eliminarlo tras confirmación; definir el comportamiento final en la SPEC de comprobantes.

## Cifrado y consultas

Los campos financieros y los blobs de comprobantes se escriben como sobres cifrados. Antes de definir índices por fecha, categoría o cuenta, se documentará qué metadatos quedan visibles dentro de IndexedDB. Para el MVP se puede cargar y descifrar el conjunto local para ordenar/filtrar en memoria; esto evita publicar índices de contenido hasta tomar una decisión informada.

Las migraciones Dexie cambian sólo el esquema local. No deben enviar registros, claves ni comprobantes fuera del dispositivo. Se requiere respaldo cifrado antes de migraciones destructivas.

Los detalles de recordatorios también permanecen locales. El contenido de la notificación del sistema se genera como texto genérico y no incluye datos financieros.

## Borrado

La acción «Borrar mis datos de este dispositivo» elimina esta base y los datos financieros de IndexedDB. No borra recursos estáticos del Service Worker ni archivos de respaldo exportados a otra ubicación.

