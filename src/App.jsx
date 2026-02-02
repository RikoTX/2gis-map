import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  Button,
  Space,
  Typography,
  ConfigProvider,
  Divider,
  Switch,
} from "antd";
import { AntCloudOutlined, HomeOutlined } from "@ant-design/icons";
import * as THREE from "three";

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

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSnowing, setIsSnowing] = useState(false);
  const [isRaining, setIsRaining] = useState(false);
  const [isFoggy, setIsFoggy] = useState(false);
  const [isStorming, setIsStorming] = useState(false);
  const [flash, setFlash] = useState(false);
  const reloadWithLocation = ({ center, zoom }) => {
    const [lng, lat] = center;

    const params = new URLSearchParams({
      lng,
      lat,
      zoom,
    });

    window.location.href = `?${params.toString()}`;
  };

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
      style: "2e1f110b-01f3-4e73-8461-c86b46a00eb2",
      graphicsPreset: "light",
      key: import.meta.env.VITE_2GIS_KEY,
    });
    mapRef.current = map;
    map.on("move", updateCamera);
    map.setMinPitch(50);
    map.setMaxPitch(50);
    return () => {
      map.destroy();
      stopWeather();
    };
  }, []);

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
        setTimeout(() => setFlash(false), 100);
        timer = setTimeout(strike, Math.random() * 5000 + 2000);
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

    const phi = THREE.MathUtils.degToRad(90 - pitch);
    const theta = THREE.MathUtils.degToRad(+rotation);

    cameraRef.current.position.set(
      distance * Math.sin(phi) * Math.sin(theta),
      distance * Math.cos(phi),
      distance * Math.sin(phi) * Math.cos(theta),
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

  const startWeather = () => {
    initScene();
    const scene = sceneRef.current;
    const loader = new THREE.TextureLoader();

    if (isSnowing && !particlesRef.current) {
      const snowTexture = loader.load("/snowflake.png");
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
        size: 10,
        map: snowTexture,
        transparent: true,
        opacity: 0.9,
        alphaTest: 0.1,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      particlesRef.current = new THREE.Points(geometry, material);
      scene.add(particlesRef.current);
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
        const speed = isStorming ? 20 : 8;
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
            <Button
              block
              onClick={() =>
                mapRef.current.setStyleById(
                  "7eda8a8f-6df9-4daa-979a-f7d225d63fdf",
                )
              }
            >
              Ночь
            </Button>
            <Button
              block
              onClick={() =>
                mapRef.current.setStyleById(
                  "2e1f110b-01f3-4e73-8461-c86b46a00eb2",
                )
              }
            >
              День
            </Button>
          </Space>
        </Modal>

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
