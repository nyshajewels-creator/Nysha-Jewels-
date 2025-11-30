import { ItemType, OrderStatus } from "./types";

export const MOCK_CUSTOMERS = [
  { id: 'c1', name: 'Alice Johnson', phone: '555-0101', totalOrders: 2, totalSpent: 1500, joinedDate: '2023-01-15' },
  { id: 'c2', name: 'Bob Smith', phone: '555-0102', totalOrders: 1, totalSpent: 450, joinedDate: '2023-03-22' },
  { id: 'c3', name: 'Charlie Brown', phone: '555-0103', totalOrders: 5, totalSpent: 3200, joinedDate: '2023-05-10' },
];

export const ITEM_TYPES = Object.values(ItemType);
export const ORDER_STATUSES = Object.values(OrderStatus);
