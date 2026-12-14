package com.nhom36.cafeadmin.ui;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

final class PendingOrderAlerts {
    private final Set<Long> seen = new HashSet<>();
    private boolean initialized;

    int observe(List<Long> ids) {
        int added = 0;
        for (Long id : ids) if (seen.add(id)) added++;
        boolean notify = initialized;
        initialized = true;
        return notify ? added : 0;
    }

    long[] snapshot() {
        if (!initialized) return null;
        long[] ids = new long[seen.size()];
        int i = 0;
        for (long id : seen) ids[i++] = id;
        return ids;
    }

    void restore(long[] ids) {
        if (ids == null) return;
        for (long id : ids) seen.add(id);
        initialized = true;
    }
}
