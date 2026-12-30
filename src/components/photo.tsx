import Image, { type ImageProps } from "next/image";
import photos from "@/content/photos.json";
import type { PhotoId } from "@/scene/places";

type Props = Omit<ImageProps, "src" | "placeholder" | "blurDataURL" | "fill"> & { id: PhotoId };

/** Foto dari public/images yang mengisi wadahnya. Selama dimuat, tampil versi buramnya. */
export function Photo({ id, alt, className = "object-cover", ...rest }: Props) {
  return <Image src={`/images/${id}.webp`} alt={alt} fill placeholder="blur" blurDataURL={photos[id].blur} className={className} {...rest} />;
}
