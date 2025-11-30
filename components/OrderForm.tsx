
import React, { useState } from 'react';
import { Order, OrderType, ItemType, OrderStatus } from '../types';
import { ITEM_TYPES } from '../constants';
import { Button } from './Button';
import { generateDesignDescription } from '../services/geminiService';
import { Sparkles, Upload, X, Hammer } from 'lucide-react';

interface OrderFormProps {
  onSubmit: (order: Omit<Order, 'id' | 'createdAt' | 'timeline'>) => void;
  onCancel: () => void;
}

export const OrderForm: React.FC<OrderFormProps> = ({ onSubmit, onCancel }) => {
  const [formType, setFormType] = useState<OrderType>(OrderType.NEW);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isProcessingImg, setIsProcessingImg] = useState(false);
  
  const [formData, setFormData] = useState({
    customerName: '',
    orderDate: new Date().toISOString().split('T')[0],
    itemType: ItemType.RING,
    purity: '22k',
    metalColor: 'Yellow Gold',
    weight: '',
    diamondWeight: '',
    size: '',
    priceEstimate: '',
    advancePayment: '',
    deliveryDate: '',
    description: '',
    karigarName: '',
    notes: '',
    photos: [] as string[]
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Process and compress image to avoid storage limits and ensure fast loading
  const processImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_DIM = 1024; // Max width or height
          let width = img.width;
          let height = img.height;

          // Maintain aspect ratio
          if (width > height) {
            if (width > MAX_DIM) {
              height *= MAX_DIM / width;
              width = MAX_DIM;
            }
          } else {
            if (height > MAX_DIM) {
              width *= MAX_DIM / height;
              height = MAX_DIM;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Compress to JPEG at 70% quality
            resolve(canvas.toDataURL('image/jpeg', 0.7));
          } else {
            reject(new Error("Could not get canvas context"));
          }
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsProcessingImg(true);
      try {
        const file = e.target.files[0];
        const processedImage = await processImage(file);
        
        setFormData(prev => ({
          ...prev,
          photos: [...prev.photos, processedImage]
        }));
      } catch (error) {
        console.error("Error processing image", error);
        alert("Failed to process image. Please try another one.");
      } finally {
        setIsProcessingImg(false);
      }
    }
  };

  const removePhoto = (index: number) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }));
  };

  const handleGenerateDescription = async () => {
    if (!formData.itemType) return;
    setIsGenerating(true);
    const keywords = `${formData.itemType} ${formData.purity} ${formData.metalColor} ${formData.weight ? 'Gold: ' + formData.weight + 'g' : ''} ${formData.diamondWeight ? 'Diamond: ' + formData.diamondWeight + 'ct' : ''} ${formData.notes}`;
    const description = await generateDesignDescription(keywords);
    setFormData(prev => ({ ...prev, description: description }));
    setIsGenerating(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newOrder: Omit<Order, 'id' | 'createdAt' | 'timeline'> = {
      customerId: Date.now().toString(), // Simple mock ID generation for new customer
      customerName: formData.customerName,
      customerPhone: '', // Phone removed
      orderDate: formData.orderDate,
      type: formType,
      status: OrderStatus.PENDING,
      itemType: formData.itemType,
      description: formData.description,
      deliveryDate: formData.deliveryDate,
      purity: formData.purity,
      metalColor: formData.metalColor,
      weight: formData.weight,
      diamondWeight: formData.diamondWeight,
      size: formData.size,
      priceEstimate: Number(formData.priceEstimate) || 0,
      advancePayment: Number(formData.advancePayment) || 0,
      photos: formData.photos,
      notes: formData.notes,
      karigarName: formData.karigarName
    };
    onSubmit(newOrder);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden max-w-4xl mx-auto animate-in zoom-in-95 duration-200">
      <div className="bg-slate-50 border-b border-slate-200 p-6 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Create New Order</h2>
          <p className="text-slate-500 text-sm">Enter the details for the job card</p>
        </div>
        <div className="flex bg-slate-200 rounded-lg p-1">
          <button 
            onClick={() => setFormType(OrderType.NEW)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${formType === OrderType.NEW ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-600'}`}
          >
            New Order
          </button>
          <button 
            onClick={() => setFormType(OrderType.REPAIR)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${formType === OrderType.REPAIR ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-600'}`}
          >
            Repair
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        
        {/* Photos Section - Moved to Top */}
        <div className="space-y-4">
           <div className="flex justify-between items-center border-b pb-2">
            <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold">Reference Photos</h3>
          </div>
          <div className="flex flex-wrap gap-4">
             {formData.photos.map((photo, index) => (
               <div key={index} className="relative group w-32 h-32 rounded-lg overflow-hidden border border-slate-200 shadow-sm">
                 <img src={photo} alt="ref" className="w-full h-full object-cover" />
                 <button type="button" onClick={() => removePhoto(index)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                   <X className="w-3 h-3" />
                 </button>
               </div>
             ))}
             <label className={`w-32 h-32 flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-amber-500 hover:bg-amber-50 transition-colors ${isProcessingImg ? 'opacity-50 cursor-wait' : ''}`}>
               {isProcessingImg ? (
                 <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
               ) : (
                 <>
                   <Upload className="w-8 h-8 text-slate-400" />
                   <span className="text-xs text-slate-500 mt-2 font-medium">Add Photo</span>
                 </>
               )}
               <input 
                 type="file" 
                 className="hidden" 
                 accept="image/*" 
                 onChange={handleFileChange} 
                 disabled={isProcessingImg}
               />
             </label>
          </div>
        </div>

        {/* Customer Section */}
        <div className="space-y-4">
          <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold border-b pb-2">Customer Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Customer Name</label>
              <input required name="customerName" value={formData.customerName} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none" placeholder="Jane Doe" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Order Date</label>
              <input required type="date" name="orderDate" value={formData.orderDate} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none" />
            </div>
          </div>
        </div>

        {/* Order Details */}
        <div className="space-y-4">
          <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold border-b pb-2">Order Specifics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Item Type</label>
              <select name="itemType" value={formData.itemType} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none">
                {ITEM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            {formType === OrderType.NEW && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Purity</label>
                  <select name="purity" value={formData.purity} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none">
                    <option value="24k">24k Gold</option>
                    <option value="22k">22k Gold</option>
                    <option value="18k">18k Gold</option>
                    <option value="14k">14k Gold</option>
                    <option value="Silver">Silver</option>
                    <option value="Platinum">Platinum</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Metal Colour</label>
                  <select name="metalColor" value={formData.metalColor} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none">
                    <option value="Yellow Gold">Yellow Gold</option>
                    <option value="White Gold">White Gold</option>
                    <option value="Rose Gold">Rose Gold</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Gold Wt (g)</label>
                  <input name="weight" type="number" step="0.01" value={formData.weight} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none" placeholder="10.5" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Diamond Wt (ct)</label>
                  <input name="diamondWeight" type="number" step="0.01" value={formData.diamondWeight} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none" placeholder="0.50" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Size</label>
                  <input name="size" value={formData.size} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none" placeholder="US 7 / 18mm" />
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Delivery Date</label>
              <input required type="date" name="deliveryDate" value={formData.deliveryDate} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none" />
            </div>
          </div>
        </div>

        {/* Description & AI */}
        <div className="space-y-4">
           <div className="flex justify-between items-center border-b pb-2">
            <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold">Design & Instructions</h3>
            <button 
              type="button" 
              onClick={handleGenerateDescription}
              disabled={isGenerating}
              className="text-xs flex items-center gap-1 text-amber-600 hover:text-amber-700 font-medium"
            >
              <Sparkles className="w-3 h-3" />
              {isGenerating ? 'Generating...' : 'AI Suggestions'}
            </button>
          </div>
          
          <div className="grid grid-cols-1 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Full Description (Job Card Text)
              </label>
              <textarea 
                name="description" 
                value={formData.description} 
                onChange={handleChange} 
                rows={3} 
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="Detailed instructions for the Karigar..."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                <Hammer className="w-3 h-3 text-slate-500" />
                Karigar's Name
              </label>
              <input 
                name="karigarName" 
                value={formData.karigarName} 
                onChange={handleChange} 
                className="w-full md:w-1/2 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none" 
                placeholder="Assign to Karigar" 
              />
            </div>
          </div>
        </div>

        {/* Financials */}
        <div className="space-y-4">
          <h3 className="text-sm uppercase tracking-wide text-slate-500 font-semibold border-b pb-2">Payment</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Price Estimate</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-500">₹</span>
                <input type="number" name="priceEstimate" value={formData.priceEstimate} onChange={handleChange} className="w-full pl-7 px-3 py-2 border border-slate-300 rounded-lg outline-none" placeholder="0.00" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Advance Payment</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-500">₹</span>
                <input type="number" name="advancePayment" value={formData.advancePayment} onChange={handleChange} className="w-full pl-7 px-3 py-2 border border-slate-300 rounded-lg outline-none" placeholder="0.00" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={isProcessingImg}>
            {isProcessingImg ? 'Processing...' : 'Save & View'}
          </Button>
        </div>
      </form>
    </div>
  );
};
