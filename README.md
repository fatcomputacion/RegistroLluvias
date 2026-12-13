# Registro de lluvias de Las Parejas

Página para consultar las lluvias registradas día por día en Las Parejas, Santa Fe, desde 1984.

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

Es un sitio estático, sin instalación. Copiar al hosting, dentro de la carpeta `lluvias`:

```
index.html
css/
js/
datos/
```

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
| `css/estilos.css` | Diseño, incluida la versión para PDF |
| `datos/lluvias.csv` | Copia de respaldo que se usa si Google no responde |
| `herramientas/migrar_excel.py` | Conversión del Excel original (se usó una sola vez) |

## Criterios

- Los promedios anuales usan solo años completos; el año en curso se suma cuando termina.
- El promedio de un mes usa solo meses terminados.
- El Excel original tenía dos fechas inexistentes. Se pasaron al último día de su mes: 30/2/1993 (30 mm) al 28/2/1993 y 31/4/1988 (18 mm) al 30/4/1988.

## Probar en la computadora

```
python -m http.server 8123
```

Y abrir `http://localhost:8123`.
