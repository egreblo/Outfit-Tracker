import { isForgotten, type Item, type ItemStats } from '@/domain';
import { formatDays } from '@/lib/format';
import { useImageUrl, useToday } from '@/queries';
import { ItemTile } from '@/ui/ItemTile';

interface ItemCardProps {
  item: Item;
  stat?: ItemStats;
  to?: string;
  height?: number;
}

/** Pločica komada: slika (ako postoji), naziv, broj nošenja i oznaka "zaboravljeno". */
export function ItemCard({ item, stat, to, height }: ItemCardProps) {
  const image = useImageUrl(item.photoKey);
  const today = useToday();
  // Ista definicija "zaboravljenog" kao na ekranu Zaboravljeno (u sezoni + 90 dana bez nošenja).
  const forgotten = isForgotten(item, stat, today);
  const caption = !stat ? undefined : stat.wearCount === 0 ? 'nije nošeno' : `${stat.wearCount}× nošeno`;
  return (
    <ItemTile
      name={item.name}
      kind={item.kind}
      colorHex={item.color.hex}
      imageUrl={image.data}
      caption={caption}
      captionTone={forgotten || stat?.wearCount === 0 ? 'warn' : 'normal'}
      badge={forgotten && stat ? formatDays(stat.idleDays) : !item.photoKey ? 'Bez slike' : undefined}
      badgeTone={forgotten ? 'warn' : 'neutral'}
      to={to}
      height={height}
    />
  );
}
