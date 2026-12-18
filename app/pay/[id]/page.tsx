"use client";
import { use } from "react";
import { Buyer } from "@/components/Pay";
export default function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params); return <Buyer id={id} />; }
