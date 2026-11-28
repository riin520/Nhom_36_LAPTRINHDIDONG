package com.nhom36.cafeadmin.api;

import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;
import com.google.gson.Gson;
import com.nhom36.cafeadmin.BuildConfig;
import com.nhom36.cafeadmin.Log;
import com.nhom36.cafeadmin.TokenStore;
import java.util.concurrent.TimeUnit;
import okhttp3.OkHttpClient;
import okhttp3.logging.HttpLoggingInterceptor;

public final class ApiClient {

    private static ApiService service;
    private static OkHttpClient okHttpClient;
    private static Runnable unauthorizedCallback;

    private ApiClient() {}

    public static void setOnUnauthorized(Runnable callback) { unauthorizedCallback = callback; }

    public static OkHttpClient okHttpClient() {
        if (okHttpClient == null) {
            HttpLoggingInterceptor logging = new HttpLoggingInterceptor(msg -> Log.d("Http", msg));
            logging.setLevel(BuildConfig.DEBUG
                    ? HttpLoggingInterceptor.Level.BODY
                    : HttpLoggingInterceptor.Level.NONE);

            okHttpClient = new OkHttpClient.Builder()
                    .addInterceptor(new CheckAuth401())
                    .addInterceptor(new AddBearer())
                    .addInterceptor(logging)
                    .callTimeout(90, TimeUnit.SECONDS)
                    .readTimeout(90, TimeUnit.SECONDS)
                    .connectTimeout(90, TimeUnit.SECONDS)
                    .writeTimeout(90, TimeUnit.SECONDS)
                    .build();
        }
        return okHttpClient;
    }

    public static synchronized ApiService service() {
        if (service == null) {
            Retrofit retrofit = new Retrofit.Builder()
                    .baseUrl(BuildConfig.BASE_URL)
                    .addConverterFactory(GsonConverterFactory.create(new Gson()))
                    .client(okHttpClient())
                    .build();
            service = retrofit.create(ApiService.class);
        }
        return service;
    }

    private static final class AddBearer implements okhttp3.Interceptor {
        @Override
        public okhttp3.Response intercept(okhttp3.Interceptor.Chain chain) throws java.io.IOException {
            okhttp3.Request req = chain.request().newBuilder()
                    .header("Authorization", "Bearer " + TokenStore.getInstance().getToken())
                    .build();
            return chain.proceed(req);
        }
    }

    private static final class CheckAuth401 implements okhttp3.Interceptor {
        @Override
        public okhttp3.Response intercept(okhttp3.Interceptor.Chain chain) throws java.io.IOException {
            okhttp3.Response res = chain.proceed(chain.request());
            // Chỉ xử lý 401 của request có token. 401 khi đang đăng nhập (sai mật khẩu)
            // không được kích hoạt điều hướng.
            if (res.code() == 401 && !TokenStore.getInstance().getToken().isEmpty()) {
                Log.d("ApiClient", "401 - da xoa token va quay lai LoginActivity");
                TokenStore.getInstance().clear();
                Runnable cb = unauthorizedCallback;
                if (cb != null) cb.run();
            }
            return res;
        }
    }
}
