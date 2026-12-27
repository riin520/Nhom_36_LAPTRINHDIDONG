package com.nhom36.cafeadmin.ui.menu;

import org.junit.Test;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

public class BranchPriceFieldsTest {
    @Test public void parsesOnlyWholeDongAndKeepsZero() {
        assertEquals(Long.valueOf(0), BranchPriceFields.docGia("0"));
        assertEquals(Long.valueOf(35000), BranchPriceFields.docGia("035000"));
        assertEquals(Long.valueOf(10_000_000), BranchPriceFields.docGia("10000000"));
        for (String value : new String[]{"", "-1", "+1", "1.5", "10000001", "99999999999999999999"}) {
            assertNull(value, BranchPriceFields.docGia(value));
        }
    }
}
