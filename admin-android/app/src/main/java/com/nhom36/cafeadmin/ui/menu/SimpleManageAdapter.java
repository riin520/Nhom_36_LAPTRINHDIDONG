package com.nhom36.cafeadmin.ui.menu;

import android.graphics.Color;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;
import com.nhom36.cafeadmin.R;
import com.nhom36.cafeadmin.ui.AdminUi;
import java.util.ArrayList;
import java.util.List;

/**
 * Adapter dung chung cho Nhom mon, Nhom tuy chon, Tuy chon, Topping.
 */
public class SimpleManageAdapter<T> extends RecyclerView.Adapter<SimpleManageAdapter.VH> {

    public interface Binder<T> {
        String getTitle(T item);
        String getSubtitle(T item);
    }

    public interface Listener<T> {
        void onSua(T item);
        void onXoa(T item);
    }

    private final List<T> items = new ArrayList<>();
    private final boolean showEdit;
    private final boolean showDelete;
    private final Binder<T> binder;
    private final Listener<T> listener;

    public SimpleManageAdapter(boolean showEdit, boolean showDelete, Binder<T> binder, Listener<T> listener) {
        this.showEdit = showEdit;
        this.showDelete = showDelete;
        this.binder = binder;
        this.listener = listener;
    }

    public void submit(List<T> list) {
        items.clear();
        if (list != null) items.addAll(list);
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View v = LayoutInflater.from(parent.getContext()).inflate(R.layout.item_simple_manage, parent, false);
        return new VH(v);
    }

    @Override
    public void onBindViewHolder(@NonNull VH h, int position) {
        T item = items.get(position);
        h.tvTen.setText(binder.getTitle(item));
        h.tvPhu.setText(binder.getSubtitle(item));
        h.btnSua.setVisibility(showEdit ? View.VISIBLE : View.GONE);
        h.btnSua.setOnClickListener(v -> listener.onSua(item));
        h.btnXoa.setVisibility(showDelete ? View.VISIBLE : View.GONE);
        h.btnXoa.setOnClickListener(v -> listener.onXoa(item));
    }

    @Override
    public int getItemCount() {
        return items.size();
    }

    static class VH extends RecyclerView.ViewHolder {
        final TextView tvTen;
        final TextView tvPhu;
        final Button btnSua;
        final Button btnXoa;

        VH(@NonNull View itemView) {
            super(itemView);
            tvTen = itemView.findViewById(R.id.tv_ten);
            tvPhu = itemView.findViewById(R.id.tv_phu);
            btnSua = itemView.findViewById(R.id.btn_sua);
            btnXoa = itemView.findViewById(R.id.btn_xoa);
            itemView.setBackground(AdminUi.panel(itemView.getContext(), Color.WHITE));
            AdminUi.styleButton(btnSua, AdminUi.NUT_VIEN);
            AdminUi.styleButton(btnXoa, AdminUi.NUT_CANH_BAO);
        }
    }
}
