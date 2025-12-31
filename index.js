import * as THREE from "three";
import { OrbitControls } from 'jsm/controls/OrbitControls.js';
import { OBJLoader } from "jsm/loaders/OBJLoader.js";
import getSun from "./src/getSun.js";
import getNebula from "./src/getNebula.js";
import getStarfield from "./src/getStarfield.js";
import getPlanet from "./src/getPlanet.js";
import getAsteroidBelt from "./src/getAsteroidBelt.js";
import getElipticLines from "./src/getElipticLines.js";
import { BELLA_PHOTO } from "./src/bellaPhoto.js";


// Audio musik otomatis
const audio = document.createElement('audio');
audio.src = 'music.mp3';
audio.preload = 'auto';
audio.volume = 0.6;
audio.style.display = 'none';
document.body.appendChild(audio);
// Play otomatis (beberapa browser butuh interaksi user, tapi tetap coba play)
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    audio.currentTime = 0;
    audio.play().catch(()=>{});
  }, 300);
});

// Jika autoplay gagal, klik di mana saja akan coba play musik
window.addEventListener('click', () => {
  if (audio.paused) {
    audio.currentTime = 0;
    audio.play().catch(()=>{});
  }
});

const w = window.innerWidth;
const h = window.innerHeight;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
camera.position.set(0, 2.5, 4);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio || 1);
renderer.setSize(w, h);
// renderer.toneMapping = THREE.ACESFilmicToneMapping;
// renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// const wireMat = new THREE.MeshBasicMaterial({ color: 0x00ff00, wireframe: true});
// scene.overrideMaterial = wireMat;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.03;
const useAnimatedCamera = true;
function initScene(data) {
  const { objs } = data;
  const solarSystem = new THREE.Group();
  solarSystem.userData.update = (t) => {
    solarSystem.children.forEach((child) => {
      child.userData.update?.(t);
    });
  };
  scene.add(solarSystem);

  const sun = getSun();
  solarSystem.add(sun);

  const mercury = getPlanet({ size: 0.1, distance: 1.25, img: 'mercury.png' });
  solarSystem.add(mercury);

  const venus = getPlanet({ size: 0.2, distance: 1.65, img: 'venus.png' });
  solarSystem.add(venus);

  // --- Ambil referensi mesh bulan ---
  let moonMesh = null;
  const moon = getPlanet({ size: 0.075, distance: 0.4, img: 'moon.png' });
  // Cari mesh bulan dari group orbit
  moon.traverse(obj => {
    if (obj.isMesh && !moonMesh) moonMesh = obj;
  });
  const earth = getPlanet({ children: [moon], size: 0.225, distance: 2.0, img: 'earth.png' });
  solarSystem.add(earth);

  // Sprite langit foto Bella (disembunyikan dulu)
  const bellaTexture = new THREE.TextureLoader().load(BELLA_PHOTO);
  bellaTexture.minFilter = THREE.LinearFilter;
  bellaTexture.magFilter = THREE.LinearFilter;
  bellaTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  bellaTexture.needsUpdate = true;
  const aspect = 16/9; // Ganti sesuai rasio foto jika perlu
  const width = 13, height = width / aspect;
  const bellaPlaneGeo = new THREE.PlaneGeometry(width, height);
  const bellaPlaneMat = new THREE.MeshBasicMaterial({ map: bellaTexture, transparent: true, opacity: 0.97 });
  const bellaPlane = new THREE.Mesh(bellaPlaneGeo, bellaPlaneMat);
  bellaPlane.position.set(0, 2.5, -9);
  bellaPlane.visible = false;
  scene.add(bellaPlane);

  const mars = getPlanet({ size: 0.15, distance: 2.25, img: 'mars.png' });
  solarSystem.add(mars);

  const asteroidBelt = getAsteroidBelt(objs);
  solarSystem.add(asteroidBelt);

  const jupiter = getPlanet({ size: 0.4, distance: 2.75, img: 'jupiter.png' });
  solarSystem.add(jupiter);

  const sRingGeo = new THREE.TorusGeometry(0.6, 0.15, 8, 64);
  const sRingMat = new THREE.MeshStandardMaterial();
  const saturnRing = new THREE.Mesh(sRingGeo, sRingMat);
  saturnRing.scale.z = 0.1;
  saturnRing.rotation.x = Math.PI * 0.5;
  const saturn = getPlanet({ children: [saturnRing], size: 0.35, distance: 3.25, img: 'saturn.png' });
  solarSystem.add(saturn);

  const uRingGeo = new THREE.TorusGeometry(0.5, 0.05, 8, 64);
  const uRingMat = new THREE.MeshStandardMaterial();
  const uranusRing = new THREE.Mesh(uRingGeo, uRingMat);
  uranusRing.scale.z = 0.1;
  const uranus = getPlanet({ children: [uranusRing], size: 0.3, distance: 3.75, img: 'uranus.png' });
  solarSystem.add(uranus);

  const neptune = getPlanet({ size: 0.3, distance: 4.25, img: 'neptune.png' });
  solarSystem.add(neptune);

  const elipticLines = getElipticLines();
  solarSystem.add(elipticLines);

  // --- Starfield dengan akses ke geometry untuk animasi ---
  const starfield = getStarfield({ numStars: 500, size: 0.35 });
  scene.add(starfield);

  // --- Heart shape points (2D, lalu diangkat ke Z) ---
  function heartShape3D(num, scale = 12, z = 0) {
    const points = [];
    for (let i = 0; i < num; i++) {
      const t = Math.PI - (i / num) * 2 * Math.PI;
      const x = scale * 16 * Math.pow(Math.sin(t), 3);
      const y = scale * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      points.push(new THREE.Vector3(x, y, z));
    }
    return points;
  }

  let heartAnim = false;
  let heartProgress = 0;
  let heartPoints = heartShape3D(500, 0.18, 0);
  let bellaSkyShown = false;
  // Untuk efek slow motion/gelombang
  const starDelays = Array.from({length: 500}, (_, i) => 0.5 * Math.sin(i/40) + Math.random() * 0.5);

  // Sprite teks Happy New Year dan kata-kata romantis di atas foto Bella
  // Ukuran dan posisi otomatis mengikuti foto
  const textCanvas = document.createElement('canvas');
  textCanvas.width = 1024;
  textCanvas.height = 320;
  const textCtx = textCanvas.getContext('2d');
  // Teks utama
  textCtx.font = 'bold 90px sans-serif';
  textCtx.textAlign = 'center';
  textCtx.shadowColor = '#fff6b0';
  textCtx.shadowBlur = 24;
  textCtx.fillStyle = '#fff';
  textCtx.fillText('Happy New Year, Bella!', 512, 110);
  // Teks bawah
  textCtx.font = 'bold 44px sans-serif';
  textCtx.shadowColor = '#ffb6c1';
  textCtx.shadowBlur = 12;
  textCtx.fillStyle = '#fff';
  textCtx.fillText('semoga semua yang kamu impikan tercapai', 512, 180);
  textCtx.fillText('dan semoga kita tetap bersama ya ❤️', 512, 235);
  const textTex = new THREE.CanvasTexture(textCanvas);
  const textMat = new THREE.SpriteMaterial({ map: textTex, transparent: true });
  const textSprite = new THREE.Sprite(textMat);
  textSprite.scale.set(8, 2.7, 1); // Lebar mengikuti foto, tinggi proporsional
  textSprite.position.set(0, 8, -9.01); // Di atas foto Bella
  textSprite.visible = false;
  scene.add(textSprite);

  const dirLight = new THREE.DirectionalLight(0x0099ff, 1);
  dirLight.position.set(0, 1, 0);
  scene.add(dirLight);

  const nebula = getNebula({
    hue: 0.6,
    numSprites: 10,
    opacity: 0.2,
    radius: 40,
    size: 80,
    z: -50.5,
  });
  scene.add(nebula);

  const anotherNebula = getNebula({
    hue: 0.0,
    numSprites: 10,
    opacity: 0.2,
    radius: 40,
    size: 80,
    z: 50.5,
  });
  scene.add(anotherNebula);

  // Hilangkan animasi kamera ke bulan

  function animate(t = 0) {
    const time = t * 0.0002;
    requestAnimationFrame(animate);
    solarSystem.userData.update(time);




    // Heart animation: bintang membentuk hati
    if (heartAnim) {
      heartProgress += 0.012;
      const posAttr = starfield.geometry.getAttribute('position');
      for (let i = 0; i < posAttr.count; i++) {
        // Efek slow motion: tiap bintang delay sendiri
        const delay = starDelays[i];
        // Easing: cubic
        let localProgress = Math.max(0, Math.min((heartProgress - delay) / 0.7, 1));
        localProgress = localProgress < 1 ? 1 - Math.pow(1 - localProgress, 3) : 1;
        const orig = posAttr.getX(i), origY = posAttr.getY(i), origZ = posAttr.getZ(i);
        const target = heartPoints[i];
        let x = orig + (target.x - orig) * localProgress;
        let y = origY + (target.y - origY) * localProgress;
        let z = origZ + (target.z - origZ) * localProgress;
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
      // Tampilkan foto & teks jika semua bintang sudah sampai
      if (heartProgress >= 1.7 && !bellaSkyShown) {
        setTimeout(() => {
          bellaPlane.visible = true;
          textSprite.visible = true;
          bellaSkyShown = true;
        }, 1200);
      }
    } else {
      controls.update();
    }

    renderer.render(scene, camera);
  }


  // Tambahkan tombol overlay untuk trigger animasi
  const btn = document.createElement('button');
  btn.textContent = 'Klik di sini untuk kejutan';
  btn.style.position = 'fixed';
  btn.style.bottom = '32px';
  btn.style.right = '32px';
  btn.style.zIndex = 1000;
  btn.style.padding = '18px 32px';
  btn.style.fontSize = '1.3rem';
  btn.style.background = 'linear-gradient(90deg,#ffb347,#ffcc33)';
  btn.style.color = '#7a4c00';
  btn.style.border = 'none';
  btn.style.borderRadius = '16px';
  btn.style.boxShadow = '0 4px 16px #0003';
  btn.style.cursor = 'pointer';
  btn.style.fontWeight = 'bold';
  btn.style.transition = 'transform 0.1s';
  btn.onpointerdown = () => btn.style.transform = 'scale(0.97)';
  btn.onpointerup = () => btn.style.transform = '';
  document.body.appendChild(btn);

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!heartAnim && !bellaSkyShown) {
      heartAnim = true;
      heartProgress = 0;
      btn.remove();
    }
  });

  animate();
}

const sceneData = {
  objs: [],
};
const manager = new THREE.LoadingManager();
manager.onLoad = () => initScene(sceneData);
const loader = new OBJLoader(manager);
const objs = ['Rock1', 'Rock2', 'Rock3'];
objs.forEach((name) => {
  let path = `./rocks/${name}.obj`;
  loader.load(path, (obj) => {
    obj.traverse((child) => {
      if (child.isMesh) {
        sceneData.objs.push(child);
      }
    });
  });
});


function handleWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', handleWindowResize, false);