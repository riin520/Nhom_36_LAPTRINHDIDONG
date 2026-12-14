package com.nhom36.cafeadmin.ui.common;

import android.widget.EditText;

/** Group valid VND amounts on blur. Preserve invalid input so validation can explain it. */
public final class MoneyWatcher {
    private MoneyWatcher() {}

    public static void gan(EditText field) {
        field.setOnFocusChangeListener((view, focused) -> {
            Long amount = Fmt.docTien(field.getText());
            if (amount == null) return;
            field.setText(focused ? Long.toString(amount) : Fmt.so(amount));
            field.setSelection(field.length());
        });
    }
}
