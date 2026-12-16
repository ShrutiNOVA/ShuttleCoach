import { useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, Line, LinearGradient, Polygon, Stop } from 'react-native-svg';
import { pointString, project, type Point } from './courtProjection';
import { useColors } from './tokens';

function CourtLine({ a, b, stroke, strokeWidth = 0.34, opacity = 1 }: {
  a: Point; b: Point; stroke: string; strokeWidth?: number; opacity?: number;
}) {
  return <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={stroke} strokeWidth={strokeWidth} opacity={opacity} />;
}

export function CourtScene({ contrast, floorMarks, children, headroom = 0 }: {
  contrast: boolean; floorMarks?: ReactNode; children?: ReactNode; headroom?: number;
}) {
  const colors = useColors();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const floorId = `court-floor-${id}`;
  const edgeId = `court-edge-${id}`;
  const lines = contrast ? colors.paper : colors.courtLine;
  const singlesEdge = 0.83;
  const tl = project(-1, 0), tr = project(1, 0), bl = project(-1, 1), br = project(1, 1);
  const nl = project(-1, 0.5), nr = project(1, 0.5);
  const netLeft = project(-1.04, 0.5, 10), netRight = project(1.04, 0.5, 10);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%" viewBox={`0 ${-headroom} 100 ${100 + headroom}`} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={floorId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.courtFar} />
            <Stop offset="1" stopColor={colors.court} />
          </LinearGradient>
          <LinearGradient id={edgeId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.brand} />
            <Stop offset="1" stopColor={colors.live} />
          </LinearGradient>
        </Defs>
        <Ellipse cx="50" cy="95" rx="47" ry="4" fill={colors.ink} opacity={0.6} />
        <Polygon points={pointString([bl, br, { x: br.x - 1.5, y: 96 }, { x: bl.x + 1.5, y: 96 }])} fill={`url(#${edgeId})`} />
        <Polygon points={pointString([tl, tr, br, bl])} fill={`url(#${floorId})`} />
        {floorMarks}
        <Polygon points={pointString([tl, tr, br, bl])} fill="none" stroke={lines} strokeWidth={0.48} />
        {[-singlesEdge, singlesEdge].map((x) => <CourtLine key={x} a={project(x, 0)} b={project(x, 1)} stroke={lines} />)}
        {[0.09, 0.35, 0.65, 0.91].map((d) => <CourtLine key={d} a={project(-1, d)} b={project(1, d)} stroke={lines} />)}
        <CourtLine a={project(0, 0)} b={project(0, 0.35)} stroke={lines} />
        <CourtLine a={project(0, 0.65)} b={project(0, 1)} stroke={lines} />
        <Polygon points={pointString([netLeft, netRight, nr, nl])} fill={colors.live} opacity={0.42} />
        {Array.from({ length: 15 }, (_, i) => {
          const x = -1 + i / 7;
          return <CourtLine key={x} a={project(x, 0.5, 10)} b={project(x, 0.5)} stroke={lines} opacity={0.28} strokeWidth={0.22} />;
        })}
        {[2.5, 5, 7.5].map((h) => <CourtLine key={h} a={project(-1, 0.5, h)} b={project(1, 0.5, h)} stroke={lines} opacity={0.28} strokeWidth={0.22} />)}
        <CourtLine a={netLeft} b={netRight} stroke={colors.paper} strokeWidth={0.85} />
        <CourtLine a={netLeft} b={project(-1.04, 0.5)} stroke={colors.paper} strokeWidth={0.72} />
        <CourtLine a={netRight} b={project(1.04, 0.5)} stroke={colors.paper} strokeWidth={0.72} />
        {children}
      </Svg>
    </View>
  );
}
