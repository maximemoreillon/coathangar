import OutfitEditForm from "@/components/outfits/editForm";
import { readOutfit } from "@/lib/outfits";
import { OutfitImage } from "@/components/outfits/image";
import GarmentsOfOutfit from "@/components/outfits/garments/garmentsOfOutfit";
import Breadcrumbs from "@/components/breadcrumbs";
import { notFound } from "next/navigation";

export default async function Outfit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!Number.isInteger(Number(id))) notFound();
  const outfit = await readOutfit(Number(id));
  if (!outfit) notFound();

  return (
    <div>
      <Breadcrumbs />
      <div className="grid gap-6 grid-cols-2 my-4">
        <OutfitImage outfit={outfit} />
        <OutfitEditForm outfit={outfit} />
        <div className="col-span-full">
          <GarmentsOfOutfit outfit={outfit} />
        </div>
      </div>
    </div>
  );
}
