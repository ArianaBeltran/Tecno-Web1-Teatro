import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { URL_SITIO } from '../config/env.js';
import { fechaLarga, fechaTabla } from '../utils/fechas.js';
import { formatearBs, rutaPublica } from '../utils/texto.js';

const BORGONA = [128, 0, 32];
const DORADO = [212, 175, 55];
const NOCHE = [18, 18, 18];
const TINTA = [43, 26, 20];
const GRIS = [120, 110, 95];

/** Carga una imagen (misma web) como dataURL para incrustarla en el PDF. */
async function imagenDataUrl(url) {
  try {
    const respuesta = await fetch(url);
    if (!respuesta.ok) return null;
    const blob = await respuesta.blob();
    return await new Promise((resolver) => {
      const lector = new FileReader();
      lector.onload = () => resolver(lector.result);
      lector.onerror = () => resolver(null);
      lector.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function cabecera(doc, titulo, subtitulo) {
  const ancho = doc.internal.pageSize.getWidth();
  doc.setFillColor(...NOCHE);
  doc.rect(0, 0, ancho, 26, 'F');
  doc.setFillColor(...BORGONA);
  doc.rect(0, 26, ancho, 2, 'F');
  doc.setTextColor(...DORADO);
  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.text('* Teatro UCB', 14, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(200, 195, 185);
  doc.text(subtitulo, ancho - 14, 16, { align: 'right' });
  doc.setTextColor(...BORGONA);
  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.text(titulo, 14, 40);
}

function piePaginas(doc) {
  const total = doc.getNumberOfPages();
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= total; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...DORADO);
    doc.line(14, alto - 14, ancho - 14, alto - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GRIS);
    doc.text(`Compañía de Teatro UCB · Generado el ${fechaTabla(new Date().toISOString())}`, 14, alto - 8);
    doc.text(`Página ${i} de ${total}`, ancho - 14, alto - 8, { align: 'right' });
  }
}

/* ======================================================================
   Entrada (ticket) en PDF con código QR
   ====================================================================== */
export async function descargarTicketPdf(ticket) {
  const doc = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'landscape' });
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();

  // Fondo y marco
  doc.setFillColor(...NOCHE);
  doc.rect(0, 0, ancho, alto, 'F');
  doc.setDrawColor(...DORADO);
  doc.setLineWidth(0.6);
  doc.roundedRect(6, 6, ancho - 12, alto - 12, 3, 3);

  // Póster a la izquierda
  const poster = ticket.obraSlug ? await imagenDataUrl(rutaPublica(`/media/${ticket.obraSlug}-poster-sm.jpg`)) : null;
  if (poster) doc.addImage(poster, 'JPEG', 12, 12, 56, 84);
  else {
    doc.setFillColor(...BORGONA);
    doc.rect(12, 12, 56, 84, 'F');
  }

  // Datos
  const x = 76;
  doc.setTextColor(...DORADO);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ENTRADA · TEATRO UCB', x, 18);
  doc.setFont('times', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(245, 240, 230);
  doc.text(doc.splitTextToSize(ticket.obraNombre, 80), x, 28);

  const datos = [
    ['Función', fechaLarga(ticket.fechaFuncion)],
    ['Lugar', ticket.sala ?? 'Auditorio UCB · La Paz'],
    ['Butacas', ticket.asientos.join(', ')],
    ['A nombre de', ticket.nombre],
    ['Total', formatearBs(ticket.total)],
    ['Estado', ticket.estado === 'cancelada' ? 'CANCELADA' : 'Confirmada'],
  ];
  let y = 44;
  datos.forEach(([etiqueta, valor]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(184, 178, 163);
    doc.text(etiqueta.toUpperCase(), x, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(245, 240, 230);
    doc.text(doc.splitTextToSize(String(valor), 78)[0], x, y + 4.5);
    y += 10;
  });

  // Talón con QR
  const xt = ancho - 58;
  doc.setDrawColor(...DORADO);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.line(xt - 4, 10, xt - 4, alto - 10);
  doc.setLineDashPattern([], 0);
  const qr = await QRCode.toDataURL(`${URL_SITIO}/validar/${ticket.codigo}`, { margin: 1, width: 300, color: { dark: '#121212', light: '#ffffff' } });
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(xt + 2, 18, 44, 44, 2, 2, 'F');
  doc.addImage(qr, 'PNG', xt + 4, 20, 40, 40);
  doc.setTextColor(...DORADO);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(ticket.codigo, xt + 24, 72, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(184, 178, 163);
  doc.text(doc.splitTextToSize('Presenta este código en boletería 30 min antes de la función.', 44), xt + 24, 80, { align: 'center' });

  if (ticket.estado === 'cancelada') {
    doc.setTextColor(198, 40, 40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(40);
    doc.text('CANCELADA', ancho / 2, alto / 2 + 10, { align: 'center', angle: 18 });
  }

  doc.save(`entrada-${ticket.codigo}.pdf`);
}

/* ======================================================================
   Reporte genérico: título, filtros, indicadores y tabla
   ====================================================================== */
/**
 * @param {object} opciones
 * @param {string} opciones.titulo
 * @param {string} [opciones.descripcion]       Filtros aplicados, rango de fechas…
 * @param {{etiqueta:string, valor:string}[]} [opciones.indicadores]
 * @param {{titulo?:string, columnas:string[], filas:(string|number)[][], totales?:(string|number)[]}[]} opciones.tablas
 * @param {string} opciones.archivo
 */
export function descargarReportePdf({ titulo, descripcion, indicadores = [], tablas, archivo, horizontal = false }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: horizontal ? 'landscape' : 'portrait' });
  const ancho = doc.internal.pageSize.getWidth();
  cabecera(doc, titulo, 'Reporte de gestión');

  let y = 46;
  if (descripcion) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...GRIS);
    const lineas = doc.splitTextToSize(descripcion, ancho - 28);
    doc.text(lineas, 14, y);
    y += lineas.length * 4.5 + 2;
  }

  if (indicadores.length) {
    const columnas = Math.min(indicadores.length, 4);
    const anchoCaja = (ancho - 28 - (columnas - 1) * 4) / columnas;
    indicadores.forEach((ind, i) => {
      const col = i % columnas;
      const fila = Math.floor(i / columnas);
      const cx = 14 + col * (anchoCaja + 4);
      const cy = y + fila * 22;
      doc.setFillColor(250, 246, 238);
      doc.setDrawColor(...DORADO);
      doc.roundedRect(cx, cy, anchoCaja, 18, 2, 2, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...GRIS);
      doc.text(ind.etiqueta.toUpperCase(), cx + 4, cy + 6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(...BORGONA);
      doc.text(String(ind.valor), cx + 4, cy + 14);
    });
    y += Math.ceil(indicadores.length / columnas) * 22 + 4;
  }

  tablas.forEach((tabla) => {
    if (tabla.titulo) {
      if (y > doc.internal.pageSize.getHeight() - 40) {
        doc.addPage();
        y = 20;
      }
      doc.setFont('times', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...TINTA);
      doc.text(tabla.titulo, 14, y);
      y += 3;
    }
    autoTable(doc, {
      startY: y,
      head: [tabla.columnas],
      body: tabla.filas.length ? tabla.filas : [[{ content: 'Sin datos para los filtros elegidos.', colSpan: tabla.columnas.length }]],
      foot: tabla.totales ? [tabla.totales] : undefined,
      theme: 'grid',
      margin: { left: 14, right: 14, top: 34 },
      styles: { fontSize: 8, cellPadding: 2, textColor: TINTA, lineColor: [228, 217, 195] },
      headStyles: { fillColor: BORGONA, textColor: [255, 255, 255], fontStyle: 'bold' },
      footStyles: { fillColor: [250, 240, 210], textColor: TINTA, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 246, 238] },
      didDrawPage: (data) => {
        if (data.pageNumber > 1) cabecera(doc, titulo, 'Reporte de gestión (continuación)');
      },
    });
    y = doc.lastAutoTable.finalY + 10;
  });

  piePaginas(doc);
  doc.save(archivo);
}

/** Exporta filas a CSV (se abre en Excel). */
export function descargarCsv(columnas, filas, archivo) {
  const escapar = (valor) => `"${String(valor ?? '').replace(/"/g, '""')}"`;
  const contenido = [columnas, ...filas].map((fila) => fila.map(escapar).join(';')).join('\r\n');
  const blob = new Blob(['﻿', contenido], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const enlace = Object.assign(document.createElement('a'), { href: url, download: archivo });
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}
