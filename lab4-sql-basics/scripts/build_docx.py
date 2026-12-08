from pathlib import Path
import re
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / 'lab4-sql-basics'
OUT = LAB / 'Отчёт_ЛР4_Рождествин.docx'
doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Inches(8.5), Inches(11)
sec.top_margin = sec.bottom_margin = sec.left_margin = sec.right_margin = Inches(1)
for name in ['Normal', 'Title', 'Heading 1', 'Heading 2', 'Heading 3', 'Caption', 'Footer', 'List Bullet']:
    st = doc.styles[name]
    st.font.name = 'Times New Roman'
    st.font.color.rgb = RGBColor(0,0,0)
    for rpr in st.element.xpath('./w:rPr/w:rFonts'):
        for attr in ['asciiTheme', 'hAnsiTheme', 'eastAsiaTheme', 'cstheme']:
            rpr.attrib.pop(qn('w:'+attr), None)
    st.paragraph_format.space_after = Pt(6)
normal = doc.styles['Normal']
normal.font.size = Pt(12)
normal.paragraph_format.line_spacing = 1.1
for name, size in [('Title',18), ('Heading 1',15), ('Heading 2',13), ('Heading 3',12)]:
    doc.styles[name].font.size = Pt(size)
    doc.styles[name].paragraph_format.keep_with_next = True
    doc.styles[name].paragraph_format.space_before = Pt(12)
for border in doc.styles['Title'].element.xpath('./w:pPr/w:pBdr/w:bottom'):
    border.set(qn('w:val'), 'nil')
doc.core_properties.author = 'Рождествин Даниил Сергеевич'
doc.core_properties.title = 'Отчёт по лабораторной работе №4. Вариант 8, базовый уровень'
foot = sec.footer.paragraphs[0]
foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
field = OxmlElement('w:fldSimple'); field.set(qn('w:instr'), 'PAGE'); foot._p.append(field)

def link(p, label, url):
    h = OxmlElement('w:hyperlink'); h.set(qn('r:id'), p.part.relate_to(url, RT.HYPERLINK, is_external=True))
    r = OxmlElement('w:r'); pr = OxmlElement('w:rPr')
    color = OxmlElement('w:color'); color.set(qn('w:val'), '000000'); pr.append(color)
    underline = OxmlElement('w:u'); underline.set(qn('w:val'), 'single'); pr.append(underline)
    r.append(pr); t = OxmlElement('w:t'); t.text = label; r.append(t); h.append(r); p._p.append(h)

def inline(p, text):
    for piece in re.split(r'(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`)', text):
        if not piece: continue
        m = re.fullmatch(r'\[([^\]]+)\]\(([^)]+)\)', piece)
        if m:
            label,url = m.groups()
            if not url.startswith('http'):
                url = 'https://github.com/bis1mus192/-HTTP--/blob/main/lab4-sql-basics/' + url
            link(p,label,url)
        elif piece.startswith('**'):
            p.add_run(piece[2:-2]).bold = True
        elif piece.startswith('`'):
            p.add_run(piece[1:-1])
        else: p.add_run(piece)

def table(rows):
    t = doc.add_table(rows=0, cols=len(rows[0])); t.autofit = False
    widths = [2.2, 4.3] if len(rows[0])==2 else [6.5/len(rows[0])]*len(rows[0])
    for ri,row in enumerate(rows):
        cells=t.add_row().cells
        for ci,txt in enumerate(row):
            cells[ci].width= Inches(widths[ci]); p=cells[ci].paragraphs[0]
            p.paragraph_format.space_after=Pt(5); p.paragraph_format.space_before=Pt(5)
            inline(p,txt)
            for run in p.runs: run.font.size=Pt(11); run.bold=ri==0
            tcpr=cells[ci]._tc.get_or_add_tcPr()
            borders=OxmlElement('w:tcBorders')
            for edge in ['top','left','bottom','right']:
                e=OxmlElement('w:'+edge); e.set(qn('w:val'),'single'); e.set(qn('w:sz'),'4'); e.set(qn('w:color'),'D9D9D9'); borders.append(e)
            tcpr.append(borders)
            if ri==0:
                shade=OxmlElement('w:shd'); shade.set(qn('w:fill'),'EDEDED'); tcpr.append(shade)
        if ri==0:
            head=OxmlElement('w:tblHeader'); t.rows[0]._tr.get_or_add_trPr().append(head)
    doc.add_paragraph().paragraph_format.space_after=Pt(0)

# Титульная страница без неподтверждённых реквизитов вуза и преподавателя.
p=doc.add_paragraph(); p.paragraph_format.space_after=Pt(75)
p=doc.add_paragraph('ОТЧЁТ', 'Title'); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
p=doc.add_paragraph('по лабораторной работе №4'); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
p=doc.add_paragraph('Основы SQL. Работа с SQLite', 'Heading 1'); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
p=doc.add_paragraph('Вариант 8. Сотрудники\nБазовый уровень\nPython 3 и SQLite'); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_after=Pt(65)
p=doc.add_paragraph('Выполнил: Рождествин Даниил Сергеевич\nГруппа: ПИЖ-б-о-25-2'); p.alignment=WD_ALIGN_PARAGRAPH.RIGHT
p=doc.add_paragraph('2026'); p.alignment=WD_ALIGN_PARAGRAPH.CENTER; p.paragraph_format.space_before=Pt(65)
doc.add_page_break()

lines = (LAB / 'report.md').read_text(encoding='utf-8').splitlines()
i = next(i for i, line in enumerate(lines) if line == '## Цель работы')
figure = 0
while i < len(lines):
    line = lines[i]
    if line.startswith('```'):
        i += 1
        while i < len(lines) and not lines[i].startswith('```'):
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1
            p.paragraph_format.widow_control = False
            r = p.add_run(lines[i] or ' ')
            r.font.name = 'Consolas'
            r.font.size = Pt(8)
            i += 1
        doc.add_paragraph().paragraph_format.space_after = Pt(0)
    elif line.startswith('|'):
        rows = []
        while i < len(lines) and lines[i].startswith('|'):
            cells = [x.strip() for x in lines[i].strip('|').split('|')]
            if not all(re.fullmatch(r'[:\- ]+', x) for x in cells):
                rows.append(cells)
            i += 1
        table(rows)
        continue
    elif line.startswith('!['):
        match = re.fullmatch(r'!\[([^\]]*)\]\(([^)]+)\)', line)
        title, path = match.groups()
        p = doc.add_paragraph()
        p.paragraph_format.keep_with_next = True
        p.add_run().add_picture(str(LAB / path), width=Inches(6.5))
        figure += 1
        p = doc.add_paragraph(f'Рисунок {figure}. {title}', 'Caption')
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        for r in p.runs:
            r.font.size = Pt(10)
    elif line.startswith('## '):
        doc.add_heading(line[3:], 1)
    elif line.startswith('### '):
        doc.add_heading(line[4:], 2)
    elif line.strip():
        inline(doc.add_paragraph(), line)
    i += 1

OUT.parent.mkdir(parents=True, exist_ok=True)
doc.save(OUT)
print(OUT)
print('Figures:', figure)
