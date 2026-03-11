import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  Button,
  Space,
  Typography,
  ConfigProvider,
  Divider,
  Switch,
  Spin,
} from "antd";
import {
  AntCloudOutlined,
  HomeOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";

const { Text } = Typography;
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
    styleId: "faa3471a-6349-43ad-af33-0df9f30a7b94",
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
    name: `Площадь у монумента "Байтерек"`,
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

const WEATHER_MODEL_IDS = [
  "weather_model_1",
  "weather_model_2",
  "weather_model_3",
  "weather_model_4",
  "weather_model_5",
  "weather_model_6",
];

function App() {
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSnowing, setIsSnowing] = useState(false);
  const [isRaining, setIsRaining] = useState(false);
  const [isFoggy, setIsFoggy] = useState(false);
  const [isWindy, setIsWindy] = useState(false);
  const [windSpeed, setWindSpeed] = useState(15);
  const [isStorming, setIsStorming] = useState(false);
  const [flash, setFlash] = useState(false);
  const windSpeedRef = useRef(windSpeed);
  const mapRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const particlesRef = useRef(null);
  const rainRef = useRef(null);
  const fogRef = useRef(null);
  const lightningModelRef = useRef(null);
  const leavesRef = useRef(null);
  const windRef = useRef(null);
  const animationIdRef = useRef(null);
  const pluginRef = useRef(null);

  const reloadWithLocation = ({ center, zoom }) => {
    const [lng, lat] = center;

    const params = new URLSearchParams({
      lng,
      lat,
      zoom,
    });

    window.location.href = `?${params.toString()}`;
  };

  function showModal(building) {
    const data =
      BUILDINGS.find((b) => {
        if (Array.isArray(b.id)) {
          return b.id.includes(building.id);
        }
        return b.id === building.id;
      }) || building;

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
          {data.id && <p>id {data.id}</p>}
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
        : isWindy
          ? "Ветер"
          : isFoggy
            ? "Ветер"
            : "Ясно";

  const temperature =
    isRaining || isStorming || isSnowing ? "-10" : isFoggy ? "+5" : "45%";

  useEffect(() => {
    windSpeedRef.current = windSpeed;
  }, [windSpeed]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const lng = Number(params.get("lng")) || 71.43045532242593;
    const lat = Number(params.get("lat")) || 51.12829761334831;
    const zoom = Number(params.get("zoom")) || 18;

    const map = new window.mapgl.Map("container", {
      center: [lng, lat],
      zoom,
      pitch: 45,
      style: "faa3471a-6349-43ad-af33-0df9f30a7b94",
      zoomControl: false,
      disableDragging: true,
      disableZoomOnScroll: true,
      graphicsPreset: "light",
      key: import.meta.env.VITE_2GIS_KEY,
    });
    mapRef.current = map;
    map.patchStyleState({ terrainEnabled: true });
    map.on("click", (e) => {
      const [lng, lat] = e.lngLat;

      fetch(
        `https://catalog.api.2gis.com/3.0/items?point=${lng},${lat}&key=${import.meta.env.VITE_2GIS_KEY}`,
      )
        .then((res) => res.json())
        .then((data) => {
          if (data.result.items.length > 0) {
            showModal(data.result.items[0]);
          }
        })
        .catch(console.error);
    });
    const initGltfPlugin = () => {
      if (!window.mapgl.GltfPlugin) {
        setTimeout(initGltfPlugin, 100);
        return;
      }

      const plugin = new window.mapgl.GltfPlugin(map, {
        modelsLoadStrategy: "dontWaitAll",
        ambientLight: { color: "#ffffff", intensity: 10 },
        directionalLight: {
          color: "#ffffff",
          intensity: 8,
          direction: [1, 1, -1],
        },
      });

      pluginRef.current = plugin;

      updateWeatherModel();
    };

    map.once("styleload", initGltfPlugin);
    map.on("move", updateCamera);
    return () => {
      map.destroy();
      stopWeather();
    };
  }, []);

  useEffect(() => {
    const loader = new GLTFLoader();
    loader.load("/models/molniya.glb", (gltf) => {
      gltf.scene.traverse((child) => {
        if (child.isMesh) {
          child.material.emissive = new THREE.Color(0xffffff);
          child.material.emissiveIntensity = 2;
        }
      });
      lightningModelRef.current = gltf.scene;
    });
  }, []);
  const triggerThreeJSLightning = () => {
    if (!sceneRef.current || !lightningModelRef.current) return;

    const scene = sceneRef.current;

    const lightning = lightningModelRef.current.clone();
    const x = (Math.random() - 0.5) * 2000;
    const z = (Math.random() - 0.5) * 2000;
    const y = 0;

    lightning.position.set(x, y, z);

    lightning.rotation.y = Math.random() * Math.PI * 2;
    const scale = 50 + Math.random() * 50;
    lightning.scale.set(scale, scale, scale);

    scene.add(lightning);

    setTimeout(() => {
      scene.remove(lightning);
    }, 150);
  };

  const updateWeatherModel = async () => {
    if (!pluginRef.current) return;

    const plugin = pluginRef.current;
    setIsLoading(true);

    WEATHER_MODEL_IDS.forEach((id) => {
      try {
        plugin.removeModel(id);
      } catch (e) {
        console.log(e);
      }
    });

    let modelsToLoad = [
      {
        modelId: "weather_model_1",
        modelUrl: "/models/yurta.glb",
        coordinates: [71.4307787666539, 51.127929644868516],
        scale: 2,
        elevationMode: "relativeToGround",
      },
      {
        modelId: "weather_model_2",
        modelUrl: "/models/yurta.glb",
        coordinates: [71.43103693618622, 51.128483807164685],
        scale: 2,
        elevationMode: "relativeToGround",
      },
      {
        modelId: "weather_model_3",
        modelUrl: "/models/yurta.glb",
        coordinates: [71.430116505428, 51.128601213706474],
        scale: 2,
        elevationMode: "relativeToGround",
      },
      {
        modelId: "weather_model_4",
        modelUrl: "/models/yurta.glb",
        coordinates: [71.42992568439715, 51.12807757870269],
        scale: 2,
        elevationMode: "relativeToGround",
      },
      {
        modelId: "weather_model_5",
        modelUrl: "/models/swing_model.glb",
        coordinates: [71.43026242730781, 51.12769013181935],
        scale: 3,
        elevationMode: "relativeToGround",
        rotateZ: 170,
      },
      {
        modelId: "weather_model_6",
        modelUrl: "/models/swing_model.glb",
        coordinates: [71.43072264273502, 51.12889472836622],
        scale: 3,
        elevationMode: "relativeToGround",
        rotateZ: -15,
      },
    ];

    if (isRaining || isStorming) {
      modelsToLoad = [
        {
          modelId: "weather_model_1",
          modelUrl: "/models/low_poly_-_puddle.glb",
          coordinates: [71.43045532242593, 51.12899761334831, 1],
          scale: 0.3,
          elevationMode: "relativeToGround",
        },
        {
          modelId: "weather_model_2",
          modelUrl: "/models/low_poly_-_puddle.glb",
          coordinates: [71.43045532242593, 51.12699761334831, 2],
          scale: 0.3,
          elevationMode: "relativeToGround",
        },
      ];
    } else if (isSnowing) {
      modelsToLoad = [
        {
          modelId: "weather_model_1",
          modelUrl: "/models/snow_man.glb",
          coordinates: [71.43045532242593, 51.12799761334831],
          scale: 15,
          elevationMode: "relativeToGround",
          rotateZ: 240,
        },
        {
          modelId: "weather_model_2",
          modelUrl: "/models/rocky_snow_pile.glb",
          coordinates: [71.43045532242593, 51.12959761334831, -75],
          scale: 100,
          elevationMode: "relativeToGround",
        },
        {
          modelId: "weather_model_3",
          modelUrl: "/models/rocky_snow_pile.glb",
          coordinates: [71.43195532242593, 51.1300000034831, -75],
          scale: 100,
          elevationMode: "relativeToGround",
          rotateZ: 45,
        },
        {
          modelId: "weather_model_4",
          modelUrl: "/models/rocky_snow_pile.glb",
          coordinates: [71.43045532242593, 51.12959761334831, -75],
          scale: 100,
          rotateZ: -45,
          elevationMode: "relativeToGround",
        },
        // {
        //   modelId: "weather_model_5",
        //   modelUrl: "/models/rocky_snow_pile.glb",
        //   coordinates: [71.43045532242593, 51.12959761334831, -75],
        //   scale: 100,
        //   elevationMode: "relativeToGround",
        // },
        // {
        //   modelId: "weather_model_6",
        //   modelUrl: "/models/rocky_snow_pile.glb",
        //   coordinates: [71.43045532242593, 51.12959761334831, -75],
        //   scale: 100,
        //   elevationMode: "relativeToGround",
        // },
      ];
    } else if (isFoggy) {
      modelsToLoad = [];
    }

    try {
      if (modelsToLoad.length > 0) {
        await plugin.addModels(modelsToLoad);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    updateWeatherModel();
  }, [isSnowing, isRaining, isStorming, isFoggy]);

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
    let timer;
    if (isStorming) {
      const strike = () => {
        setFlash(true);
        triggerThreeJSLightning();
        setTimeout(() => setFlash(false), 100);
        timer = setTimeout(strike, Math.random() * 4000 + 1500);
      };
      strike();
    } else {
      setFlash(false);
    }
    return () => clearTimeout(timer);
  }, [isStorming]);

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

    cameraRef.current.up.set(
      -Math.cos(phi) * Math.sin(theta),
      Math.sin(phi),
      -Math.cos(phi) * Math.cos(theta),
    );

    cameraRef.current.lookAt(0, 0, 0);
    rendererRef.current.render(sceneRef.current, cameraRef.current);
  };

  const initScene = () => {
    if (sceneRef.current) return;
    const width = canvasRef.current.clientWidth;
    const height = canvasRef.current.clientHeight;

    sceneRef.current = new THREE.Scene();
    cameraRef.current = new THREE.PerspectiveCamera(
      75,
      width / height,
      1,
      5000,
    );

    rendererRef.current = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true,
      antialias: true,
    });
    rendererRef.current.setSize(width, height);
    rendererRef.current.setPixelRatio(window.devicePixelRatio);
  };
  const createSoftCircleTexture = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext("2d");

    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
    gradient.addColorStop(0.2, "rgba(255, 255, 255, 0.5)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);

    return new THREE.CanvasTexture(canvas);
  };
  const startWeather = () => {
    initScene();
    const scene = sceneRef.current;
    const loader = new THREE.TextureLoader();

    if (isSnowing && !particlesRef.current) {
      const snowTexture = createSoftCircleTexture();
      const snowCount = 10000;
      const geometry = new THREE.BufferGeometry();
      const vertices = [];
      for (let i = 0; i < snowCount; i++) {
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
        size: 15,
        map: snowTexture,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      particlesRef.current = new THREE.Points(geometry, material);
      scene.add(particlesRef.current);
    }
    if (isWindy && !windRef.current) {
      const windCount = 300;
      const geometry = new THREE.BufferGeometry();
      const positions = [];

      for (let i = 0; i < windCount; i++) {
        const x = Math.random() * 4000 - 2000;
        const y = Math.random() * 1000 - 500;
        const z = Math.random() * 3000 - 1500;
        positions.push(x, y, z, x + 100, y, z);
      }

      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3),
      );

      const material = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.6,
        linewidth: 1,
      });

      windRef.current = new THREE.LineSegments(geometry, material);
      scene.add(windRef.current);
    }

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

      if (windRef.current) {
        const pos = windRef.current.geometry.attributes.position.array;
        const time = Date.now() * 0.002;

        for (let i = 0; i < pos.length; i += 6) {
          pos[i] -= windSpeedRef.current;
          pos[i + 3] -= windSpeedRef.current;

          const wave = Math.sin(pos[i] * 0.005 + time) * 20;
          pos[i + 1] += wave * 0.1;
          pos[i + 4] += wave * 0.1;

          if (pos[i] < -2000) {
            pos[i] = 2000;
            pos[i + 3] = 2100;
          }
        }
        windRef.current.geometry.attributes.position.needsUpdate = true;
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
    if (!isWindy && windRef.current) {
      sceneRef.current.remove(windRef.current);
      windRef.current = null;
    }

    if (!isSnowing && !isRaining && !isFoggy && !isStorming && !isWindy) {
      if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
      animationIdRef.current = null;
      if (rendererRef.current) rendererRef.current.clear();
    }
  };

  useEffect(() => {
    if (isSnowing || isRaining || isFoggy || isStorming || isWindy) {
      startWeather();
    } else {
      stopWeather();
    }
  }, [isSnowing, isRaining, isFoggy, isStorming, isWindy]);

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#1890ff" } }}>
      <div
        style={{
          width: "100vw",
          height: "100vh",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {isLoading && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              backgroundColor: "#000000",
              zIndex: 9999,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Spin
              indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />}
            />
            <Text
              style={{
                marginTop: 20,
                fontSize: 18,
                fontWeight: 500,
                color: "white",
              }}
            >
              Загрузка локации и моделей...
            </Text>
          </div>
        )}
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
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text>Ветер :</Text>
              <Switch checked={isWindy} onChange={(val) => setIsWindy(val)} />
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
          {isWindy && (
            <div style={{ marginTop: 10 }}>
              <Text color="white">Скорость ветра: </Text>
              <input
                type="range"
                min="5"
                max="50"
                value={windSpeed}
                onChange={(e) => setWindSpeed(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </div>
          )}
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
        {isWindy && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: `rgba(50, 50, 50, ${windSpeed / 250})`,
              pointerEvents: "none",
              zIndex: 4,
              transition: "background-color 0.3s ease",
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
