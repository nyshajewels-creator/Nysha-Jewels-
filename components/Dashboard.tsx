import React from 'react';
import { Order, OrderStatus } from '../types';
import { DollarSign, Clock, CheckCircle, AlertCircle } from 'lucide-react';

interface DashboardProps {
  orders: Order[];
}

export const Dashboard: React.FC<DashboardProps> = ({ orders }) => {
  // Calculate Stats
  const totalRevenue = orders.reduce((acc, o) => acc + o.priceEstimate, 0);
  const pendingCount = orders.filter(o => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.DELIVERED && o.status !== OrderStatus.CANCELLED).length;
  const completedCount = orders.filter(o => o.status === OrderStatus.COMPLETED || o.status === OrderStatus.DELIVERED).length;
  const overdueCount = orders.filter(o => {
    const isPending = o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.DELIVERED;
    const isLate = new Date(o.deliveryDate) < new Date();
    return isPending && isLate;
  }).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <h2 className="text-2xl font-bold text-slate-800">Dashboard</h2>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Revenue" 
          value={`₹${totalRevenue.toLocaleString()}`} 
          icon={<DollarSign className="text-green-600" />} 
          bg="bg-green-50"
        />
        <StatCard 
          title="Pending Orders" 
          value={pendingCount.toString()} 
          icon={<Clock className="text-amber-600" />} 
          bg="bg-amber-50"
        />
        <StatCard 
          title="Completed" 
          value={completedCount.toString()} 
          icon={<CheckCircle className="text-blue-600" />} 
          bg="bg-blue-50"
        />
        <StatCard 
          title="Overdue" 
          value={overdueCount.toString()} 
          icon={<AlertCircle className="text-red-600" />} 
          bg="bg-red-50"
        />
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, bg }: { title: string, value: string, icon: React.ReactNode, bg: string }) => (
  <div className={`p-6 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between ${bg}`}>
    <div>
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
    </div>
    <div className="p-3 bg-white rounded-lg shadow-sm">
      {icon}
    </div>
  </div>
);