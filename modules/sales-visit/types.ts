// Klever_SalesManagement — Sales Visit types (mirror the Magento GraphQL schema).

export interface SalesVisitLabel {
    key: string;
    label: string;
}

export interface SalesVisitCustomerOption {
    value: string;
    customer_id: number | null;
    code: string | null;
    label: string;
}

export interface SalesVisitBrandOption {
    brand: string;
    field: string;
    percent_label: string;
}

export interface SalesVisitRules {
    new_account_customer_value: string | null;
    purpose_new_account: string | null;
    purpose_collection: string | null;
    purpose_public_visit: string | null;
    responsible_name_help: string | null;
    collection_help: string | null;
    remarks_lines: number | null;
    max_file_count: number | null;
    max_file_size: number | null;
    forbidden_extensions: string[] | string | null;
}

export interface SalesVisitFormOptions {
    salesperson_name: string | null;
    visit_date: string | null;
    labels: SalesVisitLabel[];
    customers: SalesVisitCustomerOption[];
    job_titles: string[];
    purposes: string[];
    brands: SalesVisitBrandOption[];
    percentages: string[];
    rules: SalesVisitRules;
}

/** Form options as returned by our /api/kleverapi/sales-visit proxy (+ the store code used). */
export interface SalesVisitFormOptionsResponse {
    options: SalesVisitFormOptions;
    store_code: string;
}

export interface SalesVisitAttachmentInput {
    file_name: string;
    file_content: string;
}

export interface SalesVisitInput {
    customer: string;
    responsible_name?: string;
    responsible_number?: string;
    job_title: string;
    purpose: string[];
    new_account_name?: string;
    brands?: string[];
    brand_percentages?: { brand: string; percentage: string }[];
    collection_amount?: string;
    gps_location?: string;
    remarks?: string;
    attachments?: SalesVisitAttachmentInput[];
}

export interface SalesVisitAttachment {
    name: string;
    url: string;
}

export interface SalesVisitSubmitResult {
    success: boolean;
    message: string | null;
    visit: {
        id: number;
        visit_at: string;
        customer_label: string | null;
        purpose: string[];
        attachments: SalesVisitAttachment[];
    } | null;
}

export interface SalesVisit {
    id: number;
    visit_at: string;
    salesperson_name: string | null;
    customer_id: number | null;
    customer_code: string | null;
    customer_label: string | null;
    responsible_name: string | null;
    responsible_number: string | null;
    job_title: string | null;
    purpose: string[];
    new_account_name: string | null;
    brands: string[];
    brand_percentages: { brand: string; percent_label: string | null; percentage: string | null }[];
    collection_amount: number | string | null;
    gps_location: string | null;
    remarks: string | null;
    attachments: SalesVisitAttachment[];
}

export interface SalesVisitList {
    total_count: number;
    page_info: { current_page: number; total_pages: number; page_size: number };
    items: SalesVisit[];
}
