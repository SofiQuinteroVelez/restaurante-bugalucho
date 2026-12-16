import "server-only";
import { getStock } from "@/lib/datos/cocina";
import { getConfig } from "@/lib/datos/config";
import { getCuentasDelDia, type CuentasDelDia } from "@/lib/datos/cuentas";
import { getGastos } from "@/lib/datos/gastos";
import { getPagados, getPedidosEnMesa } from "@/lib/datos/pedidos";
import { calcularCierre, resumenDomicilios, type Cierre, type Domicilios } from "@/lib/negocio/cierre";
import { etiquetaPedido } from "@/lib/negocio/pedido";
import type { StockCarne } from "@/lib/negocio/stock";

export type DatosCierre = {
  fecha: string;
  nombre: string;
  semanalesEnCierre: boolean;
  cierre: Cierre;
  pendientes: { etiqueta: string }[];
  domicilios: Domicilios;
  carnes: StockCarne[];
  cuentas: CuentasDelDia;
};

export async function getDatosCierre(fecha: string): Promise<DatosCierre> {
  const [cfg, pagados, gastos, enMesa, carnes, cuentas] = await Promise.all([
    getConfig(),
    getPagados(fecha),
    getGastos(fecha),
    getPedidosEnMesa(),
    getStock(fecha),
    getCuentasDelDia(fecha),
  ]);
  return {
    fecha,
    nombre: cfg.nombre,
    semanalesEnCierre: cfg.semanalesEnCierre,
    cierre: calcularCierre(pagados, gastos, cfg.semanalesEnCierre, cuentas.ingresos),
    pendientes: enMesa.map((p) => ({ etiqueta: etiquetaPedido(p) })),
    domicilios: resumenDomicilios(pagados),
    carnes,
    cuentas,
  };
}
