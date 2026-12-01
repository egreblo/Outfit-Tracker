import type { Item } from '@/domain';
import { useImageUrl } from '@/queries';
import { GarmentIcon } from '@/ui/GarmentIcon';
import { inkOn } from '@/ui/ItemTile';

/** Mala kvadratna slika komada (ili ilustracija u boji komada ako slike nema) za popise. */
export function ItemThumb({ item, size = 52 }: { item: Item; size?: number }) {
  const image = useImageUrl(item.photoKey);
  return (
    <span
      style={{
        width: size,
        height: size,
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        overflow: 'hidden',
        background: image.data ? '#edebe4' : item.color.hex,
        color: inkOn(item.color.hex),
      }}
    >
      {image.data ? <img src={image.data} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <GarmentIcon kind={item.kind} size={Math.round(size / 2)} />}
    </span>
  );
}
