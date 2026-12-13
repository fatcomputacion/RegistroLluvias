"""Convierte el Excel original (una hoja por año) en una lista continua Fecha | Milímetros.

Uso: python herramientas/migrar_excel.py lluvias.xlsx salida.xlsx
Genera la planilla para subir a Google Drive y la copia de respaldo datos/lluvias.csv.
"""
import calendar, csv, datetime as dt, sys
from pathlib import Path
import openpyxl
from openpyxl.comments import Comment
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

MESES = "Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre".split()
FILAS = 6000          # filas con formato y validación preparadas
ANIOS_RESUMEN = 80    # el resumen se completa solo durante esta cantidad de años

origen, destino = sys.argv[1:3]
libro = openpyxl.load_workbook(origen, data_only=True)
registros = {}
for hoja in libro:
    if not hoja.title.isdigit():
        continue
    anio = int(hoja.title)
    for mes in range(1, 13):
        ultimo = calendar.monthrange(anio, mes)[1]
        for dia in range(1, 32):
            mm = hoja.cell(mes + 2, dia + 1).value
            if not isinstance(mm, (int, float)) or mm <= 0:
                continue
            if dia > ultimo:
                print(f"Fecha inexistente {dia}/{mes}/{anio} ({mm} mm): pasa al día {ultimo}")
            fecha = dt.date(anio, mes, min(dia, ultimo))
            assert fecha not in registros, f"Fecha repetida: {fecha}"
            registros[fecha] = int(mm)

filas = sorted(registros.items())
# Control: el total de cada mes tiene que dar igual que en la hoja Totales.
for fila in libro["Totales"].iter_rows(min_row=2, values_only=True):
    for mes in range(1, 13):
        suma = sum(mm for f, mm in filas if (f.year, f.month) == (fila[0], mes))
        assert suma == fila[mes], (fila[0], mes, suma, fila[mes])
print(len(filas), "registros,", sum(mm for _, mm in filas), "mm. Coinciden con Totales.")

with open(Path(__file__).parent.parent / "datos" / "lluvias.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["fecha", "mm"])
    w.writerows((f.isoformat(), mm) for f, mm in filas)

nuevo = openpyxl.Workbook()
fuente = lambda **k: Font(name="Arial", size=10, **k)
relleno = PatternFill("solid", fgColor="1F4450")
def encabezado(hoja, textos):
    for c, texto in enumerate(textos, 1):
        celda = hoja.cell(1, c, texto)
        celda.font, celda.fill = fuente(bold=True, color="FFFFFF"), relleno
        celda.alignment = Alignment(horizontal="left" if c == 1 else "right")

h = nuevo.active
h.title = "Lluvias"
encabezado(h, ["Fecha", "Milímetros"])
h["A1"].comment = Comment("Agregá cada lluvia en la primera fila vacía del final. Ejemplo: 14/12/2026", "Lluvias")
h["B1"].comment = Comment("Total del día, en números enteros.", "Lluvias")
for i in range(2, FILAS + 1):
    a, b = h.cell(i, 1), h.cell(i, 2)
    if i - 2 < len(filas):
        a.value, b.value = filas[i - 2]
    a.number_format, b.number_format = "dd/mm/yyyy", "0"
    a.font = b.font = fuente()
    a.alignment = Alignment(horizontal="left")
h.freeze_panes = "A2"
h.column_dimensions["A"].width, h.column_dimensions["B"].width = 16, 14
v = DataValidation(type="date", operator="greaterThanOrEqual", formula1="DATE(1984,1,1)", showErrorMessage=True,
                   error="Escribí una fecha válida, por ejemplo 14/12/2026.")
v.add(f"A2:A{FILAS}"); h.add_data_validation(v)
v = DataValidation(type="whole", operator="between", formula1="1", formula2="500", showErrorMessage=True,
                   error="Escribí los milímetros en números enteros.")
v.add(f"B2:B{FILAS}"); h.add_data_validation(v)
h.conditional_formatting.add(f"A2:B{FILAS}", FormulaRule(
    formula=[f"AND($A2<>\"\",COUNTIF($A$2:$A${FILAS},$A2)>1)"], fill=PatternFill("solid", bgColor="F6C7B6")))

r = nuevo.create_sheet("Resumen")
encabezado(r, ["Año", *MESES, "Total"])
for i in range(2, ANIOS_RESUMEN + 2):
    r.cell(i, 1, "=YEAR(MIN(Lluvias!A:A))" if i == 2 else
           f'=IF(A{i-1}="","",IF(A{i-1}<YEAR(MAX(Lluvias!A:A)),A{i-1}+1,""))')
    for mes in range(1, 13):
        r.cell(i, mes + 1, f'=IF($A{i}="","",SUMIFS(Lluvias!$B:$B,Lluvias!$A:$A,">="&DATE($A{i},COLUMN()-1,1),'
                           f'Lluvias!$A:$A,"<"&DATE($A{i},COLUMN(),1)))')
    r.cell(i, 14, f'=IF($A{i}="","",SUM(B{i}:M{i}))')
    for c in range(1, 15):
        r.cell(i, c).font = fuente(bold=c in (1, 14))
        r.cell(i, c).number_format = "0" if c == 1 else "#,##0"
        if c == 1: r.cell(i, c).alignment = Alignment(horizontal="left")
r.freeze_panes = "B2"
for c in range(1, 15):
    r.column_dimensions[get_column_letter(c)].width = 8 if c == 1 else 12
nuevo.save(destino)
