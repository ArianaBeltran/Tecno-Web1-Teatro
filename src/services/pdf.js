/**
 * Carga diferida de la generación de PDF: jsPDF y QRCode solo se descargan
 * cuando el usuario pide un PDF (la página inicial carga más rápido).
 */
const modulo = () => import('./pdfService.js');

export const descargarTicketPdf = async (...args) => (await modulo()).descargarTicketPdf(...args);
export const descargarReportePdf = async (...args) => (await modulo()).descargarReportePdf(...args);
export const descargarCsv = async (...args) => (await modulo()).descargarCsv(...args);
