package com.vnpt.inventory.common;

import java.util.Locale;

/** Tien ich xu ly chuoi. */
public final class Texts {

    private Texts() {
    }

    public static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    public static String trim(String s) {
        return s == null ? null : s.trim();
    }

    /** Trim, tra ve null neu rong. */
    public static String clean(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    /** Serial duoc chuan hoa: bo khoang trang, viet hoa. */
    public static String serial(String s) {
        if (s == null) {
            return null;
        }
        return s.replaceAll("\\s+", "").toUpperCase(Locale.ROOT);
    }

    public static String orEmpty(String s) {
        return s == null ? "" : s;
    }

    public static String likeParam(String q) {
        String c = clean(q);
        return c == null ? "" : "%" + c.toLowerCase(Locale.ROOT) + "%";
    }
}
