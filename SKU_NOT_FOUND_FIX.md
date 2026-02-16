# 🔧 Fix: SKU Not Found Error

## ❌ Problem
When clicking "Subscribe Now", you get: **"SKU not found"** error

## 🎯 Root Cause
The app can't find the subscription product `realyai_subscription_plans` in Google Play because:
1. The product needs to be **published** in Google Play Console
2. The app needs to be **signed with release key** (not debug key)
3. The product might not be available in your test account's country

## ✅ Solutions

### **Solution 1: Publish the Subscription (Required)**

1. **Go to Google Play Console**
   - Navigate to: Monetize with Play → Subscriptions
   - Click on: `RealYAI_Subscription`

2. **Check Base Plan Status**
   - Ensure `base-plan-month` is **Active**
   - Ensure `pro-plan01` is **Active**

3. **Add Pricing** (if not done):
   - Click on each base plan
   - Add prices for your target countries
   - At minimum, add price for India (₹)
   - Save changes

4. **Activate the Subscription**:
   - Make sure the subscription is **Active** (not Draft)
   - May need to publish your app first

### **Solution 2: Use Release Build**

The subscription products are only available in **release builds**, not debug builds.

#### **Build Release APK:**

```bash
cd C:\Aaa\work\Realyai\realYAI\android
./gradlew assembleRelease
```

#### **Install Release APK:**

```bash
adb install app/build/outputs/apk/release/app-release.apk
```

**Note**: You need to sign the APK with your release keystore.

### **Solution 3: Add License Testers**

1. **Go to Google Play Console**
   - Setup → License testing

2. **Add Test Accounts**:
   - Add your Gmail account
   - Add any other test accounts

3. **Set Testing Track**:
   - Use Internal Testing or Closed Testing
   - Upload a signed APK/AAB
   - Add testers to the track

### **Solution 4: Check App Signing**

1. **Verify Package Name**:
   - Must be exactly: `com.realyai.app`
   - Check in `android/app/build.gradle`

2. **Verify App Signature**:
   - The APK must be signed with the same key as uploaded to Play Console
   - Debug builds won't work with real subscriptions

### **Solution 5: Test with Static Response (Temporary)**

For development/testing, you can temporarily bypass Google Play:

```typescript
// In SubscriptionPlansScreen.tsx
const handlePurchase = async (plan: SubscriptionPlan) => {
  // ... existing code ...
  
  if (plan.id === 'free' || plan.productId === 'free') {
    // Free plan activation - this works
    // ... existing code ...
    return;
  }

  // FOR TESTING ONLY - Remove in production!
  if (__DEV__) {
    Alert.alert(
      'Development Mode',
      'Subscription purchases require a release build. Would you like to simulate a successful purchase for testing?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Simulate Purchase',
          onPress: async () => {
            try {
              setPurchasing(plan.id);
              // Simulate successful purchase
              const mockPurchaseToken = `mock_token_${Date.now()}`;
              const verificationResult = await apiService.verifyGooglePlayPurchase({
                packageName: 'com.realyai.app',
                productId: plan.productId,
                purchaseToken: mockPurchaseToken,
                subscriptionPlanId: plan.id,
              });
              
              if (verificationResult.success) {
                Alert.alert('Success', 'Test subscription activated!');
              }
            } catch (error) {
              Alert.alert('Error', 'Test purchase failed');
            } finally {
              setPurchasing(null);
            }
          },
        },
      ]
    );
    return;
  }

  // Real purchase code...
  if (!connected) {
    Alert.alert('Error', 'Not connected to Play Store. Please try again.');
    return;
  }

  // ... rest of purchase code ...
};
```

## 🎯 Recommended Approach

### **For Development/Testing:**

1. ✅ Test **Free Plan** activation (works in debug mode)
2. ✅ Use the mock purchase code above for UI testing
3. ✅ Test backend verification with mock tokens

### **For Production/Real Testing:**

1. ✅ Build **release APK** with proper signing
2. ✅ Upload to **Internal Testing** track in Play Console
3. ✅ Add yourself as a tester
4. ✅ Install from Play Store (Internal Testing)
5. ✅ Test real purchases

## 📋 Checklist

Before testing subscriptions, ensure:

- [ ] Subscription `realyai_subscription_plans` is **Active** in Play Console
- [ ] Base plans `base-plan-month` and `pro-plan01` are **Active**
- [ ] Prices are set for at least one country
- [ ] App is built in **release mode** (not debug)
- [ ] APK is signed with **release keystore**
- [ ] Package name is `com.realyai.app`
- [ ] Test account is added to License testing
- [ ] App is uploaded to a testing track (Internal/Closed)

## 🔍 Debugging

### **Check Logs:**

```typescript
// Add this before requestPurchase
console.log('🛒 Attempting purchase:', {
  productId: plan.productId,
  offerToken: plan.offerToken,
  connected,
  __DEV__,
});
```

### **Common Error Messages:**

| Error | Cause | Solution |
|-------|-------|----------|
| SKU not found | Product not in Play Console | Publish subscription |
| Not connected | No Play Store connection | Check internet, Play Store app |
| Item unavailable | Wrong build type | Use release build |
| Authentication required | Not signed in | Sign in to Play Store |

## 💡 Quick Fix for Testing

**Use Free Plan for now:**
- Free plan doesn't require Google Play
- Tests the entire flow except payment
- Verifies backend integration
- Tests UI and navigation

Then when ready:
1. Build release APK
2. Upload to Internal Testing
3. Test real subscriptions

---

## ✅ Summary

**The "SKU not found" error is normal in debug mode!**

**Solutions:**
1. For testing UI: Use Free Plan or mock purchases
2. For real testing: Build release APK and use Internal Testing
3. For production: Publish app and subscriptions

**The subscription setup in your code is correct!** The issue is just that Google Play subscriptions require a release build.
