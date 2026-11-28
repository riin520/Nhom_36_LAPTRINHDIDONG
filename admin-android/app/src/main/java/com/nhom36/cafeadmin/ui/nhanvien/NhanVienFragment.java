package com.nhom36.cafeadmin.ui.nhanvien;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import com.nhom36.cafeadmin.R;

/** Skeleton P4 nhan vien */
public class NhanVienFragment extends Fragment {

    public static NhanVienFragment newInstance() {
        return new NhanVienFragment();
    }

    @Override
    @Nullable
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View root = inflater.inflate(R.layout.fragment_placeholder, container, false);
        ((TextView) root.findViewById(R.id.title)).setText(R.string.coming_soon);
        ((TextView) root.findViewById(R.id.detail)).setText(R.string.coming_soon);
        return root;
    }
}
