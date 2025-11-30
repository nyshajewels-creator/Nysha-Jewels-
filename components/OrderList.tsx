
import React, { useState } from 'react';
import { Order, OrderStatus } from '../types';
import { Search, Filter, Calendar, AlertTriangle, Image as ImageIcon } from 'lucide-react';

interface OrderListProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
}

type FilterType = 'ALL' | 'TODAY' | 'WEEK' | 'PENDING' | 'COMPLETED' | 'OVERDUE';

export const OrderList: React.FC<OrderListProps> = ({ orders, onSelectOrder }) => {
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [search, setSearch] = useState('');

  const filteredOrders = orders.filter(order => {
    // Search match
    const searchLower = search.toLowerCase();
    const matchesSearch = 
      order.customerName.toLowerCase().includes(searchLower) ||
      order.id.toLowerCase().includes(searchLower) ||
      (order.customerPhone && order.customerPhone.includes(searchLower));

    if (!matchesSearch) return false;

    // Filter match
    const today = new Date();
    const deliveryDate = new Date(order.deliveryDate);
    const isOverdue = deliveryDate < today && order.status !== OrderStatus.COMPLETED && order.status !== OrderStatus.DELIVERED;

    switch (filter) {
      case 'TODAY':
        return deliveryDate.toDateString() === today.toDateString();
      case 'WEEK':
        const nextWeek = new Date();
        nextWeek.setDate(today.getDate() + 7);
        return deliveryDate <= nextWeek && deliveryDate >= today;
      case 'PENDING':
        return order.status !== OrderStatus.COMPLETED && order.status !== OrderStatus.DELIVERED;
      case 'COMPLETED':
        return order.status === OrderStatus.COMPLETED || order.status === OrderStatus.DELIVERED;
      case 'OVERDUE':
        return isOverdue;
      default:
        return true;
    }
  });

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.COMPLETED:
      case OrderStatus.DELIVERED: return 'bg-green-100 text-green-700 border-green-200';
      case OrderStatus.PENDING: return 'bg-amber-50 text-amber-700 border-amber-200';
      case OrderStatus.IN_PROCESS: return 'bg-blue-50 text-blue-700 border-blue-200';
      case OrderStatus.POLISHING: return 'bg-purple-50 text-purple-700 border-purple-200';
      case OrderStatus.CANCELLED: return 'bg-red-50 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Orders</h2>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search orders..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none w-full md:w-64"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 pb-2 border-b border-slate-200">
        {[
          { id: 'ALL', label: 'All Orders' },
          { id: 'PENDING', label: 'Pending' },
          { id: 'TODAY', label: "Today's Delivery" },
          { id: 'WEEK', label: 'This Week' },
          { id: 'OVERDUE', label: 'Overdue' },
          { id: 'COMPLETED', label: 'Completed' },
        ].map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id as FilterType)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === f.id 
                ? 'bg-amber-600 text-white shadow-md' 
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {filteredOrders.length === 0 ? (
          <div className="col-span-full text-center py-12 text-slate-400">
            <Filter className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>No orders found matching your criteria.</p>
          </div>
        ) : (
          filteredOrders.map(order => {
             const isOverdue = new Date(order.deliveryDate) < new Date() && order.status !== OrderStatus.COMPLETED && order.status !== OrderStatus.DELIVERED;
             const hasPhoto = order.photos && order.photos.length > 0;
             
             return (
              <div 
                key={order.id}
                onClick={() => onSelectOrder(order)}
                className="flex bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md hover:border-amber-300 transition-all cursor-pointer group"
              >
                {/* Left Side: Image - Fixed Width to prioritize text space */}
                <div className="w-32 sm:w-40 bg-slate-100 relative shrink-0">
                   {hasPhoto ? (
                     <img src={order.photos[0]} alt="Order" className="absolute inset-0 w-full h-full object-cover" />
                   ) : (
                     <div className="w-full h-full min-h-[140px] flex flex-col items-center justify-center text-slate-300 p-4">
                       <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
                       <span className="text-[10px] uppercase font-bold tracking-wider">No Image</span>
                     </div>
                   )}
                   {/* Photo Count Badge if > 1 */}
                   {order.photos.length > 1 && (
                     <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-md font-medium z-10">
                       +{order.photos.length - 1}
                     </div>
                   )}
                </div>

                {/* Right Side: Details - Flex Grow */}
                <div className="flex-1 p-3 sm:p-4 flex flex-col justify-between min-w-0">
                  <div>
                    {/* Header */}
                    <div className="flex justify-between items-start mb-2 gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-800 text-lg leading-tight group-hover:text-amber-700 transition-colors truncate">
                            {order.itemType}
                        </h3>
                        <p className="text-sm font-medium text-amber-600 truncate">{order.customerName}</p>
                      </div>
                      <span className={`shrink-0 px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </div>

                    {/* Specs Grid */}
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs text-slate-500 mt-1">
                        <div className="flex flex-col">
                            <span className="text-[10px] text-slate-400">Size</span>
                            <span className="font-medium text-slate-700 truncate">{order.size || '-'}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] text-slate-400">Purity</span>
                            <span className="font-medium text-slate-700 truncate">{order.purity || '-'}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] text-slate-400">Metal</span>
                            <span className="font-medium text-slate-700 truncate">{order.metalColor || '-'}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] text-slate-400">Gold</span>
                            <span className="font-medium text-slate-700 truncate">{order.weight ? `${order.weight}g` : '-'}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] text-slate-400">Diamond</span>
                            <span className="font-medium text-slate-700 truncate">{order.diamondWeight ? `${order.diamondWeight}ct` : '-'}</span>
                        </div>
                    </div>
                  </div>
                  
                  {/* Footer (Delivery & ID) */}
                  <div className="mt-3 pt-2 border-t border-slate-100 flex justify-between items-end">
                    <div className="flex flex-col">
                        <span className="text-[10px] text-slate-400 uppercase">Delivery</span>
                        <div className="flex items-center gap-1">
                            <Calendar className={`w-3 h-3 ${isOverdue ? "text-red-500" : "text-slate-400"}`} />
                            <span className={`text-xs font-bold ${isOverdue ? "text-red-600" : "text-slate-700"}`}>
                                {new Date(order.deliveryDate).toLocaleDateString()}
                            </span>
                        </div>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">#{order.id.slice(-4)}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
