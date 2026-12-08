"use client";
import { createContext } from "react";
export const ProductBack = createContext<(() => void) | null>(null);
