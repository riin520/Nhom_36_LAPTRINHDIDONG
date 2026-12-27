package com.nhom36.cafeadmin.ui.menu;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;
import com.nhom36.cafeadmin.R;
import com.nhom36.cafeadmin.api.MenuModels;
import com.nhom36.cafeadmin.ui.AdminUi;
import com.nhom36.cafeadmin.ui.common.Fmt;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class MonManageAdapter extends RecyclerView.Adapter<MonManageAdapter.MonVH> {

    public interface Listener {
        void onGan(MenuModels.MonItem item);
        void onSua(MenuModels.MonItem item);
        void onXoa(MenuModels.MonItem item);
        void onHetHang(MenuModels.MonItem item);
        void onGia(MenuModels.MonItem item);
    }

    private final List<MenuModels.MonItem> items = new ArrayList<>();
    private final Map<Integer, String> nhomNames = new HashMap<>();
    private final boolean isChuChuoi;
    private final Listener listener;

    public MonManageAdapter(boolean isChuChuoi, Listener listener) {
        this.isChuChuoi = isChuChuoi;
        this.listener = listener;
    }

    public void submit(List<MenuModels.MonItem> list, List<MenuModels.NhomMonItem> nhoms) {
        items.clear();
        if (list != null) items.addAll(list);
        nhomNames.clear();
        if (nhoms != null) {
            for (MenuModels.NhomMonItem n : nhoms) nhomNames.put(n.id, n.ten);
        }
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public MonVH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View v = LayoutInflater.from(parent.getContext()).inflate(R.layout.item_mon_manage, parent, false);
        return new MonVH(v);
    }

    @Override
    public void onBindViewHolder(@NonNull MonVH h, int position) {
        MenuModels.MonItem item = items.get(position);
        h.tvTen.setText(item.ten);
        boolean het = Boolean.TRUE.equals(item.hetHang);
        if (item.dangBan && item.giaCoBan == null) {
            h.tvTrangThai.setText("Chưa cấu hình");
            h.tvTrangThai.setTextColor(AdminUi.WARN);
        } else if (item.dangBan && het) {
            h.tvTrangThai.setText("Hết hàng");
            h.tvTrangThai.setTextColor(AdminUi.WARN);
        } else if (item.dangBan) {
            h.tvTrangThai.setText("Đang bán");
            h.tvTrangThai.setTextColor(AdminUi.OK);
        } else {
            h.tvTrangThai.setText("Ngừng bán");
            h.tvTrangThai.setTextColor(AdminUi.ERROR);
        }
        String nhom = nhomNames.get(item.nhomMonId);
        String gia = item.giaCoBan == null ? "" : " · " + Fmt.tien(item.giaCoBan);
        h.tvPhu.setText("Nhóm: " + (nhom == null ? "#" + item.nhomMonId : nhom) + gia);
        h.anh.showUrl(item.anhUrl, false);

        h.btnHetHang.setEnabled(item.giaCoBan != null);
        h.btnGia.setVisibility(isChuChuoi ? View.VISIBLE : View.GONE);
        h.btnGia.setOnClickListener(v -> listener.onGia(item));
        h.btnGan.setVisibility(isChuChuoi ? View.VISIBLE : View.GONE);
        h.btnSua.setVisibility(isChuChuoi ? View.VISIBLE : View.GONE);
        h.btnHetHang.setText(het ? "Có hàng" : "Báo hết");
        h.btnHetHang.setAlpha(item.giaCoBan == null ? 0.55f : 1f);
        h.btnHetHang.setOnClickListener(v -> listener.onHetHang(item));
        h.btnGan.setOnClickListener(v -> listener.onGan(item));
        h.btnSua.setOnClickListener(v -> listener.onSua(item));
        h.btnXoa.setVisibility(isChuChuoi ? View.VISIBLE : View.GONE);
        h.btnXoa.setOnClickListener(v -> listener.onXoa(item));
    }

    @Override
    public void onViewRecycled(@NonNull MonVH holder) {
        holder.anh.showUrl(null, false);
        super.onViewRecycled(holder);
    }

    @Override
    public int getItemCount() {
        return items.size();
    }

    static class MonVH extends RecyclerView.ViewHolder {
        final TextView tvTen;
        final TextView tvTrangThai;
        final TextView tvPhu;
        final MenuPhotoView anh;
        final Button btnHetHang;
        final Button btnGan;
        final Button btnSua;
        final Button btnXoa;
        final Button btnGia;

        MonVH(@NonNull View itemView) {
            super(itemView);
            tvTen = itemView.findViewById(R.id.tv_ten);
            tvTrangThai = itemView.findViewById(R.id.tv_trang_thai);
            tvPhu = itemView.findViewById(R.id.tv_phu);
            anh = itemView.findViewById(R.id.anh_mon);
            btnHetHang = itemView.findViewById(R.id.btn_het_hang);
            btnGan = itemView.findViewById(R.id.btn_gan);
            btnSua = itemView.findViewById(R.id.btn_sua);
            btnXoa = itemView.findViewById(R.id.btn_xoa);
            btnGia = itemView.findViewById(R.id.btn_gia);
        }
    }
}
