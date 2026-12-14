package com.nhom36.cafeadmin.ui.common;

import androidx.fragment.app.Fragment;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Callback an toan cho Fragment: bo qua ket qua neu request bi huy hoac man hinh da bi huy
 * (tranh crash khi nguoi dung chuyen man hinh / xoay may luc dang cho server).
 */
public abstract class Net<T> implements Callback<T> {

    private final Fragment owner;

    protected Net(Fragment owner) {
        this.owner = owner;
    }

    @Override
    public final void onResponse(Call<T> call, Response<T> response) {
        if (call.isCanceled() || !owner.isAdded() || owner.getView() == null) return;
        if (response.isSuccessful()) {
            ok(response.body());
        } else {
            loi(ApiErrors.tuPhanHoi(response));
        }
    }

    @Override
    public final void onFailure(Call<T> call, Throwable t) {
        if (call.isCanceled() || !owner.isAdded() || owner.getView() == null) return;
        loi(ApiErrors.tuNgoaiLe(t));
    }

    /** Thanh cong. body co the null voi phan hoi 204 (Call<Void>). */
    protected abstract void ok(T body);

    /** That bai: loi server (http > 0) hoac loi mang (http == 0). */
    protected abstract void loi(ApiErrors.Err e);
}
