"use client";
import { useContext, useLayoutEffect } from "react";
import { ProductContent, type ProductScreenData } from "./ProductContent";
import { RegisterProductSheet } from "./ProductSheetStack";

export function ProductSheetEntry({ data }: { data: ProductScreenData }) {
  const register = useContext(RegisterProductSheet);
  useLayoutEffect(() => {
    register?.(data, ProductContent);
  }, [data, register]);
  return null;
}
