import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';

/**
 * Custom hook for printing components
 */
export const usePrint = () => {
    const printRef = useRef<HTMLDivElement>(null);

    const handlePrint = useReactToPrint({
        content: () => printRef.current,
        documentTitle: 'Print',
        removeAfterPrint: true,
    });

    return {
        printRef,
        handlePrint,
    };
};

/**
 * Print service for managing print operations
 */
export class PrintService {
    /**
     * Print a component directly
     */
    static print(element: HTMLElement, title = 'Print') {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            alert('Popup blocked! Please allow popups for this site.');
            return;
        }

        printWindow.document.write(`
            <html>
                <head>
                    <title>${title}</title>
                    <style>
                        body { margin: 0; padding: 0; }
                        @media print {
                            @page { margin: 0; }
                        }
                    </style>
                </head>
                <body>
                    ${element.outerHTML}
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();

        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    }

    /**
     * Export component to PDF (basic implementation)
     */
    static async exportToPDF(element: HTMLElement, filename = 'document.pdf') {
        try {
            // Dynamically import jspdf
            const jsPDF = (await import('jspdf')).default;

            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });

            // Use html2canvas if available for better quality
            try {
                const html2canvas = (await import('html2canvas')).default;
                const canvas = await html2canvas(element, {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                });

                const imgData = canvas.toDataURL('image/png');
                const imgWidth = 210; // A4 width in mm
                const _pageHeight = 297; // A4 height in mm (reserved for multi-page support)
                void _pageHeight;
                const imgHeight = (canvas.height * imgWidth) / canvas.width;

                pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
            } catch {
                // Fallback: use jsPDF html method
                await pdf.html(element, {
                    callback: () => {
                        // PDF ready
                    },
                    x: 0,
                    y: 0,
                    width: 210,
                    windowWidth: 800,
                });
            }

            pdf.save(filename);
        } catch (error) {
            console.error('Error exporting to PDF:', error);
            alert('Failed to export to PDF');
        }
    }
}
