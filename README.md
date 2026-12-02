# Hera Rider

Separate React Native app for pharmacy delivery riders (`com.hera.rider`).

- **Backend:** shared Hera API (`pharmacy-backend-`)
- **Auth:** `POST /auth/login` with `RIDER` role + Keychain `hera.rider.auth`
- **Register:** `POST /auth/rider/register` (pending admin approval)
- **Orders:** assigned-only via `/rider/orders*` — Admin assigns/reassigns
- **API hosts:** configure in `src/config/apiConfig.ts` (`RIDER_API_BASE_OVERRIDE`)

## Scripts

```bash
npm start
npm run typecheck
npx tsx --test src/lib/orderStatus.test.ts
```

APK builds are intentionally out of scope until an approved build phase.
