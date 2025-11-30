
import React, { useState } from 'react';
import { Order, OrderStatus } from '../types';
import { Search, Filter, Calendar, AlertTriangle } from 'lucide-react';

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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredOrders.length === 0 ? (
          <div className="col-span-full text-center py-12 text-slate-400">
            <Filter className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>No orders found matching your criteria.</p>
          </div>
        ) : (
          filteredOrders.map(order => {
             const isOverdue = new Date(order.deliveryDate) < new Date() && order.status !== OrderStatus.COMPLETED && order.status !== OrderStatus.DELIVERED;
             
             return (
              <div 
                key={order.id}
                onClick={() => onSelectOrder(order)}
                className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 hover:shadow-md hover:border-amber-300 transition-all cursor-pointer group"
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-slate-800 group-hover:text-amber-700 transition-colors">{order.customerName}</h3>
                    <p className="text-xs text-slate-500">{order.itemType} • {order.type}</p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-semibold border ${getStatusColor(order.status)}`}>
                    {order.status}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm text-slate-600 mb-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span className={isOverdue ? "text-red-600 font-medium flex items-center gap-1" : ""}>
                      {new Date(order.deliveryDate).toLocaleDateString()}
                      {isOverdue && <AlertTriangle className="w-3 h-3" />}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-t border-slate-100 pt-2 mt-2">
                    <span>Est: ₹{order.priceEstimate}</span>
                    <span className="text-slate-400 text-xs">ID: #{order.id.slice(-4)}</span>
                  </div>
                </div>

                {order.photos.length > 0 && (
                  <div className="mt-3 flex gap-1 overflow-hidden h-12 rounded bg-slate-100">
                    {order.photos.slice(0, 3).map((p, i) => (
                      <img key={i} src={p} alt="ref" className="h-full w-auto object-cover opacity-80" />
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
