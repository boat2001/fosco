// /src/components/charts/ChartExport.jsx
import { useState } from 'react';
import { PiDownload, PiFilePdf, PiFileCsv, PiPrinter } from "react-icons/pi";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import "./chart.css";

const exportToCSV = (data, chartType) => {
  let csvContent = "data:text/csv;charset=utf-8,";
  
  if (chartType === 'line') {
    // For line chart data
    const headers = ["Date", "Fees Collected", "Previous Period", "Target"];
    csvContent += headers.join(",") + "\n";
    
    data.forEach(item => {
      const row = [
        item.date || item.time,
        item.fees,
        item.previous || '',
        item.target || ''
      ];
      csvContent += row.join(",") + "\n";
    });
  } else if (chartType === 'pie') {
    // For pie chart data
    const headers = ["Category", "Students", "Percentage", "Amount"];
    csvContent += headers.join(",") + "\n";
    
    const total = data.reduce((sum, item) => sum + item.value, 0);
    data.forEach(item => {
      const percentage = ((item.value / total) * 100).toFixed(2);
      const row = [
        item.name,
        item.value,
        percentage + '%',
        item.amount || ''
      ];
      csvContent += row.join(",") + "\n";
    });
  } else if (chartType === 'bar') {
    // For bar chart data
    const headers = ["Category", "Fully Paid", "More Than Half", "Initiated", "No Payment", "Total"];
    csvContent += headers.join(",") + "\n";
    
    data.forEach(item => {
      const row = [
        item.category,
        item.fullyPaid,
        item.moreThanHalf,
        item.initiated,
        item.noPayment,
        item.total
      ];
      csvContent += row.join(",") + "\n";
    });
  }
  
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `chart-data-${chartType}-${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const exportToPDF = async (chartId, chartType) => {
  const chartElement = document.getElementById(chartId);
  if (!chartElement) {
    console.error('Chart element not found');
    return;
  }
  
  try {
    // Capture chart as image
    const canvas = await html2canvas(chartElement, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('landscape', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    
    // Add chart image
    const imgWidth = pdfWidth - 40;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    pdf.addImage(imgData, 'PNG', 20, 20, imgWidth, imgHeight);
    
    // Add title and date
    pdf.setFontSize(16);
    pdf.text(`${chartType.toUpperCase()} Chart - Adboard Analytics`, pdfWidth / 2, 15, { align: 'center' });
    
    pdf.setFontSize(10);
    pdf.text(`Generated on: ${new Date().toLocaleDateString('en-GH')}`, 20, pdfHeight - 15);
    pdf.text('© Adboard - College Management System', pdfWidth - 20, pdfHeight - 15, { align: 'right' });
    
    // Save PDF
    pdf.save(`chart-${chartType}-${new Date().toISOString().split('T')[0]}.pdf`);
  } catch (error) {
    console.error('Error exporting to PDF:', error);
    alert('Error exporting chart to PDF. Please try again.');
  }
};

const printChart = (chartId) => {
  const chartElement = document.getElementById(chartId);
  if (!chartElement) return;
  
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <html>
      <head>
        <title>Print Chart</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .print-header { text-align: center; margin-bottom: 20px; }
          .print-chart { max-width: 100%; }
          .print-footer { margin-top: 20px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="print-header">
          <h2>Adboard Analytics Chart</h2>
          <p>Generated on ${new Date().toLocaleDateString('en-GH', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}</p>
        </div>
        <div class="print-chart">
          ${chartElement.innerHTML}
        </div>
        <div class="print-footer">
          <p>© ${new Date().getFullYear()} Adboard - College Management System</p>
        </div>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
  printWindow.close();
};

export default function ChartExport({ chartId, chartType, data }) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format) => {
    setIsExporting(true);
    
    try {
      switch (format) {
        case 'csv':
          exportToCSV(data, chartType);
          break;
        case 'pdf':
          await exportToPDF(chartId, chartType);
          break;
        case 'print':
          printChart(chartId);
          break;
        default:
          break;
      }
    } catch (error) {
      console.error('Export error:', error);
      alert(`Error exporting to ${format.toUpperCase()}. Please try again.`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="chart-export">
      <div className="export-dropdown">
        <button 
          className="btn btn-sm btn-outline"
          disabled={isExporting}
        >
          <PiDownload /> Export
        </button>
        
        <div className="export-options">
          <button 
            className="export-option"
            onClick={() => handleExport('csv')}
            disabled={isExporting}
          >
            <PiFileCsv /> CSV
          </button>
          <button 
            className="export-option"
            onClick={() => handleExport('pdf')}
            disabled={isExporting}
          >
            <PiFilePdf /> PDF
          </button>
          <button 
            className="export-option"
            onClick={() => handleExport('print')}
            disabled={isExporting}
          >
            <PiPrinter /> Print
          </button>
        </div>
      </div>
      
      {isExporting && (
        <div className="export-loading">
          <div className="loading-spinner"></div>
          <span>Exporting...</span>
        </div>
      )}
    </div>
  );
}
