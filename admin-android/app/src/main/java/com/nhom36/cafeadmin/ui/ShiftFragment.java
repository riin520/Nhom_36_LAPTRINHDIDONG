package com.nhom36.cafeadmin.ui;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import com.nhom36.cafeadmin.R;

/**
 * Man hinh Ca lam tam thoi trong khi cho hoan thien.
 */
public class ShiftFragment extends Fragment {

    public static ShiftFragment newInstance(Integer chiNhanhId) {
        ShiftFragment f = new ShiftFragment();
        Bundle b = new Bundle();
        if (chiNhanhId != null) b.putInt("chiNhanhId", chiNhanhId);
        f.setArguments(b);
        return f;
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View root = inflater.inflate(R.layout.fragment_placeholder, container, false);
        TextView title = root.findViewById(R.id.title);
        TextView detail = root.findViewById(R.id.detail);
        if (title != null) title.setText(R.string.menu_ca_lam);
        if (detail != null) detail.setText("Màn hình Ca làm đang phát triển");
        return root;
    }
}
