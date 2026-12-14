package com.nhom36.cafeadmin.ui.common;

import androidx.annotation.NonNull;
import androidx.fragment.app.Fragment;
import com.nhom36.cafeadmin.Log;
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

    private BranchRepo() {}

    public static List<AdminModels.ChiNhanh> cached() {
        return cache == null ? new ArrayList<AdminModels.ChiNhanh>() : cache;
    }

    public static void clear() {
        cache = null;
    }

    public static void set(List<AdminModels.ChiNhanh> list) {
        cache = list;
    }

    /** Ten chi nhanh theo id; chua tai thi tra "Chi nhanh #id". */
    public static String ten(Integer id) {
        if (id == null) return "Tất cả chi nhánh";
        if (cache != null) {
            for (AdminModels.ChiNhanh c : cache) {
                if (c.id == id) return c.ten;
            }
        }
        return "Chi nhánh #" + id;
    }

    /** Co cache thi tra ngay, chua co thi goi API. */
    public static void ensure(Done done) {
        if (cache != null) {
            done.onDone(cache, null);
            return;
        }
        refresh(done);
    }

    /** Nhu ensure nhung bo qua ket qua khi man hinh da bi huy. */
    public static void ensure(final Fragment owner, final Done done) {
        ensure((list, err) -> {
            if (owner.isAdded() && owner.getView() != null) done.onDone(list, err);
        });
    }

    public static void refresh(final Done done) {
        ApiClient.service().chiNhanhList().enqueue(new Callback<List<AdminModels.ChiNhanh>>() {
            @Override
            public void onResponse(@NonNull Call<List<AdminModels.ChiNhanh>> call,
                                   @NonNull Response<List<AdminModels.ChiNhanh>> r) {
                if (r.isSuccessful() && r.body() != null) {
                    cache = r.body();
                    done.onDone(cache, null);
                } else {
                    Log.d("BranchRepo", "loi HTTP " + r.code());
                    done.onDone(null, ApiErrors.tuPhanHoi(r));
                }
            }

            @Override
            public void onFailure(@NonNull Call<List<AdminModels.ChiNhanh>> call, @NonNull Throwable t) {
                done.onDone(null, ApiErrors.tuNgoaiLe(t));
            }
        });
    }
}
