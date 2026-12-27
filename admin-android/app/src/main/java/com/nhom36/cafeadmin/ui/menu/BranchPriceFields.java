package com.nhom36.cafeadmin.ui.menu;

import android.content.Context;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.Nullable;
import com.google.gson.JsonObject;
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
    private final Map<Integer, EditText> inputs = new LinkedHashMap<>();

    public BranchPriceFields(Context context, MenuManageViewModel draft) {
        super(context);
        setOrientation(VERTICAL);
        addView(AdminUi.text(context, "Chi nhánh áp dụng", 15, true, AdminUi.TEXT));
        scope = new BranchScopePicker(context, draft.priceBranches, true, Collections.emptyList());
        scope.restore(draft.priceScope);
        addView(scope);
        AdminUi.gap(context, this, 8);
        addView(AdminUi.muted(context, "Nhập giá cho từng chi nhánh được chọn (đ)."));
        for (AdminModels.ChiNhanh branch : draft.priceBranches) {
            TextView label = AdminUi.muted(context, branch.ten);
            addView(label);
            EditText input = AdminUi.input(context, "Giá (đ)", InputType.TYPE_CLASS_NUMBER);
            input.setContentDescription("Giá tại " + branch.ten);
            input.setText(draft.branchPrices.get(branch.id));
            input.addTextChangedListener(new TextWatcher() {
                @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
                @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
                @Override public void afterTextChanged(Editable s) {
                    draft.branchPrices.put(branch.id, s.toString());
                }
            });
            inputs.put(branch.id, input);
            addView(input);
            AdminUi.gap(context, this, 5);
        }
        error = AdminUi.text(context, "", 13, true, AdminUi.ERROR);
        error.setVisibility(GONE);
        addView(error);
        scope.onChange(() -> {
            draft.priceScope = scope.capture();
            for (Map.Entry<Integer, EditText> entry : inputs.entrySet()) {
                boolean enabled = scope.includes(entry.getKey());
                entry.getValue().setEnabled(enabled);
                entry.getValue().setAlpha(enabled ? 1f : 0.55f);
                if (!enabled) entry.getValue().setError(null);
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
            EditText input = inputs.get(id);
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
