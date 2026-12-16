import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  PageResponse,
  Product,
  Category,
  Supplier,
  Warehouse,
  InventoryBalance,
  InventoryMovement,
  InventoryMovementRequest,
  PurchaseOrder,
  StockTransfer,
  StockTransferRequest,
  DashboardSummary,
  StockAlert,
  KardexReportItem
} from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class ErpService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // 1. Dashboard
  getDashboardSummary(): Observable<ApiResponse<DashboardSummary>> {
    return this.http.get<ApiResponse<DashboardSummary>>(`${this.baseUrl}/dashboard/summary`);
  }

  // 2. Productos
  getProducts(params?: { categoryId?: number; isActive?: number; search?: string; page?: number; size?: number }): Observable<ApiResponse<PageResponse<Product>>> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.categoryId) httpParams = httpParams.set('categoryId', params.categoryId.toString());
      if (params.isActive !== undefined) httpParams = httpParams.set('isActive', params.isActive.toString());
      if (params.search) httpParams = httpParams.set('search', params.search);
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page.toString());
      if (params.size !== undefined) httpParams = httpParams.set('size', params.size.toString());
    }
    return this.http.get<ApiResponse<PageResponse<Product>>>(`${this.baseUrl}/products`, { params: httpParams });
  }

  getProductById(id: number): Observable<ApiResponse<Product>> {
    return this.http.get<ApiResponse<Product>>(`${this.baseUrl}/products/${id}`);
  }

  createProduct(product: Partial<Product>): Observable<ApiResponse<Product>> {
    return this.http.post<ApiResponse<Product>>(`${this.baseUrl}/products`, product);
  }

  updateProduct(id: number, product: Partial<Product>): Observable<ApiResponse<Product>> {
    return this.http.put<ApiResponse<Product>>(`${this.baseUrl}/products/${id}`, product);
  }

  // 3. Categorías
  getCategories(): Observable<ApiResponse<Category[]>> {
    return this.http.get<ApiResponse<Category[]>>(`${this.baseUrl}/categories`);
  }

  createCategory(category: Partial<Category>): Observable<ApiResponse<Category>> {
    return this.http.post<ApiResponse<Category>>(`${this.baseUrl}/categories`, category);
  }

  // 4. Proveedores
  getSuppliers(): Observable<ApiResponse<Supplier[]>> {
    return this.http.get<ApiResponse<Supplier[]>>(`${this.baseUrl}/suppliers`);
  }

  createSupplier(supplier: Partial<Supplier>): Observable<ApiResponse<Supplier>> {
    return this.http.post<ApiResponse<Supplier>>(`${this.baseUrl}/suppliers`, supplier);
  }

  // 5. Almacenes
  getWarehouses(): Observable<ApiResponse<Warehouse[]>> {
    return this.http.get<ApiResponse<Warehouse[]>>(`${this.baseUrl}/warehouses`);
  }

  createWarehouse(warehouse: Partial<Warehouse>): Observable<ApiResponse<Warehouse>> {
    return this.http.post<ApiResponse<Warehouse>>(`${this.baseUrl}/warehouses`, warehouse);
  }

  // 6. Inventario y Movimientos (Núcleo ERP)
  getInventoryBalances(warehouseId?: number, productId?: number, page: number = 0, size: number = 15): Observable<ApiResponse<PageResponse<InventoryBalance>>> {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    if (warehouseId) params = params.set('warehouseId', warehouseId.toString());
    if (productId) params = params.set('productId', productId.toString());
    return this.http.get<ApiResponse<PageResponse<InventoryBalance>>>(`${this.baseUrl}/inventory/balances`, { params });
  }

  processMovement(movement: InventoryMovementRequest): Observable<ApiResponse<InventoryMovement>> {
    return this.http.post<ApiResponse<InventoryMovement>>(`${this.baseUrl}/inventory/movements`, movement);
  }

  getKardex(params?: { productId?: number; warehouseId?: number; movementType?: string; page?: number; size?: number }): Observable<ApiResponse<PageResponse<KardexReportItem>>> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.productId) httpParams = httpParams.set('productId', params.productId.toString());
      if (params.warehouseId) httpParams = httpParams.set('warehouseId', params.warehouseId.toString());
      if (params.movementType) httpParams = httpParams.set('movementType', params.movementType);
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page.toString());
      if (params.size !== undefined) httpParams = httpParams.set('size', params.size.toString());
    }
    return this.http.get<ApiResponse<PageResponse<KardexReportItem>>>(`${this.baseUrl}/inventory/kardex`, { params: httpParams });
  }

  getStockAlerts(): Observable<ApiResponse<StockAlert[]>> {
    return this.http.get<ApiResponse<StockAlert[]>>(`${this.baseUrl}/inventory/alerts`);
  }

  // 7. Transferencias
  getStockTransfers(status?: string, page: number = 0, size: number = 10): Observable<ApiResponse<PageResponse<StockTransfer>>> {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    if (status) params = params.set('status', status);
    return this.http.get<ApiResponse<PageResponse<StockTransfer>>>(`${this.baseUrl}/transfers`, { params });
  }

  createStockTransfer(request: StockTransferRequest): Observable<ApiResponse<StockTransfer>> {
    return this.http.post<ApiResponse<StockTransfer>>(`${this.baseUrl}/transfers`, request);
  }

  completeStockTransfer(id: number): Observable<ApiResponse<StockTransfer>> {
    return this.http.post<ApiResponse<StockTransfer>>(`${this.baseUrl}/transfers/${id}/complete`, {});
  }

  // 8. Órdenes de Compra
  getPurchaseOrders(status?: string, page: number = 0, size: number = 10): Observable<ApiResponse<PageResponse<PurchaseOrder>>> {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    if (status) params = params.set('status', status);
    return this.http.get<ApiResponse<PageResponse<PurchaseOrder>>>(`${this.baseUrl}/purchase-orders`, { params });
  }

  createPurchaseOrder(po: any): Observable<ApiResponse<PurchaseOrder>> {
    return this.http.post<ApiResponse<PurchaseOrder>>(`${this.baseUrl}/purchase-orders`, po);
  }

  approvePurchaseOrder(id: number): Observable<ApiResponse<PurchaseOrder>> {
    return this.http.post<ApiResponse<PurchaseOrder>>(`${this.baseUrl}/purchase-orders/${id}/approve`, {});
  }

  receiveGoods(id: number, request: { notes?: string; items: { poItemId: number; quantityReceived: number }[] }): Observable<ApiResponse<PurchaseOrder>> {
    return this.http.post<ApiResponse<PurchaseOrder>>(`${this.baseUrl}/purchase-orders/${id}/receive`, request);
  }
}
