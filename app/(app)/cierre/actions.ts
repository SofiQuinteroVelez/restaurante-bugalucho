"use server";
import { z } from "zod";
import { ejecutar } from "@/lib/acciones";
import { guardarConfig } from "@/lib/datos/config";

export async function guardarSemanalesEnCierre(valor: boolean) {
  return ejecutar(z.boolean(), valor, async (v) => {
    await guardarConfig({ semanalesEnCierre: v });
  });
}
