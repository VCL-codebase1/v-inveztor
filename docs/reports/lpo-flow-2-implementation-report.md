# LPO Financing vendor preview, Flow 2

The verified vendor preview starts at `/lpo/empty`. The existing populated preview stays at `/lpo`. Both use the development preview gate, shared navigation and 15 vendor screens.

The frontend shell keeps invitations, demo approvals, drafts and notification reads in memory across navigation. Reloading resets the scenario. The dashboard checklist shows the capability assessment as guidance only. Documents and agreements retain the supplied examples, including the sample PO pack. Both notification badges follow the one unread account message.

The separate authenticated S5 `listPurchaseOrders` page uses the same empty card for successful empty responses. It makes no assumption about buyer approval. A mock test covers the empty response. No contract, database, authorization or backend write changes were needed.

Chrome checks covered all 15 desktop routes, mobile navigation at 390px, marking the message read, demo approval, creating a draft, viewing it by buyer and the signed-out API redirect. No real invitations or financial requests were sent.
