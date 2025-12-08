import { format } from "date-fns";

interface RideExportData {
  date: string;
  origin: string;
  destination: string;
  driver: string;
  price: number;
  seats: number;
  status: string;
}

export const exportToCSV = (data: RideExportData[], filename: string) => {
  const headers = ['Date', 'From', 'To', 'Driver', 'Price', 'Seats', 'Status'];
  const rows = data.map(row => [
    row.date,
    `"${row.origin}"`,
    `"${row.destination}"`,
    `"${row.driver}"`,
    `$${row.price}`,
    row.seats.toString(),
    row.status
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');

  downloadFile(csvContent, `${filename}.csv`, 'text/csv');
};

export const exportToPDF = async (data: RideExportData[], title: string) => {
  // Simple HTML-based PDF generation using print
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        h1 { color: #333; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f4f4f4; }
        tr:nth-child(even) { background-color: #f9f9f9; }
        .header { display: flex; justify-content: space-between; margin-bottom: 20px; }
        .date { color: #666; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${title}</h1>
        <p class="date">Generated on ${format(new Date(), 'MMMM d, yyyy')}</p>
      </div>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>From</th>
            <th>To</th>
            <th>Driver</th>
            <th>Price</th>
            <th>Seats</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(row => `
            <tr>
              <td>${row.date}</td>
              <td>${row.origin}</td>
              <td>${row.destination}</td>
              <td>${row.driver}</td>
              <td>$${row.price}</td>
              <td>${row.seats}</td>
              <td>${row.status}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <script>window.print();</script>
    </body>
    </html>
  `;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }
};

const downloadFile = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
