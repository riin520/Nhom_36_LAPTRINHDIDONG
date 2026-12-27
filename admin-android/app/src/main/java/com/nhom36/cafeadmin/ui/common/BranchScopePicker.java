package com.nhom36.cafeadmin.ui.common;

import android.content.Context;
import android.text.TextUtils;
import android.view.View;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.LinearLayout;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.ui.AdminUi;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Phạm vi toàn chuỗi hoặc tập chi nhánh, với bản nháp lưu theo ID. */
public final class BranchScopePicker extends LinearLayout {
    private final Map<Integer, CheckBox> options = new LinkedHashMap<>();
    private final Set<Integer> selected = new LinkedHashSet<>();
    private final Button header;
    private final LinearLayout choices;
    private final CheckBox allOption;
    private boolean all;
    private Runnable changed;

    public BranchScopePicker(Context context, List<AdminModels.ChiNhanh> branches,
                             boolean all, List<Integer> ids) {
        super(context);
        setOrientation(VERTICAL);
        this.all = all;
        if (!all) selected.addAll(ids);

        header = AdminUi.button(context, "", AdminUi.NUT_VIEN);
        header.setAllCaps(false);
        header.setSingleLine(true);
        header.setEllipsize(TextUtils.TruncateAt.END);
        addView(header, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

        choices = new LinearLayout(context);
        choices.setOrientation(VERTICAL);
        choices.setVisibility(GONE);
        addView(choices);
        allOption = option("Toàn chuỗi");
        allOption.setOnClickListener(v -> {
            this.all = true;
            selected.clear();
            update();
        });
        for (AdminModels.ChiNhanh branch : branches) {
            CheckBox box = option(branch.ten);
            options.put(branch.id, box);
            box.setOnClickListener(v -> {
                this.all = false;
                if (box.isChecked()) selected.add(branch.id);
                else if (selected.size() > 1) selected.remove(branch.id);
                update();
            });
        }
        header.setOnClickListener(v -> {
            choices.setVisibility(choices.getVisibility() == VISIBLE ? GONE : VISIBLE);
            update();
        });
        update();
    }

    private CheckBox option(String label) {
        CheckBox box = new CheckBox(getContext());
        box.setText(label);
        box.setTextColor(AdminUi.TEXT);
        box.setMinHeight(AdminUi.dp(getContext(), 48));
        choices.addView(box);
        return box;
    }

    private void update() {
        allOption.setChecked(all);
        allOption.setTextColor(all ? AdminUi.TEXT : AdminUi.MUTED);
        List<String> labels = new ArrayList<>();
        for (Map.Entry<Integer, CheckBox> entry : options.entrySet()) {
            boolean checked = !all && selected.contains(entry.getKey());
            entry.getValue().setChecked(checked);
            if (checked) labels.add(entry.getValue().getText().toString());
        }
        String label = all ? "Toàn chuỗi" : labels.isEmpty() ? "Chọn chi nhánh" : TextUtils.join(", ", labels);
        boolean expanded = choices.getVisibility() == View.VISIBLE;
        header.setText((expanded ? "▴  " : "▾  ") + label);
        header.setContentDescription("Phạm vi áp dụng, " + label
                + (expanded ? ". Thu gọn" : ". Mở danh sách"));
        if (changed != null) changed.run();
    }

    public void onChange(Runnable listener) {
        changed = listener;
        changed.run();
    }

    public boolean isAll() { return all; }

    public boolean valid() {
        return all || (!selected.isEmpty() && options.keySet().containsAll(selected));
    }

    public boolean includes(int id) { return all || selected.contains(id); }

    public List<Integer> branchIds() {
        List<Integer> ids = new ArrayList<>();
        for (int id : options.keySet()) if (includes(id)) ids.add(id);
        return ids;
    }

    public String capture() {
        return all ? "*" : TextUtils.join(",", selected);
    }

    public void restore(String value) {
        all = "*".equals(value);
        selected.clear();
        if (!all && value != null && !value.isEmpty()) {
            for (String id : value.split(",")) selected.add(Integer.valueOf(id));
        }
        update();
    }
}
