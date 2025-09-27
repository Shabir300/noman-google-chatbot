import React from 'react';
import { jsPDF } from 'jspdf';
import { DownloadableFile } from '../types';

interface DownloadPanelProps {
  files: DownloadableFile[];
  onDelete: (fileId: string) => void;
  onClose: () => void;
}

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
);
const DownloadFileIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
);
const DeleteIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
);


export const DownloadPanel: React.FC<DownloadPanelProps> = ({ files, onDelete, onClose }) => {
  
  const handleDownload = (file: DownloadableFile) => {
    try {
        const doc = new jsPDF();
        
        const FONT_FAMILY = 'helvetica';
        const TITLE_SIZE = 18;
        const HEADING_SIZE = 14;
        const BODY_SIZE = 11;
        const LINE_HEIGHT = 7;
        const MARGIN = 15;

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const contentWidth = pageWidth - MARGIN * 2;
        
        let yPos = 0;
        let pageCount = 1;

        const addHeader = () => {
            doc.setFont(FONT_FAMILY, 'bold');
            doc.setFontSize(TITLE_SIZE);
            doc.text(file.name, pageWidth / 2, 20, { align: 'center' });
            
            doc.setDrawColor(200);
            doc.line(MARGIN, 28, pageWidth - MARGIN, 28);
            yPos = 38;
        };
        
        const addFooter = () => {
             doc.setFont(FONT_FAMILY, 'normal');
             doc.setFontSize(8);
             doc.setTextColor(150);
             doc.text(`Page ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
        };
        
        const checkPageBreak = (lineHeight: number) => {
            if (yPos + lineHeight > pageHeight - MARGIN) {
                addFooter();
                doc.addPage();
                pageCount++;
                addHeader();
                // IMPORTANT: Re-apply font settings after adding a new page
                doc.setFont(FONT_FAMILY, 'normal');
                doc.setFontSize(BODY_SIZE);
                doc.setTextColor(40);
            }
        };

        addHeader();
        doc.setFont(FONT_FAMILY, 'normal');
        doc.setFontSize(BODY_SIZE);
        doc.setTextColor(40);

        const sourceLines = file.content.split('\n');

        sourceLines.forEach((line: string) => {
            const trimmedLine = line.trim();
            if (trimmedLine === '') {
                // Handle empty line as a paragraph break
                checkPageBreak(LINE_HEIGHT);
                yPos += LINE_HEIGHT;
                return;
            }

            if (trimmedLine.startsWith('# ')) {
                // Handle Heading
                const headingText = trimmedLine.substring(2);
                const splitText = doc.splitTextToSize(headingText, contentWidth);
                checkPageBreak(LINE_HEIGHT * splitText.length + 5); // Extra space for heading
                yPos += 5; // Margin top for heading
                doc.setFont(FONT_FAMILY, 'bold');
                doc.setFontSize(HEADING_SIZE);
                doc.text(splitText, MARGIN, yPos);
                yPos += LINE_HEIGHT * splitText.length;
                doc.setFont(FONT_FAMILY, 'normal');
                doc.setFontSize(BODY_SIZE);

            } else if (trimmedLine.startsWith('* ') || trimmedLine.startsWith('- ')) {
                // Handle Bullet Points
                const bulletText = trimmedLine.substring(2);
                const splitText = doc.splitTextToSize(bulletText, contentWidth - 5); // Indent text
                checkPageBreak(LINE_HEIGHT * splitText.length);
                doc.text('•', MARGIN, yPos); // Bullet character
                doc.text(splitText, MARGIN + 5, yPos);
                yPos += LINE_HEIGHT * splitText.length;
            
            } else {
                // Handle normal paragraph text
                const splitText = doc.splitTextToSize(trimmedLine, contentWidth);
                checkPageBreak(LINE_HEIGHT * splitText.length);
                doc.text(splitText, MARGIN, yPos);
                yPos += LINE_HEIGHT * splitText.length;
            }
        });
        
        addFooter();
        doc.save(`${file.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`);
    } catch (error) {
        console.error("Failed to generate PDF:", error);
        alert("Sorry, there was an error creating the PDF file.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-40 flex items-center justify-center" onClick={onClose}>
      <div 
        className="bg-slate-800 rounded-lg shadow-xl p-4 max-w-lg w-full border border-slate-700 animate-[fade-in_0.2s_ease-out] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <style>{`
            @keyframes fade-in {
                from { opacity: 0; transform: translateY(-20px); }
                to { opacity: 1; transform: translateY(0); }
            }
        `}</style>
        <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-3">
          <h2 className="text-xl font-bold text-slate-100">Downloads</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors"><CloseIcon /></button>
        </div>
        <div className="space-y-3 overflow-y-auto max-h-[60vh] pr-2">
            {files.length === 0 ? (
                <p className="text-slate-400 text-center py-8">No files available for download.</p>
            ) : (
                [...files].reverse().map(file => (
                    <div key={file.id} className="bg-slate-700 rounded-md p-3 flex items-center justify-between">
                        <p className="text-slate-200 font-medium truncate pr-2">{file.name}</p>
                        <div className="flex items-center gap-2 flex-shrink-0">
                            <button onClick={() => handleDownload(file)} className="p-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white transition-colors" aria-label={`Download ${file.name}`}><DownloadFileIcon /></button>
                            <button onClick={() => onDelete(file.id)} className="p-2 rounded-full bg-red-600 hover:bg-red-500 text-white transition-colors" aria-label={`Delete ${file.name}`}><DeleteIcon /></button>
                        </div>
                    </div>
                ))
            )}
        </div>
      </div>
    </div>
  );
};