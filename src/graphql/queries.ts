export const CATEGORY_PRODUCTS_QUERY = /* GraphQL */ `
  query CategoryProducts(
    $filter: ProductAttributeFilterInput!
    $pageSize: Int!
    $currentPage: Int!
  ) {
    products(
      filter: $filter
      pageSize: $pageSize
      currentPage: $currentPage
    ) {
      total_count
      page_info {
        current_page
        page_size
        total_pages
      }
      items {
        uid
        id
        sku
        name
        url_key
        stock_status
        small_image {
          url
          label
        }
        price_range {
          minimum_price {
            regular_price {
              value
              currency
            }
            final_price {
              value
              currency
            }
          }
        }
      }
    }
  }
`;

export const CATEGORIES_QUERY = /* GraphQL */ `
  query Categories(
    $filters: CategoryFilterInput
    $pageSize: Int!
    $currentPage: Int!
  ) {
    categories(
      filters: $filters
      pageSize: $pageSize
      currentPage: $currentPage
    ) {
      total_count
      page_info {
        current_page
        page_size
        total_pages
      }
      items {
        uid
        id
        name
        url_key
        url_path
        level
        children_count
      }
    }
  }
`;

export const CUSTOMER_QUERY = /* GraphQL */ `
  query Customer {
    customer {
      id
      email
      firstname
      lastname
      gender
      taxvat
      customer_code
      industry
      created_at
      default_billing
      default_shipping
      custom_attributes {
        code
        ... on AttributeValue {
          value
        }
      }
      addresses {
        id
        firstname
        lastname
        company
        street
        city
        region {
          region
          region_id
        }
        postcode
        country_code
        telephone
        default_billing
        default_shipping
      }
    }
  }
`;

// Customer addresses via native `customer { addresses }` — backs the GraphQL /addresses routes.
// Full address field set (incl. company / region_code / vat_id) so the address-book UI shape
// is preserved. (CUSTOMER_QUERY's address selection omits company/region_code, hence a focused
// query here.)
export const CUSTOMER_ADDRESSES_QUERY = /* GraphQL */ `
  query CustomerAddresses {
    customer {
      addresses {
        id
        firstname
        lastname
        company
        street
        city
        region {
          region
          region_id
          region_code
        }
        postcode
        country_code
        telephone
        vat_id
        default_billing
        default_shipping
      }
    }
  }
`;

// Fallback for CUSTOMER_WISHLIST_QUERY: the deprecated `items` field is resolved separately from
// items_v2 and can return items that items_v2 filters out (seen as items_count > 0 with 0 items).
export const CUSTOMER_WISHLIST_LEGACY_ITEMS_QUERY = /* GraphQL */ `
  query CustomerWishlistLegacyItems {
    customer {
      wishlists {
        id
        items_count
        items {
          id
          qty
          product {
            id
            sku
            name
            url_key
            stock_status
            image { url }
            price_range {
              minimum_price {
                final_price { value currency }
                regular_price { value }
              }
            }
          }
        }
      }
    }
  }
`;

// Step 1 of favourite products fetch — native Magento wishlist gives us the wishlist item IDs
// (needed for add/delete), SKUs, and fallback price/stock/image. pattern/origin come back as
// option IDs on native ProductInterface so we don't request them here (enriched in step 2).
export const CUSTOMER_WISHLIST_QUERY = /* GraphQL */ `
  query CustomerWishlist($currentPage: Int!, $pageSize: Int!) {
    customer {
      wishlists {
        id
        items_count
        items_v2(currentPage: $currentPage, pageSize: $pageSize) {
          items {
            id
            quantity
            product {
              id
              sku
              name
              url_key
              stock_status
              only_x_left_in_stock
              image { url }
              price_range {
                minimum_price {
                  final_price { value currency }
                  regular_price { value }
                }
              }
            }
          }
          page_info { current_page page_size total_pages }
        }
      }
    }
  }
`;

// Step 2 of favourite products fetch — enriches native wishlist items with full Klever product
// fields (brand, tyre_size, year, origin, pattern, offer, is_action, stock_qty, image_url, etc.)
// by searching kleverCategoryProducts with the item codes extracted from the wishlist SKUs.
// Pass a comma-separated itemCode string (e.g. "PSR02347,XYZ12345") to batch-fetch all items.
export const KLEVER_FAVORITE_PRODUCTS_ENRICH_QUERY = /* GraphQL */ `
  query KleverFavoriteProductsEnrich($categoryId: Int!, $itemCode: String!, $pageSize: Int!) {
    kleverCategoryProducts(
      categoryId: $categoryId
      itemCode: $itemCode
      pageSize: $pageSize
      currentPage: 1
    ) {
      total_count
      products {
        product_id
        sku
        name
        brand
        tyre_size
        year
        origin
        pattern
        offer
        image_url
        final_price
        regular_price
        old_price
        is_action
        is_in_stock
        stock_qty
        stock_label
        stock_color
        item_code
      }
    }
  }
`;

// Resolves product select-attribute option IDs → labels (e.g. pattern/origin). The native
// ProductInterface returns these attributes as option IDs; this maps them to display labels.
export const PRODUCT_ATTRIBUTE_OPTIONS_QUERY = /* GraphQL */ `
  query ProductAttributeOptions {
    customAttributeMetadata(
      attributes: [
        { attribute_code: "pattern", entity_type: "catalog_product" }
        { attribute_code: "origin", entity_type: "catalog_product" }
      ]
    ) {
      items {
        attribute_code
        attribute_options { value label }
      }
    }
  }
`;

export const KLEVER_ACCOUNT_SIDEBAR_QUERY = /* GraphQL */ `
  query KleverAccountSidebar {
    kleverAccountSidebar {
      user_type
      items {
        code
        label
        url
        is_visible
        sort_order
      }
    }
  }
`;



export const KLEVER_CUSTOMER_TARGET_DASHBOARD_QUERY = /* GraphQL */ `
  query KleverCustomerTargetDashboard($searchYear: Int, $compareYear: Int) {
    kleverCustomerTargetDashboard(searchYear: $searchYear, compareYear: $compareYear) {
      is_visible
      customer_name
      current_year
      available_years
      yearly_summary { year period qty amount }
      quarterly_summary { year period qty amount }
      monthly_summary { year period qty amount }
      product_groups { product_group qty }
      tyre_sizes { size_pattern qty }
      compare_quarterly { year period qty amount }
      compare_monthly { year period qty amount }
    }
  }
`;

export const KLEVER_BUSINESS_OVERVIEW_QUERY = /* GraphQL */ `
  query KleverBusinessOverview {
    kleverBusinessOverview {
      total_employees
      trucks
      annual_revenue
      business_model
      products_offered
      success
      message
    }
  }
`;

export const KLEVER_TARGETS_ACHIEVEMENTS_QUERY = /* GraphQL */ `
  query KleverTargetsAchievements($year: Int) {
    kleverTargetsAchievements(year: $year) {
      available_years
      years {
        achievement
        incentive
        customer_incentive
        sales_target
        year
      }
    }
  }
`;

export const KLEVER_CUSTOMER_TARGET_LIST_QUERY = /* GraphQL */ `
  query KleverCustomerTargetList($searchBy: String, $pageSize: Int, $currentPage: Int) {
    kleverCustomerTargetList(searchBy: $searchBy, pageSize: $pageSize, currentPage: $currentPage) {
      is_visible
      user_type
      customer_type
      customer_name
      search_by
      page_size
      current_page
      targets {
        total_count
        items {
          type
          category
          sub_category
          quarter
          year
          target
          achieved
        }
      }
      annual_vs_category {
        category
        sub_category
        name
        year
        target
        achieved
        achieved_percent
      }
      quarter_vs_category {
        category
        sub_category
        name
        quarter
        year
        target
        achieved
        achieved_percent
      }
    }
  }
`;

// Only the visibility flag of the Target page (Master Company + Dealer + at least one target row) —
// used by the account sidebar to decide whether to show the "Target" link.
export const KLEVER_CUSTOMER_TARGET_VISIBLE_QUERY = /* GraphQL */ `
  query KleverCustomerTargetVisible {
    kleverCustomerTargetList(pageSize: 1) {
      is_visible
    }
  }
`;

export const KLEVER_CREDIT_ACCOUNT_QUERY = /* GraphQL */ `
  query KleverCreditAccount {
    kleverCreditAccount {
      total_credit_limit
      used_credit_limit
      available_credit_limit
      currency
      has_permission
      is_visible
      success
      message
    }
  }
`;

export const KLEVER_MY_STATEMENT_QUERY = /* GraphQL */ `
  query KleverMyStatement($fromDate: String, $toDate: String, $statementType: String) {
    kleverMyStatement(fromDate: $fromDate, toDate: $toDate, statementType: $statementType) {
      pdf_url
    }
  }
`;

export const KLEVER_STATEMENT_TYPES_QUERY = /* GraphQL */ `
  query KleverStatementTypes {
    kleverStatementTypes {
      code
      label
    }
  }
`;

// Sales Person account list — the correct query for Sales Person role (utypid=3).
// `kleverSubaccounts` returns the sub-accounts of a *parent* customer; for a Sales Person
// the relevant query is `kleverSalespersonAccounts` which returns the company/customer
// accounts assigned to that sales person.
export const KLEVER_SALESPERSON_ACCOUNTS_QUERY = /* GraphQL */ `
  query KleverSalespersonAccounts {
    kleverSalespersonAccounts {
      total_count
      items {
        customer_id
        email
        name
        firstname
        lastname
        customer_code
        company_name
        is_active
        login_type
      }
    }
  }
`;

// NOTE: two fields removed from this query because they break against the live schema:
//   - `permissions`: schema types it [Int] but the resolver returns string permission
//     codes (e.g. "account_data_modification_permission") → "Expected a value of type Int".
//   - `parent_token`: not a field on KleverSubaccountsResponse ("Cannot query field").
// Neither is read by the frontend, so omitting them is shape-safe. (Backend schema
// bugs — flagged to the Magento team.)
export const KLEVER_SUBACCOUNTS_QUERY = /* GraphQL */ `
  query KleverSubaccounts {
    kleverSubaccounts {
      items {
        id
        customer_id
        firstname
        lastname
        email
        is_active
        status
        taxvat
        created_at
        updated_at
      }
      total_count
    }
  }
`;

export const KLEVER_SUBACCOUNT_PERMISSIONS_QUERY = /* GraphQL */ `
  query KleverSubaccountPermissions {
    kleverSubaccountPermissions {
      code
      label
      value
    }
  }
`;

// Single subaccount by id. NOTE: the real schema op is `kleverSubaccount` — there is
// NO `kleverSubaccountById` ("Cannot query field …"). `permissions` validates here, but
// like the list query it may throw at execution (schema types it [Int] yet the resolver
// returns string codes → "Expected a value of type Int"); the route returns partial data
// safely if that happens. [[klever-subaccount-permissions-type-bug]]
export const KLEVER_SUBACCOUNT_BY_ID_QUERY = /* GraphQL */ `
  query KleverSubaccount($subaccountId: Int!) {
    kleverSubaccount(subaccountId: $subaccountId) {
      id
      customer_id
      firstname
      lastname
      email
      is_active
      permissions
      status
      taxvat
      created_at
      updated_at
    }
  }
`;

export const CMS_PAGE_QUERY = /* GraphQL */ `
  query CmsPage($identifier: String!) {
    cmsPage(identifier: $identifier) {
      title
      content
      content_heading
      meta_title
      meta_keywords
      meta_description
      page_layout
      url_key
    }
  }
`;

export const KLEVER_CATEGORY_PRODUCTS_QUERY = /* GraphQL */ `
  query KleverCategoryProducts(
    $categoryId: Int
    $pageSize: Int
    $currentPage: Int
    $minPrice: Float
    $maxPrice: Float
    $searchQuery: String
    $sortBy: String
    $sortOrder: String
    $partsCategory: String
    $itemCode: String
    $brand: String
    $productGroup: String
    $tyreSize: String
    $color: String
    $width: String
    $height: String
    $rim: String
    $pattern: String
    $warrantyPeriod: String
    $offers: String
    $year: String
    $origin: String
    $manufacturer: String
    $types: String
    $runflat: String
    $oemMarking: String
    $newArrivals: String
  ) {
    kleverCategoryProducts(
      categoryId: $categoryId
      pageSize: $pageSize
      currentPage: $currentPage
      minPrice: $minPrice
      maxPrice: $maxPrice
      searchQuery: $searchQuery
      sortBy: $sortBy
      sortOrder: $sortOrder
      partsCategory: $partsCategory
      itemCode: $itemCode
      brand: $brand
      productGroup: $productGroup
      tyreSize: $tyreSize
      color: $color
      width: $width
      height: $height
      rim: $rim
      pattern: $pattern
      warrantyPeriod: $warrantyPeriod
      offers: $offers
      year: $year
      origin: $origin
      manufacturer: $manufacturer
      types: $types
      runflat: $runflat
      oemMarking: $oemMarking
      newArrivals: $newArrivals
    ) {
      total_count
      page_size
      current_page
      total_pages
      products {
        product_id
        sku
        name
        final_price
        image_url
        brand
        tyre_size
        is_in_stock
        stock_label
      }
      filters {
        code
        label
        record_count
        options {
          value
          label
          count
        }
      }
    }
  }
`;

export const KLEVER_CATEGORY_FILTER_OPTIONS_QUERY = /* GraphQL */ `
  query KleverCategoryFilterOptions($categoryId: Int!) {
    kleverCategoryFilterOptions(categoryId: $categoryId) {
      filters {
        code
        label
        record_count
        options {
          value
          label
          count
        }
      }
    }
  }
`;


export const KLEVER_TYRE_SIZE_WIDTH_QUERY = /* GraphQL */ `
  query KleverTyreSizeWidth {
    kleverTyreSizeWidth {
      status
      options {
        value
        label
      }
    }
  }
`;

export const KLEVER_TYRE_SIZE_HEIGHT_QUERY = /* GraphQL */ `
  query KleverTyreSizeHeight($width: String) {
    kleverTyreSizeHeight(width: $width) {
      status
      options {
        value
        label
      }
    }
  }
`;

export const KLEVER_TYRE_SIZE_RIM_QUERY = /* GraphQL */ `
  query KleverTyreSizeRim($width: String, $height: String) {
    kleverTyreSizeRim(width: $width, height: $height) {
      status
      options {
        value
        label
      }
    }
  }
`;

export const KLEVER_SEARCH_POOL_QUERY = /* GraphQL */ `
  query KleverSearchPool($categoryId: Int!, $pageSize: Int!, $currentPage: Int!) {
    kleverCategoryProducts(
      categoryId: $categoryId
      pageSize: $pageSize
      currentPage: $currentPage
    ) {
      total_count
      products {
        sku
        name
        brand
        image_url
        product_url
        item_code
        final_price
        stock_qty
        stock_label
        stock_color
        action
        is_action
        is_in_stock
      }
    }
  }
`;

export const MGS_BRAND_OPTIONS_QUERY = /* GraphQL */ `
  query MgsBrandOptions {
    customAttributeMetadata(
      attributes: [{ attribute_code: "mgs_brand", entity_type: "catalog_product" }]
    ) {
      items {
        attribute_code
        attribute_options {
          value
          label
        }
      }
    }
  }
`;

// Lightweight typeahead — only the fields the search popup consumes (name +
// sku, plus url_key/image for future use). Deliberately omits `price_range`
// because stock `products(search:)` returns the base catalog price for B2B
// customer groups, not the customer's actual price. Prices belong on the
// product listing/detail pages which fetch via `kleverCategoryProducts`.
export const PRODUCTS_SEARCH_QUERY = /* GraphQL */ `
  query ProductsSearch($search: String!, $pageSize: Int!, $currentPage: Int!) {
    products(search: $search, pageSize: $pageSize, currentPage: $currentPage) {
      total_count
      page_info {
        current_page
        page_size
        total_pages
      }
      items {
        id
        sku
        name
        url_key
        small_image {
          url
        }
      }
    }
  }
`;

export const CUSTOMER_CART_QUERY = /* GraphQL */ `
  query CustomerCart {
    customerCart {
      id
      total_quantity
      items {
        id
        product {
          sku
          name
          small_image {
            url
            label
          }
        }
        quantity
        errors {
          code
          message
        }
        prices {
          price {
            value
          }
          row_total {
            value
            currency
          }
        }
      }
      applied_coupons {
        code
      }
      prices {
        applied_taxes {
          label
          amount {
            value
          }
        }
        discounts {
          label
          amount {
            value
          }
        }
        grand_total {
          value
          currency
        }
        subtotal_excluding_tax {
          value
          currency
        }
      }
    }
  }
`;

export const CUSTOMER_CART_ID_QUERY = /* GraphQL */ `
  query CustomerCartId {
    customerCart {
      id
      items {
        id
      }
    }
  }
`;

export const CART_SHIPPING_METHODS_QUERY = /* GraphQL */ `
  query CartShippingMethods($cartId: String!) {
    cart(cart_id: $cartId) {
      shipping_addresses {
        available_shipping_methods {
          carrier_code
          method_code
          carrier_title
          method_title
          amount { value currency }
          available
        }
      }
    }
  }
`;

// export const CART_PAYMENT_METHODS_QUERY = /* GraphQL */ `
//   query CartPaymentMethods($cartId: String!) {
//     cart(cart_id: $cartId) {
//       available_payment_methods {
//         code
//         title
//       }
//       selected_payment_method {
//         code
//         title
//       }
//     }
//   }
// `;


export const CART_PAYMENT_METHODS_QUERY = /* GraphQL */ `
  query AvailablePaymentMethods($cartId: String!) {
 cart(cart_id: $cartId) {
 available_payment_methods { code title }
 }
}
`;

// Native cart.prices for the checkout totals route (kleverCheckoutTotals does not
// exist on the live schema). Money objects are flattened to numbers in the route.
export const CART_TOTALS_QUERY = /* GraphQL */ `
  query CartTotals($cartId: String!) {
    cart(cart_id: $cartId) {
      prices {
        grand_total { value currency }
        subtotal_excluding_tax { value }
        subtotal_including_tax { value }
        applied_taxes { label amount { value } }
        discounts { label amount { value } }
      }
      shipping_addresses {
        selected_shipping_method { amount { value } }
      }
    }
  }
`;

export const PICKUP_LOCATIONS_QUERY = /* GraphQL */ `
  query PickupLocations(
    $countryCode: String
    $pageSize: Int
    $currentPage: Int
  ) {
    pickupLocations(
      filters: { country_id: { eq: $countryCode } }
      pageSize: $pageSize
      currentPage: $currentPage
    ) {
      items {
        pickup_location_code
        name
        street
        city
        country_id
        postcode
        latitude
        longitude
      }
      total_count
      page_info {
        current_page
        page_size
        total_pages
      }
    }
  }
`;

export const CUSTOMER_ORDERS_QUERY = /* GraphQL */ `
  query CustomerOrders($pageSize: Int!, $currentPage: Int!) {
    customer {
      orders(pageSize: $pageSize, currentPage: $currentPage) {
        total_count
        items {
          id
          number
          order_date
          status
          total {
            grand_total { value currency }
          }
          items {
            product_name
            product_sku
            quantity_ordered
          }
        }
        page_info {
          current_page
          page_size
          total_pages
        }
      }
    }
  }
`;

// Role-aware order list (custom Klever resolver).
// Returns orders scoped to the caller's role:
//   Sales Person  → all orders for companies they manage
//   Master Company → all sub-account orders
//   Customer       → own orders only
// The resolver is planned but not yet deployed on this Magento instance.
// Frontend code is written against it so it is ready when the backend ships.
export const KLEVER_MY_ORDERS_QUERY = /* GraphQL */ `
  query KleverMyOrders($pageSize: Int, $currentPage: Int) {
    kleverMyOrders(pageSize: $pageSize, currentPage: $currentPage) {
      total_count
      items {
        order_id
        increment_id
        status
        status_label
        created_at
        grand_total
        currency_code
        total_item_count
        company_name
        company_code
        ordered_by
        sap_order_number
      }
    }
  }
`;


export const KLEVER_CREDIT_ORDERS_QUERY = /* GraphQL */ `
  query KleverCreditOrders($pageSize: Int, $currentPage: Int) {
    kleverCreditOrders(pageSize: $pageSize, currentPage: $currentPage) {
      total_count
      items { order_id increment_id status status_label created_at grand_total ordered_by sap_order_number }
    }
  }
`;

export const KLEVER_ORDER_FILTER_OPTIONS_QUERY = /* GraphQL */ `
  query KleverOrderFilterOptions {
    kleverOrderFilterOptions {
      status_options { label value }
      company_options { label value }
    }
  }
`;

export const KLEVER_ORDER_ATTACHMENTS_QUERY = /* GraphQL */ `
  query KleverOrderAttachments($orderId: Int!) {
    kleverOrderAttachments(orderId: $orderId) {
      attachments {
        attachment_id
        file_name
        file_url
        upload_date
        document_type
        payment_status
        invoice_due
      }
    }
  }
`;

export const KLEVER_PRINT_ORDER_QUERY = /* GraphQL */ `
  query KleverPrintOrder($orderId: Int!) {
    kleverPrintOrder(orderId: $orderId) {
      order_number
      order_date
      order_status
      billing_address {
        name
        company
        street
        city
        region
        postcode
        country_id
        telephone
      }
      shipping_address {
        name
        company
        street
        city
        region
        postcode
        country_id
        telephone
      }
      items {
        name
        sku
        price
        qty_ordered
        qty_canceled
        qty_refunded
        qty_shipped
        subtotal
      }
      totals {
        currency_code
        subtotal
        discount
        shipping
        tax
        tax_label
        grand_total
      }
      shipping_method
      payment_method
    }
  }
`;

export const KLEVER_ORDER_PDF_QUERY = /* GraphQL */ `
  query KleverOrderPdf($orderId: Int!) {
    kleverOrderPdf(orderId: $orderId) {
      success
      filename
      base64
      mime_type
    }
  }
`;

export const KLEVER_EXPORT_ORDERS_QUERY = /* GraphQL */ `
  query KleverExportOrders {
    kleverExportOrders {
      success
      filename
      base64
      mime_type
      total_orders
      total_rows
      
    }
  }
`;

export const KLEVER_ORDER_UPLOAD_SEARCH_QUERY = /* GraphQL */ `
  query KleverOrderUploadSearch(
    $pageSize: Int
    $currentPage: Int
    $orderIncrementId: String
    $documents: String
    $invoiceDue: String
  ) {
    kleverOrderUploadSearch(
      pageSize: $pageSize
      currentPage: $currentPage
      orderIncrementId: $orderIncrementId
      documents: $documents
      invoiceDue: $invoiceDue
    ) {
      items {
        id
        order_id
        order_increment_id
        file_name
        file_path
        comment
        upload_for
        created_at
        invoice_due
        payment_status
        company_name
        company_code
      }
      total_count
      page_size
      current_page
      total_pages
    }
  }
`;

export const KLEVER_ORDER_UPLOAD_FILTER_OPTIONS_QUERY = /* GraphQL */ `
  query KleverOrderUploadFilterOptions {
    kleverOrderUploadFilterOptions {
      document_types { label value }
      invoice_due_options { label value }
      company_options { label value }
    }
  }
`;


// Forecast file content for download (GraphQL: kleverForecastFile(forecastId: Int!)). Returns
// base64 the route decodes + streams. Replaces the REST/blob forecast download.
export const KLEVER_FORECAST_FILE_QUERY = /* GraphQL */ `
  query KleverForecastFile($forecastId: Int!) {
    kleverForecastFile(forecastId: $forecastId) {
      success
      filename
      mime_type
      base64
    }
  }
`;

export const KLEVER_FORECAST_LIST_QUERY = /* GraphQL */ `
  query KleverForecastList($pageSize: Int, $currentPage: Int) {
    kleverForecastList(pageSize: $pageSize, currentPage: $currentPage) {
      items {
        forecast_id
        file_name
        file_url
        uploaded_date
      }
      total_count
      page_size
      current_page
      total_pages
      message
    }
  }
`;

export const KLEVER_QUICK_ORDER_SEARCH_QUERY = /* GraphQL */ `
  query KleverQuickOrderSearch($query: String!, $pageSize: Int) {
    kleverQuickOrderSearch(query: $query, pageSize: $pageSize) {
      items {
        product_id
        sku
        name
        price
        image_url
        is_in_stock
      }
      total_count
    }
  }
`;

export const KLEVER_QUICK_ORDER_DOWNLOAD_CSV_QUERY = /* GraphQL */ `
  query KleverQuickOrderDownloadCsv($categoryId: Int) {
    kleverQuickOrderDownloadCsv(categoryId: $categoryId) {
      file_name
      file_content
      content_type
      total_products
    }
  }
`;

// Full field set: the notifications UI renders date_added_formatted (and uses the
// _ar variants for Arabic), so these must be selected or the date display breaks.
export const KLEVER_NOTIFICATIONS_QUERY = /* GraphQL */ `
  query KleverNotifications($pageSize: Int, $currentPage: Int) {
    kleverNotifications(pageSize: $pageSize, currentPage: $currentPage) {
      items {
        id
        severity
        date_added
        date_added_formatted
        title
        title_ar
        description
        description_ar
        url
        product_item_code
        is_read
      }
      total_count
      unread_count
    }
  }
`;


export const KLEVER_CHECKOUT_TOTALS_QUERY = /* GraphQL */ `
  query KleverCheckoutTotals {
    kleverCheckoutTotals {
      cart_id
      subtotal
      shipping_amount
      tax_amount
      discount_amount
      grand_total
      currency_code
      shipping_method
      billing_address {
        id
        firstname
        lastname
        company
        street
        city
        region
        region_id
        postcode
        country_id
        telephone
        email
      }
      shipping_address {
        id
        firstname
        lastname
        company
        street
        city
        region
        region_id
        postcode
        country_id
        telephone
        email
      }
      items {
        item_id
        product_id
        sku
        name
        qty
        price
        row_total
        image_url
        product_url
        size_display
        pattern_display
      }
    }
  }
`;

export const KLEVER_CHECKOUT_PO_NUMBER_QUERY = /* GraphQL */ `
  query KleverCheckoutPoNumber {
    kleverCheckoutPoNumber
  }
`;

// Returns the order comment string (or null).
export const KLEVER_CHECKOUT_ORDER_COMMENT_QUERY = /* GraphQL */ `
  query KleverGetOrderComment {
    kleverGetOrderComment
  }
`;

// Returns an array of uploaded PO file objects (scalar JSON list).
export const KLEVER_CHECKOUT_PO_FILES_QUERY = /* GraphQL */ `
  query KleverGetPoFiles {
    kleverGetPoFiles
  }
`;

// Same list as kleverGetPoFiles, with each file's type: "po" (Customer PO Number) or "payment"
// (Payment Commitment). The type is stored with the cart on the server (upload type), so it is the
// same after sign-out / sign-in or on another browser.
export const KLEVER_CHECKOUT_FILES_QUERY = /* GraphQL */ `
  query KleverGetCheckoutFiles {
    kleverGetCheckoutFiles {
      fileName
      type
    }
  }
`;

export const KLEVER_CHECKOUT_SHIPPING_EXTRAS_QUERY = /* GraphQL */ `
  query KleverCheckoutShippingExtras {
    kleverCheckoutShippingExtras {
      delivery_date
      delivery_comment
      pickup_store
      pickup_date
      pickup_time
      pickup_person_name
      pickup_mobile_number
      fee
    }
  }
`;

// Catalog op is kleverPickupTimeSlots → { time, available } (not time/label/enabled).
export const KLEVER_CHECKOUT_PICKUP_TIME_SLOTS_QUERY = /* GraphQL */ `
  query KleverPickupTimeSlots($storeId: Int!, $date: String!) {
    kleverPickupTimeSlots(storeId: $storeId, date: $date) {
      time
      available
    }
  }
`;

// Catalog op kleverPickupStores → store_id/name/address/city/country/phone/lat/long.
export const KLEVER_PICKUP_STORES_QUERY = /* GraphQL */ `
  query KleverPickupStores {
    kleverPickupStores {
      store_id
      name
      address
      city
      country
      phone
      latitude
      longitude
    }
  }
`;

export const KLEVER_CHECKOUT_SUCCESS_QUERY = /* GraphQL */ `
  query KleverCheckoutSuccess($orderId: Int!) {
    kleverCheckoutSuccess(orderId: $orderId) {
      order_id
      order_increment_id
      message
      continue_shopping_url
      order_view_url
    }
  }
`;



// Klever custom storefront menu (now exposed on the schema). Fields: code, label, url,
// is_visible, sort_order. NOTE: `category_id` is NOT a field on KleverMenuItem
// ("Cannot query field …") — removed. Backs /api/kleverapi/menu.
export const KLEVER_MENU_ITEMS_QUERY = /* GraphQL */ `
  query KleverMenuItems {
    kleverMenuItems {
      code
      label
      url
      is_visible
      sort_order
    }
  }
`;

// ─── Multi-shipping (read queries) ───
// Multi-shipping shipping methods — per quote address, the available carrier/method
// rates. Returns { addresses[{ quote_address_id, customer_address_id, street, city,
// region, postcode, country_id, methods[{ carrier_code, method_code, carrier_title,
// method_title, amount, base_amount, available, error_message, price_excl_tax,
// price_incl_tax }] }] }.
export const KLEVER_MULTISHIPPING_SHIPPING_METHODS_QUERY = /* GraphQL */ `
  query KleverMultishippingShippingMethods {
    kleverMultishippingShippingMethods {
      addresses {
        quote_address_id
        customer_address_id
        street
        city
        region
        postcode
        country_id
        methods {
          carrier_code
          method_code
          carrier_title
          method_title
          amount
          base_amount
          available
          error_message
          price_excl_tax
          price_incl_tax
        }
      }
    }
  }
`;

// Multi-shipping order-success summary. orderIds is a comma-separated string of order
// entity ids (e.g. "28675,28676"). Returns { message, continue_shopping_url,
// orders[{ order_id, order_increment_id, shipping_address, order_view_url, grand_total,
// status }] }. (multishipping read query)
export const KLEVER_MULTISHIPPING_SUCCESS_QUERY = /* GraphQL */ `
  query KleverMultishippingSuccess($orderIds: String!) {
    kleverMultishippingSuccess(orderIds: $orderIds) {
      message
      continue_shopping_url
      orders {
        order_id
        order_increment_id
        shipping_address
        order_view_url
        grand_total
        status
      }
    }
  }
`;

// ─── Category products (kleverCategoryProducts) — backs /api/category-products ───
// Shared arg declaration / arg use / product field selection so the "with filters"
// and "products only" variants can't drift apart. All filter args are optional/nullable;
// unset variables are simply ignored by the resolver. (Moved here from the route to
// follow the no-inline-GraphQL convention. Validated live against the schema.)
const _CATPROD_ARGS_DECL = `
    $categoryId: Int!, $pageSize: Int, $currentPage: Int,
    $brand: String, $color: String, $tyreSize: String, $origin: String, $manufacturer: String,
    $productGroup: String, $warrantyPeriod: String, $newArrivals: String,
    $itemCode: String, $oemMarking: String, $pattern: String, $year: String,
    $types: String, $offers: String, $width: String, $height: String,
    $rim: String, $runflat: String, $partsCategory: String, $searchQuery: String,
    $minPrice: Float, $maxPrice: Float, $sortBy: String, $sortOrder: String`;
const _CATPROD_ARGS_USE = `
      categoryId: $categoryId, pageSize: $pageSize, currentPage: $currentPage,
      brand: $brand, color: $color, tyreSize: $tyreSize, origin: $origin, manufacturer: $manufacturer,
      productGroup: $productGroup, warrantyPeriod: $warrantyPeriod, newArrivals: $newArrivals,
      itemCode: $itemCode, oemMarking: $oemMarking, pattern: $pattern, year: $year,
      types: $types, offers: $offers, width: $width, height: $height,
      rim: $rim, runflat: $runflat, partsCategory: $partsCategory, searchQuery: $searchQuery,
      minPrice: $minPrice, maxPrice: $maxPrice, sortBy: $sortBy, sortOrder: $sortOrder`;
const _CATPROD_PRODUCT_FIELDS = `
      total_count
      page_size
      current_page
      total_pages
      products {
        product_id sku name brand tyre_size image_url product_url
        final_price regular_price old_price special_price show_old_price
        customer_price customer_group_price offer origin pattern product_group
        warranty_period year types item_code oem_marking action is_action
        is_in_stock stock_label stock_qty stock_color price_selection_reason
      }`;

// Full variant — products + layered-nav filters.
export const KLEVER_CATEGORY_PRODUCTS_WITH_FILTERS_QUERY = /* GraphQL */ `
  query CategoryProducts(${_CATPROD_ARGS_DECL}) {
    kleverCategoryProducts(${_CATPROD_ARGS_USE}) {
      ${_CATPROD_PRODUCT_FIELDS}
      filters {
        code
        label
        record_count
        options { value label count }
      }
    }
  }
`;

// Products-only variant — omits the `filters` block.
export const KLEVER_CATEGORY_PRODUCTS_ONLY_QUERY = /* GraphQL */ `
  query CategoryProductsOnly(${_CATPROD_ARGS_DECL}) {
    kleverCategoryProducts(${_CATPROD_ARGS_USE}) {
      ${_CATPROD_PRODUCT_FIELDS}
    }
  }
`;

// ─── Standard Magento products/categories queries ───────────────────────────
// Used when kleverCategoryProducts resolver is not available on the backend.
// Standard Magento `products` query — replaces the missing kleverCategoryProducts resolver.
// Uses $filter (ProductAttributeFilterInput) so the route can pass { category_id: { eq: "5" } }.

export const STANDARD_PRODUCTS_QUERY = /* GraphQL */ `
  query CategoryProducts(
    $filter: ProductAttributeFilterInput!
    $pageSize: Int!
    $currentPage: Int!
  ) {
    products(
      filter: $filter
      pageSize: $pageSize
      currentPage: $currentPage
    ) {
      total_count
      page_info {
        current_page
        page_size
        total_pages
      }
      items {
        id
        sku
        name
        stock_status
        only_x_left_in_stock
        url_key
        image {
          url
        }
        small_image {
          url
        }
        price_range {
          minimum_price {
            final_price {
              value
              currency
            }
          }
        }
      }
    }
  }
`;

// Magento's layered navigation — the catalog search the Magento storefront's sidebar runs:
// the category's products for the selected filters (Magento's attribute codes, as in the
// storefront URL), Magento's sort / paging, and the aggregations (groups, options, counts, order).
export const LAYERED_NAV_PRODUCTS_QUERY = /* GraphQL */ `
  query LayeredNavProducts(
    $filter: ProductAttributeFilterInput!
    $sort: ProductAttributeSortInput
    $search: String
    $pageSize: Int!
    $currentPage: Int!
  ) {
    products(filter: $filter, sort: $sort, search: $search, pageSize: $pageSize, currentPage: $currentPage) {
      total_count
      page_info { current_page page_size total_pages }
      items { sku item_code klever_can_add_to_quote hide_buy_now }
      aggregations {
        attribute_code
        label
        count
        options { label value count }
      }
    }
  }
`;

export const STANDARD_FILTERS_QUERY = /* GraphQL */ `
  query StandardFilters($categoryId: String!) {
    products(
      filter: { category_id: { eq: $categoryId } }
      pageSize: 1
    ) {
      aggregations {
        attribute_code label count
        options { value label count }
      }
    }
  }
`;

// Standard Magento aggregation query for tyre-size dropdowns (width / height / rim).
// Replaces kleverTyreSizeWidth/Height/Rim resolvers which are not available on this backend.
// Accepts optional width/height filters to cascade the dropdowns.
export const STANDARD_TYRE_SIZE_AGGREGATION_QUERY = /* GraphQL */ `
  query TyreSizeAggregation(
    $width: FilterEqualTypeInput,
    $height: FilterEqualTypeInput
  ) {
    products(
      filter: {
        width: $width,
        height: $height
      }
      pageSize: 1
    ) {
      aggregations(filter: { category: { includeDirectChildrenOnly: false } }) {
        attribute_code
        label
        options { value label count }
      }
    }
  }
`;


// ─── Store view configuration (per website + language) ───
// Source for everything that differs per store view: branding/meta defaults, currency
// and the catalog root used to find a default category. Public, token-free.
export const STORE_CONFIG_QUERY = /* GraphQL */ `
  query StoreConfig {
    storeConfig {
      store_code
      store_name
      website_id
      website_code
      website_name
      locale
      root_category_id
      default_title
      title_prefix
      title_suffix
      default_description
      default_keywords
      base_currency_code
      default_display_currency_code
      timezone
    }
  }
`;

/** Resolve a storefront URL path to its entity (category id). */
export const URL_RESOLVER_QUERY = /* GraphQL */ `
  query UrlResolver($url: String!) {
    urlResolver(url: $url) { type id }
  }
`;


// Payment methods of Magento's multi-address checkout billing step, for the store view in the
// Store header (logged-in customer, after kleverMultishippingStart). Same list Magento's own
// /multishipping/checkout/billing page shows. Returns [{ code, title, is_available }].
export const KLEVER_MULTISHIPPING_PAYMENT_METHODS_QUERY = /* GraphQL */ `
  query KleverMultishippingPaymentMethods {
    kleverMultishippingPaymentMethods {
      code
      title
      is_available
    }
  }
`;

// Store views of the website of the Store header (Magento availableStores). Used by reorder to
// find the store view an order was placed in.
export const AVAILABLE_STORES_QUERY = /* GraphQL */ `
  query AvailableStores {
    availableStores {
      store_code
    }
  }
`;

// The logged-in customer's order with this number, in the store view of the Store header
// (default store scope). Empty when the order was placed in another store view.
export const CUSTOMER_ORDER_BY_NUMBER_QUERY = /* GraphQL */ `
  query CustomerOrderByNumber($number: String!) {
    customer {
      orders(filter: { number: { eq: $number } }) {
        items {
          number
        }
      }
    }
  }
`;

// Magento's own view of one customer order (My Orders → View Order): status label, the
// actions Magento allows, invoices and comments — for the website of the Store header.
export const CUSTOMER_ORDER_VIEW_QUERY = /* GraphQL */ `
  query CustomerOrderView($number: String!) {
    customer {
      orders(filter: { number: { eq: $number } }, scope: WEBSITE) {
        items {
          number
          status
          order_date
          available_actions
          comments { message timestamp }
          invoices {
            id
            number
            items {
              id
              product_name
              product_sku
              product_sale_price { value currency }
              quantity_invoiced
            }
            total {
              subtotal { value }
              total_shipping { value }
              total_tax { value }
              grand_total { value }
              discounts { label amount { value } }
            }
          }
        }
      }
    }
  }
`;

// Whether a CMS page exists in the store view of the Store header (menu + cms-page-exists route).
export const CMS_PAGE_EXISTS_QUERY = /* GraphQL */ `
  query CmsPageExists($identifier: String!) {
    cmsPage(identifier: $identifier) { identifier }
  }
`;

// The logged-in customer's own account code (My Statement checks every PDF against it).
export const CUSTOMER_CODE_QUERY = /* GraphQL */ `query StatementCustomerCode { customer { customer_code } }`;

// What a menu URL points to in the store view (category / CMS page), for the main menu.
export const MENU_URL_RESOLVER_QUERY = /* GraphQL */ `
  query MenuUrlResolver($url: String!) {
    urlResolver(url: $url) { type id relative_url }
  }
`;

// Country names of the store view, in its language.
export const COUNTRIES_QUERY = /* GraphQL */ `
  query StoreCountries { countries { id full_name_locale } }
`;

// Every wishlist item (items_v2, paged) of the logged-in customer for the store view's website.
export const CUSTOMER_WISHLIST_ALL_ITEMS_QUERY = /* GraphQL */ `
  query CustomerWishlistAllItems($currentPage: Int!, $pageSize: Int!) {
    customer {
      wishlists {
        id
        items_count
        items_v2(currentPage: $currentPage, pageSize: $pageSize) {
          items {
            id
            quantity
            product {
              id
              sku
              name
              url_key
              stock_status
              image { url }
              price_range {
                minimum_price {
                  final_price { value currency }
                  regular_price { value }
                }
              }
            }
          }
          page_info { current_page total_pages }
        }
      }
    }
  }
`;

// Content of a CMS page in the store view (About Us, User Guides, Product Catalogue).
export const CMS_PAGE_CONTENT_QUERY = /* GraphQL */ `
  query GetCmsPageContent($identifier: String!) {
    cmsPage(identifier: $identifier) {
      title
      content_heading
      content
    }
  }
`;

// Whether the logged-in customer may complete Magento's "Order Check" (Confirm Order) on this
// order — decided by Magento (its status, role and permission rules). Requires the Magento field
// kleverPrintOrder.can_confirm_order; until Magento adds it, the order details treat it as false.
export const ORDER_CHECK_PERMISSION_QUERY = /* GraphQL */ `
  query OrderCheckPermission($orderId: Int!) {
    kleverPrintOrder(orderId: $orderId) {
      can_confirm_order
    }
  }
`;

// CMS page meta fields only (title + SEO meta), no CMS content — used by src/lib/metadata.ts.
export const CMS_META_QUERY = /* GraphQL */ `
  query GetCmsPageMeta($identifier: String!) {
    cmsPage(identifier: $identifier) {
      title
      meta_title
      meta_description
      meta_keywords
    }
  }
`;

// ── Klever_SalesManagement — Sales Visit (sales person only) ─────────────────
// Form options for the Sales Visit form: read-only sales person + visit date, field labels,
// dropdown/checkbox options and the show/hide + upload rules — all exactly as the Magento form.
export const KLEVER_SALES_VISIT_FORM_OPTIONS_QUERY = /* GraphQL */ `
  query KleverSalesVisitFormOptions {
    kleverSalesVisitFormOptions {
      salesperson_name
      visit_date
      labels { key label }
      customers { value customer_id code label }
      job_titles
      purposes
      brands { brand field percent_label }
      percentages
      rules {
        new_account_customer_value
        purpose_new_account
        purpose_collection
        purpose_public_visit
        responsible_name_help
        collection_help
        remarks_lines
        max_file_count
        max_file_size
        forbidden_extensions
      }
    }
  }
`;

// Fields of one visit incl. the supervisor review block (shared by the list and the single visit).
export const SALES_VISIT_FIELDS = `
        id
        visit_at
        salesperson_name
        customer_id
        customer_code
        customer_label
        responsible_name
        responsible_number
        job_title
        purpose
        new_account_name
        brands
        brand_percentages { brand percent_label percentage }
        collection_amount
        gps_location
        remarks
        attachments { name url }
        review {
          status status_label reviewed_by_name reviewed_at can_decide can_remark
          remarks { id role role_label name action action_label text files { name url } created_at }
        }
`;

// The logged-in sales person's submitted visits, newest first (pageSize max 100).
// A supervisor token returns the visits of the supervised sales persons instead.
export const KLEVER_SALES_VISITS_QUERY = /* GraphQL */ `
  query KleverSalesVisits($pageSize: Int, $currentPage: Int) {
    kleverSalesVisits(pageSize: $pageSize, currentPage: $currentPage) {
      total_count
      page_info { current_page total_pages page_size }
      items {${SALES_VISIT_FIELDS}}
    }
  }
`;

// One visit with its review block (sales person: own visits; supervisor: supervised sales persons').
export const KLEVER_SALES_VISIT_QUERY = /* GraphQL */ `
  query KleverSalesVisit($id: Int!) {
    kleverSalesVisit(id: $id) {${SALES_VISIT_FIELDS}}
  }
`;

// ── Klever_CustomerReport — Customer Stocks (sales person only) ──────────────
// Dropdowns: years (newest first), months, the sales person's customers, preselected year/month.
export const KLEVER_CUSTOMER_STOCK_FILTERS_QUERY = /* GraphQL */ `
  query KleverCustomerStockFilters {
    kleverCustomerStockFilters {
      years
      months { value label }
      customers { customer_id code label }
      default_year
      default_month
    }
  }
`;

// Items from the customer's COMPLETE orders in that month (purchase qty excludes canceled qty),
// with the available qty entered so far (null = not entered yet).
export const KLEVER_CUSTOMER_STOCK_QUERY = /* GraphQL */ `
  query KleverCustomerStock($customerId: Int!, $year: Int!, $month: Int!) {
    kleverCustomerStock(customer_id: $customerId, year: $year, month: $month) {
      customer_id
      customer_code
      customer_label
      year
      month
      items {
        sku
        item_code
        product_year
        name
        purchase_qty
        available_qty
        updated_at
        updated_by_name
      }
    }
  }
`;

// ── Make Payment (My Orders) ────────────────────────────────────────────────
export const KLEVER_PAYMENT_HISTORY_QUERY = /* GraphQL */ `
  query KleverPaymentHistory(
    $orderId: Int
    $paymentStatus: String
    $paymentMethod: String
    $pageSize: Int
    $currentPage: Int
  ) {
    kleverPaymentHistory(
      orderId: $orderId
      paymentStatus: $paymentStatus
      paymentMethod: $paymentMethod
      pageSize: $pageSize
      currentPage: $currentPage
    ) {
      items {
        id receipt_no payment_date order_id order_increment_id
        customer_id customer_code customer_name
        payment_method invoice_amount receivable_payment
        paid_payment due_payment payment_status sap_invoice_no
        receiver_name signed_doc_url remarks payment_by
        comment1 comment2 is_edit created_at updated_at
      }
      total_count
    }
  }
`;

// ── Free gifts / discount popup (cart page) ─────────────────────────────────
export const KLEVER_DISCOUNT_POPUP_QUERY = /* GraphQL */ `
  query KleverDiscountPopup {
    kleverDiscountPopup {
      applied_coupons { code discount_amount rule_name }
      promo_rules {
        rule_id
        rule_type
        max_qty
        discount_amount
        items {
          sku
          name
          product_id
          image_url
          original_price
          promo_price
          available_qty
        }
      }
      common_qty
      selection_method
      gifts_counter_enabled
      auto_open_popup
      total_discount
      subtotal
      grand_total
      currency_code
    }
  }
`;

// ── Source permission (Autoono warehouses the customer may use) ─────────────
export const KLEVER_SOURCE_PERMISSIONS_QUERY = /* GraphQL */ `
  query KleverSourcePermissions {
    kleverSourcePermissions {
      has_restrictions
      total_count
      permitted_store_ids
      permitted_stores {
        store_id
        store_code
        store_name
        store_url
        website_name
        group_name
        is_active
      }
    }
  }
`;

export const KLEVER_SOURCE_PERMISSION_CHECK_QUERY = /* GraphQL */ `
  query KleverSourcePermissionCheck($storeId: Int!) {
    kleverSourcePermissionCheck(storeId: $storeId) {
      allowed
      store_id
      store_code
      redirect_store_code
      redirect_url
      message
    }
  }
`;

export const KLEVER_SOURCE_AVAILABLE_STORES_QUERY = /* GraphQL */ `
  query KleverSourceAvailableStores {
    kleverSourceAvailableStores {
      store_id
      store_code
      store_name
      store_url
      website_name
      group_name
      is_active
    }
  }
`;

// ── Payment History (order view page) ───────────────────────────────────────
export const KLEVER_PAYMENT_HISTORY_BY_ID_QUERY = /* GraphQL */ `
  query KleverPaymentHistoryById($paymentId: Int!) {
    kleverPaymentHistoryById(paymentId: $paymentId) {
      id receipt_no payment_date order_id order_increment_id
      customer_code customer_name payment_method invoice_amount receivable_payment
      paid_payment due_payment payment_status sap_invoice_no receiver_name
      signed_doc_url remarks comment1 comment2 is_edit
    }
  }
`;

// Receipt PDF of one payment (base64).
export const KLEVER_PAYMENT_HISTORY_RECEIPT_QUERY = /* GraphQL */ `
  query KleverPaymentHistoryReceipt($paymentId: Int!) {
    kleverPaymentHistoryReceipt(paymentId: $paymentId) {
      success
      filename
      base64
      mime_type
    }
  }
`;

// ── "New Products" popup shown after login (kleverNewProducts) ──────────────
export const KLEVER_NEW_PRODUCTS_QUERY = /* GraphQL */ `
  query KleverNewProducts($categoryId: Int!, $pageSize: Int, $currentPage: Int) {
    kleverNewProducts(categoryId: $categoryId, pageSize: $pageSize, currentPage: $currentPage) {
      total_count
      page_size
      current_page
      total_pages
      category_id
      view_all_url
      products {
        product_id sku name product_url image_url brand tyre_size pattern
        final_price stock_qty stock_label is_in_stock item_code
      }
    }
  }
`;
