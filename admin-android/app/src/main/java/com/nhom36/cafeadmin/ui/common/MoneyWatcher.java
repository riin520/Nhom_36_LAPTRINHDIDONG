package com.nhom36.cafeadmin.ui.common;

import android.text.Editable;
import android.text.TextWatcher;
import android.widget.EditText;

/**
 * Tu dong chen dau cham ngan cach hang nghin khi go so tien: 1250000 -> 1.250.000.
 */
public final class MoneyWatcher implements TextWatcher {

    private final EditText o;
    private boolean dangSua;

    private MoneyWatcher(EditText o) {
        this.o = o;
    }

    public static void gan(EditText o) {
        o.addTextChangedListener(new MoneyWatcher(o));
    }

    @Override
    public void beforeTextChanged(CharSequence s, int start, int count, int after) { }

    @Override
    public void onTextChanged(CharSequence s, int start, int before, int count) { }

    @Override
    public void afterTextChanged(Editable e) {
        if (dangSua) return;
        Long v = Fmt.docTien(e);
        String moi = v == null ? "" : Fmt.so(v);
        if (moi.contentEquals(e)) return;
        dangSua = true;
        try {
            o.setText(moi);
            o.setSelection(o.getText().length());
        } finally {
            dangSua = false;
        }
    }
}
