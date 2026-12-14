package com.nhom36.cafeadmin;

import android.content.SharedPreferences;
import com.nhom36.cafeadmin.api.AdminModels.ChiNhanh;
import com.nhom36.cafeadmin.ui.common.BranchRepo;
import com.nhom36.cafeadmin.ui.common.Net;
import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.HashMap;
import java.util.Map;
import java.util.Collections;
import java.util.List;
import org.junit.Test;

import static org.junit.Assert.*;

public class TokenStoreTest {
    private TokenStore store() throws Exception {
        Map<String, Object> values = new HashMap<>();
        SharedPreferences preferences = (SharedPreferences) Proxy.newProxyInstance(getClass().getClassLoader(),
                new Class<?>[]{SharedPreferences.class}, (proxy, method, args) -> {
                    switch (method.getName()) {
                        case "getString":
                        case "getInt": return values.getOrDefault(args[0], args[1]);
                        case "edit":
                            return Proxy.newProxyInstance(getClass().getClassLoader(),
                                    new Class<?>[]{SharedPreferences.Editor.class}, (editor, op, params) -> {
                                        switch (op.getName()) {
                                            case "clear": values.clear(); return editor;
                                            case "putString":
                                            case "putInt": values.put((String) params[0], params[1]); return editor;
                                            case "apply": return null;
                                            default: throw new AssertionError(op.getName());
                                        }
                                    });
                        default: throw new AssertionError(method.getName());
                    }
                });
        Constructor<TokenStore> ctor = TokenStore.class.getDeclaredConstructor(SharedPreferences.class);
        ctor.setAccessible(true);
        return ctor.newInstance(preferences);
    }

    @Test public void staleResponseDoesNotInvalidateANewerSessionOrUseItsBranch() throws Exception {
        TokenStore store = store();
        store.saveToken("fixture-old", "CHU_CHUOI", null, "A");
        store.saveSelectedChiNhanh(1);
        long old = store.session().generation;
        store.saveToken("fixture-new", "QUAN_LY", 3, "B");
        assertNull(store.getSelectedChiNhanh());
        assertEquals(-1, store.invalidate(old));
        store.updateManagerBranch(old, 2);
        assertEquals(Integer.valueOf(3), store.getChiNhanhId());
        long ended = store.invalidate(store.session().generation);
        assertTrue(store.isCurrent(ended));
        assertTrue(store.getToken().isEmpty());
    }

    @Test public void lateBranchResultsStayOutOfTheNextSessionInBothDirections() throws Exception {
        TokenStore local = store();
        Field instance = TokenStore.class.getDeclaredField("instance");
        instance.setAccessible(true);
        Object original = instance.get(null);
        instance.set(null, local);
        Method remember = BranchRepo.class.getDeclaredMethod("remember", long.class, long.class, List.class);
        remember.setAccessible(true);
        Method nextRequest = BranchRepo.class.getDeclaredMethod("nextRequest");
        nextRequest.setAccessible(true);

        try {
            for (String firstRole : new String[]{"CHU_CHUOI", "QUAN_LY"}) {
                String secondRole = "CHU_CHUOI".equals(firstRole) ? "QUAN_LY" : "CHU_CHUOI";
                local.saveToken("fixture-first", firstRole, null, "Test");
                long previous = local.session().generation;
                long oldRequest = (Long) nextRequest.invoke(null);
                ChiNhanh oldBranch = new ChiNhanh();
                oldBranch.id = 1;
                remember.invoke(null, previous, oldRequest, Collections.singletonList(oldBranch));
                assertEquals(1, BranchRepo.cached().get(0).id);

                local.clear();
                local.saveToken("fixture-second", secondRole, null, "Test");
                long current = local.session().generation;
                assertTrue(BranchRepo.cached().isEmpty());
                long earlier = (Long) nextRequest.invoke(null);
                long later = (Long) nextRequest.invoke(null);
                ChiNhanh newBranch = new ChiNhanh();
                newBranch.id = 2;
                remember.invoke(null, current, later, Collections.singletonList(newBranch));
                remember.invoke(null, previous, oldRequest, Collections.singletonList(oldBranch));
                remember.invoke(null, current, earlier, Collections.singletonList(oldBranch));
                assertEquals(2, BranchRepo.cached().get(0).id);
            }
        } finally {
            BranchRepo.clear();
            instance.set(null, original);
        }
    }

    @Test public void aBranchChangeInvalidatesTheOldScreenScope() throws Exception {
        TokenStore local = store();
        Field instance = TokenStore.class.getDeclaredField("instance");
        instance.setAccessible(true);
        Object original = instance.get(null);
        instance.set(null, local);
        try {
            local.saveToken("fixture-manager", "QUAN_LY", 1, "Test");
            assertTrue(Net.isForBranch(1));
            local.updateManagerBranch(local.session().generation, 2);
            assertFalse(Net.isForBranch(1));
            assertTrue(Net.isForBranch(2));

            local.saveToken("fixture-owner", "CHU_CHUOI", null, "Test");
            local.saveSelectedChiNhanh(1);
            assertTrue(Net.isForBranch(1));
            local.saveSelectedChiNhanh(2);
            assertFalse(Net.isForBranch(1));
            assertTrue(Net.isForBranch(2));
        } finally {
            instance.set(null, original);
        }
    }

    @Test public void onlyStaffRolesAreAdmitted() {
        assertTrue(TokenStore.isAdminRole("CHU_CHUOI"));
        assertTrue(TokenStore.isAdminRole("QUAN_LY"));
        assertFalse(TokenStore.isAdminRole("KHACH"));
        assertFalse(TokenStore.isAdminRole(null));
    }
}
