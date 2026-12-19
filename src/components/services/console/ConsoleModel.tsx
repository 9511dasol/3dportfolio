import { useGLTF } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import type * as THREE from 'three'
import type { GLTF } from 'three-stdlib'

type ConsoleGLTF = GLTF & {
  nodes: {
    Cube_Material_0: THREE.Mesh;
  }
  materials: {
    Material: THREE.Material;
  }
}

export function ConsoleModel(props: ThreeElements['group']) {
  const { nodes, materials } = useGLTF('/consoleModel.glb') as unknown as ConsoleGLTF
  return (
    <group {...props} dispose={null}>
      <group rotation={[-Math.PI / 2, 0, 0]} scale={1.112}>
        <group rotation={[Math.PI / 2, 0, 0]} scale={0.01}>
          <mesh geometry={nodes.Cube_Material_0.geometry} material={materials.Material} position={[0, 21.93, 0]} scale={100} />
        </group>
      </group>
    </group>
  )
}
