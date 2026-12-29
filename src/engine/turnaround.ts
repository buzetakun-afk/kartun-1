import type { CharacterViewProfile } from './characterCatalog';

export interface FacingTurnResult {
  /** +1 (kanan) atau -1 (kiri) */
  facingSign: 1 | -1;
  /** Skala horizontal minimum >= 0.56 agar karakter tidak gepeng saat berputar */
  widthScale: number;
  /** Sedikit tolakan vertikal (piksel) saat bertumpu memutar badan */
  bounceY: number;
  /** Sedikit pemuaian vertikal agar volume tubuh terasa terjaga */
  squashY: number;
  /** Profil sementara selama transisi putar untuk rig vektor (melewati depan saat balik arah samping) */
  transientView: CharacterViewProfile | null;
  done: boolean;
}

/**
 * Hitung skala putaran 2.5D yang menjaga ketebalan tubuh karakter (tidak menyusut ke 0 / gepeng).
 * Jika karakter berbalik arah saat berjalan menyamping (rig vektor), putaran melewati
 * profil depan sejenak sehingga terasa seperti memutar badan sungguhan.
 */
export function evaluateFacingTurn(
  fromFacing: number,
  toFacing: number,
  rawProgress: number,
  isStarterRig: boolean,
  targetView: CharacterViewProfile
): FacingTurnResult {
  const fromSign: 1 | -1 = fromFacing >= 0 ? 1 : -1;
  const toSign: 1 | -1 = toFacing >= 0 ? 1 : -1;
  const u = Math.max(0, Math.min(1, rawProgress));

  if (u >= 1 || fromSign === toSign) {
    return {
      facingSign: toSign,
      widthScale: 1,
      bounceY: 0,
      squashY: 1,
      transientView: null,
      done: true,
    };
  }

  const sign: 1 | -1 = u < 0.5 ? fromSign : toSign;
  const hop = Math.sin(u * Math.PI);
  const bounceY = -3.4 * hop;
  const squashY = 1 + 0.032 * hop;

  // Rig vektor dalam profil samping: lewati profil depan (0.26..0.74) agar balik badan mulus tanpa gepeng
  if (isStarterRig && targetView === 'side') {
    let widthScale: number;
    let transientView: CharacterViewProfile;
    if (u < 0.26) {
      const p = u / 0.26;
      widthScale = 1 - 0.26 * (0.5 - 0.5 * Math.cos(p * Math.PI));
      transientView = 'side';
    } else if (u <= 0.74) {
      const p = (u - 0.26) / 0.48;
      // Di tengah melewati profil depan (~94% lebar), sangat berisi & mulus
      widthScale = 0.74 + 0.2 * Math.sin(p * Math.PI);
      transientView = 'front';
    } else {
      const p = (u - 0.74) / 0.26;
      widthScale = 0.74 + 0.26 * (0.5 - 0.5 * Math.cos(p * Math.PI));
      transientView = 'side';
    }
    return {
      facingSign: sign,
      widthScale,
      bounceY,
      squashY,
      transientView,
      done: false,
    };
  }

  // Berbalik arah di tampilan depan atau rig PNG/cutout: pertahankan lebar minimum yang berisi
  const minWidth = isStarterRig ? 0.64 : 0.56;
  const curve = 0.5 + 0.5 * Math.cos(u * Math.PI * 2);
  const widthScale = minWidth + (1 - minWidth) * curve;

  return {
    facingSign: sign,
    widthScale,
    bounceY,
    squashY,
    transientView: null,
    done: false,
  };
}

/**
 * Kurva halus transisi antar profil depan <-> samping dengan lebar minimum 72%.
 */
export function evaluateProfileSwapScale(rawProgress: number): {
  widthScale: number;
  bounceY: number;
} {
  const u = Math.max(0, Math.min(1, rawProgress));
  const curve = 0.5 + 0.5 * Math.cos(u * Math.PI * 2);
  return {
    widthScale: 0.72 + 0.28 * curve,
    bounceY: -2.0 * Math.sin(u * Math.PI),
  };
}
