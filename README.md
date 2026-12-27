# NORTE · Gestión de costo de vida — v1

## Versión 1.2: calendario y multimoneda

- El calendario distingue entradas, pagos, asignaciones internas y recordatorios con códigos de color. Selecciona un día y filtra por pendientes o realizados.
- Confirmar un ingreso o pago puede generar un movimiento reconciliado en el historial; desmarca esa opción si ya registraste la operación. Las asignaciones internas no se cuentan como gastos.
- El presupuesto se mantiene en USD equivalente. Conserva la moneda original (USD, VES o USDT), importe y tasa aplicada a cada registro. Los importes USDT se valoran nominalmente 1:1 para el presupuesto; no se presumen dólares bancarios.
- Las tasas de referencia BCV y USDT se guardan en Google Sheets como eventos y se consultan manualmente. No son cotizaciones automáticas. La venta de USDT registra bolívares netos, tasa efectiva y diferencial de valoración a BCV sin sumarlo como ingreso nuevo.
- Los nuevos registros quedan en App Registro; las fórmulas del maestro mantienen su presupuesto nominal y no se reescriben automáticamente.

PWA privada, orientada a iPhone, sin servidor propio ni API de IA. El código no incluye información financiera del propietario, identificadores de su hoja, claves, contraseñas ni tokens. La información se obtiene de Google Sheets tras autorizarla.

## Ejecutar en un equipo de desarrollo

1. Extrae este ZIP.
2. Con Node.js instalado, abre una terminal en la carpeta y ejecuta `node server.mjs`.
3. Abre http://127.0.0.1:8765 en el navegador. No es accesible desde el iPhone por ese enlace.

## Conexión personal a Google Sheets (siguiente paso)

Usa exclusivamente tu cuenta Google personal y un proyecto propio. No uses credenciales ni servicios de la empresa.

1. En https://console.cloud.google.com/ crea un proyecto personal, por ejemplo NORTE Personal.
2. Habilita Google Sheets API y Google Picker API.
3. Configura Google Auth Platform (pantalla de consentimiento OAuth): tipo externo, estado de prueba si corresponde y añade tu cuenta personal como usuario de prueba.
4. Crea un ID de cliente OAuth de tipo **Aplicación web**. Añade como origen JavaScript autorizado `http://127.0.0.1:8765` para la prueba local y después el origen HTTPS de tu GitHub Pages personal (sin rutas). No necesitas un secreto de cliente en la PWA.
5. Crea una clave API restringida a Google Picker API y restringida a los referentes web del sitio, la prueba local y https://docs.google.com/* (necesario para Picker). Copia el número de proyecto de Google Cloud.
6. Dentro de la app, Más → Configuración: introduce el ID de cliente, clave API de Picker y número de proyecto. Pulsa Guardar configuración, Conectar Google y Elegir hoja. Elige el maestro financiero que ya tienes en Drive. Revisa la cuenta y el archivo antes de confirmar.
7. La aplicación valida los siete nombres de pestañas y, después de tu confirmación, crea una pestaña nueva **App Registro**. No modifica las fórmulas ni las pestañas existentes.
8. Prueba un registro controlado; comprueba que aparece en App Registro. El botón Sincronizar descarga el presupuesto y los cambios, y sube el registro pendiente. Los tokens se mantienen solo en memoria; la sesión puede caducar y necesitar reconexión.

El permiso OAuth solicitado es drive.file, que limita el acceso a los archivos seleccionados/abiertos con la aplicación. No hagas pública la hoja ni uses un enlace de “cualquier persona”. La página estática puede ser pública sin que lo estén tus datos. En una cuenta de Google Cloud en pruebas, la autorización puede expirar con las políticas de Google.

## Publicación e instalación

Sube únicamente estos archivos a un repositorio personal. No subas exportaciones con datos financieros, ni claves privadas. En Settings → Pages → Build and deployment → Source selecciona GitHub Actions. El workflow .github/workflows/pages.yml valida las pruebas, genera una versión de caché basada en el contenido y publica automáticamente cada push a main. Ajusta los orígenes OAuth y la clave API al nuevo dominio. En el iPhone abre la dirección HTTPS en Safari → Compartir → Añadir a pantalla de inicio. Chrome permite instalar en plataformas compatibles.

## Alcance y datos

- Vista de fondos confirmados frente a proyecciones, presupuesto, gráficos, calendario, deudas, deseos y movimientos.
- El evaluador es una regla conservadora local, no un asesor de IA ni una autorización de pago. Nunca recomienda usar el fondo de emergencia para comprar deseos. Exige saldo real y revisa pagos/deudas registradas.
- El calendario permite marcar estados y exportar un archivo ICS con avisos de un día antes. Esto **no** crea eventos directamente en Google Calendar ni garantiza notificaciones si la app está cerrada. Importa el ICS si quieres utilizar el calendario de tu teléfono.
- El dictado utiliza reconocimiento de voz del navegador cuando existe o el dictado del teclado iPhone. El texto se convierte en un borrador que debes revisar. El navegador o teclado puede procesar voz bajo sus propias políticas.
- Las nuevas operaciones se escriben como sucesos en App Registro, incluyendo saldos confirmados, abonos, deseos y estados de calendario. Los datos originales de Registro, Deseos, Cronograma, Cierre y proyecciones se leen, no se sobrescriben. Las fórmulas originales de Fondos 2027 aún no descuentan los deseos añadidos en App Registro; esa conciliación y la actualización de las pestañas originales requieren un paso posterior.
- La app usa IndexedDB para conservar la copia y operaciones pendientes en este dispositivo. El service worker conserva los archivos de la aplicación, no las respuestas OAuth ni las API. No se cifra la copia local a nivel de aplicación; úsala solamente en un dispositivo personal protegido. El archivo JSON exportado es privado y no debe compartirse. Si borras los datos del navegador antes de sincronizar, puedes perder cambios locales.
- No ejecuta pagos, transferencias, compras ni cambios en tu calendario por su cuenta. No utiliza la API de OpenAI.

## Estructura

`index.html`, `style.css`, `app.js` (interfaz), `model.js` (reglas y lectura del maestro), `sheets.js` (OAuth/Picker y Google Sheets), `store.js` (registro local), `sw.js` (modo offline), `manifest.webmanifest` e iconos PWA.


## Referencias cambiarias automáticas (v1.3)

Consulta https://turepo.com/api/tasas sin credenciales ni datos financieros de la aplicación. Se consulta al abrir, al regresar tras una hora y cada hora mientras está visible; reintentos cada cinco minutos si falla. La fuente independiente publica BCV y Binance P2P; se conserva la última consulta, se usa la última tasa BCV publicada como referencia comercial aunque su fecha oficial de vigencia sea futura (se indica la fecha) y se descartan referencias antiguas para la autocompletación. Si no hay una referencia válida, se solicita confirmación manual. Los movimientos guardados conservan su tasa aplicada. No hay actualización en segundo plano con la aplicación cerrada; no hay garantía de disponibilidad ni de precio ejecutado.
