// Klever_CustomerReport — Customer Stocks types (mirror the Magento GraphQL schema).

export interface CustomerStockFilters {
    years: number[];
    months: { value: number; label: string }[];
    customers: { customer_id: number; code: string | null; label: string }[];
    default_year: number;
    default_month: number;
}

export interface CustomerStockItem {
    sku: string;
    item_code: string | null;
    product_year: string | number | null;
    name: string | null;
    purchase_qty: number | null;
    available_qty: number | null;
    updated_at: string | null;
    updated_by_name: string | null;
}

export interface CustomerStockReport {
    customer_id: number;
    customer_code: string | null;
    customer_label: string | null;
    year: number;
    month: number;
    items: CustomerStockItem[];
}

export interface CustomerStockSaveInput {
    customer_id: number;
    year: number;
    month: number;
    items: { sku: string; available_qty: number }[];
}

export interface CustomerStockSaveResult {
    success: boolean;
    message: string | null;
    saved_count: number;
    report: { items: Pick<CustomerStockItem, "sku" | "available_qty" | "updated_at" | "updated_by_name">[] } | null;
}
