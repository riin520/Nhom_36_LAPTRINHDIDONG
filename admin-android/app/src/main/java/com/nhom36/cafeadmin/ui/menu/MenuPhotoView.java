package com.nhom36.cafeadmin.ui.menu;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Handler;
import android.os.Looper;
import android.util.AttributeSet;
import android.util.LruCache;
import androidx.appcompat.widget.AppCompatImageView;
import com.nhom36.cafeadmin.ui.AdminUi;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.TimeUnit;
import okhttp3.Call;
import okhttp3.Callback;
import okhttp3.HttpUrl;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.ResponseBody;

/** Loads only the existing public image URL, independently of the authenticated API client. */
public final class MenuPhotoView extends AppCompatImageView {
    private static final int MAX_BYTES = 4 * 1024 * 1024;
    private static final int MAX_SIDE = 640;
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final OkHttpClient PHOTOS = new OkHttpClient.Builder()
            .callTimeout(12, TimeUnit.SECONDS).build();
    private static final LruCache<HttpUrl, Bitmap> CACHE = new LruCache<HttpUrl, Bitmap>(6 * 1024 * 1024) {
        @Override protected int sizeOf(HttpUrl url, Bitmap image) { return image.getAllocationByteCount(); }
    };

    private HttpUrl url;
    private Call request;
    private final Runnable start = this::load;

    public MenuPhotoView(Context context, AttributeSet attrs) {
        super(context, attrs);
        setBackground(AdminUi.panel(context, AdminUi.BG));
        setClipToOutline(true);
        placeholder();
    }

    public void showUrl(String value, boolean preview) {
        cancel();
        url = value == null ? null : HttpUrl.parse(value.trim());
        if (url != null && (!url.username().isEmpty() || !url.password().isEmpty())) url = null;
        placeholder();
        if (preview && isAttachedToWindow()) MAIN.postDelayed(start, 350);
        else load();
    }

    @Override protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        load();
    }

    @Override protected void onDetachedFromWindow() {
        cancel();
        super.onDetachedFromWindow();
    }

    private void cancel() {
        MAIN.removeCallbacks(start);
        if (request != null) request.cancel();
        request = null;
    }

    private void placeholder() {
        setScaleType(ScaleType.CENTER_INSIDE);
        setImageResource(android.R.drawable.ic_menu_gallery);
        setImageTintList(ColorStateList.valueOf(AdminUi.MUTED));
    }

    private void showPhoto(Bitmap photo) {
        setScaleType(ScaleType.CENTER_CROP);
        setImageTintList(null);
        setImageBitmap(photo);
    }

    private void load() {
        if (!isAttachedToWindow() || url == null || request != null) return;
        HttpUrl target = url;
        Bitmap cached = CACHE.get(target);
        if (cached != null) {
            showPhoto(cached);
            return;
        }
        request = PHOTOS.newCall(new Request.Builder().url(target).build());
        request.enqueue(new Callback() {
            @Override public void onFailure(Call call, IOException failure) {
                complete(call, null);
            }

            @Override public void onResponse(Call call, Response response) {
                Bitmap photo = null;
                try (Response closed = response) {
                    ResponseBody body = closed.body();
                    if (closed.isSuccessful() && body != null && !call.isCanceled()) {
                        photo = thumbnail(body);
                        if (photo != null) CACHE.put(target, photo);
                    }
                } catch (IOException ignored) {
                    // Keep the placeholder for unavailable or invalid photos.
                }
                complete(call, photo);
            }
        });
    }

    private void complete(Call call, Bitmap photo) {
        MAIN.post(() -> {
            if (request != call || !isAttachedToWindow()) return;
            request = null;
            if (photo != null) showPhoto(photo);
        });
    }

    private static Bitmap thumbnail(ResponseBody body) throws IOException {
        if (body.contentLength() > MAX_BYTES) return null;
        byte[] data;
        try (InputStream input = body.byteStream(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = input.read(buffer)) != -1) {
                if (output.size() + count > MAX_BYTES) return null;
                output.write(buffer, 0, count);
            }
            data = output.toByteArray();
        }
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(data, 0, data.length, options);
        if (options.outWidth <= 0 || options.outHeight <= 0) return null;
        int largestSide = Math.max(options.outWidth, options.outHeight);
        options.inSampleSize = 1;
        while (largestSide / options.inSampleSize > MAX_SIDE) options.inSampleSize *= 2;
        options.inJustDecodeBounds = false;
        return BitmapFactory.decodeByteArray(data, 0, data.length, options);
    }
}
