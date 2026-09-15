/**
 * ParticleBackground Component
 * 3D animated film-grain particles using Three.js with gold/teal cinematic theme.
 * Degrades gracefully if WebGL is unavailable.
 */

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const ParticleBackground = () => {
    const mountRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const mount = mountRef.current
        if (!mount) return

        // Graceful degradation check
        const canvas = document.createElement('canvas')
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
        if (!gl) return // GPU not available — show CSS fallback only

        // Scene setup
        const scene = new THREE.Scene()
        scene.background = new THREE.Color(0x0A0A0F) // matches --color-bg

        const width = window.innerWidth
        const height = window.innerHeight
        const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000)
        camera.position.z = 30

        const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false })
        renderer.setSize(width, height)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        mount.appendChild(renderer.domElement)

        // ——— Particle system: 3 depth layers ———
        const layers: THREE.Points[] = []

        const layerConfigs = [
            // Near — large gold particles
            { count: 80, spread: 60, size: 0.12, color: 0xC9A84C, opacity: 0.9 },
            // Mid — medium teal particles
            { count: 140, spread: 100, size: 0.07, color: 0x2DC9A0, opacity: 0.55 },
            // Far — tiny muted particles
            { count: 200, spread: 160, size: 0.04, color: 0x6B6B85, opacity: 0.35 },
        ]

        layerConfigs.forEach(cfg => {
            const geo = new THREE.BufferGeometry()
            const pos = new Float32Array(cfg.count * 3)
            for (let i = 0; i < cfg.count * 3; i += 3) {
                pos[i]     = (Math.random() - 0.5) * cfg.spread
                pos[i + 1] = (Math.random() - 0.5) * cfg.spread
                pos[i + 2] = (Math.random() - 0.5) * cfg.spread
            }
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
            const mat = new THREE.PointsMaterial({
                color: cfg.color,
                size: cfg.size,
                sizeAttenuation: true,
                transparent: true,
                opacity: cfg.opacity,
            })
            const pts = new THREE.Points(geo, mat)
            // Slightly different initial rotation per layer for depth
            pts.rotation.x = Math.random() * Math.PI
            pts.rotation.y = Math.random() * Math.PI
            scene.add(pts)
            layers.push(pts)
        })

        // Mouse parallax
        const rot = { x: 0, y: 0 }
        const target = { x: 0, y: 0 }

        const onMouseMove = (e: MouseEvent) => {
            target.x = ((e.clientY / window.innerHeight) * 2 - 1) * 0.5
            target.y = ((e.clientX / window.innerWidth) * 2 - 1) * 0.5
        }
        window.addEventListener('mousemove', onMouseMove)

        // Resize
        const onResize = () => {
            const w = window.innerWidth
            const h = window.innerHeight
            camera.aspect = w / h
            camera.updateProjectionMatrix()
            renderer.setSize(w, h)
        }
        window.addEventListener('resize', onResize)

        // Animation loop — each layer drifts at different speeds
        let frameId: number
        const speeds = [0.00015, 0.00025, 0.0004]
        const yawSpeeds = [0.0002, 0.00035, 0.0005]

        const animate = () => {
            frameId = requestAnimationFrame(animate)
            rot.x += (target.x - rot.x) * 0.04
            rot.y += (target.y - rot.y) * 0.04

            layers.forEach((layer, i) => {
                layer.rotation.x += speeds[i] + rot.x * 0.0001
                layer.rotation.y += yawSpeeds[i] + rot.y * 0.0001
            })

            renderer.render(scene, camera)
        }
        animate()

        return () => {
            cancelAnimationFrame(frameId)
            window.removeEventListener('mousemove', onMouseMove)
            window.removeEventListener('resize', onResize)
            renderer.dispose()
            if (mount.contains(renderer.domElement)) {
                mount.removeChild(renderer.domElement)
            }
            layers.forEach(l => {
                ;(l.geometry as THREE.BufferGeometry).dispose()
                ;(l.material as THREE.PointsMaterial).dispose()
            })
        }
    }, [])

    return (
        <div
            ref={mountRef}
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 0,
                pointerEvents: 'none',
                background: 'var(--color-bg)', // CSS fallback if WebGL unavailable
            }}
        />
    )
}

export default ParticleBackground
