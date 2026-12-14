// Klever_Quotation GraphQL operations (customer side: header icon, Add to Quote, My Quote,
// submit, My Quotations, quote view, remarks). Only fields from the backend's guide are used.

const CART = `
  items_count quote_id quote_number status total_qty quote_price_locked
  totals { sub_total vat_amount grand_total number_of_items }
  items { item_id sku name qty quote_price row_total image_url product_url }
`;
const MSG = `success messages { type text }`;

export const QUOTE_CAN_REQUEST_QUERY = `query { kleverCanRequestQuotation }`;
export const QUOTE_CART_QUERY = `query { kleverQuoteCart { ${CART} } }`;

export const QUOTE_ADD_MUTATION = `mutation($sku: String, $product_id: Int, $qty: Float) {
  kleverAddToQuote(sku: $sku, product_id: $product_id, qty: $qty) { ${MSG} cart { ${CART} } } }`;
// __ITEMS__ is replaced by the route with a validated literal list.
export const QUOTE_UPDATE_ITEMS_MUTATION = `mutation {
  kleverUpdateQuoteItems(items: [__ITEMS__]) { ${MSG} cart { ${CART} } } }`;
export const QUOTE_REMOVE_ITEM_MUTATION = `mutation($item_id: Int!) {
  kleverRemoveQuoteItem(item_id: $item_id) { ${MSG} cart { ${CART} } } }`;
export const QUOTE_CLEAR_MUTATION = `mutation { kleverClearQuote { ${MSG} cart { ${CART} } } }`;
export const QUOTE_SUBMIT_MUTATION = `mutation($notes: String) {
  kleverSubmitQuote(notes: $notes) { ${MSG} quote_number quotation { quote_id status status_label } } }`;

export const QUOTATIONS_QUERY = `query($filter: KleverQuotationFilterInput, $currentPage: Int) {
  kleverQuotations(filter: $filter, currentPage: $currentPage) {
    role total_count page_size current_page total_pages
    items { quote_id quote_number customer_name customer_code company_name status status_label grand_total order_number date created_at number_of_items pm_item_count pm_pending_count approved_item_count }
    status_options { value label }
  } }`;

export const QUOTATION_QUERY = `query($quote_id: Int!) {
  kleverQuotation(quote_id: $quote_id) {
    quote_id quote_number status status_label created_at website_code order_number order_id
    customer_name shipping_address_lines shipping_label payment_label po_number notes
    totals { sub_total vat_amount grand_total shipping_amount }
    items { item_id sku name qty unit_price quote_price final_qty final_price row_total status status_label }
    pm_items { item_id sku name qty unit_price quote_price final_qty final_price row_total status status_label }
    remarks { role name text date files { name url } }
    credit { has_limit total used available above_limit shortfall }
    permissions { can_convert can_proforma can_download_invoice can_add_remark show_remarks is_product_manager can_update_item_status is_within_credit_limit }
    po_files { name url } payment_files { name url }
  } }`;

// __ARGS__ is replaced by the route with a validated literal (quote id, text, files).
export const QUOTE_ADD_REMARK_MUTATION = `mutation {
  kleverAddQuoteRemark(__ARGS__) {
    ${MSG} quotation { remarks { role name text date files { name url } } } } }`;

// __INPUT__ is replaced by the route with a validated literal (quote id, decision, remarks, lines, files).
export const QUOTE_ITEM_STATUS_MUTATION = `mutation {
  kleverUpdateQuoteItemStatus(input: { __INPUT__ }) {
    ${MSG} quotation { quote_id status status_label } } }`;

// __ARGS__ is replaced by the route with a validated literal (quote id + PROFORMA / INVOICE).
export const QUOTE_PDF_QUERY = `query { kleverQuotePdf(__ARGS__) { file_name mime_type base64_content } }`;

// Quote to Order: the form's data (addresses, shipping / payment methods, warehouses) + the quote.
export const QUOTE_TO_ORDER_FORM_QUERY = `query($quote_id: Int!) {
  kleverQuoteToOrderForm(quote_id: $quote_id) {
    selected_address_id can_edit_addresses pickup_stores_json
    shipping_methods { value label }
    payment_methods { value label }
    addresses { id name street city country telephone }
    quotation {
      quote_id quote_number status
      totals { sub_total vat_amount grand_total shipping_amount }
      items { item_id sku name qty unit_price quote_price final_qty final_price row_total status }
      credit { has_limit total used available above_limit }
    }
  } }`;

// __INPUT__ is replaced by the route with a validated literal (the order's details + files).
export const QUOTE_PLACE_ORDER_MUTATION = `mutation {
  kleverPlaceOrderFromQuote(input: { __INPUT__ }) {
    ${MSG} order_number order_id } }`;
