# 🔧 Fix: SKU Not Found in Closed Testing

## ❌ Problem
Even after setting up closed testing, you're getting **"SKU not found"** error when trying to subscribe.

## 🎯 Root Causes

### 1. **Subscription Product Not Active**
The subscription `realyai_subscription_plans` must be **ACTIVE** in Google Play Console, not just created.

### 2. **Base Plans Not Active**
Both `base-plan-month` and `pro-plan01` must be **ACTIVE** with pricing configured.

### 3. **Wrong Build Type**
You're likely testing with a **debug build**. Closed testing requires a **release-signed build**.

### 4. **App Not Published to Testing Track**
The app must be uploaded to the closed testing track and approved.

---

## ✅ Complete Fix Checklist

### **Step 1: Verify Subscription in Google Play Console**

1. **Go to**: [Google Play Console](https://play.google.com/console) → Your App → **Monetize with Play** → **Subscriptions**

2. **Check Subscription Status**:
   - Product ID: `realyai_subscription_plans`
   - Status: Must show **"Active"** (not Draft)
   - If it says "Draft", you need to activate it

3. **Check Base Plans**:
   - Click on `realyai_subscription_plans`
   - Verify these base plans exist and are **Active**:
     - `base-plan-month` (for Basic plan - ₹5/month)
     - `pro-plan01` (for Pro plan - ₹10/month)

4. **Add Pricing** (if not done):
   - Click on each base plan
   - Click "Add price"
   - Select countries (at minimum: India)
   - Set prices:
     - `base-plan-month`: ₹5.00 per month
     - `pro-plan01`: ₹10.00 per month
   - Save changes

5. **Activate Subscription**:
   - If subscription is in Draft, click "Activate"
   - Note: You may need to publish your app first

---

### **Step 2: Build Release APK/AAB**

**IMPORTANT**: Debug builds will NEVER work with real subscriptions!

#### **Option A: Build Release APK**

```bash
cd C:\Aaa\work\Realyai\realYAI\android
./gradlew assembleRelease
```

The APK will be at: `android/app/build/outputs/apk/release/app-release.apk`

#### **Option B: Build Release Bundle (Recommended)**

```bash
cd C:\Aaa\work\Realyai\realYAI\android
./gradlew bundleRelease
```

The AAB will be at: `android/app/build/outputs/bundle/release/app-release.aab`

#### **Verify Signing**

Make sure your `android/app/build.gradle` has release signing configured:

```gradle
android {
    ...
    signingConfigs {
        release {
            storeFile file('your-keystore.jks')
            storePassword 'your-store-password'
            keyAlias 'your-key-alias'
            keyPassword 'your-key-password'
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            ...
        }
    }
}
```

---

### **Step 3: Upload to Closed Testing Track**

1. **Go to**: Google Play Console → Your App → **Testing** → **Closed testing**

2. **Create Testing Track** (if not exists):
   - Click "Create new release"
   - Choose "Closed testing"

3. **Upload Release Build**:
   - Upload the AAB file (recommended) or APK
   - Add release notes
   - Click "Review release"
   - Click "Start rollout to Closed testing"

4. **Wait for Processing**:
   - Google Play will process your app (can take 1-24 hours)
   - Check status in "Release" tab

---

### **Step 4: Add Testers**

1. **Go to**: Closed testing → **Testers** tab

2. **Create Email List**:
   - Click "Create email list"
   - Name it (e.g., "Internal Testers")
   - Add email addresses (Gmail accounts)
   - Save

3. **Add License Testers** (Important!):
   - Go to **Setup** → **License testing**
   - Add the same Gmail accounts
   - This allows test purchases without real charges

---

### **Step 5: Install from Play Store**

**CRITICAL**: You MUST install from Play Store, not via ADB!

1. **Get Testing Link**:
   - Go to Closed testing → Testers
   - Copy the "Opt-in URL"
   - Share with testers

2. **Tester Steps**:
   - Open the opt-in URL on your Android device
   - Click "Become a tester"
   - Wait for confirmation
   - Open Play Store
   - Search for your app or use the direct link
   - Install/Update the app

3. **Verify Installation**:
   - The app MUST show "Installed" from Play Store
   - Check version matches your release

---

### **Step 6: Test Subscription**

1. **Open App**:
   - Navigate to Subscription Plans screen
   - You should see all plans (Free, Basic, Pro)

2. **Attempt Purchase**:
   - Click "Subscribe Now" on Basic or Pro plan
   - Google Play dialog should appear
   - You should see the subscription with correct price

3. **Expected Behavior**:
   - ✅ Subscription dialog shows correct price (₹5 or ₹10)
   - ✅ You can complete the purchase (no charge for license testers)
   - ✅ Purchase is verified by backend
   - ✅ Subscription is activated

---

## 🐛 Debugging

### **Check Product ID in Code**

Verify the product ID matches Google Play Console:

```typescript
// In SubscriptionPlansScreen.tsx (lines 204, 226)
productId: 'realyai_subscription_plans',  // Must match Google Play Console
offerToken: 'base-plan-month',  // Must match base plan ID
```

### **Check Package Name**

Verify package name is correct:

```typescript
// In SubscriptionPlansScreen.tsx (line 63)
packageName: 'com.realyai.app',  // Must match Google Play Console
```

### **Enable Detailed Logging**

Add this before `requestPurchase` (line 315):

```typescript
console.log('🛒 Purchase Request:', {
  productId: plan.productId,
  offerToken: plan.offerToken,
  connected,
  type: 'subs',
});
```

### **Check Logcat**

```bash
adb logcat | grep -i "billing\|purchase\|sku"
```

Look for errors like:
- `SKU not found` → Product not active in Play Console
- `Item unavailable` → Wrong build type (debug instead of release)
- `Authentication required` → Not signed into Play Store

---

## 🔍 Common Issues

### **Issue 1: "SKU not found" in Closed Testing**

**Cause**: Subscription not active or wrong product ID

**Fix**:
1. Verify subscription is **Active** in Play Console
2. Check product ID matches exactly: `realyai_subscription_plans`
3. Ensure base plans are active with pricing

### **Issue 2: "Item unavailable"**

**Cause**: Using debug build

**Fix**:
1. Build release APK/AAB
2. Upload to closed testing track
3. Install from Play Store (not ADB)

### **Issue 3: Purchase Dialog Doesn't Show**

**Cause**: Not connected to Play Store or wrong package name

**Fix**:
1. Ensure device is signed into Play Store
2. Verify package name: `com.realyai.app`
3. Check internet connection

### **Issue 4: "App not installed from Play Store"**

**Cause**: Installed via ADB

**Fix**:
1. Uninstall app completely
2. Install from Play Store using opt-in URL
3. Never use `adb install` for testing subscriptions

---

## 💡 Development Workflow

### **For UI Testing (Debug Mode)**

Use the Free plan or add mock purchase logic:

```typescript
// In SubscriptionPlansScreen.tsx, add before real purchase (line 302)
if (__DEV__) {
  Alert.alert(
    'Development Mode',
    'Subscriptions require release build. Test Free plan or build release APK.',
    [{ text: 'OK' }]
  );
  setPurchasing(null);
  return;
}
```

### **For Real Testing**

1. Build release APK/AAB
2. Upload to closed testing
3. Install from Play Store
4. Test real purchases

---

## 📋 Pre-Testing Checklist

Before testing subscriptions, ensure:

- [ ] Subscription `realyai_subscription_plans` is **Active**
- [ ] Base plans `base-plan-month` and `pro-plan01` are **Active**
- [ ] Pricing is set for at least India (₹5 and ₹10)
- [ ] Release APK/AAB is built and signed
- [ ] App is uploaded to **Closed testing** track
- [ ] Release is **approved** and **rolled out**
- [ ] Test account is added to **License testing**
- [ ] Test account is added to **Closed testing** testers
- [ ] Tester has opted in via the testing URL
- [ ] App is installed from **Play Store** (not ADB)
- [ ] Device is signed into Play Store with test account
- [ ] Package name is `com.realyai.app`

---

## 🎯 Quick Test Steps

1. **Build Release**:
   ```bash
   cd android && ./gradlew bundleRelease
   ```

2. **Upload to Play Console**:
   - Go to Closed testing → Create release
   - Upload AAB from `android/app/build/outputs/bundle/release/`

3. **Add Tester**:
   - Add your Gmail to License testing
   - Add your Gmail to Closed testing testers

4. **Install from Play Store**:
   - Use opt-in URL
   - Install from Play Store

5. **Test Purchase**:
   - Open app → Subscription Plans
   - Try subscribing to Basic or Pro
   - Should work without "SKU not found" error

---

## ✅ Success Indicators

You'll know it's working when:

1. ✅ No "SKU not found" error
2. ✅ Google Play purchase dialog appears
3. ✅ Correct price is shown (₹5 or ₹10)
4. ✅ Purchase completes successfully
5. ✅ Backend verifies purchase
6. ✅ Subscription is activated in app

---

## 🆘 Still Not Working?

### **Verify Subscription Status**

```bash
# Check if subscription is visible in Play Console API
# This requires API access - contact me if needed
```

### **Check Service Account Permissions**

Ensure your service account has:
- View financial data
- Manage orders and subscriptions

### **Wait for Propagation**

Sometimes changes take time:
- Subscription activation: 1-2 hours
- App release approval: 1-24 hours
- Tester access: Immediate to 1 hour

### **Contact Support**

If still failing after 24 hours:
1. Check Google Play Console for errors
2. Review release status
3. Verify all checklist items above

---

## 📝 Summary

**The "SKU not found" error in closed testing is usually caused by:**

1. ❌ Subscription not active in Play Console
2. ❌ Using debug build instead of release build
3. ❌ Not installing from Play Store
4. ❌ Base plans not configured with pricing

**Solution:**
1. ✅ Activate subscription in Play Console
2. ✅ Build release APK/AAB
3. ✅ Upload to closed testing
4. ✅ Install from Play Store
5. ✅ Test with license tester account

**Remember**: Google Play subscriptions ONLY work with release builds installed from Play Store!
