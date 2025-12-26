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
import { SkinOutlined } from "@ant-design/icons";
import * as THREE from "three";

const { Text } = Typography;

function App() {
  const mapRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const particlesRef = useRef(null);
  const rainRef = useRef(null); // Реф для дождя
  const animationIdRef = useRef(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSnowing, setIsSnowing] = useState(false);
  const [isRaining, setIsRaining] = useState(false); // Состояние дождя

  useEffect(() => {
    const map = new window.mapgl.Map("container", {
      center: [71.4304, 51.1282],
      styleZoom: 18,
      pitch: 45,
      key: "bce832da-e063-42bb-a5a6-d6d3d85da3b9",
    });
    mapRef.current = map;
    map.on("move", updateCamera);

    return () => {
      map.destroy();
      stopWeather();
    };
  }, []);

  const updateCamera = () => {
    if (!mapRef.current || !cameraRef.current || !rendererRef.current) return;
    const map = mapRef.current;
    const pitch = map.getPitch();
    const rotation = map.getRotation();
    const distance = 700;

    const phi = THREE.MathUtils.degToRad(90 - pitch);
    const theta = THREE.MathUtils.degToRad(-rotation);

    cameraRef.current.position.set(
      distance * Math.sin(phi) * Math.sin(theta),
      distance * Math.cos(phi),
      distance * Math.sin(phi) * Math.cos(theta)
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
      5000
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

    // --- ЛОГИКА СНЕГА ---
    // --- ЛОГИКА СНЕГА ---
    if (isSnowing && !particlesRef.current) {
      const loader = new THREE.TextureLoader();
      // Загружаем твою картинку
      const snowTexture = loader.load("/snowflake.png");

      const snowCount = 10000;
      const geometry = new THREE.BufferGeometry();
      const vertices = [];
      for (let i = 0; i < snowCount; i++) {
        vertices.push(
          Math.random() * 3000 - 1500,
          Math.random() * 2000 - 1000,
          Math.random() * 3000 - 1500
        );
      }
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3)
      );

      const material = new THREE.PointsMaterial({
        size: 10, // Размер снежинки
        map: snowTexture, // Твоя текстура
        transparent: true,
        opacity: 0.9,
        alphaTest: 0.1, // Убирает черные края вокруг картинки
        depthWrite: false, // Снежинки не будут перекрывать друг друга черными квадратами
        blending: THREE.NormalBlending, // Обычное наложение, чтобы было видно на белом
      });

      particlesRef.current = new THREE.Points(geometry, material);
      scene.add(particlesRef.current);
    }
    // --- ЛОГИКА ДОЖДЯ ---
    if (isRaining && !rainRef.current) {
      const rainCount = 12000;
      const geometry = new THREE.BufferGeometry();
      const vertices = [];
      for (let i = 0; i < rainCount; i++) {
        vertices.push(
          Math.random() * 3000 - 1500,
          Math.random() * 2000 - 1000,
          Math.random() * 3000 - 1500
        );
      }
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3)
      );
      // Для дождя используем текстуру или просто маленькие штрихи
      const material = new THREE.PointsMaterial({
        color: 0x73eefa,
        size: 4, // Чуть увеличим размер
        transparent: true,
        opacity: 0.9,
        // Это заставит частицы "накладываться" ярче
        blending: THREE.AdditiveBlending,
        depthTest: false,
      });
      rainRef.current = new THREE.Points(geometry, material);
      scene.add(rainRef.current);
    }

    const animate = () => {
      // Анимация снега
      if (particlesRef.current) {
        const pos = particlesRef.current.geometry.attributes.position.array;
        for (let i = 1; i < pos.length; i += 3) {
          pos[i] -= 1.5; // Скорость снега
          if (pos[i] < -1000) pos[i] = 1000;
        }
        particlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // Анимация дождя
      if (rainRef.current) {
        const pos = rainRef.current.geometry.attributes.position.array;
        for (let i = 1; i < pos.length; i += 3) {
          pos[i] -= 8; // Скорость дождя (быстрее снега)
          if (pos[i] < -1000) pos[i] = 1000;
        }
        rainRef.current.geometry.attributes.position.needsUpdate = true;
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
    if (!isRaining && rainRef.current) {
      sceneRef.current.remove(rainRef.current);
      rainRef.current = null;
    }
    if (!isSnowing && !isRaining) {
      if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
      animationIdRef.current = null;
      if (rendererRef.current) rendererRef.current.clear();
    }
  };

  // Эффект для запуска анимации при изменении состояний
  useEffect(() => {
    if (isSnowing || isRaining) {
      startWeather();
    } else {
      stopWeather();
    }
  }, [isSnowing, isRaining]);

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#1890ff" } }}>
      <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
        <div style={{ position: "absolute", top: 20, left: 20, zIndex: 10 }}>
          <Button
            type="primary"
            size="large"
            icon={<SkinOutlined />}
            onClick={() => setIsModalOpen(true)}
          >
            Погода
          </Button>
        </div>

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
              <Text>Снегопад 3D:</Text>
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
              <Text>Дождь 3D:</Text>
              <Switch
                checked={isRaining}
                onChange={(val) => setIsRaining(val)}
              />
            </div>
            <Divider />
            <Button
              block
              onClick={() =>
                mapRef.current.setStyleById(
                  "e05ac437-fcc2-4845-ad74-b1de9ce07555"
                )
              }
            >
              Зима
            </Button>
            <Button
              block
              onClick={() =>
                mapRef.current.setStyleById(
                  "c080bb6a-8134-4993-93a1-5b4d8c36a59b"
                )
              }
            >
              Лето
            </Button>
          </Space>
        </Modal>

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
