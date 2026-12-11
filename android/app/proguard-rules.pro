# Hitung Ceria — aturan ProGuard/R8 untuk rilis
-keep class id.hitungceria.app.** { *; }
-keep class com.getcapacitor.** { *; }
-keepattributes *Annotation*
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
# WebView bridge Capacitor
-keepclassmembers class * { public *; }
-dontwarn org.apache.commons.**
