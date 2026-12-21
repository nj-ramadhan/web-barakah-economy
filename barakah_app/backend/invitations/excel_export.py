import csv
import io
import zipfile
from xml.sax.saxutils import escape as xml_escape
from django.utils import timezone


ATTENDANCE_LABELS = {
    'hadir': 'Akan Hadir',
    'tidak_hadir': 'Tidak Hadir',
    'ragu': 'Masih Ragu',
}


def summarize_rsvps(rsvps_iterable):
    items = list(rsvps_iterable)
    hadir_items = [r for r in items if r.attendance == 'hadir']
    tidak_items = [r for r in items if r.attendance == 'tidak_hadir']
    ragu_items = [r for r in items if r.attendance == 'ragu']
    wishes_items = [r for r in items if (r.message or '').strip()]
    return {
        'total': len(items),
        'hadir_count': len(hadir_items),
        'hadir_guests': sum(int(r.guest_count or 1) for r in hadir_items),
        'tidak_hadir_count': len(tidak_items),
        'ragu_count': len(ragu_items),
        'wishes_count': len(wishes_items),
    }


def _col_letter(col_idx):
    """Convert 1-based column index to Excel column letter (1->A, 27->AA)."""
    out = ''
    n = col_idx
    while n > 0:
        n, rem = divmod(n - 1, 26)
        out = chr(65 + rem) + out
    return out


def _sanitize_xml_text(val):
    """Strip XML 1.0 illegal control characters while keeping newlines and tabs."""
    text = str(val if val is not None else '')
    cleaned = ''.join(
        ch for ch in text
        if ch in ('\t', '\n', '\r') or ord(ch) >= 0x20
    )
    return xml_escape(cleaned)


def _build_sheet_xml(rows, col_widths, header_row_indices=None):
    header_set = set(header_row_indices or [1])
    cols_xml = ''.join(
        f'<col min="{idx}" max="{idx}" width="{width}" customWidth="1"/>'
        for idx, width in enumerate(col_widths, start=1)
    )
    sheet_rows_xml = []
    for r_idx, row in enumerate(rows, start=1):
        style_id = 1 if r_idx in header_set else 2
        cells = []
        for c_idx, val in enumerate(row, start=1):
            ref = f'{_col_letter(c_idx)}{r_idx}'
            if isinstance(val, (int, float)) and not isinstance(val, bool) and r_idx not in header_set:
                cells.append(f'<c r="{ref}" s="{style_id}"><v>{val}</v></c>')
            else:
                text = _sanitize_xml_text(val)
                cells.append(
                    f'<c r="{ref}" t="inlineStr" s="{style_id}"><is><t xml:space="preserve">{text}</t></is></c>'
                )
        row_ht = ' ht="24" customHeight="1"' if r_idx in header_set else ''
        sheet_rows_xml.append(f'<row r="{r_idx}"{row_ht}>{"".join(cells)}</row>')

    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f'<cols>{cols_xml}</cols>'
        f'<sheetData>{"".join(sheet_rows_xml)}</sheetData>'
        '</worksheet>'
    )


def build_rsvp_xlsx_bytes(invitation, rsvps_iterable, include_visibility=True):
    """Build a valid multi-sheet OpenXML .xlsx workbook with zero external dependencies."""
    items = list(rsvps_iterable)
    summary = summarize_rsvps(items)
    exported_at = timezone.localtime(timezone.now()).strftime('%d-%m-%Y %H:%M')

    # Sheet 1: Daftar Kehadiran & Ucapan Doa
    headers = ['No', 'Nama Tamu', 'Hubungan / Asal', 'Kehadiran', 'Jumlah Orang', 'Ucapan & Doa']
    widths = [6, 26, 20, 16, 14, 52]
    if include_visibility:
        headers.append('Tampil di Web')
        widths.append(15)
    headers.append('Waktu Konfirmasi')
    widths.append(20)

    sheet1_rows = [headers]
    for idx, r in enumerate(items, start=1):
        created_str = ''
        if r.created_at:
            created_str = timezone.localtime(r.created_at).strftime('%d-%m-%Y %H:%M')
        row = [
            idx,
            r.guest_name or '',
            getattr(r, 'guest_relation', '') or '-',
            ATTENDANCE_LABELS.get(r.attendance, r.attendance or ''),
            int(r.guest_count or 1) if r.attendance != 'tidak_hadir' else 0,
            (r.message or '').strip() or '-',
        ]
        if include_visibility:
            row.append('Ya' if r.is_visible else 'Disembunyikan')
        row.append(created_str)
        sheet1_rows.append(row)

    # Sheet 2: Ringkasan Kehadiran
    sheet2_rows = [
        ['Metrik', 'Nilai'],
        ['Judul Undangan', invitation.title or ''],
        ['Kode Unik', invitation.unique_code or ''],
        ['URL Undangan', invitation.public_path],
        ['Waktu Unduh Data', exported_at],
        ['Total Konfirmasi (Responden)', summary['total']],
        ['Jumlah Akan Hadir (Responden)', summary['hadir_count']],
        ['Estimasi Total Tamu Hadir (Orang)', summary['hadir_guests']],
        ['Jumlah Tidak Hadir', summary['tidak_hadir_count']],
        ['Jumlah Masih Ragu', summary['ragu_count']],
        ['Jumlah Ucapan & Doa Terisi', summary['wishes_count']],
    ]

    sheet1_xml = _build_sheet_xml(sheet1_rows, widths, header_row_indices=[1])
    sheet2_xml = _build_sheet_xml(sheet2_rows, [34, 42], header_row_indices=[1])

    styles_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        '<fonts count="2">'
        '<font><sz val="11"/><name val="Calibri"/></font>'
        '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
        '</fonts>'
        '<fills count="3">'
        '<fill><patternFill patternType="none"/></fill>'
        '<fill><patternFill patternType="gray125"/></fill>'
        '<fill><patternFill patternType="solid"><fgColor rgb="FF047857"/><bgColor indexed="64"/></patternFill></fill>'
        '</fills>'
        '<borders count="2">'
        '<border><left/><right/><top/><bottom/><diagonal/></border>'
        '<border>'
        '<left style="thin"><color rgb="FFD1D5DB"/></left>'
        '<right style="thin"><color rgb="FFD1D5DB"/></right>'
        '<top style="thin"><color rgb="FFD1D5DB"/></top>'
        '<bottom style="thin"><color rgb="FFD1D5DB"/></bottom>'
        '<diagonal/>'
        '</border>'
        '</borders>'
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        '<cellXfs count="3">'
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">'
        '<alignment vertical="center" wrapText="1"/>'
        '</xf>'
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">'
        '<alignment vertical="top" wrapText="1"/>'
        '</xf>'
        '</cellXfs>'
        '</styleSheet>'
    )

    content_types_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        '</Types>'
    )

    root_rels_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        '</Relationships>'
    )

    workbook_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        '<sheets>'
        '<sheet name="Daftar Kehadiran &amp; Doa" sheetId="1" r:id="rId1"/>'
        '<sheet name="Ringkasan Kehadiran" sheetId="2" r:id="rId2"/>'
        '</sheets>'
        '</workbook>'
    )

    workbook_rels_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>'
        '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        '</Relationships>'
    )

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr('[Content_Types].xml', content_types_xml)
        zf.writestr('_rels/.rels', root_rels_xml)
        zf.writestr('xl/workbook.xml', workbook_xml)
        zf.writestr('xl/_rels/workbook.xml.rels', workbook_rels_xml)
        zf.writestr('xl/styles.xml', styles_xml)
        zf.writestr('xl/worksheets/sheet1.xml', sheet1_xml)
        zf.writestr('xl/worksheets/sheet2.xml', sheet2_xml)
    return buf.getvalue()


def build_rsvp_csv_text(invitation, rsvps_iterable, include_visibility=True):
    """Build UTF-8 BOM CSV with semicolon delimiter for Indonesian Excel compatibility."""
    items = list(rsvps_iterable)
    out = io.StringIO()
    out.write('\ufeff')
    writer = csv.writer(out, delimiter=';')
    headers = ['No', 'Nama Tamu', 'Hubungan / Asal', 'Kehadiran', 'Jumlah Orang', 'Ucapan & Doa']
    if include_visibility:
        headers.append('Tampil di Web')
    headers.append('Waktu Konfirmasi')
    writer.writerow(headers)

    for idx, r in enumerate(items, start=1):
        created_str = ''
        if r.created_at:
            created_str = timezone.localtime(r.created_at).strftime('%d-%m-%Y %H:%M')
        row = [
            idx,
            r.guest_name or '',
            getattr(r, 'guest_relation', '') or '-',
            ATTENDANCE_LABELS.get(r.attendance, r.attendance or ''),
            int(r.guest_count or 1) if r.attendance != 'tidak_hadir' else 0,
            (r.message or '').strip() or '-',
        ]
        if include_visibility:
            row.append('Ya' if r.is_visible else 'Disembunyikan')
        row.append(created_str)
        writer.writerow(row)
    return out.getvalue()
