# Establecimiento El Chavo

El tiempo y las lluvias de Las Parejas, Santa Fe, con el registro diario desde 1984.

En homenaje a Miguel Tamburi y Liliana Giustozzi, que empezaron este registro.

Los datos están en una planilla de Google. La página la lee cada vez que alguien entra, así que lo que se carga en la planilla aparece en la web sin tocar nada más.

## Durante el día, mientras llueve

1. Abrir la hoja **Lluvia caída hasta el momento**.
2. Escribir en `B2` los milímetros caídos hasta ahora. La hora de la medición (`A2`, por ejemplo `10:40`) es opcional.

La página de inicio muestra ese valor junto con la hora actual redondeada hacia abajo (a las 10:15 dice "hasta las 10:00").

Al terminar el día: pasar el total a la hoja **Lluvias**, poner `0` en `B2` y borrar la hora.

## Cargar el total del día

1. Abrir la planilla **Registro de lluvias - Las Parejas**, hoja **Lluvias**.
2. Ir a la primera fila vacía del final (en computadora, `Ctrl + Fin` lleva cerca del último dato).
3. Escribir la fecha (`14/12/2026`) y los milímetros del día, en números enteros.

La planilla rechaza fechas mal escritas y pinta de color las fechas repetidas. Los días sin lluvia no se cargan. El orden de las filas no importa.

Para empezar un año nuevo no hay que crear nada: aparece solo, en la web y en la hoja **Resumen**.

## Publicar

No necesita instalación, solo un hosting con PHP para las sugerencias. Copiar al hosting, dentro de la carpeta `lluvias`:

```
.htaccess
index.html
css/
img/
js/
datos/
consultas/
nacimiento/
sugerencias.php
sugerencias-config.php
```

`sugerencias-config.php` no está en el repositorio: se crea copiando `sugerencias-config.ejemplo.php` y completando el correo de destino, el remitente (del mismo dominio que la página) y una clave al azar. Los límites contra envíos masivos están al principio de `sugerencias.php`.

Si la página cambia de dirección, actualizar `https://fatcomputacion.com.ar/lluvias/` en el encabezado de `index.html`, en `consultas/index.html`, en `nacimiento/index.html` y en `js/compartir.js`: la usan Google y Facebook.

Después de cambiar un `.css` o un `.js`, subir el número de `?v=` en `index.html` para que los navegadores no usen la versión vieja.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `js/config.js` | Identificador de la planilla y lugar del registro |
| `js/datos.js` | Lee la planilla y calcula totales y promedios |
| `js/clima.js` | Pronóstico de [Open-Meteo](https://open-meteo.com/), sin clave. Gratis para uso no comercial, con datos CC BY 4.0: hay que mantener la mención en la página |
| `js/inicio.js` | Página de inicio: pronóstico y lluvia del momento |
| `js/graficos.js` | Dibuja los gráficos en SVG |
| `js/app.js` | Pantallas: resumen, todos los años, un año, comparar y consultas |
| `js/compartir.js` | Tarjeta y botones para compartir la respuesta de cualquier consulta |
| `consultas/` y `nacimiento/` | Direcciones para compartir con miniatura propia (`img/consultas.jpg` e `img/nacimiento.jpg`); `js/ir.js` lleva a la pantalla que corresponde |
| `js/analitica.js` | Google Analytics: se activa al completar `analytics` en `js/config.js` |
| `.htaccess` | Protecciones del servidor. Si la página empieza a usar otro servicio externo, hay que agregarlo ahí |
| `js/sugerencias.js` | Formulario de sugerencias, arriba del pie |
| `sugerencias.php` | Recibe la sugerencia, frena los envíos automáticos y la manda por correo |
| `css/estilos.css` | Diseño, incluida la versión para PDF |
| `img/burro.svg` | Logo: se usa en la cabecera, el pie y el ícono de la pestaña |
| `img/*.webp` | Fotos. Las que terminan en `-alto` son el recorte para celular |
| `img/compartir.jpg` | Miniatura que se ve al compartir la página en Facebook o WhatsApp |
| `datos/lluvias.csv` | Copia de respaldo que se usa si Google no responde |
| `herramientas/migrar_excel.py` | Conversión del Excel original (se usó una sola vez) |

## Fotos

La portada cambia de foto según el cielo del momento: despejado, algo nublado, nublado, lluvia o noche. La tranquera es la del homenaje. Son de Wikimedia Commons y las licencias piden mantener los créditos que están al pie de la página. Para usar fotos propias, reemplazar los archivos de `img/` con el mismo nombre y sacar el crédito que corresponda.

## Criterios

- Los promedios anuales usan solo años completos; el año en curso se suma cuando termina.
- El promedio de un mes usa solo meses terminados.
- El Excel original tenía dos fechas inexistentes. Se pasaron al último día de su mes: 30/2/1993 (30 mm) al 28/2/1993 y 31/4/1988 (18 mm) al 30/4/1988.

## Probar en la computadora

```
python -m http.server 8123
```

Y abrir `http://localhost:8123`. Así se ve todo, pero el envío de sugerencias solo funciona en un servidor con PHP.
