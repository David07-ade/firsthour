"use client";
import { use } from "react";
import { Seller } from "@/components/Pay";
export default function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params); return <Seller id={id} />; }
