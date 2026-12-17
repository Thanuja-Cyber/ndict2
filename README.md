# ND ICT HUB — Android Mobile App (APK Project)

A lightweight, offline-first **Glassmorphism (Black & Dark Blue)** Android application for practical ICT coding (**Python, HTML, CSS, PHP, Pascal, SQL**) with bilingual **Sinhala / English** support.

## Features
- **Animated Welcome Screen** featuring the ND ICT HUB founder portrait and glass halo effects.
- **Mandatory Username Gate** on first launch (personalized greeting requires a username).
- **Dynamic Time-Based Greeting** (`Good Morning`, `Good Afternoon`, `Good Evening`, `Good Night` + Sinhala equivalents) with matching sky visuals (Morning Sun, Afternoon Sun, Evening Sunset, Night Moon).
- **Bilingual Switcher (`EN / සිං`)** to switch the entire interface smoothly between English and Sinhala.
- **6 Separate Practical Coding Labs** (with editor, quick symbol bar, starter samples, and instant result output):
  - **Python Lab** (`print`, loops, functions, `input()` modal)
  - **HTML Lab** (live browser preview)
  - **CSS Lab** (dual CSS + HTML editor with live preview)
  - **PHP Lab** (`echo`, variables, arrays, `foreach`, functions)
  - **Pascal Lab** (O/L & A/L ICT compatible: `program`, `var`, `writeln`, `readln`, `for/while/repeat`, `procedure/function`)
  - **SQL Lab** (offline SQLite-style practice: `CREATE TABLE`, `INSERT`, `SELECT`, `WHERE`, `ORDER BY`, `UPDATE`, `DELETE`)
- **Local language marks** for Python, HTML5, CSS3, PHP, Pascal and SQL; no network required.
- **Smoother tab transitions** with GPU-friendly transforms and reduced-motion support.

## System Requirements
- **Android Version**: Android 5.0.2+ (API 21+)
- **RAM**: Smooth on 1GB+ RAM devices (hardware-accelerated single WebView, zero heavy frameworks)
- **Architecture**: Universal 32-bit & 64-bit (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`)

---

## How to Build & Deploy the APK

### Option 1: Build APK Online for Free via GitHub Actions (No Android Studio Required)
1. Create a new repository on [GitHub](https://github.com).
2. Upload all files from this `nd-ict-hub-android` folder to the repository.
3. Open the **Actions** tab in your GitHub repository.
4. Wait ~2 minutes for **Build ND ICT HUB Android APK** to finish (or click **Run workflow**).
5. Download **ND-ICT-HUB-debug-apk** from **Artifacts**, extract `app-debug.apk`, copy it to your Android phone, and install it.

### Option 2: Build Locally with Android Studio
1. Install [Android Studio](https://developer.android.com/studio).
2. Open the `nd-ict-hub-android` folder in Android Studio.
3. Wait for Gradle sync to complete (uses Android Gradle Plugin `8.2.2`, `compileSdk 34`, `minSdk 21`).
4. Go to **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
5. Find your APK at:
   `app/build/outputs/apk/debug/app-debug.apk`
6. For a signed Play Store / release APK, use **Build > Generate Signed Bundle / APK...** and select **APK**.
