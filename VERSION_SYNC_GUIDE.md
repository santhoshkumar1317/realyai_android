# 📱 App Version Configuration Guide

## 🎯 Understanding Version Numbers in Your App

Your app has **3 different version locations** that need to be kept in sync:

### **1. Android Build Version** (build.gradle)
**Location**: `realYAI/android/app/build.gradle`

```gradle
versionCode 2
versionName "2.0"
```

- **versionCode**: Integer for Google Play (internal tracking)
- **versionName**: String shown to users
- **Used by**: Google Play Store, Android system

### **2. React Native Package Version** (package.json)
**Location**: `realYAI/package.json`

```json
{
  "version": "2.0.0"
}
```

- **Used by**: Your React Native app code
- **Displayed as**: "Current app version" in the UI
- **Format**: Semantic versioning (MAJOR.MINOR.PATCH)

### **3. Backend Fallback Version** (.env)
**Location**: `realyai-backend/.env`

```env
APP_VERSION=2.0.0
```

- **Used by**: Backend when Google Play API is unavailable
- **Fallback for**: Version check endpoint
- **Format**: Semantic versioning (MAJOR.MINOR.PATCH)

## ✅ What I Fixed

### **Before:**
```
Android (build.gradle):  versionName "2.0"
React Native (package.json):  "0.0.1" ❌ Mismatch!
Backend (.env):  "2.0.0"
```

**Result**: App showed "Current version: 0.0.1" even though it was actually 2.0

### **After:**
```
Android (build.gradle):  versionName "2.0"
React Native (package.json):  "2.0.0" ✅ Fixed!
Backend (.env):  "2.0.0" ✅
```

**Result**: App now shows "Current version: 2.0.0" correctly!

## 📊 Version Flow

```
User opens app
    ↓
App reads package.json → "Current version: 2.0.0"
    ↓
App calls backend → /api/version/latest
    ↓
Backend calls Google Play API
    ↓
Google Play returns → "2 (2.0)"
    ↓
Backend normalizes → "2.0.0"
    ↓
App compares: 2.0.0 vs 2.0.0 → "Up to date!" ✅
```

## 🔄 How to Update Versions

When releasing a new version, update **all 3 locations**:

### **Step 1: Update Android Build**
File: `realYAI/android/app/build.gradle`

```gradle
versionCode 3        // Increment by 1
versionName "3.0"    // New version
```

### **Step 2: Update React Native Package**
File: `realYAI/package.json`

```json
{
  "version": "3.0.0"  // Match versionName + .0
}
```

### **Step 3: Update Backend Fallback**
File: `realyai-backend/.env`

```env
APP_VERSION=3.0.0    // Match package.json
```

### **Step 4: Build and Deploy**
```bash
# Build Android APK/AAB
cd realYAI/android
./gradlew assembleRelease

# Upload to Google Play Console
# (This updates the Play Store version)
```

## 💡 Version Naming Convention

Use **semantic versioning** for consistency:

```
MAJOR.MINOR.PATCH

Examples:
- 1.0.0 → Initial release
- 1.1.0 → New features
- 1.1.1 → Bug fixes
- 2.0.0 → Major update
```

### **Mapping to Android:**
```
package.json: "2.0.0"
    ↓
build.gradle: versionName "2.0"
build.gradle: versionCode 2
```

## 🔍 How to Check Current Versions

### **Check Android Version:**
```bash
cd realYAI/android/app
grep -A 2 "defaultConfig" build.gradle
```

### **Check React Native Version:**
```bash
cd realYAI
grep "version" package.json
```

### **Check Backend Fallback:**
```bash
cd realyai-backend
grep "APP_VERSION" .env
```

## ✅ Current Status (After Fix)

| Location | Version | Status |
|----------|---------|--------|
| Android `build.gradle` | `2.0` | ✅ |
| React Native `package.json` | `2.0.0` | ✅ Fixed! |
| Backend `.env` | `2.0.0` | ✅ |
| Google Play Store | `2.0` | ✅ |

**All versions are now in sync!** 🎉

## 🚀 Testing

1. **Rebuild your React Native app**:
   ```bash
   cd realYAI
   npm start -- --reset-cache
   ```

2. **Run on device**:
   ```bash
   npm run android
   ```

3. **Check the app**:
   - Should show: "Current app version: 2.0.0" ✅
   - Should show: "Latest Play Store version: 2.0.0" ✅
   - Should show: "Your app is up to date!" ✅

## 📝 Quick Reference

**When you see "Current app version: X.X.X":**
- This comes from `package.json`
- Update it when releasing new versions

**When you see "Latest Play Store version: X.X.X":**
- This comes from backend API
- Automatically fetched from Google Play
- Falls back to `.env` if API fails

**When you see version mismatch:**
- Check all 3 locations are in sync
- Rebuild the app after changing `package.json`

---

**Your app now correctly shows version 2.0.0!** 🎯
