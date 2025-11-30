
import React, { useState } from 'react';
import { Order, OrderStatus } from '../types';
import { ORDER_STATUSES } from '../constants';
import { Button } from './Button';
import { ArrowLeft, Check, Download, MessageCircle, Share2, Sparkles, Phone, Hammer, Send, Image as ImageIcon } from 'lucide-react';
import { generateCustomerMessage } from '../services/geminiService';

interface OrderDetailProps {
  order: Order;
  onBack: () => void;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
}

// Helper: Convert Base64 to Blob for native sharing
const dataURItoBlob = (dataURI: string) => {
  try {
    const byteString = atob(dataURI.split(',')[1]);
    const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    return new Blob([ab], { type: mimeString });
  } catch (e) {
    console.error("Error converting data URI to blob", e);
    return null;
  }
};

export const OrderDetail: React.FC<OrderDetailProps> = ({ order, onBack, onUpdateStatus }) => {
  const [generatedMsg, setGeneratedMsg] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSavingImage, setIsSavingImage] = useState(false);

  const handleStatusChange = (newStatus: OrderStatus) => {
    onUpdateStatus(order.id, newStatus);
  };

  const handleGenerateUpdate = async () => {
    setIsGenerating(true);
    const msg = await generateCustomerMessage(order);
    setGeneratedMsg(msg);
    setIsGenerating(false);
  };

  const handleWhatsAppShare = async () => {
    // 1. Format the Job Card Text
    const jobCardText = `*JOB CARD - NYSHA JEWELS*
Order #: ${order.id.slice(-6)}
----------------
*Customer:* ${order.customerName} ${order.customerPhone ? `(${order.customerPhone})` : ''}
*Item:* ${order.itemType} (${order.type})
*Gold Wt:* ${order.weight || 'N/A'}g
*Diamond Wt:* ${order.diamondWeight || 'N/A'}ct
*Purity:* ${order.purity || 'N/A'} ${order.metalColor ? `(${order.metalColor})` : ''}
*Size:* ${order.size || 'N/A'}
*Delivery:* ${new Date(order.deliveryDate).toLocaleDateString()}
----------------
*Notes:* ${order.description || 'N/A'}
*Karigar:* ${order.karigarName || 'Not Assigned'}
`;

    // 2. Prepare files if photos exist
    const filesArray: File[] = [];
    if (order.photos && order.photos.length > 0) {
      // Generate the stamped version for sharing
      const stampedDataUrl = await generateStampedImage(order);
      if (stampedDataUrl) {
         const blob = dataURItoBlob(stampedDataUrl);
         if (blob) {
            const file = new File([blob], "Nysha_Order_Detail.jpg", { type: 'image/jpeg' });
            filesArray.push(file);
         }
      } else {
        // Fallback to raw
        const blob = dataURItoBlob(order.photos[0]);
        if (blob) {
            const file = new File([blob], "order_ref.png", { type: blob.type });
            filesArray.push(file);
        }
      }
    }

    // 3. Check for Native Share Support (Mobile mostly)
    if (navigator.share && navigator.canShare && navigator.canShare({ files: filesArray }) && filesArray.length > 0) {
      try {
        await navigator.share({
          text: jobCardText,
          files: filesArray,
        });
      } catch (error) {
        console.warn("Share failed or cancelled", error);
      }
    } else {
      // 4. Desktop / Fallback: Open WhatsApp Web with text only
      const encodedText = encodeURIComponent(jobCardText);
      window.open(`https://wa.me/?text=${encodedText}`, '_blank');
    }
  };

  const generateStampedImage = (order: Order): Promise<string | null> => {
    return new Promise((resolve) => {
        if (!order.photos || order.photos.length === 0) {
            resolve(null);
            return;
        }

        const img = new Image();
        img.src = order.photos[0];
        img.crossOrigin = "anonymous";

        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if(!ctx) { resolve(null); return; }

            // Layout Strategy: Side-by-Side
            // Left: Image (Full Height)
            // Right: Text Details
            
            const imgWidth = img.width;
            const imgHeight = img.height;
            
            // Calculate layout metrics based on image height
            // We want roughly 12 vertical slots (Title + Spacing + 8 Fields + Padding)
            const numLines = 12;
            const lineHeight = Math.max(24, Math.floor(imgHeight / numLines)); 
            const fontSize = Math.floor(lineHeight * 0.55);
            const padding = Math.floor(lineHeight * 0.8);

            // Prepare Text Lines
            const lines = [
                { label: "Item", value: order.itemType },
                { label: "Customer", value: order.customerName },
                { label: "Size", value: order.size || '-' },
                { label: "Purity", value: order.purity || '-' },
                { label: "Metal Colour", value: order.metalColor || '-' },
                { label: "Gold Weight", value: order.weight ? `${order.weight}g` : '-' },
                { label: "Diamond Wt", value: order.diamondWeight ? `${order.diamondWeight}ct` : '-' },
                { label: "Delivery", value: new Date(order.deliveryDate).toLocaleDateString() },
            ];

            // Measure Text to determine Panel Width
            ctx.font = `bold ${fontSize}px sans-serif`;
            let maxLabelWidth = 0;
            let maxValueWidth = 0;
            
            lines.forEach(line => {
                const lw = ctx.measureText(line.label + ": ").width;
                if (lw > maxLabelWidth) maxLabelWidth = lw;
                
                // Switch to normal font for value measurement
                ctx.font = `${fontSize}px sans-serif`;
                const vw = ctx.measureText(line.value).width;
                if (vw > maxValueWidth) maxValueWidth = vw;
                
                // Reset to bold for next label
                ctx.font = `bold ${fontSize}px sans-serif`;
            });

            // Ensure panel isn't too narrow or too wide
            const minPanelWidth = Math.floor(imgWidth * 0.4); 
            const calcPanelWidth = maxLabelWidth + maxValueWidth + (padding * 3);
            const panelWidth = Math.max(minPanelWidth, calcPanelWidth);

            // Set Canvas Dimensions
            canvas.height = imgHeight;
            canvas.width = imgWidth + panelWidth;

            // 1. Draw Image on Left
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);

            // 2. Draw Text Panel on Right
            const panelX = imgWidth;
            ctx.fillStyle = '#0f172a'; // slate-900
            ctx.fillRect(panelX, 0, panelWidth, imgHeight);

            // 3. Draw Header (Brand)
            let currentY = padding * 1.5;
            const textLeftX = panelX + padding;
            
            ctx.fillStyle = '#d97706'; // amber-600
            ctx.font = `bold ${Math.floor(fontSize * 1.4)}px sans-serif`;
            ctx.textBaseline = 'top';
            ctx.fillText("NYSHA JEWELS", textLeftX, currentY);
            
            currentY += lineHeight * 2; // Extra space after header

            // 4. Draw Details
            lines.forEach(line => {
                // Label
                ctx.fillStyle = '#94a3b8'; // slate-400
                ctx.font = `${fontSize}px sans-serif`;
                ctx.fillText(line.label, textLeftX, currentY);
                
                // Value (New Line or Same Line? Side by side is better)
                // Let's render value below label for compactness if panel is narrow, 
                // but side-by-side looks cleaner given "Tab" description.
                // Let's do Value on the next line or offset?
                // Given the height constraint, let's do: Label: Value
                
                const labelWidth = ctx.measureText(line.label + ": ").width;
                
                ctx.fillStyle = '#f8fafc'; // slate-50
                ctx.font = `bold ${fontSize}px sans-serif`;
                // Draw value slightly offset to align nicely? Or just standard flow
                // Simple flow: Label...... Value
                
                // Actually, let's stack them vertically if we have height
                // Label (small) -> Value (Big)
                // But let's stick to Label: Value for density
                ctx.fillText(`:  ${line.value}`, textLeftX + maxLabelWidth, currentY);
                
                currentY += lineHeight * 1.2;
            });

            resolve(canvas.toDataURL('image/jpeg', 0.9));
        };
        
        img.onerror = () => {
            resolve(null);
        }
    });
  }

  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    const element = document.getElementById('printable-area');
    
    // Configuration for html2pdf
    const opt = {
      margin: [10, 10, 10, 10], // top, left, bottom, right
      filename: `NYSHA_Order_${order.id.slice(-6)}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    try {
      // @ts-ignore
      if (window.html2pdf) {
         // @ts-ignore
         await window.html2pdf().set(opt).from(element).save();
      } else {
        // Fallback to browser print if library fails to load
        window.print();
      }
    } catch (e) {
      console.error("PDF generation failed", e);
      alert("Could not generate PDF automatically. Opening print dialog instead.");
      window.print();
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSaveAsJPEG = async () => {
    if (!order.photos || order.photos.length === 0) {
        alert("No photo available to generate image.");
        return;
    }
    setIsSavingImage(true);
    
    const dataUrl = await generateStampedImage(order);
    if (dataUrl) {
        const link = document.createElement('a');
        link.download = `NYSHA_${order.customerName.replace(/\s+/g,'_')}_${order.itemType}.jpg`;
        link.href = dataUrl;
        link.click();
    } else {
        alert("Failed to generate image.");
    }
    setIsSavingImage(false);
  };

  const whatsappLink = order.customerPhone 
    ? `https://wa.me/${order.customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(generatedMsg)}`
    : `https://wa.me/?text=${encodeURIComponent(generatedMsg)}`;

  return (
    <div className="max-w-4xl mx-auto animate-in slide-in-from-right-4 duration-300">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6 print:hidden">
        <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full text-slate-600 transition-colors">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Order #{order.id.slice(-6)}</h2>
          <span className="text-sm text-slate-500">
            Order Date: {new Date(order.orderDate || order.createdAt).toLocaleDateString()}
          </span>
        </div>
        <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={handleDownloadPDF} isLoading={isDownloading}>
                <Download className="w-4 h-4 mr-2" /> {isDownloading ? 'Generating...' : 'Download PDF'}
            </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Info Card (Print Target) */}
        <div className="md:col-span-2 space-y-6">
          <div id="printable-area" className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            
            {/* Header - Always visible now to ensure it is captured in PDF */}
            <div className="mb-6 border-b border-slate-200 pb-4 flex items-center gap-4">
                <img src="logo.png" alt="Logo" className="h-32 w-auto object-contain" />
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">NYSHA JEWELS</h1>
                    <div className="flex items-center gap-2 mt-1">
                        <p className="text-slate-600 font-medium text-sm uppercase tracking-wide">Job Card</p>
                        <span className="text-slate-300">|</span>
                        <p className="text-slate-800 font-bold text-sm">#{order.id.slice(-6)}</p>
                    </div>
                </div>
            </div>

            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-900">{order.itemType}</h3>
                <p className="text-amber-600 font-medium">{order.type} Order</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">Delivery Date</p>
                <p className="text-lg font-bold text-slate-800">{new Date(order.deliveryDate).toLocaleDateString()}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-y-4 gap-x-8 text-sm border-t border-slate-100 pt-4">
              <div>
                <p className="text-slate-500">Customer</p>
                <p className="font-medium">{order.customerName}</p>
                {order.customerPhone && <p className="text-slate-400">{order.customerPhone}</p>}
              </div>
              <div>
                <p className="text-slate-500">Specifications</p>
                <p className="font-medium">
                  {order.purity || '-'} {order.metalColor ? `(${order.metalColor})` : ''}
                  {order.weight ? ` • Gold: ${order.weight}g` : ''} 
                  {order.diamondWeight ? ` • Dia: ${order.diamondWeight}ct` : ''}
                  {order.size ? ` • Size: ${order.size}` : ''}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500">Description</p>
                <p className="font-medium mt-1 leading-relaxed text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  {order.description || "No description provided."}
                </p>
              </div>
              {order.karigarName && (
                <div className="col-span-2 flex items-center gap-2 mt-1">
                    <Hammer className="w-4 h-4 text-slate-400" />
                    <p className="text-slate-500">Assigned Karigar:</p>
                    <p className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">{order.karigarName}</p>
                </div>
              )}
            </div>
            
            {order.photos.length > 0 && (
                <div className="mt-6">
                    <p className="text-sm font-medium text-slate-500 mb-2">Reference Photos</p>
                    <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                        {order.photos.map((src, idx) => (
                            <img key={idx} src={src} className="h-48 w-auto rounded-lg border border-slate-200 object-cover" alt="Order ref" />
                        ))}
                    </div>
                </div>
            )}
            
            <div className="mt-8 pt-4 border-t border-slate-200 text-xs text-slate-400 text-center">
              Generated by NYSHA JEWELS System • {new Date().toLocaleDateString()}
            </div>
          </div>

          {/* Workflow Status */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 print:hidden">
            <h3 className="font-semibold text-slate-800 mb-4">Update Status</h3>
            <div className="flex flex-wrap gap-2">
              {ORDER_STATUSES.map(status => (
                <button
                  key={status}
                  onClick={() => handleStatusChange(status as OrderStatus)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
                    order.status === status
                      ? 'bg-amber-600 text-white border-amber-600 shadow-md'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-amber-400 hover:text-amber-600'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-6 print:hidden">
            
          {/* Main Action - Share Job Card */}
          <div className="bg-amber-50 rounded-xl shadow-sm border border-amber-100 p-5">
            <h3 className="font-bold text-amber-800 mb-3 flex items-center gap-2">
                <Share2 className="w-4 h-4" /> Share Order
            </h3>
            <p className="text-xs text-amber-700 mb-4">
                Share a formatted Job Card with photo directly to the Karigar or Customer.
            </p>
            <div className="space-y-2">
                <Button onClick={handleWhatsAppShare} disabled={isSavingImage} className="w-full bg-green-600 hover:bg-green-700 border-transparent text-white flex items-center justify-center gap-2">
                    <MessageCircle className="w-4 h-4" /> {isSavingImage ? 'Processing...' : 'Share on WhatsApp'}
                </Button>
                <Button onClick={handleSaveAsJPEG} disabled={isSavingImage || order.photos.length === 0} variant="secondary" className="w-full flex items-center justify-center gap-2">
                    <ImageIcon className="w-4 h-4" /> {isSavingImage ? 'Processing...' : 'Save Photo with Details'}
                </Button>
            </div>
          </div>

          {/* Payment Info */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="font-semibold text-slate-800 mb-4 border-b pb-2">Payment Details</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Total Estimate</span>
                <span className="font-medium">₹{order.priceEstimate.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Advance Paid</span>
                <span className="text-green-600 font-medium">-₹{order.advancePayment.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-bold border-t pt-2 text-slate-800">
                <span>Balance Due</span>
                <span>₹{(order.priceEstimate - order.advancePayment).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* AI Communication Helper */}
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl shadow-sm border border-indigo-100 p-6">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <h3 className="font-semibold text-indigo-900">AI Client Update</h3>
            </div>
            <p className="text-xs text-indigo-700 mb-4">Generate a polite update message for the client.</p>
            
            {!generatedMsg ? (
              <Button 
                onClick={handleGenerateUpdate} 
                isLoading={isGenerating}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                size="sm"
              >
                Generate Message
              </Button>
            ) : (
              <div className="space-y-3">
                <textarea 
                  readOnly 
                  value={generatedMsg} 
                  className="w-full p-2 text-sm bg-white border border-indigo-200 rounded-md text-slate-700 h-24 resize-none focus:outline-none"
                />
                <div className="flex gap-2">
                    <Button 
                        size="sm" 
                        variant="ghost" 
                        className="flex-1 text-xs" 
                        onClick={() => setGeneratedMsg('')}
                    >
                        Clear
                    </Button>
                    <a 
                        href={whatsappLink}
                        target="_blank" 
                        rel="noreferrer"
                        className="flex-1"
                    >
                        <Button size="sm" className="w-full text-xs bg-slate-800 hover:bg-slate-900">
                            <Send className="w-3 h-3 mr-1" /> Send
                        </Button>
                    </a>
                </div>
              </div>
            )}
          </div>
          
           <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
             <h3 className="font-semibold text-slate-800 mb-2">Customer</h3>
             <div className="flex items-center gap-3 mb-4">
               <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold">
                 {order.customerName.charAt(0)}
               </div>
               <div>
                 <p className="text-sm font-medium">{order.customerName}</p>
                 {order.customerPhone && <p className="text-xs text-slate-500">{order.customerPhone}</p>}
               </div>
             </div>
             {order.customerPhone && (
               <a href={`tel:${order.customerPhone}`}>
                 <Button variant="outline" className="w-full">
                   <Phone className="w-4 h-4 mr-2" /> Call Customer
                 </Button>
               </a>
             )}
           </div>

        </div>
      </div>
    </div>
  );
};
