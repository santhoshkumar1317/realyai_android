# 🎯 Fix: App Showing Wrong Prices (₹29.99 & ₹99.99 instead of ₹5 & ₹6)

## ❌ Problem

**Google Play Console shows:**
- Basic plan: **₹5.00 INR**
- Pro plan: **₹6.00 INR**

**But app is displaying:**
- Basic plan: **₹29.99**
- Pro plan: **₹99.99**

## 🔍 Root Cause

The prices are **hardcoded in the backend** (`subscriptionController.ts`) and don't match Google Play Console pricing.

---

## ✅ Solution: Update Backend Prices

### **Step 1: Backend Price Update** ✅ COMPLETED

I've already updated the prices in `subscriptionController.ts`:

**Changed:**
- Basic: `$29.99 USD` → `₹5.00 INR`
- Pro: `$99.99 USD` → `₹6.00 INR`

**Files Modified:**
- `c:\Aaa\work\Realyai\realyai-backend\src\controllers\subscriptionController.ts`
  - Line 78: `price: 5.00`
  - Line 79: `currency: 'INR'`
  - Line 130: `price: 6.00`
  - Line 131: `currency: 'INR'`

---

### **Step 2: Add Google Play Fields to Database Schema**

You need to add `productId` and `offerToken` fields to the `SubscriptionPlan` model.

**Edit this file:**
```
c:\Aaa\work\Realyai\realyai-backend\prisma\schema.prisma
```

**Find this section (around line 500-504):**
```prisma
  trialDays            Int          @default(14)
  sortOrder            Int          @default(0)
  isActive             Boolean      @default(true)
  createdAt            DateTime     @default(now()) @map("created_at")
  updatedAt            DateTime     @updatedAt @map("updated_at")
```

**Replace with:**
```prisma
  trialDays            Int          @default(14)
  sortOrder            Int          @default(0)
  isActive             Boolean      @default(true)
  productId            String?      @map("product_id") // Google Play product ID
  offerToken           String?      @map("offer_token") // Google Play offer token
  createdAt            DateTime     @default(now()) @map("created_at")
  updatedAt            DateTime     @updatedAt @map("updated_at")
```

---

### **Step 3: Update Subscription Plans with Google Play Info**

After updating the schema, update the `ensureSubscriptionPlans` function in `subscriptionController.ts`:

**Find the Basic plan creation (around line 74-100):**

Add these fields to the `data` object:
```typescript
basicPlan = await prisma.subscriptionPlan.create({
  data: {
    name: 'Basic',
    description: 'Enhanced features with WhatsApp integration',
    price: 5.00,
    currency: 'INR',
    billingCycle: 'MONTHLY',
    storageLimit: 500,
    apiCallsLimit: 5000,
    hasAdvancedAnalytics: false,
    hasPrioritySupport: false,
    hasCustomBranding: false,
    hasWhiteLabel: false,
    hasApiAccess: false,
    hasTelegramBot: true,
    hasWhatsappBot: true,
    hasEmailIntegration: true,
    hasAiChat: true,
    isPopular: false,
    trialDays: 7,
    sortOrder: 1,
    isActive: true,
    productId: 'realyai_subscription_plans',  // ← ADD THIS
    offerToken: 'base-plan-month',                // ← ADD THIS
  },
  include: {
    planFeatures: true
  }
});
```

**Find the Pro plan creation (around line 126-152):**

Add these fields:
```typescript
proPlan = await prisma.subscriptionPlan.create({
  data: {
    name: 'Pro Plan',
    description: 'Full access with advanced analytics and priority support',
    price: 6.00,
    currency: 'INR',
    billingCycle: 'MONTHLY',
    storageLimit: 2000,
    apiCallsLimit: 25000,
    hasAdvancedAnalytics: true,
    hasPrioritySupport: true,
    hasCustomBranding: true,
    hasWhiteLabel: true,
    hasApiAccess: true,
    hasTelegramBot: true,
    hasWhatsappBot: true,
    hasEmailIntegration: true,
    hasAiChat: true,
    isPopular: true,
    trialDays: 14,
    sortOrder: 2,
    isActive: true,
    productId: 'realyai_subscription_plans',  // ← ADD THIS
    offerToken: 'pro-plan01',                 // ← ADD THIS
  },
  include: {
    planFeatures: true
  }
});
```

---

### **Step 4: Run Database Migration**

After updating the schema, run Prisma migration:

```bash
cd c:\Aaa\work\Realyai\realyai-backend
npx prisma migrate dev --name add_google_play_fields
```

This will:
1. Create a new migration file
2. Add `productId` and `offerToken` columns to the database
3. Regenerate Prisma Client

---

### **Step 5: Update Existing Plans in Database**

After migration, update the existing plans with Google Play info:

**Option A: Delete and Recreate (Recommended for testing)**

```sql
-- Delete existing plans (this will cascade delete subscriptions!)
DELETE FROM subscription_plans WHERE name IN ('Basic', 'Pro Plan');
```

Then restart your backend server - it will recreate the plans with the new fields.

**Option B: Update Existing Plans**

```sql
-- Update Basic plan
UPDATE subscription_plans 
SET 
  price = 5.00,
  currency = 'INR',
  product_id = 'realyai_subscription_plans',
  offer_token = 'base-plan-month'
WHERE name = 'Basic';

-- Update Pro plan
UPDATE subscription_plans 
SET 
  price = 6.00,
  currency = 'INR',
  product_id = 'realyai_subscription_plans',
  offer_token = 'pro-plan01'
WHERE name = 'Pro Plan';
```

---

### **Step 6: Rebuild and Deploy Backend**

```bash
cd c:\Aaa\work\Realyai\realyai-backend
npm run build
```

If using Docker:
```bash
docker build -t realyai-backend .
docker push your-registry/realyai-backend:latest
```

---

### **Step 7: Test the App**

1. **Restart the backend server**
2. **Open the app**
3. **Navigate to Subscription Plans**
4. **Verify prices show:**
   - Basic: **₹5**
   - Pro: **₹6**

---

## 📋 Quick Command Summary

```bash
# 1. Update schema (manual edit)
# Edit: c:\Aaa\work\Realyai\realyai-backend\prisma\schema.prisma

# 2. Run migration
cd c:\Aaa\work\Realyai\realyai-backend
npx prisma migrate dev --name add_google_play_fields

# 3. Rebuild backend
npm run build

# 4. Restart server
# (depends on your deployment method)
```

---

## 🎯 Expected Result

After completing these steps:

✅ App will display correct prices:
- Basic: **₹5/month**
- Pro: **₹6/month**

✅ Prices will match Google Play Console

✅ Google Play purchases will work correctly

✅ Backend will store Google Play product IDs

---

## 🔍 Verification

To verify the fix worked:

1. **Check database:**
```sql
SELECT name, price, currency, product_id, offer_token 
FROM subscription_plans;
```

Expected output:
```
name      | price | currency | product_id                  | offer_token
----------|-------|----------|-----------------------------|--------------
Free      | 0.00  | USD      | NULL                        | NULL
Basic     | 5.00  | INR      | realyai_subscription_plans  | base-plan-month
Pro Plan  | 6.00  | INR      | realyai_subscription_plans  | pro-plan01
```

2. **Check API response:**
```bash
curl http://your-backend-url/api/subscription-plans
```

Should show prices in INR (₹5 and ₹6).

3. **Check app:**
- Open Subscription Plans screen
- Verify prices display correctly

---

## ⚠️ Important Notes

1. **Currency Symbol**: The app frontend adds the `₹` symbol. The backend just stores the number.

2. **Google Play Pricing**: Make sure Google Play Console prices match:
   - Basic (base-plan-month): ₹5.00
   - Pro (pro-plan01): ₹6.00

3. **Existing Subscriptions**: Users with existing subscriptions won't be affected. Only new subscriptions will use the new prices.

4. **Testing**: Test with a fresh user account to see the new prices.

---

## 🆘 Troubleshooting

### **Issue: Migration fails**

**Solution**: Check if the columns already exist:
```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'subscription_plans';
```

If `product_id` and `offer_token` exist, skip migration and just update the data.

### **Issue: App still shows old prices**

**Possible causes:**
1. Backend not restarted
2. Frontend caching old data
3. Database not updated

**Solution:**
1. Restart backend server
2. Clear app cache / reinstall app
3. Verify database has correct prices

### **Issue: Google Play purchase fails**

**Check:**
1. `productId` matches Google Play Console exactly
2. `offerToken` matches base plan ID exactly
3. Subscription is Active in Google Play Console

---

## ✅ Summary

**What we fixed:**
1. ✅ Changed prices from USD to INR
2. ✅ Updated Basic: $29.99 → ₹5.00
3. ✅ Updated Pro: $99.99 → ₹6.00
4. 📝 Added schema fields for Google Play integration
5. 📝 Need to run migration and update plans

**Next steps:**
1. Edit `schema.prisma` to add `productId` and `offerToken`
2. Run `npx prisma migrate dev`
3. Update subscription plans in database
4. Rebuild and restart backend
5. Test in app

**Result:**
App will show correct prices matching Google Play Console!
