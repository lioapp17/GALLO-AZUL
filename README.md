# Gallo Azul · Control del local

Aplicación sencilla para una PC o un celular principal. Registra ventas mediante un cierre diario y gastos por categoría. No requiere instalar dependencias para publicarla. Importes en pesos argentinos.

## Publicar en GitHub Pages

1. Descomprimí `Gallo_Azul_Repositorio.zip`.
2. Creá en GitHub un repositorio, por ejemplo `gallo-azul`. Con GitHub Free, el repositorio para Pages debe ser público.
3. Subí **todo el contenido descomprimido**, manteniendo las carpetas. `index.html` debe quedar en la raíz del repositorio, al lado de `app.js`, `core.js` y `styles.css`. No subas el ZIP como único archivo ni dejes el programa dentro de una carpeta adicional.
4. En **Settings → Pages**, elegí **Deploy from a branch**, rama **main** y carpeta **/ (root)**. Guardá la configuración.
5. Cuando GitHub termine la publicación, abrí la dirección que muestra Pages. Usá siempre esa misma dirección y el mismo navegador.

Documentación oficial: [crear un sitio de GitHub Pages](https://docs.github.com/es/pages/getting-started-with-github-pages/creating-a-github-pages-site) y [configurar la fuente de publicación](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

El programa y su logo serán visibles en el sitio publicado. **Los movimientos se guardan en el navegador del equipo y no se envían a GitHub**. No subas respaldos ni registros reales al repositorio. Esta versión no tiene un servidor ni sincronización entre equipos.

## Primer uso

1. Abrí la dirección de Pages y entrá en **Mis datos → Ver ejemplo** para explorar datos ficticios. La barra superior permite salir del ejemplo; los datos de ejemplo no se guardan ni reemplazan tu historial.
2. Salí del ejemplo y usá **Cierre de caja**. Elegí la fecha y cargá las ventas cobradas en efectivo, transferencias, tarjetas y otros medios. Podés dejar vacíos los medios que no usaste.
3. Cargá cada gasto en **Registrar gasto**: fecha, importe, categoría, medio de pago y, si corresponde, proveedor y observaciones.
4. Desde **Resumen**, elegí **Día**, **Semana** o **Mes** y una fecha de referencia.
5. Descargá un respaldo en **Mis datos**, al menos semanalmente y antes de cambiar de equipo.

No hay movimientos reales precargados. Los datos usados para probar el desarrollo no están incluidos en los archivos.

## Cómo registrar correctamente

- **Cierre diario:** registrá las ventas del día antes de descontar gastos. No cargues el dinero que ya había al abrir la caja ni el saldo total de tu cuenta bancaria. La suma de medios de cobro es el total del cierre.
- **Un cierre por fecha:** si hubo dos turnos, sumalos en un cierre. Para corregirlo, entrá en **Movimientos → Editar**. La aplicación impide un segundo cierre para la misma fecha. Si el local abrió sin ventas, escribí `0` en un medio para registrar ese día con cierre; no dejes todos los campos vacíos. Ese día se incluye en el promedio de ventas.
- **Egresos:** proveedores, servicios, alquiler, personal, impuestos, mantenimiento, insumos y otros. Registrá pagos efectuados; esta versión no lleva cuentas pendientes ni vencimientos.
- **Otros ingresos:** disponibles en **Movimientos**. Sirven, por ejemplo, para un aporte del dueño. Suman a ingresos y balance, pero no se incluyen en el promedio de ventas.
- **Compras a crédito:** registrá cada pago cuando se realice. No cargues también el total de la factura si luego vas a registrar los pagos por separado.
- **Comisiones de cobro:** si cargás la venta bruta con tarjeta, registrá su comisión como un egreso cuando la conozcas. El programa no la descuenta automáticamente.
- **Fechas:** las cargas nuevas admiten hoy o días anteriores. No hay presupuestos ni movimientos programados.
- **Importes:** escribí el monto sin separador de miles, por ejemplo `150000` o `150000,50` según el teclado. Se admiten hasta dos decimales; internamente se calculan centavos enteros.

## Qué informa

| Indicador | Cálculo / alcance |
| --- | --- |
| Ingresos | Cierres de caja + otros ingresos registrados en el período. |
| Egresos | Gastos registrados en el período. |
| Balance | Ingresos menos egresos registrados. |
| Venta diaria promedio | Total de ventas en cierres dividido por cantidad de días con cierre. Los días sin cierre no se toman como venta cero. |
| Gastos / ingresos | Porcentaje de ingresos que representan los egresos; no se calcula si no hay ingresos. |
| Variación de ventas | Comparación contra el día, semana o mes anterior completo. Si el período actual está en curso, se indica que es parcial. No se ajusta por inflación ni se proyectan ventas. |
| Distribución de gastos | Monto y porcentaje por categoría. |
| Mayor venta diaria | Día con el cierre más alto dentro de las fechas del informe. |

Las semanas van de **lunes a domingo**. Los meses son calendario. La fecha local del equipo determina qué es “hoy”.

**Balance no equivale a ganancia contable ni a saldo físico de caja.** La aplicación no calcula costo de mercadería vendida, stock, amortizaciones, saldos iniciales, deudas ni impuestos pendientes. Una compra de mercadería puede corresponder a ventas de otro período. Para controlar el efectivo disponible habría que incorporar saldos iniciales, retiros y conciliación de caja en una próxima etapa.

## Historial, informes y exportación

- **Movimientos:** búsqueda por proveedor, concepto o nota; filtros de fechas, tipo y categoría; edición y eliminación con confirmación. Se muestran hasta 20 movimientos por página.
- **Informes:** elegí desde/hasta para ver totales, cobros por medio, indicadores y balance por cada día registrado.
- **Exportar CSV:** descarga los movimientos del filtro o informe actual. Se abre con Excel o LibreOffice. El separador es punto y coma, los decimales usan coma y el archivo lleva UTF-8. Si Excel no separa columnas automáticamente, importalo como texto/CSV y elegí `;` como delimitador.
- **Imprimir / PDF:** en Informes, abre el diálogo del navegador. Elegí “Guardar como PDF” si querés un archivo.

## Copias de seguridad y cambio de equipo

El guardado automático guarda en este navegador: **no es un respaldo externo**. No uses incógnito y evitá borrar los datos del navegador. Los archivos descargados tampoco se guardan solos en Drive: movelos vos a un lugar seguro.

1. **Descargar respaldo completo** genera un `.json` con todo el historial. Verificá que el archivo realmente esté en Descargas.
2. Para recuperar, entrá en **Mis datos → Seleccionar archivo JSON**. Primero se valida el archivo y se muestra un resumen.
3. **Agregar registros que faltan** conserva los actuales. Omite identificadores repetidos y cierres de fechas que ya tienen un cierre. No actualiza registros existentes con versiones de otra copia.
4. **Reemplazar historial** deja exactamente el contenido del archivo elegido. Primero se pide descargar una copia del historial actual y después confirmar que la conservaste.
5. Para cambiar de equipo, abrí la misma aplicación en el nuevo navegador e importá el respaldo. Luego seguí trabajando sólo en el equipo principal para evitar historiales divergentes.

Si el historial guardado no se puede leer, el programa bloquea nuevas cargas para evitar sobrescribirlo y permite descargar el contenido original como archivo de recuperación. Ese archivo no necesariamente es un respaldo válido: conservalo para revisión técnica. Podés restaurar un respaldo válido por la opción Reemplazar.

Límites de esta versión: respaldo de hasta 25 MB, hasta 50.000 movimientos y hasta $999.999.999,99 por movimiento. El espacio disponible depende del navegador. Si falla el guardado, se informa el error y no se da la carga por realizada. No se deben usar pestañas distintas para cargar simultáneamente; se avisa cuando se detectan cambios en otra pestaña.

## Instalar y usar sin internet

Abrí la aplicación online una primera vez. En **Mis datos** debe aparecer “Aplicación preparada para usar sin conexión”. Después podés abrirla y registrar movimientos sin internet.

Cuando el navegador ofrece instalación, aparece **Instalar aplicación**; se oculta al instalar. También podés usar la opción de instalación o agregar a la pantalla de inicio del propio navegador. La disponibilidad depende de navegador y sistema.

El funcionamiento completo se prueba desde HTTPS o `localhost`. Abrir `index.html` con doble clic puede permitir una revisión, pero no habilita instalación ni caché sin conexión y el guardado de archivos locales depende del navegador. Para trabajar, usá la dirección publicada.

## Archivos del repositorio

| Archivo | Función |
| --- | --- |
| `index.html` | Estructura, pantallas y formularios. |
| `styles.css` | Diseño adaptable a PC y celular. |
| `app.js` | Pantallas, guardado local, importación, exportación e instalación. |
| `core.js` | Cálculos, fechas, validación y formato de exportación. |
| `manifest.webmanifest` | Nombre, iconos y configuración de instalación. |
| `sw.js` | Caché para usar sin internet. |
| `assets/` | Logo e iconos derivados de la imagen aportada. |
| `.nojekyll` | Publicación de archivos estáticos sin Jekyll. |
| `tests/` | Pruebas de cálculos, validación, respaldo y caché. |
| `package.json` | Permite ejecutar pruebas con Node; no se necesita para usar la app. |
| `.gitignore` | Excluye dependencias y archivos de respaldo con el nombre generado por la app. |

## Mantener y ampliar

No hay paquetes externos, CDN, fuentes remotas ni analítica. Si cambiás código, aumentá la versión en `sw.js` para renovar el caché. Los datos usan una clave separada de la caché: actualizar la app no borra el historial. Mantené el mismo dominio y carpeta; si cambiás la dirección, primero descargá el respaldo.

Para ejecutar las pruebas con Node.js instalado:

```bash
npm test
```

La estructura permite ampliar después con catálogo de proveedores, stock, costos por producto, cuentas pendientes y conciliación. Esas funciones **no forman parte de esta versión**. Para compartir datos en tiempo real entre equipos, el siguiente paso requiere una base de datos y acceso por usuario; GitHub Pages por sí solo no guarda esos registros.
