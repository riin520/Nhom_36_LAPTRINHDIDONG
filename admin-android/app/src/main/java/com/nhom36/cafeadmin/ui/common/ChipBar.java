package com.nhom36.cafeadmin.ui.common;

import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.view.View;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.nhom36.cafeadmin.ui.AdminUi;
import java.util.ArrayList;
import java.util.List;

/**
 * Hang nut loc dang "chip" cuon ngang; chi mot chip duoc chon tai mot thoi diem.
 */
public final class ChipBar {

    public interface Listener {
        void onChon(int index);
    }

    private final Context ctx;
    private final HorizontalScrollView scroll;
    private final List<TextView> chips = new ArrayList<>();
    private final Listener listener;
    private int chon;

    public ChipBar(Context ctx, String[] nhan, int chonBanDau, Listener listener) {
        this.ctx = ctx;
        this.listener = listener;
        this.chon = chonBanDau;
        scroll = new HorizontalScrollView(ctx);
        scroll.setHorizontalScrollBarEnabled(false);
        LinearLayout hang = new LinearLayout(ctx);
        hang.setOrientation(LinearLayout.HORIZONTAL);
        scroll.addView(hang);
        for (int i = 0; i < nhan.length; i++) {
            final int vitri = i;
            TextView chip = new TextView(ctx);
            chip.setText(nhan[i]);
            chip.setTextSize(13);
            chip.setPadding(AdminUi.dp(ctx, 14), AdminUi.dp(ctx, 7), AdminUi.dp(ctx, 14), AdminUi.dp(ctx, 7));
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
            p.rightMargin = AdminUi.dp(ctx, 8);
            chip.setLayoutParams(p);
            chip.setOnClickListener(v -> {
                if (vitri == this.chon) return;
                select(vitri);
                if (this.listener != null) this.listener.onChon(vitri);
            });
            chips.add(chip);
            hang.addView(chip);
        }
        capNhatGiaoDien();
    }

    public View view() {
        return scroll;
    }

    public int chon() {
        return chon;
    }

    /** Chon mot chip (khong goi listener). */
    public void select(int index) {
        if (index < 0 || index >= chips.size()) return;
        chon = index;
        capNhatGiaoDien();
    }

    public void setNhan(int index, String nhan) {
        if (index >= 0 && index < chips.size()) chips.get(index).setText(nhan);
    }

    private void capNhatGiaoDien() {
        for (int i = 0; i < chips.size(); i++) {
            TextView chip = chips.get(i);
            boolean dang = i == chon;
            GradientDrawable bg = new GradientDrawable();
            bg.setCornerRadius(AdminUi.dp(ctx, 18));
            bg.setColor(dang ? AdminUi.PRIMARY : Color.WHITE);
            bg.setStroke(AdminUi.dp(ctx, 1), dang ? AdminUi.PRIMARY : Color.rgb(205, 210, 218));
            chip.setBackground(bg);
            chip.setTextColor(dang ? Color.WHITE : AdminUi.TEXT);
        }
    }
}
