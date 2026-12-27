package com.nhom36.cafeadmin.ui.menu;

import android.content.Context;
import android.graphics.Color;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.Nullable;
import com.google.gson.JsonObject;
import com.nhom36.cafeadmin.R;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.JsonBodies;
import com.nhom36.cafeadmin.ui.AdminUi;
import com.nhom36.cafeadmin.ui.common.BranchScopePicker;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/** Ô giá theo từng chi nhánh, giữ giá đã nhập khi người dùng đổi phạm vi. */
public final class BranchPriceFields extends LinearLayout {
    private final BranchScopePicker scope;
    private final TextView error;
    private final Map<Integer, PriceRow> inputs = new LinkedHashMap<>();

    public BranchPriceFields(Context context, MenuManageViewModel draft) {
        super(context);
        setOrientation(VERTICAL);
        addView(AdminUi.text(context, "Chi nhánh áp dụng", 15, true, AdminUi.TEXT));
        scope = new BranchScopePicker(context, draft.priceBranches, true, Collections.emptyList());
        scope.restore(draft.priceScope);
        addView(scope);
        AdminUi.gap(context, this, 8);
        addView(AdminUi.text(context, context.getString(R.string.mon_gia_theo_chi_nhanh), 15, true, AdminUi.TEXT));
        AdminUi.gap(context, this, 6);
        for (AdminModels.ChiNhanh branch : draft.priceBranches) {
            PriceRow row = new PriceRow(context, branch.ten);
            EditText input = row.input;
            input.setText(draft.branchPrices.get(branch.id));
            input.addTextChangedListener(new TextWatcher() {
                @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
                @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
                @Override public void afterTextChanged(Editable s) {
                    draft.branchPrices.put(branch.id, s.toString());
                }
            });
            inputs.put(branch.id, row);
            addView(row.row);
            AdminUi.gap(context, this, 6);
        }
        error = AdminUi.text(context, "", 13, true, AdminUi.ERROR);
        error.setVisibility(GONE);
        addView(error);
        scope.onChange(() -> {
            draft.priceScope = scope.capture();
            for (Map.Entry<Integer, PriceRow> entry : inputs.entrySet()) {
                entry.getValue().setApplicable(scope.includes(entry.getKey()));
            }
            error.setVisibility(GONE);
        });
    }

    @Nullable
    public JsonObject payload() {
        if (!scope.valid() || scope.branchIds().isEmpty()) {
            error.setText("Hãy chọn ít nhất một chi nhánh còn khả dụng.");
            error.setVisibility(VISIBLE);
            return null;
        }
        Map<Integer, Long> prices = new LinkedHashMap<>();
        for (int id : scope.branchIds()) {
            EditText input = inputs.get(id).input;
            String value = input.getText().toString();
            Long price = docGia(value);
            if (price == null) {
                input.setError("Nhập giá nguyên từ 0 đến 10.000.000 đồng.");
                input.requestFocus();
                return null;
            }
            prices.put(id, price);
        }
        return JsonBodies.branchPrices(scope.isAll(), scope.branchIds(), prices);
    }

    private static final class PriceRow {
        final LinearLayout row;
        final TextView branch;
        final TextView status;
        final EditText input;
        final TextView unit;

        PriceRow(Context context, String name) {
            row = AdminUi.row(context);
            int pad = AdminUi.dp(context, 8);
            row.setPadding(pad, pad, pad, pad);

            LinearLayout labels = new LinearLayout(context);
            labels.setOrientation(VERTICAL);
            branch = AdminUi.text(context, name, 14, true, AdminUi.TEXT);
            status = AdminUi.muted(context, context.getString(R.string.pham_vi_khong_ap_dung));
            labels.addView(branch);
            labels.addView(status);
            row.addView(labels, AdminUi.chiaDeu());

            input = AdminUi.input(context, context.getString(R.string.mon_nhap_gia), InputType.TYPE_CLASS_NUMBER);
            input.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
            input.setContentDescription(context.getString(R.string.mon_gia_tai, name));
            LayoutParams field = AdminUi.chiaDeu();
            field.setMarginStart(pad);
            row.addView(input, field);
            unit = AdminUi.muted(context, context.getString(R.string.don_vi_dong));
            row.addView(unit, AdminUi.lechTrai(context, 6));
        }

        void setApplicable(boolean enabled) {
            row.setBackground(AdminUi.panel(row.getContext(), enabled ? Color.WHITE : AdminUi.BG));
            branch.setTextColor(enabled ? AdminUi.TEXT : AdminUi.MUTED);
            status.setVisibility(enabled ? GONE : VISIBLE);
            input.setEnabled(enabled);
            input.setTextColor(enabled ? AdminUi.TEXT : AdminUi.MUTED);
            unit.setAlpha(enabled ? 1f : 0.65f);
            if (!enabled) input.setError(null);
        }
    }

    @Nullable
    static Long docGia(String value) {
        if (!value.matches("[0-9]+")) return null;
        try {
            long parsed = Long.parseLong(value);
            return parsed <= 10_000_000 ? parsed : null;
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}
