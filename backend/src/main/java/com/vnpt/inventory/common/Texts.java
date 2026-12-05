package com.vnpt.inventory.common;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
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

    /** Bo dau tieng Viet + chu thuong: "Bộ phát Đông" -> "bo phat dong". */
    public static String fold(String s) {
        if (s == null) {
            return "";
        }
        String n = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return n.replace('đ', 'd').replace('Đ', 'D').toLowerCase(Locale.ROOT);
    }

    /** Tach cau tim thanh toi da 4 tu (da bo dau) dang "%tu%"; thieu thi dien chuoi rong. */
    public static List<String> likeTokens(String q) {
        List<String> out = new ArrayList<>();
        for (String w : fold(q).trim().split("\\s+")) {
            if (!w.isBlank() && out.size() < 4) {
                out.add("%" + w + "%");
            }
        }
        while (out.size() < 4) {
            out.add("");
        }
        return out;
    }

    public static String likeParam(String q) {
        String c = clean(q);
        return c == null ? "" : "%" + c.toLowerCase(Locale.ROOT) + "%";
    }
}
