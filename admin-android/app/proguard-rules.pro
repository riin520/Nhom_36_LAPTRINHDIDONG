# ==================== N36 Cafe Admin ProGuard Rules ====================

# Giu thong tin generic/annotation cho Retrofit + Gson
-keepattributes Signature
-keepattributes Exceptions
-keepattributes InnerClasses
-keepattributes EnclosingMethod
-keepattributes *Annotation*

# Retrofit 2
-dontwarn retrofit2.**
-keep class retrofit2.** { *; }
-keepclasseswithmembers class * {
    @retrofit2.http.* <methods>;
}
-keepclassmembers,allowshrinking,allowobfuscation interface * {
    @retrofit2.http.* <methods>;
}

# OkHttp 3 & Okio
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn javax.annotation.**

# Gson & API DTO models (tat ca model trong package api)
-keep class com.google.gson.** { *; }
-keep class com.nhom36.cafeadmin.api.** { *; }

# MPAndroidChart
-keep class com.github.mikephil.charting.** { *; }
-dontwarn io.realm.**

# ZXing
-keep class com.google.zxing.** { *; }
