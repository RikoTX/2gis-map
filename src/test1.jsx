import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  Button,
  Space,
  Typography,
  ConfigProvider,
  Divider,
  Switch,
  Slider,
} from "antd";
import { AntCloudOutlined, HomeOutlined } from "@ant-design/icons";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"; // Для реалистичных отражений

const { Text } = Typography;
const { GltfPlugin } = window;
const models = [
  {
    modelId: "03a234cb",
    modelUrl: "1437567dff9d4d4dbf01ea78f03e3f00.glb",
    coordinates: [71.43046369551509, 51.128304704890155],
    rotateZ: -15,
    scale: 2,
    interactive: true,
  },
];

const LOCATIONS = [
  {
    key: "khanshatyr",
    title: "Хан Шатыр",
    center: [71.40390492594445, 51.132298892538635],
    zoom: 17.7,
  },
  {
    key: "baiterek",
    title: "Байтерек",
    center: [71.43045532242593, 51.12829761334831],
    zoom: 18,
  },
];

const MAP_STYLES = [
  {
    key: "day",
    label: "Лето · День",
    styleId: "f334c120-9b3c-44d1-949e-e4d0508b2836",
  },
  {
    key: "night",
    label: "Лето · Ночь",
    styleId: "7eda8a8f-6df9-4daa-979a-f7d225d63fdf",
  },
  {
    key: "winter-day",
    label: "Зима · День",
    styleId: "90190cdb-f8e2-467a-a507-0f61dcf7cf92",
  },
  {
    key: "winter-night",
    label: "Зима · Ночь",
    styleId: "9efcaec3-30a8-4997-a0d8-ae57b5e37357",
  },
];

const BUILDINGS = [
  {
    id: "9570784863375320",
    name: "Хан Шатыр, торгово-развлекательный комплекс",
    address: "​Проспект Туран, 37",
    phone: ["+7 (7172) 57‒26‒26"],
    website: "https://khanshatyr.com",
    description:
      "Торгово-развлекательный центр «Хан Шатыр» — самое большое здание-шатёр в мире. Кроме привычных магазинов, кафе и кинотеатра найдёте внутри настоящий пляж. Этот пляж — не что иное, как крытый аквапарк с песком, бассейнами и водными горками. Если вас настигнет непогода — забегайте сюда. В Sky Beach (так называется аквапарк) круглый год +30 °С.",
    photos: [
      "https://visitnursultan.kz/upload/iblock/b51/cmwetnyxi2r61bnnxea21eu59y6c0y40.jpg",
      "https://architime.ru/specarch/foster_and_partners_1/2.jpg",
    ],
  },
  {
    id: ["9570836438718935", "9570784863376063"],
    name: `Байтерек`,
    address: "Бульвар Нуржол, 14",
    phone: ["+7 (7172) 44‒64‒72"],
    website: "https://www.instagram.com/baiterek_monument",
    description:
      "Байтерек — это мифологическое Дерево жизни. Его корни удерживают землю, а ветви подпирают небо. Шар в кроне дерева — солнце, или яйцо священной птицы Самрук. Монумент возвели как символ переноса столицы из Алматы в Акмолу. Наверху оборудовали крытую смотровую площадку. Внутри установили художественную композицию «Заботливые руки» с оттиском ладони президента. Композиция находится на высоте 97 метров, что намекает на 1997-й — год, когда город получил столичный статус.",
    photos: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsZILNJUJhpt1gGGkO8ccHjWZqPCjZidhPlw&s",
      "https://avatars.mds.yandex.net/get-altay/11373142/2a00000190441eb21c25fb39cea5fae3edb3/orig",
    ],
  },
];

function App() {
  const mapRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const particlesRef = useRef(null);
  const rainRef = useRef(null);
  const fogRef = useRef(null);
  const leavesRef = useRef(null);
  const animationIdRef = useRef(null);
  const floodRef = useRef(null);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [floodRadius, setFloodRadius] = useState(300);
  const [floodHeight, setFloodHeight] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSnowing, setIsSnowing] = useState(false);
  const [isRaining, setIsRaining] = useState(false);
  const [isFoggy, setIsFoggy] = useState(false);
  const [isStorming, setIsStorming] = useState(false);
  const [flash, setFlash] = useState(false);
  const floodCoords = { lng: 71.4335, lat: 51.1313 };
  const reloadWithLocation = ({ center, zoom }) => {
    const [lng, lat] = center;

    const params = new URLSearchParams({
      lng,
      lat,
      zoom,
    });

    window.location.href = `?${params.toString()}`;
  };

  const loadModel = (modelUrl) => {
    if (!sceneRef.current) initScene();

    const loader = new GLTFLoader();
    loader.load(modelUrl, (gltf) => {
      const model = gltf.scene;

      const center = mapRef.current.getCenter();
      const { x, z } = mapToWorld(center[0], center[1]);
      model.position.set(x, 0, z);

      const scaleValue = 61;
      model.scale.set(scaleValue, scaleValue, scaleValue);

      model.rotation.y = THREE.MathUtils.degToRad(-15);

      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.envMapIntensity = 1.5;
            child.material.needsUpdate = true;
          }
        }
      });

      sceneRef.current.add(model);
    });
  };

  function showModal(building) {
    const data =
      BUILDINGS.find((b) =>
        Array.isArray(b.id) ? b.id.includes(building.id) : b.id === building.id,
      ) || building;
    console.log(data.id);
    Modal.info({
      title: data.name || "Здание",
      centered: true,
      maskClosable: true,
      closable: true,
      okText: "Закрыть",
      style: { top: 20 },
      maskStyle: { backgroundColor: "rgba(0, 0, 0, 0.5)" },
      bodyStyle: {
        maxHeight: "80vh",
        overflowY: "auto",
        padding: "24px",
        backgroundColor: "rgba(255, 255, 255, 0.95)",
        borderRadius: "8px",
      },
      width: 800,
      content: (
        <div>
          {data.address && <p>Адрес: {data.address}</p>}
          {data.phone && <p>Телефон: {data.phone.join(", ")}</p>}
          {data.website && (
            <p>
              Сайт:{" "}
              <a href={data.website} target="_blank">
                {data.website}
              </a>
            </p>
          )}
          {data.description && <p>Описание: {data.description}</p>}
          {data.photos && data.photos.length > 0 && (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {data.photos.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt={data.name}
                  style={{ width: "calc(50% - 5px)", borderRadius: 4 }}
                />
              ))}
            </div>
          )}
        </div>
      ),
    });
  }

  const visibility = isFoggy ? "0.5–1 км" : isStorming ? "2–4 км" : "10+ км";

  const humidity = isRaining || isStorming ? "90%" : isFoggy ? "80%" : "45%";

  const precipitation = isSnowing
    ? "Снег"
    : isRaining
      ? "Дождь"
      : isStorming
        ? "Ливень"
        : "Нет";

  const Weather = isStorming
    ? "Гроза"
    : isRaining
      ? "Дождь"
      : isSnowing
        ? "Снег"
        : isFoggy
          ? "Туман"
          : "Ясно";

  const temperature =
    isRaining || isStorming || isSnowing ? "-10" : isFoggy ? "+5" : "45%";

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const lng = Number(params.get("lng")) || 71.43045532242593;
    const lat = Number(params.get("lat")) || 51.12829761334831;
    const zoom = Number(params.get("zoom")) || 18;
    const map = new window.mapgl.Map("container", {
      center: [lng, lat],
      zoom,
      disableDragging: true,
      disableZoomOnScroll: true,
      pitch: 45,
      zoomControl: false,
      style: "f334c120-9b3c-44d1-949e-e4d0508b2836",
      graphicsPreset: "light",
      key: import.meta.env.VITE_2GIS_KEY,
    });
    mapRef.current = map;
    map.on("move", updateCamera);
    // map.setMinPitch(50);
    // map.setMaxPitch(50);
    return () => {
      map.destroy();
      stopWeather();
    };
  }, []);
  useEffect(() => {
    updateFlood();
  }, [floodCoords, floodRadius, floodHeight]);
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    const logCoords = () => {
      const center = map.getCenter();
      console.log("Координаты карты:", center[0], center[1]);
    };
    map.on("move", logCoords);
    map.on("moveend", logCoords);
    return () => {
      map.off("move", logCoords);
      map.off("moveend", logCoords);
    };
  }, []);
  useEffect(() => {
    if (!mapRef.current) return;
    loadModel("/1437567dff9d4d4dbf01ea78f03e3f00.glb");
  }, [mapRef.current]);
  useEffect(() => {
    let timer;
    if (isStorming) {
      const strike = () => {
        setFlash(true);
        setTimeout(() => setFlash(false), 100);
        timer = setTimeout(strike, Math.random() * 5000 + 2000);
      };
      strike();
    } else {
      setFlash(false);
    }
    return () => clearTimeout(timer);
  }, [isStorming]);
  const mapToWorld = (lng, lat) => {
    const map = mapRef.current;
    const center = map.getCenter();
    const rotation = map.getRotation();
    const pitch = map.getPitch();

    const scale = 100000;
    const dx = (lng - center[0]) * scale;
    const dz = -(lat - center[1]) * scale;

    const theta = THREE.MathUtils.degToRad(rotation);
    const x = dx * Math.cos(theta) - dz * Math.sin(theta);
    const z = dx * Math.sin(theta) + dz * Math.cos(theta);

    return { x, z };
  };
  const updateCamera = () => {
    if (!mapRef.current || !cameraRef.current || !rendererRef.current) return;

    const map = mapRef.current;
    const pitch = map.getPitch();
    const rotation = map.getRotation();
    const distance = 700;

    const phi = THREE.MathUtils.degToRad(pitch);
    const theta = THREE.MathUtils.degToRad(rotation);

    cameraRef.current.position.set(
      distance * Math.sin(phi) * Math.sin(theta),
      distance * Math.cos(phi),
      distance * Math.sin(phi) * Math.cos(theta),
    );

    cameraRef.current.lookAt(0, 0, 0);
    rendererRef.current.render(sceneRef.current, cameraRef.current);
  };
  useEffect(() => {
    const loop = () => {
      if (sceneRef.current && cameraRef.current && rendererRef.current) {
        updateCamera();
      }
      requestAnimationFrame(loop);
    };
    loop();
  }, []);
  const initScene = () => {
    if (sceneRef.current) return;
    const width = canvasRef.current.clientWidth;
    const height = canvasRef.current.clientHeight;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    cameraRef.current = new THREE.PerspectiveCamera(
      75,
      width / height,
      1,
      5000,
    );

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true,
      antialias: true,
    });

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    rendererRef.current = renderer;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const envScene = new RoomEnvironment();
    const envTexture = pmremGenerator.fromScene(envScene).texture;
    scene.environment = envTexture;

    const ambient = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambient);

    const light = new THREE.DirectionalLight(0xffffff, 2.5);
    light.position.set(300, 500, 500);
    scene.add(light);
  };

  const updateFlood = () => {
    if (!floodCoords || !sceneRef.current) return;

    if (!sceneRef.current) initScene();

    const scene = sceneRef.current;
    const { x, z } = mapToWorld(floodCoords.lng, floodCoords.lat);

    if (floodRef.current) {
      scene.remove(floodRef.current);
      if (floodRef.current.geometry) floodRef.current.geometry.dispose();
      if (floodRef.current.material) floodRef.current.material.dispose();
    }

    const geometry = new THREE.CylinderGeometry(
      floodRadius,
      floodRadius,
      floodHeight,
      64,
    );

    const material = new THREE.MeshStandardMaterial({
      color: "#022C45",
      transparent: true,
      opacity: 0.4,
      roughness: 0.1,
      metalness: 0.2,
    });

    const newFloodMesh = new THREE.Mesh(geometry, material);
    newFloodMesh.position.set(x, floodHeight / 2, z);

    scene.add(newFloodMesh);
    floodRef.current = newFloodMesh;
  };

  const startWeather = () => {
    initScene();
    const scene = sceneRef.current;

    if ((isRaining || isStorming) && !rainRef.current) {
      const rainCount = isStorming ? 15000 : 12000;
      const geometry = new THREE.BufferGeometry();
      const vertices = [];
      for (let i = 0; i < rainCount; i++) {
        vertices.push(
          Math.random() * 3000 - 1500,
          Math.random() * 2000 - 1000,
          Math.random() * 3000 - 1500,
        );
      }
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3),
      );
      const material = new THREE.PointsMaterial({
        color: isStorming ? 0xffffff : 0x73eefa,
        size: 4,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthTest: false,
      });
      rainRef.current = new THREE.Points(geometry, material);
      scene.add(rainRef.current);
    }

    if (isFoggy && !fogRef.current) {
      const loader = new THREE.TextureLoader();
      const fogTexture = loader.load(
        "/pngtree-cloud-or-smoke-on-an-isolated-transparent-background-fog-png-png-image_6076505-removebg-preview.png",
      );
      const fogCount = 400;
      const geometry = new THREE.BufferGeometry();
      const vertices = [];
      for (let i = 0; i < fogCount; i++) {
        vertices.push(
          Math.random() * 4000 - 2000,
          Math.random() * 500 - 250,
          Math.random() * 4000 - 2000,
        );
      }
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3),
      );
      const material = new THREE.PointsMaterial({
        size: 400,
        map: fogTexture,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      fogRef.current = new THREE.Points(geometry, material);
      scene.add(fogRef.current);
    }

    if (isSnowing && !particlesRef.current) {
      const geo = new THREE.BufferGeometry();
      const verts = [];
      for (let i = 0; i < 10000; i++)
        verts.push(
          Math.random() * 3000 - 1500,
          Math.random() * 1000,
          Math.random() * 3000 - 1500,
        );
      geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      particlesRef.current = new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 3,
          transparent: true,
        }),
      );
      scene.add(particlesRef.current);
    }

    const animate = () => {
      if (particlesRef.current) {
        const pos = particlesRef.current.geometry.attributes.position.array;
        for (let i = 1; i < pos.length; i += 3) {
          pos[i] -= 1.5;
          if (pos[i] < -1000) pos[i] = 1000;
        }
        particlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      if (rainRef.current) {
        const pos = rainRef.current.geometry.attributes.position.array;
        const speed = isStorming ? 20 : 15;
        for (let i = 1; i < pos.length; i += 3) {
          pos[i] -= speed;
          if (pos[i] < -1000) pos[i] = 1000;
        }
        rainRef.current.geometry.attributes.position.needsUpdate = true;
      }

      if (fogRef.current) {
        const pos = fogRef.current.geometry.attributes.position.array;
        for (let i = 0; i < pos.length; i += 3) {
          pos[i] += 0.2;
          if (pos[i] > 2000) pos[i] = -2000;
        }
        fogRef.current.geometry.attributes.position.needsUpdate = true;
      }

      if (leavesRef.current) {
        const pos = leavesRef.current.geometry.attributes.position.array;
        for (let i = 1; i < pos.length; i += 3) {
          pos[i] -= 2;
          pos[i - 1] += Math.sin(pos[i] / 50);
          if (pos[i] < -1000) pos[i] = 1000;
        }
        leavesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      updateCamera();
      animationIdRef.current = requestAnimationFrame(animate);
    };

    if (!animationIdRef.current) animate();
  };

  const stopWeather = () => {
    if (!isSnowing && particlesRef.current) {
      sceneRef.current.remove(particlesRef.current);
      particlesRef.current = null;
    }
    if (!isRaining && !isStorming && rainRef.current) {
      sceneRef.current.remove(rainRef.current);
      rainRef.current = null;
    }
    if (!isFoggy && fogRef.current) {
      sceneRef.current.remove(fogRef.current);
      fogRef.current = null;
    }

    if (!isSnowing && !isRaining && !isFoggy && !isStorming) {
      if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
      animationIdRef.current = null;
      if (rendererRef.current) rendererRef.current.clear();
    }
  };

  useEffect(() => {
    if (isSnowing || isRaining || isFoggy || isStorming) {
      startWeather();
    } else {
      stopWeather();
    }
  }, [isSnowing, isRaining, isFoggy, isStorming]);

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#1890ff" } }}>
      <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
        {flash && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "white",
              opacity: 0.5,
              zIndex: 100,
              pointerEvents: "none",
            }}
          />
        )}

        <div
          style={{
            position: "absolute",
            top: 20,
            left: 20,
            zIndex: 10,
            display: "flex",
            justifyContent: "space-between",
            gap: "10px",
          }}
        >
          <Button
            type="primary"
            size="large"
            icon={<AntCloudOutlined />}
            onClick={() => setIsModalOpen(true)}
          >
            Погода
          </Button>

          <Button
            type="primary"
            size="large"
            icon={<HomeOutlined />}
            onClick={() => setIsLocationModalOpen(true)}
          >
            Локация
          </Button>
        </div>

        <Modal
          title="Выбор локации"
          open={isLocationModalOpen}
          onCancel={() => setIsLocationModalOpen(false)}
          footer={null}
        >
          <Space direction="vertical" style={{ width: "100%" }}>
            {LOCATIONS.map((loc) => (
              <Button
                key={loc.key}
                block
                size="large"
                onClick={() => reloadWithLocation(loc)}
              >
                {loc.title}
              </Button>
            ))}
          </Space>
        </Modal>

        <Modal
          title="Настройки"
          open={isModalOpen}
          onCancel={() => setIsModalOpen(false)}
          footer={null}
        >
          <Space direction="vertical" style={{ width: "100%" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text>Снег :</Text>
              <Switch
                checked={isSnowing}
                onChange={(val) => setIsSnowing(val)}
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text>Дождь :</Text>
              <Switch
                checked={isRaining}
                onChange={(val) => setIsRaining(val)}
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text>Гроза :</Text>
              <Switch
                checked={isStorming}
                onChange={(val) => setIsStorming(val)}
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text>Туман :</Text>
              <Switch checked={isFoggy} onChange={(val) => setIsFoggy(val)} />
            </div>

            <Divider />
            <Space direction="vertical" style={{ width: "100%" }}>
              {MAP_STYLES.map((style) => (
                <Button
                  key={style.key}
                  block
                  onClick={() => {
                    mapRef.current?.setStyleById(style.styleId);
                  }}
                >
                  {style.label}
                </Button>
              ))}
            </Space>
          </Space>
        </Modal>

        <div
          style={{
            position: "absolute",
            top: 20,
            right: 20,
            zIndex: 10,
            color: "white",
            backgroundColor: "rgba(0,0,0,0.5)",
            padding: "10px",
            borderRadius: "5px",
            fontSize: "16px",
          }}
        >
          <div
            style={{
              fontWeight: 600,
              marginBottom: 6,
            }}
          >
            Погода сейчас
          </div>
          <div style={{ marginBottom: 6 }}>Состояние: {Weather}</div>
          <div style={{ marginBottom: 6 }}>Температура: {temperature}°C</div>
          <div style={{ marginBottom: 6 }}>Видимость: {visibility}</div>
          <div style={{ marginBottom: 6 }}>Влажность: {humidity}</div>
          <div style={{ marginBottom: 6 }}>Осадки: {precipitation}</div>
          <Text style={{ color: "#fff" }}>Радиус</Text>
          <Slider
            min={50}
            max={1000}
            step={10}
            value={floodRadius}
            onChange={setFloodRadius}
          />

          <Text style={{ color: "#fff" }}>Высота воды</Text>
          <Slider
            min={0}
            max={30}
            step={5}
            value={floodHeight}
            onChange={setFloodHeight}
          />
        </div>
        {(isRaining || isStorming) && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(17, 64, 150, 0.15), rgba(4, 20, 53, 0.25))",
              pointerEvents: "none",
              zIndex: 4,
              transition: "opacity 0.5s ease",
            }}
          />
        )}
        {isSnowing && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(209, 225, 255, 0.15), rgba(61, 61, 61, 0.25))",
              pointerEvents: "none",
              zIndex: 4,
              transition: "opacity 0.5s ease",
            }}
          />
        )}
        {isFoggy && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(255, 255, 255, 0.1)",
              backdropFilter: "blur(2px)",
              pointerEvents: "none",
              zIndex: 4,
            }}
          />
        )}

        <div id="container" style={{ width: "100%", height: "100%" }}></div>
        <canvas
          ref={canvasRef}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 5,
          }}
        />
      </div>
    </ConfigProvider>
  );
}

export default App;
