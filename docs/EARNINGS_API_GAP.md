# Rider earnings — missing payout API (Rabbia / Kainat handoff)

## What the Rider App already uses

`GET /rider/earnings?range=...&from=&to=`

Connected in `src/screens/EarningsScreen.tsx` via `loadRiderEarnings()`.

### Real fields the app displays today

| Field | Source | Notes |
| --- | --- | --- |
| `associatedDeliveryFees` | `Order.deliveryCharge` on delivered trips | Customer delivery fee total — **not** rider salary |
| `codCollectedOnTrips` | `Order.codCollectedAmount` | Pharmacy COD cash — **excluded** from pay |
| `codNote` | Backend string | Explains COD ≠ earnings |
| `deliveries[]` | Delivered own orders | Per-trip fee + COD breakdown |
| `bonuses` / `deductions` | Always `0` with `*Supported: false` | Shown as N/A |
| `netEarnings` | Always `null` | Shown as “Not configured” |
| `pendingPayout` | Always `null` | Shown as “Not configured” |
| `paidAmount` | Always `null` | Shown as “Not configured” |
| `missingRequirements` | Backend list | Surfaced in UI |

## What Kainat’s payout/commission backend still needs

Until a real ledger exists, do **not** invent Rider App endpoints or fake pending/paid totals.

### Required contract (proposal for backend)

Keep the existing `GET /rider/earnings` shape and start returning real values:

```json
{
  "earnings": {
    "range": "month",
    "from": "ISO",
    "to": "ISO",
    "payoutRulesConfigured": true,
    "bonusesSupported": true,
    "deductionsSupported": true,
    "associatedDeliveryFees": 0,
    "bonuses": 0,
    "deductions": 0,
    "netEarnings": 0,
    "pendingPayout": 0,
    "paidAmount": 0,
    "codCollectedOnTrips": 0,
    "codNote": "COD collected from customers is pharmacy cash — excluded from earnings",
    "missingRequirements": [],
    "deliveries": [
      {
        "orderNumber": "HP-...",
        "deliveredAt": "ISO",
        "customerName": "...",
        "deliveryFee": 0,
        "orderTotal": 0,
        "paymentLabel": "...",
        "codCollected": 0,
        "paymentStatus": "pending|paid|settled|not_configured"
      }
    ]
  }
}
```

### Missing backend pieces (owned by Kainat / Admin)

1. Rider commission / fee-share rule (how delivery fee maps to rider pay)
2. Rider payout / settlement ledger (pending vs paid vs settled)
3. Bonus and deduction records
4. Admin Portal ledger screens that write the same ledger the Rider App reads

## Rider App policy

- Display only backend values.
- Never synthesize net/pending/paid amounts client-side.
- Keep COD cash on a separate path (`/rider/cod/*` + earnings `codCollectedOnTrips`).
- Do not change Admin Portal or payout calculation rules from the Rider App.
