import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Room, RoomType } from '../../types/plan';

const ROOM_FLOOR_COLOR: Record<RoomType, string> = {
  living: '#1e3a5f',
  bedroom: '#2e2a5a',
  kitchen: '#4a3720',
  bathroom: '#154552',
  hall: '#1c3d36',
  other: '#273449',
};

interface Floors3DProps {
  rooms: Room[];
  ceilingHeight: number;
  showCeiling: boolean;
}

export function Floors3D({ rooms, ceilingHeight, showCeiling }: Floors3DProps) {
  const roomMeshes = useMemo(() => {
    return rooms
      .filter((r) => r.polygon.length >= 3)
      .map((room) => {
        const shape = new THREE.Shape();
        shape.moveTo(room.polygon[0].x, room.polygon[0].y);
        for (let i = 1; i < room.polygon.length; i += 1) {
          shape.lineTo(room.polygon[i].x, room.polygon[i].y);
        }
        shape.closePath();
        const geometry = new THREE.ShapeGeometry(shape);
        return {
          id: room.id,
          color: ROOM_FLOOR_COLOR[room.type] ?? ROOM_FLOOR_COLOR.other,
          geometry,
        };
      });
  }, [rooms]);

  useEffect(() => {
    return () => {
      for (const item of roomMeshes) {
        item.geometry.dispose();
      }
    };
  }, [roomMeshes]);

  return (
    <group>
      {roomMeshes.map((rm) => (
        <mesh
          key={`floor-${rm.id}`}
          geometry={rm.geometry}
          position={[0, 0.005, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <meshStandardMaterial
            color={rm.color}
            side={THREE.DoubleSide}
            roughness={0.88}
            metalness={0.05}
          />
        </mesh>
      ))}

      <group visible={showCeiling}>
        {roomMeshes.map((rm) => (
          <mesh
            key={`ceil-${rm.id}`}
            geometry={rm.geometry}
            position={[0, ceilingHeight, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <meshStandardMaterial
              color="#cbd5e1"
              transparent
              opacity={0.24}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
