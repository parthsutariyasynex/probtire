// GraphQL for the /btaccount page — Klever_SiteLogin + Klever_AccountWebsiteSwitch
// ("all websites together"). Every call is made with the one-time `login_key` (valid 15 minutes,
// NOT used up by these calls — only kleverSiteLoginSelect uses it up). Reference: the backend's
// "BTire Account (/btaccount) – GraphQL guide".

/** Session mode: the websites of the logged-in customer (needs the token, no login_key). */
export const BT_ACCOUNTS_QUERY = /* GraphQL */ `
  query BtAccounts {
    kleverSiteLoginAccounts { account_id name current website_id website_code label logo store_code store_url }
  }
`;

/** Menu + website cards. */
export const BT_CHOICES_QUERY = /* GraphQL */ `
  query BtChoices($login_key: String!, $lang: String) {
    kleverSiteLoginChoices(login_key: $login_key, lang: $lang) {
      expires_in
      choose_path
      accounts { account_id name label logo store_code store_url website_code }
      menu { key label path has_table }
    }
  }
`;

/** All filter dropdowns (websites, statuses, companies, documents, invoice due, statement types). */
export const BT_FILTER_OPTIONS_QUERY = /* GraphQL */ `
  query BtFilterOptions($login_key: String, $lang: String, $account_id: Int) {
    kleverAccountFilterOptions(login_key: $login_key, lang: $lang, account_id: $account_id) {
      websites { account_id label store_code }
      statuses { value label }
      companies { value label company_name account_id website }
      document_types { value label }
      invoice_due { value label }
      statement_types { value label selected }
      statement_types_by_website { account_id website placeholder types { value label selected } }
      statement_masters_by_website { account_id website own_allowed own_label masters { value label company_name customer_code } }
    }
  }
`;

/** My Orders — 20 rows per page, newest first. */
export const BT_ORDERS_QUERY = /* GraphQL */ `
  query BtOrders($login_key: String, $lang: String, $currentPage: Int, $filter: KleverAccountTableFilter) {
    kleverAccountOrders(login_key: $login_key, lang: $lang, currentPage: $currentPage, filter: $filter) {
      total_count total_pages current_page page_size show_company
      items {
        account_id website store_code
        order_id order_number sap_order_number date order_total
        ordered_by company company_code status order_path
      }
    }
  }
`;

/** My Order Attachments. */
export const BT_ATTACHMENTS_QUERY = /* GraphQL */ `
  query BtAttachments($login_key: String, $lang: String, $currentPage: Int, $filter: KleverAccountTableFilter) {
    kleverAccountAttachments(login_key: $login_key, lang: $lang, currentPage: $currentPage, filter: $filter) {
      total_count total_pages current_page page_size show_company
      items {
        account_id website store_code
        id order_id order_number file_name file_url
        company company_code document_type created_on
        invoice_due invoice_due_status payment_status order_path
      }
    }
  }
`;

/** Notifications. */
export const BT_NOTIFICATIONS_QUERY = /* GraphQL */ `
  query BtNotifications($login_key: String, $lang: String, $currentPage: Int, $filter: KleverAccountTableFilter) {
    kleverAccountNotifications(login_key: $login_key, lang: $lang, currentPage: $currentPage, filter: $filter) {
      total_count total_pages current_page page_size
      items { account_id website store_code id date title message is_read order_id order_path }
    }
  }
`;

/** Notification actions — always send the row's own account_id together with its id. */
export const BT_NOTIFICATION_MARK_READ_MUTATION = /* GraphQL */ `
  mutation BtNotificationMarkRead($login_key: String, $account_id: Int!, $id: Int!) {
    kleverAccountNotificationMarkAsRead(login_key: $login_key, account_id: $account_id, id: $id) { success message }
  }
`;

export const BT_NOTIFICATION_REMOVE_MUTATION = /* GraphQL */ `
  mutation BtNotificationRemove($login_key: String, $account_id: Int!, $id: Int!) {
    kleverAccountNotificationRemove(login_key: $login_key, account_id: $account_id, id: $id) { success message }
  }
`;

/** My Statement — the PDF comes from SAP of the chosen website (can take several seconds). */
export const BT_STATEMENT_MUTATION = /* GraphQL */ `
  mutation BtStatement($login_key: String, $account_id: Int!, $start_date: String!, $end_date: String!, $statement_type: String!, $master_account_id: Int) {
    kleverAccountStatement(login_key: $login_key, account_id: $account_id, master_account_id: $master_account_id, start_date: $start_date, end_date: $end_date, statement_type: $statement_type) {
      account { account_id label }
      file_name
      content_type
      pdf_base64
    }
  }
`;
