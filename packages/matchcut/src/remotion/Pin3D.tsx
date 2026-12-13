import type { CSSProperties, ReactNode } from 'react';
import { useVideoConfig } from 'remotion';
import { basis, project, type Basis, type Cam } from '../camera/camera.js';
import type { V3 } from '../math/vec.js';

export type Pin3DProps = {
  cam: Cam | Basis;
  at: V3;
  children: ReactNode;
  anchor?: 'center' | 'top-left' | 'bottom-center';
  scaleWithDepth?: number;
  hideBehind?: boolean;
  style?: CSSProperties;
};

const ANCHORS = { center: 'translate(-50%, -50%)', 'top-left': 'translate(0, 0)', 'bottom-center': 'translate(-50%, -100%)' } as const;

export const Pin3D = ({ cam, at, children, anchor = 'center', scaleWithDepth = 0, hideBehind = true, style }: Pin3DProps) => {
  const { width, height } = useVideoConfig();
  const b = 'forward' in cam ? cam : basis(cam, width, height);
  const p = project(b, at);
  if (!p && hideBehind) return null;
  const [x, y, z] = p ?? [-9999, -9999, 1];
  const s = scaleWithDepth > 0 ? scaleWithDepth / z : 1;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `${ANCHORS[anchor]} scale(${s})`, transformOrigin: 'center', ...style }}>
      {children}
    </div>
  );
};
