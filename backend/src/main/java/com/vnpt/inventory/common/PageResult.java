package com.vnpt.inventory.common;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.function.Function;

/** Ket qua phan trang gon nhe tra ve giao dien. */
public record PageResult<T>(List<T> content, long totalElements, int page, int size) {

    public static <E, T> PageResult<T> of(Page<E> page, Function<E, T> mapper) {
        return new PageResult<>(page.getContent().stream().map(mapper).toList(),
            page.getTotalElements(), page.getNumber(), page.getSize());
    }
}
