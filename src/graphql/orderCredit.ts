// Credit Manager order view: Credit Approval panel (kleverOrderCredit) + decision / remark mutations.
const CREDIT_FIELDS = `
  order_id increment_id grand_total status status_label credit_status credit_status_label can_decide can_add_remark
  credit_comment decided_by decided_at
  credit { has_limit total used available above_limit shortfall }
  remarks { role name date text source files { name url } }
`;

export const ORDER_CREDIT_QUERY = /* GraphQL */ `
  query KleverOrderCredit($order_id: Int!) { kleverOrderCredit(order_id: $order_id) { ${CREDIT_FIELDS} } }
`;

export const ORDER_CREDIT_DECISION_MUTATION = /* GraphQL */ `
  mutation KleverCreditDecision($order_id: Int!, $decision: KleverCreditDecisionType!, $comment: String, $files: [KleverFileInput]) {
    kleverCreditDecision(order_id: $order_id, decision: $decision, comment: $comment, files: $files) {
      success messages { type text } order_credit { ${CREDIT_FIELDS} }
    }
  }
`;

export const ORDER_ADD_REMARK_MUTATION = /* GraphQL */ `
  mutation KleverAddOrderRemark($order_id: Int!, $text: String, $files: [KleverFileInput]) {
    kleverAddOrderRemark(order_id: $order_id, text: $text, files: $files) {
      success messages { type text } order_credit { ${CREDIT_FIELDS} }
    }
  }
`;
