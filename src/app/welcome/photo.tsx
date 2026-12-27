import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * A photo that fills a positioned box: next/image (resized, modern formats, lazy by default) inside an absolute wrapper,
 * so the box itself can be cropped, masked or placed with classes.
 */
export function Photo({ src, alt = "", className, imgClassName, sizes = "100vw", preload }: { src: string; alt?: string; className?: string; imgClassName?: string; sizes?: string; preload?: boolean }) {
  return (
    <div className={cn("absolute overflow-hidden", className)}>
      <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className={cn("object-cover", imgClassName)} />
    </div>
  );
}
