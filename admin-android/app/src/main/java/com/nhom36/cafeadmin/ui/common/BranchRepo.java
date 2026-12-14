package com.nhom36.cafeadmin.ui.common;

import androidx.annotation.NonNull;
import androidx.fragment.app.Fragment;
import com.nhom36.cafeadmin.TokenStore;
import android.view.View;
import java.util.Collections;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.ApiClient;
import java.util.ArrayList;
import java.util.List;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Danh sach chi nhanh lay tu GET /api/chi-nhanh, nho trong bo nho de cac man hinh dung chung
 * (chon chi nhanh, hien ten chi nhanh, pham vi khuyen mai...).
 */
public final class BranchRepo {

    public interface Done {
        /** list != null khi thanh cong, nguoc lai err != null. */
        void onDone(List<AdminModels.ChiNhanh> list, ApiErrors.Err err);
    }

    private static List<AdminModels.ChiNhanh> cache;
    private static long cacheGeneration = -1;
    private static long requestSequence;
    private static long cachedSequence;

    private static synchronized List<AdminModels.ChiNhanh> currentCache() {
        return TokenStore.getInstance().isCurrent(cacheGeneration) ? cache : null;
    }

    private BranchRepo() {}

    public static List<AdminModels.ChiNhanh> cached() {
        List<AdminModels.ChiNhanh> current = currentCache();
        return current == null ? Collections.emptyList() : current;
    }

    public static synchronized void clear() {
        cache = null;
        cachedSequence = ++requestSequence;
    }

    private static synchronized long nextRequest() {
        return ++requestSequence;
    }

    private static synchronized void remember(long generation, long sequence, List<AdminModels.ChiNhanh> list) {
        if (!TokenStore.getInstance().isCurrent(generation) || sequence < cachedSequence) return;
        cache = list;
        cacheGeneration = generation;
        cachedSequence = sequence;
    }

    /** Ten chi nhanh theo id; chua tai thi tra "Chi nhanh #id". */
    public static String ten(Integer id) {
        if (id == null) return "Tất cả chi nhánh";
        for (AdminModels.ChiNhanh c : cached()) {
            if (c.id == id) return c.ten;
        }
        return "Chi nhánh #" + id;
    }

    /** Co cache thi tra ngay, chua co thi goi API. */
    public static void ensure(Done done) {
        List<AdminModels.ChiNhanh> list = currentCache();
        if (list != null) {
            done.onDone(list, null);
            return;
        }
        refresh(done);
    }

    /** Nhu ensure nhung bo qua ket qua khi man hinh da bi huy. */
    public static void ensure(final Fragment owner, final Done done) {
        ensure(forView(owner, done));
    }

    public static void refresh(Fragment owner, Done done) {
        refresh(forView(owner, done));
    }

    private static Done forView(Fragment owner, Done done) {
        View view = owner.getView();
        long generation = TokenStore.getInstance().session().generation;
        return (list, err) -> {
            if (owner.isAdded() && view != null && owner.getView() == view
                    && TokenStore.getInstance().isCurrent(generation)) done.onDone(list, err);
        };
    }

    public static Call<List<AdminModels.ChiNhanh>> refresh(final Done done) {
        long generation = TokenStore.getInstance().session().generation;
        long sequence = nextRequest();
        Call<List<AdminModels.ChiNhanh>> request = ApiClient.service().chiNhanhList();
        request.enqueue(new Callback<List<AdminModels.ChiNhanh>>() {
            @Override
            public void onResponse(@NonNull Call<List<AdminModels.ChiNhanh>> call,
                                   @NonNull Response<List<AdminModels.ChiNhanh>> r) {
                if (call.isCanceled() || !TokenStore.getInstance().isCurrent(generation)) return;
                if (r.isSuccessful() && r.body() != null) {
                    List<AdminModels.ChiNhanh> list = Collections.unmodifiableList(new ArrayList<>(r.body()));
                    remember(generation, sequence, list);
                    done.onDone(list, null);
                } else {
                    done.onDone(null, ApiErrors.tuPhanHoi(r));
                }
            }

            @Override
            public void onFailure(@NonNull Call<List<AdminModels.ChiNhanh>> call, @NonNull Throwable t) {
                if (!call.isCanceled() && TokenStore.getInstance().isCurrent(generation)) {
                    done.onDone(null, ApiErrors.tuNgoaiLe(t));
                }
            }
        });
        return request;
    }
}
