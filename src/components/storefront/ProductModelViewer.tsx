/**
 * The product's 3D shoe (plan 11): a browser-only chunk, imported lazily by ProductDetailView the
 * first time the shopper opens 3D, so three.js never reaches the server build or the first load.
 *
 * Loads the GLB from Wix Media (plan 10: meshopt-compressed, so the loader needs three's own
 * MeshoptDecoder, never a CDN), tints each part with the picked color's preset (the models have
 * neutral shading baked in), frames the shoe itself (AGENTS.md: drei Bounds misframes), and lets
 * the shopper turn and zoom it. Load errors throw to the parent's error boundary.
 */
import { Canvas, invalidate, useFrame, useLoader, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Box3, Color, MathUtils, Mesh, Object3D, Sphere, Triangle, Vector3, type Material, type PerspectiveCamera } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ProductModel } from '../../data/product';

export interface ProductModelViewerProps {
	model: ProductModel;
	/** The picked color's choiceId; null or unknown uses the color the model was made from. */
	choiceId: string | null;
	/** A custom design (plan 12): zone → hex. Wins over the colorway preset when set. */
	custom?: Record<string, string> | null;
	/** Fired once, after the shoe's first frame. */
	onReady: () => void;
	/** Fired once per model: each zone's share of the shoe's surface, in percent (plan 12). */
	onShares?: (shares: Record<string, number>) => void;
}

const FOV = 30;
/** Camera direction: three-quarter front, slightly above, like the photos. */
const VIEW = new Vector3(0.75, 0.35, 1).normalize();

type Tintable = Material & { color: Color };
const tintable = (m: Material): m is Tintable => (m as Partial<Tintable>).color instanceof Color;

function presetFor(model: ProductModel, choiceId: string | null) {
	return model.presets.find((p) => p.choiceId === choiceId) ?? model.presets.find((p) => p.choiceId === model.madeFromColor) ?? model.presets[0];
}

/** The loaded shoe: a clone with its own materials, grouped by color zone. */
/** World-space surface area of a mesh (quantized positions are read through the attribute, denormalized). */
function surfaceArea(mesh: Mesh): number {
	const pos = mesh.geometry.getAttribute('position');
	if (!pos) return 0;
	const idx = mesh.geometry.getIndex();
	const tri = new Triangle();
	const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
	const count = idx ? idx.count : pos.count;
	let area = 0;
	for (let i = 0; i + 2 < count; i += 3) {
		const [ia, ib, ic] = idx ? [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)] : [i, i + 1, i + 2];
		a.fromBufferAttribute(pos, ia).applyMatrix4(mesh.matrixWorld);
		b.fromBufferAttribute(pos, ib).applyMatrix4(mesh.matrixWorld);
		c.fromBufferAttribute(pos, ic).applyMatrix4(mesh.matrixWorld);
		area += tri.set(a, b, c).getArea();
	}
	return area;
}

function Shoe({ model, choiceId, custom, onReady, onShares, onRadius }: ProductModelViewerProps & { onRadius: (r: number) => void }) {
	const gltf = useLoader(GLTFLoader, model.modelUrl, (loader) => {
		loader.setMeshoptDecoder(MeshoptDecoder);
	});

	const { root, zones, shares } = useMemo(() => {
		const zoneOf = new Map(model.parts.map((p) => [p.node, p.zone]));
		const root = gltf.scene.clone(true);
		const zones = new Map<string, Tintable[]>();
		const meshesByZone = new Map<string, Mesh[]>();
		root.traverse((o) => {
			if (!(o instanceof Mesh)) return;
			// A node with several primitives becomes a group of meshes: its zone is the named ancestor's.
			let zone: string | undefined;
			for (let n: Object3D | null = o; n && !zone; n = n.parent) zone = zoneOf.get(n.name);
			const mats = (Array.isArray(o.material) ? o.material : [o.material]).map((m: Material) => m.clone());
			o.material = Array.isArray(o.material) ? mats : mats[0];
			if (!zone) return;
			meshesByZone.set(zone, [...(meshesByZone.get(zone) ?? []), o]);
			const list = zones.get(zone) ?? [];
			list.push(...mats.filter(tintable));
			zones.set(zone, list);
		});
		// Face forward, then center on the shoe's own bounds.
		root.rotation.y = MathUtils.degToRad(model.rotateYDegrees);
		root.updateMatrixWorld(true);
		const box = new Box3().setFromObject(root);
		root.position.sub(box.getCenter(new Vector3()));
		root.updateMatrixWorld(true);
		// Each zone's share of the surface: the design circle's proportions.
		const areas = [...meshesByZone].map(([zone, meshes]) => [zone, meshes.reduce((t, m) => t + surfaceArea(m), 0)] as const);
		const total = areas.reduce((t, [, a]) => t + a, 0) || 1;
		const shares = Object.fromEntries(areas.map(([zone, a]) => [zone, Math.round((a / total) * 1000) / 10]));
		return { root, zones, shares };
	}, [gltf, model]);

	useLayoutEffect(() => {
		onRadius(new Box3().setFromObject(root).getBoundingSphere(new Sphere()).radius);
	}, [root, onRadius]);

	useEffect(() => {
		onShares?.(shares);
		// once per model
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [shares]);

	useLayoutEffect(() => {
		const preset = presetFor(model, choiceId);
		for (const [zone, mats] of zones) {
			const hex = custom?.[zone] ?? preset?.zones[zone];
			if (hex) for (const m of mats) m.color.set(hex);
		}
		invalidate();
	}, [model, choiceId, custom, zones]);

	const ready = useRef(false);
	useFrame(() => {
		if (ready.current) return;
		ready.current = true;
		// after this frame is drawn
		requestAnimationFrame(() => onReady());
	});

	return <primitive object={root} />;
}

/** Frame the shoe and let the shopper turn (drag, arrow keys) and zoom (wheel, pinch); no panning. */
function Controls({ radius }: { radius: number }) {
	const camera = useThree((s) => s.camera) as PerspectiveCamera;
	const gl = useThree((s) => s.gl);
	const controls = useMemo(() => new OrbitControls(camera, gl.domElement), [camera, gl]);

	useEffect(() => {
		if (!radius) return;
		const distance = radius / Math.sin(MathUtils.degToRad(FOV / 2)) * 0.9;
		camera.position.copy(VIEW).multiplyScalar(distance);
		camera.near = distance / 50;
		camera.far = distance * 10;
		camera.updateProjectionMatrix();
		Object.assign(controls, {
			enablePan: false,
			enableDamping: true,
			minDistance: distance * 0.7,
			maxDistance: distance * 1.6,
			autoRotate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
			autoRotateSpeed: 1.2,
		});
		controls.target.set(0, 0, 0);
		controls.update();
		invalidate();
	}, [radius, camera, controls]);

	useEffect(() => {
		const stage = gl.domElement.closest<HTMLElement>('[data-3d-stage]');
		if (stage) controls.listenToKeyEvents(stage);
		// The first touch stops the turning on its own, for good.
		const stop = () => {
			controls.autoRotate = false;
		};
		controls.addEventListener('start', stop);
		controls.addEventListener('change', () => invalidate());
		return () => {
			controls.removeEventListener('start', stop);
			controls.stopListenToKeyEvents();
			controls.dispose();
		};
	}, [controls, gl]);

	// Demand rendering: keep drawing only while the shoe is still moving (turning or easing out).
	useFrame(() => {
		if (controls.update()) invalidate();
	});
	return null;
}

/** Drop a failed (or loaded) model from the loader's cache, so the next open downloads it again. */
export function forgetModel(url: string): void {
	useLoader.clear(GLTFLoader, url);
}

/** Holds the measured radius so Controls frames the shoe once it's loaded. */
function Stage(props: ProductModelViewerProps) {
	const [radius, setRadius] = useState(0);
	return (
		<>
			<Shoe {...props} onRadius={setRadius} />
			<Controls radius={radius} />
		</>
	);
}

export default function ProductModelViewer(props: ProductModelViewerProps) {
	return (
		<Canvas className="pdp-gallery__canvas" frameloop="demand" dpr={[1, 2]} flat gl={{ antialias: true, alpha: true }} camera={{ fov: FOV, position: [0, 0, 10] }}>
			{/* White studio light: the shoe's colors come from the presets, not from the lights. */}
			<hemisphereLight args={[0xffffff, 0x8a8a8a, 2.2]} />
			<directionalLight position={[3, 5, 4]} intensity={1.2} />
			<Stage {...props} />
		</Canvas>
	);
}
