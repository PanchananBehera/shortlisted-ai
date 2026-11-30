import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import { AIAvatar } from './AIAvatar';

export default function InterviewScene({ avatarState }) {
  return (
    // ✅ FIX 1: Changed 'h-96' to 'h-full' so it perfectly fits the mobile container
    <div className="w-full h-full bg-gradient-to-b from-gray-900 to-black rounded-xl overflow-hidden shadow-2xl border border-gray-700 relative">
      <Canvas 
        shadows
        dpr={[1, 2]} // ✅ FIX 2: "Medium-High" Resolution (Crisp on mobile retina screens, fast performance)
        camera={{ position: [0, 0.5, 6], fov: 55 }} // ✅ FIX 3: Pulled back camera + wider angle to prevent cutoff
        gl={{ antialias: true, alpha: true }}
      >
        {/* 💡 Brighter, Multi-Directional Lighting */}
        <ambientLight intensity={1.0} />
        <directionalLight 
          position={[5, 10, 5]} 
          intensity={1.5} 
          castShadow 
          shadow-mapSize={[1024, 1024]}
        />
        <pointLight position={[-5, 5, -5]} intensity={0.8} />
        <spotLight 
          position={[0, 12, 0]} 
          intensity={1.2} 
          angle={0.4} 
          penumbra={1} 
        />
        
        {/* 🤖 The Avatar */}
        <AIAvatar currentState={avatarState} />
        
        {/* 🌍 Environment & Ground */}
        <Environment preset="city" />
        <ContactShadows 
          position={[0, -1.5, 0]}  // Matches PacoBot's dynamically aligned base
          opacity={0.6} 
          scale={25} 
          blur={2.5} 
          far={12} 
        />
        
        {/* 🎥 Camera Controls (Locked for interview flow) */}
        <OrbitControls 
          enableZoom={false} 
          enablePan={false}
          enableRotate={false}
          minPolarAngle={0.5}   // Allow looking slightly down
          maxPolarAngle={2.5}   // Allow looking slightly up
        />
      </Canvas>
    </div>
  );
}