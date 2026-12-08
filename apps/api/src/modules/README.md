# Business module ownership

Introduce these modules alongside the first approved contract slice that requires them.

| Module              | Owns                                                     |
| ------------------- | -------------------------------------------------------- |
| `authentication`    | Credentials, session lifecycle and authentication policy |
| `users`             | User profile                                             |
| `organizations`     | Membership and organization access                       |
| `financing`         | Shared financing application lifecycle                   |
| `invoices`          | Invoice lifecycle and its product boundary               |
| `purchase-orders`   | Purchase order lifecycle and its product boundary        |
| `investors`         | Opportunities and commitments                            |
| `transactions`      | Transaction application boundary                         |
| `repayments`        | Repayment and settlement application boundary            |
| `credit-assessment` | CredCheck application boundary                           |
| `notifications`     | Notification delivery and read state                     |

Authentication and resource authorization extensions belong in module-owned guards and policies. Shared Nest decorators, guards, interceptors, exceptions and constants can move under `common/` when a concrete shared use emerges. Logging and HTTP setup are in `infrastructure/`. Add observability adapters there when a telemetry destination is selected.
