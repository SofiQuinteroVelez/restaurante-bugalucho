import { BookOpen } from "lucide-react";
import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { TituloPagina } from "@/components/ui";
import { getConfig } from "@/lib/datos/config";
import { getItemsMenu, getMenuDia, getUltimoMenuConOpciones } from "@/lib/datos/menu";
import { hoy as hoyBogota } from "@/lib/datos/hoy";
import { tieneOpciones } from "@/lib/negocio/menu";
import { MenuEditor } from "./menu-editor";

export const metadata = { title: "Menú" };

export default function Page() {
  return (
    <>
      <TituloPagina icono={BookOpen}>Menú</TituloPagina>
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </>
  );
}

async function Contenido() {
  const hoy = await hoyBogota();
  const [cfg, menu, items, ultimo] = await Promise.all([
    getConfig(),
    getMenuDia(hoy),
    getItemsMenu(),
    getUltimoMenuConOpciones(hoy),
  ]);
  return (
    <MenuEditor
      menu={menu}
      puedeCopiar={!!ultimo && !tieneOpciones(menu)}
      desayunos={items.filter((i) => i.tipo === "desayuno")}
      adiciones={items.filter((i) => i.tipo === "adicion")}
      nombre={cfg.nombre}
      tiquetera={{ cantidad: cfg.tiqueteraCantidad, precio: cfg.tiqueteraPrecio }}
    />
  );
}
