/**
 * Kamera uživo za slikanje komada odjeće.
 *
 * Koristi getUserMedia: pregled ide u <video>, a "okidač" iscrta trenutni kadar na canvas
 * i vrati JPEG. Radi samo na sigurnoj vezi (https ili localhost) i uz dopuštenje korisnika —
 * ako nije dostupna, `status` to javlja pa ekran nudi zamjenu (kamera uređaja / galerija).
 *
 * Kamera se pokreće kad se komponenta koja koristi kuku prikaže, a gasi kad nestane.
 * Upotreba: `<video ref={camera.attachVideo} playsInline muted />`.
 */
import { useCallback, useEffect, useState } from 'react';
import { coverCrop, scaleToFit } from './camera';

export type CameraStatus = 'starting' | 'ready' | 'blocked' | 'unsupported';

/** Dulja stranica snimke (veća slika ne daje bolji izrez, a usporava obradu). */
const MAX_SIDE = 1600;

function cameraSupported(): boolean {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
}

/** Spoji tok kamere s <video> elementom i pokreni reprodukciju. */
function showStream(video: HTMLVideoElement, stream: MediaStream | null): void {
  video.srcObject = stream;
  if (stream) void video.play().catch(() => undefined);
}

export function useCamera() {
  // Element držimo u stanju (a ne u ref-u): kad se pojavi ili zamijeni, tok se ponovno spaja.
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [failed, setFailed] = useState(false);
  const supported = cameraSupported();

  // Otvori kameru (stražnju ako postoji) i zatvori je pri odlasku s ekrana.
  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    let opened: MediaStream | null = null;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((media) => {
        if (cancelled) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        opened = media;
        setStream(media);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      opened?.getTracks().forEach((track) => track.stop());
    };
  }, [supported]);

  useEffect(() => {
    if (video) showStream(video, stream);
  }, [video, stream]);

  /** Slikaj ono što je trenutno vidljivo u pregledu (null ako kamera još nije spremna). */
  const capture = useCallback((): Promise<Blob | null> => {
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return Promise.resolve(null);
    const crop = coverCrop({ width: video.videoWidth, height: video.videoHeight }, { width: video.clientWidth, height: video.clientHeight });
    const { width, height } = scaleToFit({ width: Math.round(crop.sw), height: Math.round(crop.sh) }, MAX_SIDE);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')?.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, width, height);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  }, [video]);

  const status: CameraStatus = !supported ? 'unsupported' : failed ? 'blocked' : stream ? 'ready' : 'starting';
  return { attachVideo: setVideo, status, capture };
}
