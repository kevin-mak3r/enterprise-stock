// Modelos de datos TypeScript sincronizados con el backend Spring Boot de EnterpriseStock

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  isFirst: boolean;
  isLast: boolean;
}

export interface User {
  userId: number;
  username: string;
  fullName: string;
  email: string;
  phone?: string;
  isActive: number;
  roles: string[];
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  userId: number;
  username: string;
  fullName: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export interface Category {
  categoryId: number;
  code: string;
  name: string;
  description?: string;
  isActive: number;
}

export interface Supplier {
  supplierId: number;
  taxId: string;
  companyName: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  isActive: number;
}

export interface Warehouse {
  warehouseId: number;
  code: string;
  name: string;
  address?: string;
  city?: string;
  capacity?: number;
  isActive: number;
}

export interface Product {
  productId: number;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  categoryId: number;
  categoryName?: string;
  unitOfMeasure: string;
  costPrice: number;
  sellingPrice: number;
  minStockLevel: number;
  maxStockLevel: number;
  totalStock?: number;
  isActive: number;
}

export interface InventoryBalance {
  balanceId: number;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  productId: number;
  productSku: string;
  productName: string;
  categoryName?: string;
  unitOfMeasure: string;
  currentQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  averageUnitCost: number;
  totalValue: number;
  minStockLevel: number;
  alertStatus: 'NORMAL' | 'WARNING_LOW_STOCK' | 'CRITICAL_OUT_OF_STOCK';
  lastMovementDate?: string;
}

export type MovementType = 'IN_PURCHASE' | 'OUT_SALE' | 'TRANSFER_IN' | 'TRANSFER_OUT' | 'ADJUST_IN' | 'ADJUST_OUT';

export interface InventoryMovementRequest {
  productId: number;
  warehouseId: number;
  movementType: MovementType;
  quantity: number;
  unitCost?: number;
  referenceType?: string;
  referenceId?: string;
  notes?: string;
}

export interface InventoryMovement {
  movementId: number;
  movementNumber: string;
  movementType: MovementType;
  productId: number;
  productSku: string;
  productName: string;
  warehouseId: number;
  warehouseName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  previousBalance: number;
  newBalance: number;
  referenceType?: string;
  referenceId?: string;
  operatorUsername: string;
  notes?: string;
  createdAt: string;
}

export type OrderStatus = 'PENDING' | 'APPROVED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED';

export interface PurchaseOrderItem {
  poItemId?: number;
  productId: number;
  productSku?: string;
  productName?: string;
  quantityOrdered: number;
  quantityReceived?: number;
  unitPrice: number;
  lineTotal?: number;
}

export interface PurchaseOrder {
  poId: number;
  poNumber: string;
  supplierId: number;
  supplierName?: string;
  targetWarehouseId: number;
  targetWarehouseName?: string;
  orderDate: string;
  expectedDate?: string;
  status: OrderStatus;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  createdByUsername?: string;
  notes?: string;
  items: PurchaseOrderItem[];
}

export interface StockTransferItem {
  transferItemId?: number;
  productId: number;
  productSku?: string;
  productName?: string;
  quantityRequested: number;
  quantitySent?: number;
  quantityReceived?: number;
}

export interface StockTransfer {
  transferId: number;
  transferNumber: string;
  sourceWarehouseId: number;
  sourceWarehouseName?: string;
  destinationWarehouseId: number;
  destinationWarehouseName?: string;
  status: 'PENDING' | 'IN_TRANSIT' | 'COMPLETED' | 'CANCELLED';
  requestedByUsername?: string;
  approvedByUsername?: string;
  transferDate: string;
  completedDate?: string;
  notes?: string;
  items: StockTransferItem[];
}

export interface TransferItemRequest {
  productId: number;
  quantity: number;
}

export interface StockTransferRequest {
  sourceWarehouseId: number;
  destinationWarehouseId: number;
  notes?: string;
  items: TransferItemRequest[];
}

export interface StockAlert {
  productId: number;
  productSku: string;
  productName: string;
  categoryName?: string;
  warehouseId: number;
  warehouseName: string;
  currentQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  minStockLevel: number;
  maxStockLevel: number;
  alertStatus: 'CRITICAL_OUT_OF_STOCK' | 'WARNING_LOW_STOCK';
  recommendedReorderQty: number;
}

export interface DashboardSummary {
  totalProducts: number;
  totalWarehouses: number;
  totalSuppliers: number;
  pendingPurchaseOrders: number;
  totalInventoryValue: number;
  lowStockAlertsCount: number;
  movementsTodayCount: number;
  topAlerts: StockAlert[];
  recentMovements: InventoryMovement[];
}

export interface KardexReportItem {
  movementId: number;
  movementNumber: string;
  movementDate: string;
  productId: number;
  sku: string;
  productName: string;
  categoryName: string;
  warehouseId: number;
  warehouseName: string;
  movementType: MovementType;
  qtyIn: number;
  qtyOut: number;
  unitCost: number;
  totalCost: number;
  previousBalance: number;
  newBalance: number;
  referenceType?: string;
  referenceId?: string;
  operatorUser: string;
  notes?: string;
}
