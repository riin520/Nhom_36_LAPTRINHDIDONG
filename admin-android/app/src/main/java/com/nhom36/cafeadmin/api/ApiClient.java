package com.nhom36.cafeadmin.api;

import com.google.gson.Gson;
import com.google.gson.JsonParser;
import com.nhom36.cafeadmin.BuildConfig;
import com.nhom36.cafeadmin.TokenStore;
import java.util.concurrent.TimeUnit;
import java.util.function.LongConsumer;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public final class ApiClient {
    private static ApiService service;
    private static volatile LongConsumer unauthorizedCallback;

    private ApiClient() {}

    public static synchronized void setOnUnauthorized(LongConsumer callback) { unauthorizedCallback = callback; }

    public static synchronized void clearOnUnauthorized(LongConsumer callback) {
        if (unauthorizedCallback == callback) unauthorizedCallback = null;
    }

    public static synchronized ApiService service() {
        if (service == null) {
            // Do not log request/response content, headers or URLs, even in debug builds.
            OkHttpClient client = new OkHttpClient.Builder()
                    .addInterceptor(ApiClient::checkSession)
                    .callTimeout(90, TimeUnit.SECONDS)
                    .readTimeout(90, TimeUnit.SECONDS)
                    .connectTimeout(90, TimeUnit.SECONDS)
                    .writeTimeout(90, TimeUnit.SECONDS)
                    .build();
            service = new Retrofit.Builder()
                    .baseUrl(BuildConfig.BASE_URL)
                    .addConverterFactory(GsonConverterFactory.create(new Gson()))
                    .callFactory(request -> client.newCall(withSession(request)))
                    .build()
                    .create(ApiService.class);
        }
        return service;
    }

    private static Request withSession(Request request) {
        String path = request.url().encodedPath();
        if (path.endsWith("/api/auth/dang-nhap") || path.endsWith("/health")) return request;
        TokenStore.Session session = TokenStore.getInstance().session();
        if (session.token.isEmpty()) return request;
        return request.newBuilder()
                .tag(TokenStore.Session.class, session)
                .header("Authorization", "Bearer " + session.token)
                .build();
    }

    private static Response checkSession(okhttp3.Interceptor.Chain chain) throws java.io.IOException {
        Request request = chain.request();
        TokenStore.Session session = request.tag(TokenStore.Session.class);
        if (session != null && !TokenStore.getInstance().isCurrent(session.generation)) {
            throw new java.io.IOException("Session changed");
        }
        Response response = chain.proceed(request);
        if (session != null && (response.code() == 401 || isLocked(response))) {
            long endedGeneration = TokenStore.getInstance().invalidate(session.generation);
            LongConsumer callback = unauthorizedCallback;
            if (endedGeneration >= 0 && callback != null) callback.accept(endedGeneration);
        }
        return response;
    }

    static boolean isLocked(Response response) {
        if (response.code() != 403) return false;
        try {
            return "TAI_KHOAN_BI_KHOA".equals(JsonParser.parseString(response.peekBody(8192).string())
                    .getAsJsonObject().getAsJsonObject("error").get("code").getAsString());
        } catch (java.io.IOException | RuntimeException malformed) {
            return false;
        }
    }
}
