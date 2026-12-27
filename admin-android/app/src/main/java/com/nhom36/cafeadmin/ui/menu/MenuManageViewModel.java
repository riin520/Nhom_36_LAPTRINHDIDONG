package com.nhom36.cafeadmin.ui.menu;

import androidx.lifecycle.ViewModel;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.MenuModels;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Giu du lieu danh sach va trang thai form khi xoay man hinh.
 */
public class MenuManageViewModel extends ViewModel {

    public static final int TAB_MON = 0;
    public static final int TAB_NHOM_MON = 1;
    public static final int TAB_TUY_CHON = 2;
    public static final int TAB_TOPPING = 3;

    public enum FormType {
        NONE,
        NHOM_MON,
        MON,
        GIA,
        GIA_HANG_LOAT,
        NHOM_TUY_CHON,
        TUY_CHON,
        TOPPING,
        GAN_MON
    }

    public int activeTab = TAB_MON;
    public Integer chiNhanhId = null;

    public final List<MenuModels.NhomMonItem> nhomMonList = new ArrayList<>();
    public final List<MenuModels.MonItem> monList = new ArrayList<>();
    public final List<MenuModels.NhomTuyChonItem> nhomTuyChonList = new ArrayList<>();
    public final List<MenuModels.TuyChonItem> tuyChonList = new ArrayList<>();
    public final List<MenuModels.ToppingItem> toppingList = new ArrayList<>();

    public FormType activeForm = FormType.NONE;
    public Integer editingId = null;
    public boolean formNeedsReadback;

    // Form fields (shared across dialogs, preserved on rotation)
    public String ten = "";
    public String moTa = "";
    public String anhUrl = "";
    public int nhomMonId = 0;
    public boolean dangBan = true;
    public String giaCoBan = "";
    public List<AdminModels.ChiNhanh> priceBranches = new ArrayList<>();
    public String priceScope = "*";
    public final Map<Integer, String> branchPrices = new LinkedHashMap<>();

    public String thuTu = "0";
    public boolean dangHien = true;

    public boolean batBuoc = true;
    public boolean chonNhieu = false;

    public int nhomTuyChonId = 0;
    public String phuThu = "0";
    public boolean macDinh = false;
    public boolean dangDung = true;

    public String gia = "";

    // Gan tuy chon & topping cho mon
    public String ganMonTen = "";
    public boolean assignmentVisibleInMenu;
    public final Set<Integer> selectedNhomTuyChonIds = new HashSet<>();
    public final Set<Integer> selectedToppingIds = new HashSet<>();

    public void resetForm() {
        activeForm = FormType.NONE;
        editingId = null;
        formNeedsReadback = false;
        ten = "";
        moTa = "";
        anhUrl = "";
        nhomMonId = 0;
        dangBan = true;
        giaCoBan = "";
        priceBranches = new ArrayList<>();
        priceScope = "*";
        branchPrices.clear();
        thuTu = "0";
        dangHien = true;
        batBuoc = true;
        chonNhieu = false;
        nhomTuyChonId = 0;
        phuThu = "0";
        macDinh = false;
        dangDung = true;
        gia = "";
        ganMonTen = "";
        assignmentVisibleInMenu = false;
        selectedNhomTuyChonIds.clear();
        selectedToppingIds.clear();
    }
}
