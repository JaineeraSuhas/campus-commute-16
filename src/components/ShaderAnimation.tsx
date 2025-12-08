import { cn } from '@/lib/utils';
import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

type ShaderAnimationProps = Omit<React.ComponentProps<'div'>, 'ref'>;

export function ShaderAnimation({ className, ...props }: ShaderAnimationProps) {
  const { theme } = useTheme();

  const containerRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    particles: THREE.Points[];
    animationId: number;
    count: number;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const SEPARATION = 80;
    const AMOUNTX = 80;
    const AMOUNTY = 80;

    // Scene setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x000000, 1000, 8000);

    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      1,
      10000,
    );
    camera.position.set(0, 400, 1000);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);

    containerRef.current.appendChild(renderer.domElement);

    // Create particles
    const positions: number[] = [];
    const colors: number[] = [];
    const originalPositions: number[] = [];
    const currentHeights: number[] = [];

    // Create geometry for all particles
    const geometry = new THREE.BufferGeometry();

    for (let ix = 0; ix < AMOUNTX; ix++) {
      for (let iy = 0; iy < AMOUNTY; iy++) {
        const x = ix * SEPARATION - (AMOUNTX * SEPARATION) / 2;
        const y = 0;
        const z = iy * SEPARATION - (AMOUNTY * SEPARATION) / 2;

        positions.push(x, y, z);
        originalPositions.push(x, y, z);
        currentHeights.push(0);
        
        // Base colors
        colors.push(0.5, 0.5, 0.5);
      }
    }

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    // Create material
    const material = new THREE.PointsMaterial({
      size: 6,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true,
    });

    // Create points object
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let count = 0;
    let animationId: number;

    // Mouse interaction handler
    const handleMouseMove = (event: MouseEvent) => {
      mouseRef.current.targetX = (event.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.targetY = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Animation function
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      // Smooth mouse following with lerp
      const lerpFactor = 0.08;
      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * lerpFactor;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * lerpFactor;

      const positionAttribute = geometry.attributes.position;
      const colorAttribute = geometry.attributes.color;
      const posArray = positionAttribute.array as Float32Array;
      const colorArray = colorAttribute.array as Float32Array;

      const mouseX = mouseRef.current.x * (AMOUNTX * SEPARATION) / 2;
      const mouseZ = mouseRef.current.y * (AMOUNTY * SEPARATION) / 2;

      let i = 0;
      for (let ix = 0; ix < AMOUNTX; ix++) {
        for (let iy = 0; iy < AMOUNTY; iy++) {
          const index = i * 3;

          const originalX = originalPositions[index];
          const originalZ = originalPositions[index + 2];

          // Calculate distance from mouse
          const dx = originalX - mouseX;
          const dz = originalZ - mouseZ;
          const distance = Math.sqrt(dx * dx + dz * dz);
          const maxDistance = 500;

          // Target height based on mouse proximity
          let targetHeight = 0;
          if (distance < maxDistance) {
            targetHeight = (1 - distance / maxDistance) * 120;
          }

          // Base wave animation
          const waveHeight =
            Math.sin((ix + count) * 0.3) * 25 +
            Math.sin((iy + count) * 0.5) * 25;

          // Smooth height transition (trailing effect)
          const heightLerpFactor = 0.12;
          currentHeights[i] += (targetHeight + waveHeight - currentHeights[i]) * heightLerpFactor;

          posArray[index + 1] = currentHeights[i];

          // Color gradient based on distance from mouse
          const colorIntensity = Math.max(0, 1 - distance / maxDistance);
          const baseColor = theme === 'dark' ? 0.4 : 0.3;
          
          // Gradient from base gray to cyan/purple based on proximity
          colorArray[index] = baseColor + colorIntensity * 0.2; // R - slight increase
          colorArray[index + 1] = baseColor + colorIntensity * 0.6; // G - cyan tint
          colorArray[index + 2] = baseColor + colorIntensity * 0.8; // B - blue/purple

          i++;
        }
      }

      positionAttribute.needsUpdate = true;
      colorAttribute.needsUpdate = true;

      renderer.render(scene, camera);
      count += 0.06;
    };

    // Handle window resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    // Start animation
    animate();

    // Store references
    sceneRef.current = {
      scene,
      camera,
      renderer,
      particles: [points],
      animationId,
      count,
    };

    // Cleanup function
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);

      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);

        sceneRef.current.scene.traverse((object) => {
          if (object instanceof THREE.Points) {
            object.geometry.dispose();
            if (Array.isArray(object.material)) {
              object.material.forEach((material) => material.dispose());
            } else {
              object.material.dispose();
            }
          }
        });

        sceneRef.current.renderer.dispose();

        if (containerRef.current && sceneRef.current.renderer.domElement) {
          containerRef.current.removeChild(
            sceneRef.current.renderer.domElement,
          );
        }
      }
    };
  }, [theme]);

  return (
    <div
      ref={containerRef}
      className={cn('pointer-events-none fixed inset-0 -z-10', className)}
      {...props}
    />
  );
}
