import { useEffect, useRef, useState } from 'react'
import { GarmentPreview } from '../stepperShared'
import { stepperColors } from '../stepperData'

function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

export default function Preview3D({ d }) {
  const hostRef = useRef(null)
  const apiRef = useRef(null)
  const [failed, setFailed] = useState(() => typeof window !== 'undefined' && !webglAvailable())
  const [ready, setReady] = useState(false)
  const dRef = useRef(d)
  dRef.current = d

  useEffect(() => {
    if (failed) return undefined
    let disposed = false
    let cleanup = () => {}
    Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js'), import('three/examples/jsm/environments/RoomEnvironment.js'), import('./build')])
      .then(([THREE, { OrbitControls }, { RoomEnvironment }, { buildGarment }]) => {
        if (disposed || !hostRef.current) return
        const host = hostRef.current
        let renderer
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
        } catch {
          setFailed(true)
          return
        }
        const mobile = window.matchMedia('(max-width: 899px)').matches
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2))
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 0.92
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = THREE.PCFShadowMap
        renderer.domElement.setAttribute('aria-hidden', 'true')
        renderer.domElement.style.touchAction = 'pan-y'
        host.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const pmrem = new THREE.PMREMGenerator(renderer)
        const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
        scene.environment = env.texture
        scene.environmentIntensity = 0.42

        const bg = document.createElement('canvas')
        bg.width = 8
        bg.height = 256
        const bx = bg.getContext('2d')
        const grd = bx.createLinearGradient(0, 0, 0, 256)
        grd.addColorStop(0, '#F6EFE4')
        grd.addColorStop(0.6, '#EBDFCE')
        grd.addColorStop(1, '#DCCBB4')
        bx.fillStyle = grd
        bx.fillRect(0, 0, 8, 256)
        const bgTex = new THREE.CanvasTexture(bg)
        bgTex.colorSpace = THREE.SRGBColorSpace
        scene.background = bgTex

        scene.add(new THREE.HemisphereLight('#fff9f0', '#b8a288', 0.40))
        const key = new THREE.DirectionalLight('#fff6eb', 2.0)
        key.position.set(-2.2, 5.5, 3.2)
        key.castShadow = true
        key.shadow.mapSize.set(mobile ? 512 : 1024, mobile ? 512 : 1024)
        key.shadow.radius = 6
        key.shadow.camera.left = -3
        key.shadow.camera.right = 3
        key.shadow.camera.top = 3
        key.shadow.camera.bottom = -3
        key.shadow.bias = -0.0004
        scene.add(key)
        const fill = new THREE.DirectionalLight('#eef4f7', 0.62)
        const rim = new THREE.DirectionalLight('#fff5e4', 1.15)
        rim.position.set(2.5, 3.0, -3.5)
        scene.add(rim)
        fill.position.set(3, 1, 2)
        scene.add(fill)

        const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.10, color: '#30231F' }))
        floor.rotation.x = -Math.PI / 2
        floor.receiveShadow = true
        scene.add(floor)

        // soft contact shadow blob under the garment
        const blobCanvas = document.createElement('canvas')
        blobCanvas.width = blobCanvas.height = 256
        const bctx = blobCanvas.getContext('2d')
        const bg2 = bctx.createRadialGradient(128, 128, 10, 128, 128, 126)
        bg2.addColorStop(0, 'rgba(48,35,31,0.42)')
        bg2.addColorStop(0.45, 'rgba(48,35,31,0.20)')
        bg2.addColorStop(1, 'rgba(48,35,31,0)')
        bctx.fillStyle = bg2
        bctx.fillRect(0, 0, 256, 256)
        const blobTex = new THREE.CanvasTexture(blobCanvas)
        const blob = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }),
        )
        blob.rotation.x = -Math.PI / 2
        scene.add(blob)

        const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100)
        camera.position.set(1.50, 0.06, 6.3)

        const controls = new OrbitControls(camera, renderer.domElement)
        controls.enablePan = false
        controls.enableZoom = false
        controls.enableDamping = true
        controls.dampingFactor = 0.08
        controls.minPolarAngle = Math.PI * 0.36
        controls.maxPolarAngle = Math.PI * 0.58
        controls.target.set(0, 0, 0)
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
        controls.autoRotate = !reduce.matches
        controls.autoRotateSpeed = 0.7
        let idleTimer = 0
        controls.addEventListener('start', () => {
          controls.autoRotate = false
          window.clearTimeout(idleTimer)
        })
        controls.addEventListener('end', () => {
          window.clearTimeout(idleTimer)
          idleTimer = window.setTimeout(() => {
            if (!reduce.matches) controls.autoRotate = true
          }, 2500)
        })

        let garment = null
        let key3d = ''
        const signature = (s) => JSON.stringify([s.piece, s.cut, s.fabric, s.print, s.color, s.details, s.initials])

        const rebuild = (s) => {
          const sig = signature(s)
          if (sig === key3d) return
          key3d = sig
          if (garment) {
            scene.remove(garment)
            garment.userData.dispose?.()
          }
          const hex = stepperColors.find((c) => c.id === s.color)?.hex || '#D8C8B4'
          garment = buildGarment({ ...s, colorHex: hex }, { mobile })
          scene.add(garment)
          floor.position.y = garment.userData.floorY ?? -1.3
          blob.position.y = floor.position.y + 0.004
          blob.scale.set(garment.userData.footX ?? 2.6, garment.userData.footZ ?? 1.8, 1)
          fitCamera()
        }

        const fitCamera = () => {
          if (!garment) return
          const box = new THREE.Box3().setFromObject(garment)
          const size = box.getSize(new THREE.Vector3())
          const vFov = THREE.MathUtils.degToRad(camera.fov)
          const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(camera.aspect, 0.2))
          const distY = (size.y / 2) / Math.tan(vFov / 2)
          const distX = (size.x / 2 + size.z * 0.28) / Math.tan(hFov / 2)
          const dist = Math.max(distY, distX) * (mobile ? 1.04 : 1.15) + size.z * (mobile ? 0.20 : 0.30)
          const dir = camera.position.clone().sub(controls.target)
          if (dir.lengthSq() < 1e-6) dir.set(0.22, 0.12, 1)
          dir.normalize()
          camera.position.copy(controls.target).add(dir.multiplyScalar(dist))
          camera.near = Math.max(0.1, dist - Math.max(size.x, size.y, size.z) * 1.4)
          camera.far = dist + Math.max(size.x, size.y, size.z) * 3 + 8
          camera.updateProjectionMatrix()
        }

        const resize = () => {
          const w = host.clientWidth || 1
          const h = host.clientHeight || 1
          renderer.setSize(w, h, false)
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          fitCamera()
        }
        resize()
        const ro = new ResizeObserver(resize)
        ro.observe(host)

        rebuild(dRef.current)
        setReady(true)

        let raf = 0
        let visible = true
        const io = new IntersectionObserver((entries) => {
          visible = entries[0]?.isIntersecting ?? true
        })
        io.observe(host)
        const tick = () => {
          raf = requestAnimationFrame(tick)
          if (!visible || document.hidden) return
          rebuild(dRef.current)
          controls.update()
          renderer.render(scene, camera)
        }
        tick()

        const onLost = (e) => {
          e.preventDefault()
          setFailed(true)
        }
        renderer.domElement.addEventListener('webglcontextlost', onLost)

        cleanup = () => {
          cancelAnimationFrame(raf)
          window.clearTimeout(idleTimer)
          ro.disconnect()
          io.disconnect()
          controls.dispose()
          if (garment) garment.userData.dispose?.()
          env.dispose()
          pmrem.dispose()
          bgTex.dispose()
          floor.geometry.dispose()
          blob.geometry.dispose()
          blob.material.dispose()
          blobTex.dispose()
          floor.material.dispose()
          renderer.dispose()
          renderer.domElement.remove()
        }
        apiRef.current = { rebuild }
      })
      .catch(() => setFailed(true))
    return () => {
      disposed = true
      cleanup()
    }
  }, [failed])

  const name = d.piece === 'bikini' ? 'bikini' : d.piece === 'sunga' ? 'sunga' : d.piece === 'shorts' ? 'swim shorts' : 'swimwear'

  if (failed) {
    return (
      <div className="preview3d is-fallback">
        <GarmentPreview d={d} />
      </div>
    )
  }

  return (
    <figure className={`preview3d${ready ? ' is-ready' : ''}`}>
      <div ref={hostRef} className="preview3d-canvas" role="img" aria-label={`3D preview of your ${name} design. Drag to rotate.`} />
      <figcaption className="preview3d-hint">
        <span lang="pt-BR">Arraste para girar</span> · Drag to rotate
      </figcaption>
    </figure>
  )
}
