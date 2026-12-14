import Image from "next/image";
import logo from "@/public/logo.png";

/** Logo del restaurante. Import estático: Next conoce su tamaño y lo sirve optimizado. */
export function Logo({ className, priority }: { className?: string; priority?: boolean }) {
  return <Image src={logo} alt="Bugalucho Restaurante" className={className} priority={priority} />;
}
