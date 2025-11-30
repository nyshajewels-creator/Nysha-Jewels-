
export enum OrderStatus {
  PENDING = 'Pending',
  IN_PROCESS = 'In Process',
  POLISHING = 'Polishing',
  COMPLETED = 'Completed',
  DELIVERED = 'Delivered',
  CANCELLED = 'Cancelled'
}

export enum OrderType {
  NEW = 'New',
  REPAIR = 'Repair'
}

export enum ItemType {
  RING = 'Ring',
  CHAIN = 'Chain',
  BRACELET = 'Bracelet',
  EARRINGS = 'Earrings',
  NECKLACE = 'Necklace',
  CUSTOM = 'Custom',
  OTHER = 'Other'
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  totalOrders: number;
  totalSpent: number;
  joinedDate: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string; // Denormalized for easier display
  customerPhone?: string;
  type: OrderType;
  status: OrderStatus;
  itemType: ItemType | string;
  description: string;
  createdAt: string;
  orderDate?: string; // Manual order date
  deliveryDate: string;
  
  // New Order Specifics
  purity?: string; // e.g., 22k, 18k
  metalColor?: string; // e.g., Yellow Gold, White Gold, Rose Gold
  weight?: string; // approx grams
  diamondWeight?: string; // carats
  size?: string;
  
  // Financials
  priceEstimate: number;
  advancePayment: number;
  
  // Media
  photos: string[]; // Base64 strings or URLs
  
  // Meta
  notes: string;
  karigarName?: string;
  timeline: { status: OrderStatus; date: string }[];
}

export type ViewState = 'DASHBOARD' | 'ORDERS' | 'NEW_ORDER' | 'CUSTOMERS' | 'ORDER_DETAIL';

export interface DashboardStats {
  pending: number;
  completed: number;
  revenue: number;
  overdue: number;
}
