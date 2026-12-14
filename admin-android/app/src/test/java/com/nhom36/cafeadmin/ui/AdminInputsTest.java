package com.nhom36.cafeadmin.ui;

import com.nhom36.cafeadmin.ui.common.Fmt;
import java.util.Arrays;
import java.util.Collections;
import org.junit.Test;

import static org.junit.Assert.*;

public class AdminInputsTest {
    @Test public void moneyNeverTurnsInvalidOrNegativeIntoPositive() {
        assertNull(Fmt.docTien("-1.000"));
        assertNull(Fmt.docTien("1.25"));
        assertNull(Fmt.docTien("123đ"));
        assertNull(Fmt.docTien("9007199254740992"));
        assertEquals(Long.valueOf(9007199254740991L), Fmt.docTien("9007199254740991"));
        assertEquals(Long.valueOf(1250000), Fmt.docTien("1.250.000"));
        assertEquals(Long.valueOf(0), Fmt.docTien("0"));
    }

    @Test public void timestampsRepresentVietnameseCalendarBoundaries() {
        assertEquals("2026-12-14T00:00:00.000+07:00", Fmt.mocNgayVN("2026-12-14", false));
        assertEquals(Fmt.docIso("2026-12-13T17:00:00.000Z"), Fmt.docIso(Fmt.mocNgayVN("2026-12-14", false)));
        assertEquals(Fmt.docIso("2026-12-14T16:59:59.999Z"), Fmt.docIso(Fmt.mocNgayVN("2026-12-14", true)));
        assertEquals("2026-12-14", Fmt.ngayVN("2026-12-13T17:00:00.000Z"));
        assertNull(Fmt.docIso("2026-02-29T00:00:00.000Z"));
        assertNull(Fmt.docIso("2026-12-14T00:00:00Z extra"));
    }

    @Test public void existingOrdersAreSilentAndReappearingOrdersDoNotRepeat() {
        PendingOrderAlerts alerts = new PendingOrderAlerts();
        assertEquals(0, alerts.observe(Arrays.asList(1L, 2L)));
        assertEquals(1, alerts.observe(Arrays.asList(2L, 3L, 3L)));
        assertEquals(0, alerts.observe(Collections.emptyList()));
        assertEquals(0, alerts.observe(Arrays.asList(1L, 3L)));
    }

    @Test public void rotationRestoresAnInitializedEvenEmptyOrderQueue() {
        PendingOrderAlerts alerts = new PendingOrderAlerts();
        alerts.observe(Collections.emptyList());
        PendingOrderAlerts restored = new PendingOrderAlerts();
        restored.restore(alerts.snapshot());
        assertEquals(1, restored.observe(Collections.singletonList(5L)));
        assertEquals(0, restored.observe(Collections.singletonList(5L)));
    }
}
