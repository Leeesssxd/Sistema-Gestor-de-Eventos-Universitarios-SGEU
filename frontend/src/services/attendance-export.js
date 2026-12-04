const localDateTime = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Mexico_City',
});

export function attendanceSheet(rows) {
  const headers = [
    'Nombre',
    'Matrícula',
    'Folio',
    'Asistencia',
    'Actualización (Morelia)',
    'Firma',
  ];
  return [
    headers.map((value) => ({ value, fontWeight: 'bold', backgroundColor: '#EDF2FA' })),
    ...rows.map((row) => [
      String(row.name ?? ''),
      String(row.control ?? ''),
      String(row.folio ?? ''),
      row.attended ? 'Presente' : 'Sin registrar',
      row.attendanceAt ? localDateTime.format(new Date(row.attendanceAt)) : '',
      '',
    ]),
  ];
}

export async function downloadAttendance(eventId, rows) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  await writeXlsxFile(attendanceSheet(rows), {
    sheet: 'Asistencia',
    columns: [34, 16, 43, 18, 26, 25].map((width) => ({ width })),
    stickyRowsCount: 1,
  }).toFile(`Asistencia-${eventId}.xlsx`);
}
