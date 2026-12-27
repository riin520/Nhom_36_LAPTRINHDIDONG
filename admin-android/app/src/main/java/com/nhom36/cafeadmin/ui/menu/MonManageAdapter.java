package com.nhom36.cafeadmin.ui.menu;

import android.graphics.Color;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageButton;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.appcompat.widget.PopupMenu;
import androidx.core.view.MenuCompat;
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
        h.dismissActions();
        MenuModels.MonItem item = items.get(position);
        h.tvTen.setText(item.ten);
        boolean het = Boolean.TRUE.equals(item.hetHang);
        if (item.dangBan && item.giaCoBan == null) {
            h.tvTrangThai.setText("Chưa cấu hình");
            AdminUi.styleBadge(h.tvTrangThai, AdminUi.WARN);
        } else if (item.dangBan && het) {
            h.tvTrangThai.setText("Hết hàng");
            AdminUi.styleBadge(h.tvTrangThai, AdminUi.WARN);
        } else if (item.dangBan) {
            h.tvTrangThai.setText("Đang bán");
            AdminUi.styleBadge(h.tvTrangThai, AdminUi.OK);
        } else {
            h.tvTrangThai.setText("Ngừng bán");
            AdminUi.styleBadge(h.tvTrangThai, AdminUi.ERROR);
        }
        String nhom = nhomNames.get(item.nhomMonId);
        h.tvPhu.setText(nhom == null ? "#" + item.nhomMonId : nhom);
        h.tvGia.setText(item.giaCoBan == null
                ? h.itemView.getContext().getString(R.string.mon_chua_co_gia) : Fmt.tien(item.giaCoBan));
        h.anh.showUrl(item.anhUrl, false);

        h.actions.setVisibility(isChuChuoi ? View.VISIBLE : View.GONE);
        h.actions.setOnClickListener(isChuChuoi ? view -> showActions(h, item) : null);
    }

    private void showActions(MonVH holder, MenuModels.MonItem item) {
        if (!isChuChuoi || holder.popup != null) return;

        PopupMenu popup = new PopupMenu(holder.actions.getContext(), holder.actions,
                Gravity.END, 0, R.style.Widget_CafeAdmin_MonActionsPopup);
        popup.inflate(R.menu.menu_mon_actions);
        popup.setForceShowIcon(true);
        MenuCompat.setGroupDividerEnabled(popup.getMenu(), true);

        SpannableString deleteLabel = new SpannableString(holder.actions.getContext()
                .getString(R.string.mon_action_delete));
        deleteLabel.setSpan(new ForegroundColorSpan(holder.actions.getContext()
                .getColor(R.color.colorError)), 0, deleteLabel.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        popup.getMenu().findItem(R.id.mon_action_delete).setTitle(deleteLabel);

        popup.setOnMenuItemClickListener(action -> {
            int id = action.getItemId();
            if (id == R.id.mon_action_assign) listener.onGan(item);
            else if (id == R.id.mon_action_edit) listener.onSua(item);
            else if (id == R.id.mon_action_price) listener.onGia(item);
            else if (id == R.id.mon_action_delete) listener.onXoa(item);
            else return false;
            return true;
        });
        popup.setOnDismissListener(dismissed -> holder.popup = null);
        holder.popup = popup;
        popup.show();
    }

    @Override
    public void onViewRecycled(@NonNull MonVH holder) {
        holder.dismissActions();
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
        final TextView tvGia;
        final MenuPhotoView anh;
        final ImageButton actions;
        PopupMenu popup;

        MonVH(@NonNull View itemView) {
            super(itemView);
            tvTen = itemView.findViewById(R.id.tv_ten);
            tvTrangThai = itemView.findViewById(R.id.tv_trang_thai);
            tvPhu = itemView.findViewById(R.id.tv_phu);
            tvGia = itemView.findViewById(R.id.tv_gia_mon);
            anh = itemView.findViewById(R.id.anh_mon);
            actions = itemView.findViewById(R.id.mon_card_actions);
            itemView.setBackground(AdminUi.panel(itemView.getContext(), Color.WHITE));
        }

        void dismissActions() {
            if (popup != null) popup.dismiss();
        }
    }
}
