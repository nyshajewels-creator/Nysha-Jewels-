
import React, { useState, useEffect } from 'react';
import { Layout, LayoutDashboard, PlusCircle, Users, Package } from 'lucide-react';
import { Order, OrderStatus, ViewState, Customer } from './types';
import { MOCK_CUSTOMERS } from './constants';

import { Dashboard } from './components/Dashboard';
import { OrderList } from './components/OrderList';
import { OrderForm } from './components/OrderForm';
import { OrderDetail } from './components/OrderDetail';

const App: React.FC = () => {
  // --- State Management (Simulating DB) ---
  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('gs_orders');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('gs_customers');
    return saved ? JSON.parse(saved) : MOCK_CUSTOMERS;
  });

  const [currentView, setCurrentView] = useState<ViewState>('DASHBOARD');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('gs_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('gs_customers', JSON.stringify(customers));
  }, [customers]);

  // --- Handlers ---
  const handleCreateOrder = (newOrderData: Omit<Order, 'id' | 'createdAt' | 'timeline'>) => {
    const newOrder: Order = {
      ...newOrderData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      timeline: [{ status: OrderStatus.PENDING, date: new Date().toISOString() }]
    };

    setOrders(prev => [newOrder, ...prev]);
    
    // Check if customer exists by NAME since phone is now optional/removed
    const existingCustomer = customers.find(c => c.name.toLowerCase() === newOrder.customerName.toLowerCase());
    
    if (!existingCustomer) {
      const newCustomer: Customer = {
        id: Date.now().toString(),
        name: newOrder.customerName,
        phone: newOrder.customerPhone || '',
        totalOrders: 1,
        totalSpent: newOrder.priceEstimate,
        joinedDate: new Date().toISOString()
      };
      setCustomers(prev => [...prev, newCustomer]);
    } else {
      setCustomers(prev => prev.map(c => 
        c.id === existingCustomer.id 
          ? { ...c, totalOrders: c.totalOrders + 1, totalSpent: c.totalSpent + newOrder.priceEstimate }
          : c
      ));
    }

    // Automatically select the new order and show details for sharing
    setSelectedOrder(newOrder);
    setCurrentView('ORDER_DETAIL');
  };

  const handleUpdateStatus = (orderId: string, status: OrderStatus) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status,
          timeline: [...o.timeline, { status, date: new Date().toISOString() }]
        };
      }
      return o;
    }));

    if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(prev => prev ? ({...prev, status, timeline: [...prev.timeline, { status, date: new Date().toISOString() }]}) : null);
    }
  };

  const handleSelectOrder = (order: Order) => {
    setSelectedOrder(order);
    setCurrentView('ORDER_DETAIL');
  };

  // --- Render Navigation ---
  const NavItem = ({ view, icon: Icon, label }: { view: ViewState, icon: any, label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
        currentView === view 
          ? 'bg-slate-800 text-amber-500' 
          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar - Dark Grey Theme */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 hidden md:flex flex-col text-slate-300">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <img 
             src="logo.png" 
             alt="N" 
             className="w-8 h-8 object-contain" 
             onError={(e) => {
               e.currentTarget.style.display = 'none';
               e.currentTarget.nextElementSibling?.classList.remove('hidden');
             }} 
           />
           <div className="w-8 h-8 bg-amber-600 rounded-lg flex items-center justify-center text-white font-bold hidden">N</div>
          <h1 className="text-xl font-bold text-white tracking-wide">NYSHA JEWELS</h1>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          <NavItem view="DASHBOARD" icon={LayoutDashboard} label="Dashboard" />
          <NavItem view="ORDERS" icon={Package} label="All Orders" />
          <NavItem view="NEW_ORDER" icon={PlusCircle} label="New Order" />
          <NavItem view="CUSTOMERS" icon={Users} label="Customers" />
        </nav>

        <div className="p-4 border-t border-slate-800">
           <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
             <p className="text-xs text-slate-400 font-medium">Logged in as</p>
             <p className="text-sm font-semibold text-white">Store Manager</p>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* Mobile Header - Dark Grey Theme */}
        <div className="md:hidden bg-slate-900 border-b border-slate-800 p-4 flex justify-between items-center sticky top-0 z-10 text-white shadow-md">
          <div className="flex items-center gap-2">
            <img 
               src="logo.png" 
               alt="N" 
               className="w-8 h-8 object-contain"
               onError={(e) => {
                 e.currentTarget.style.display = 'none';
                 e.currentTarget.nextElementSibling?.classList.remove('hidden');
               }} 
             />
             <div className="w-8 h-8 bg-amber-600 rounded-lg flex items-center justify-center text-white font-bold hidden">N</div>
            <span className="font-bold text-white text-lg tracking-wide">NYSHA JEWELS</span>
          </div>
          <button onClick={() => setCurrentView('NEW_ORDER')} className="p-2 bg-slate-800 text-amber-500 rounded-full border border-slate-700 hover:bg-slate-700 transition-colors">
            <PlusCircle className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4 md:p-8 max-w-7xl mx-auto">
          {currentView === 'DASHBOARD' && <Dashboard orders={orders} />}
          
          {currentView === 'ORDERS' && (
            <OrderList orders={orders} onSelectOrder={handleSelectOrder} />
          )}
          
          {currentView === 'NEW_ORDER' && (
            <OrderForm 
              onSubmit={handleCreateOrder} 
              onCancel={() => setCurrentView('DASHBOARD')} 
            />
          )}

          {currentView === 'ORDER_DETAIL' && selectedOrder && (
            <OrderDetail 
              order={selectedOrder} 
              onBack={() => setCurrentView('ORDERS')}
              onUpdateStatus={handleUpdateStatus}
            />
          )}

          {currentView === 'CUSTOMERS' && (
            <div className="animate-in fade-in">
                <h2 className="text-2xl font-bold text-slate-800 mb-6">Customer Directory</h2>
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500 font-medium">
                            <tr>
                                <th className="p-4">Name</th>
                                <th className="p-4">Phone</th>
                                <th className="p-4">Orders</th>
                                <th className="p-4">Total Spent</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {customers.map(c => (
                                <tr key={c.id} className="hover:bg-slate-50">
                                    <td className="p-4 font-medium text-slate-800">{c.name}</td>
                                    <td className="p-4 text-slate-600">{c.phone || '-'}</td>
                                    <td className="p-4 text-slate-600">{c.totalOrders}</td>
                                    <td className="p-4 font-medium text-green-600">₹{c.totalSpent.toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Bottom Nav - Dark Grey Theme */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 flex justify-around p-3 z-20 pb-safe">
        <button onClick={() => setCurrentView('DASHBOARD')} className={`p-2 rounded-lg transition-colors ${currentView === 'DASHBOARD' ? 'text-amber-500 bg-slate-800' : 'text-slate-500'}`}>
          <LayoutDashboard className="w-6 h-6" />
        </button>
        <button onClick={() => setCurrentView('ORDERS')} className={`p-2 rounded-lg transition-colors ${currentView === 'ORDERS' ? 'text-amber-500 bg-slate-800' : 'text-slate-500'}`}>
          <Package className="w-6 h-6" />
        </button>
        <button onClick={() => setCurrentView('CUSTOMERS')} className={`p-2 rounded-lg transition-colors ${currentView === 'CUSTOMERS' ? 'text-amber-500 bg-slate-800' : 'text-slate-500'}`}>
          <Users className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

export default App;
