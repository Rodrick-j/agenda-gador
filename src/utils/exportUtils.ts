import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import type { Appointment } from '../types';
import { APPOINTMENT_CATEGORY_LABELS, APPOINTMENT_PRIORITY_LABELS } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export const exportToPDF = (appointments: Appointment[], title: string = 'Agenda SIGOB'): void => {
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(15, 23, 41);
  doc.rect(0, 0, pageW, 40, 'F');

  doc.setTextColor(241, 245, 249);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('SIGOB', 14, 16);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Sistema de Agenda — Secretaría Superior de la Gobernación', 14, 24);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 34);

  // Date
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generado: ${format(new Date(), "dd 'de' MMMM 'de' yyyy, HH:mm", { locale: es })}`, pageW - 14, 34, { align: 'right' });

  // Sort and display
  let y = 52;
  const sorted = [...appointments].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  sorted.forEach((apt, i) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }

    // Card background
    const bgColor = i % 2 === 0 ? [240, 245, 255] : [248, 250, 255];
    doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
    doc.roundedRect(12, y - 4, pageW - 24, 32, 2, 2, 'F');

    // Priority indicator
    const prioColor = apt.priority === 'alta' ? [244, 63, 94] : apt.priority === 'media' ? [240, 180, 41] : [16, 185, 129];
    doc.setFillColor(prioColor[0], prioColor[1], prioColor[2]);
    doc.rect(12, y - 4, 3, 32, 'F');

    // Content
    doc.setTextColor(10, 15, 30);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(apt.title, 20, y + 4);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const dateStr = format(new Date(apt.date + 'T00:00:00'), "EEEE, dd 'de' MMMM 'de' yyyy", { locale: es });
    doc.text(`📅 ${dateStr}  ·  🕐 ${apt.time}${apt.endTime ? ' — ' + apt.endTime : ''}`, 20, y + 12);

    if (apt.location) doc.text(`📍 ${apt.location}`, 20, y + 20);
    if (apt.description) {
      doc.setTextColor(100, 116, 139);
      doc.text(doc.splitTextToSize(apt.description, pageW - 50), 20, y + 28);
    }

    // Category badge
    doc.setTextColor(59, 127, 245);
    doc.setFontSize(8);
    doc.text(APPOINTMENT_CATEGORY_LABELS[apt.category].toUpperCase(), pageW - 25, y + 4, { align: 'right' });

    y += 38;
  });

  if (sorted.length === 0) {
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(12);
    doc.text('No hay citas para mostrar.', pageW / 2, y + 20, { align: 'center' });
  }

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('SIGOB — Documento generado automáticamente. Uso oficial restringido.', pageW / 2, 290, { align: 'center' });
    doc.text(`Página ${i} de ${pageCount}`, pageW - 14, 290, { align: 'right' });
  }

  doc.save(`agenda_gobernacion_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
};

export const exportToExcel = (appointments: Appointment[], title: string = 'Agenda'): void => {
  const rows = appointments
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
    .map(apt => ({
      'Título': apt.title,
      'Fecha': format(new Date(apt.date + 'T00:00:00'), "dd/MM/yyyy"),
      'Hora Inicio': apt.time,
      'Hora Fin': apt.endTime || '',
      'Ubicación': apt.location || '',
      'Categoría': APPOINTMENT_CATEGORY_LABELS[apt.category],
      'Prioridad': APPOINTMENT_PRIORITY_LABELS[apt.priority],
      'Descripción': apt.description || '',
      'Asistentes': apt.attendees?.join(', ') || '',
    }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();

  // Style column widths
  ws['!cols'] = [
    { wch: 35 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
    { wch: 25 }, { wch: 12 }, { wch: 10 }, { wch: 40 }, { wch: 30 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, title.substring(0, 31));
  XLSX.writeFile(wb, `agenda_gobernacion_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
};
