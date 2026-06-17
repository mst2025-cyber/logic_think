import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VRM, VRMLoaderPlugin, VRMUtils, VRMHumanBoneName } from '@pixiv/three-vrm';

export class Viewer {
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;
  private clock = new THREE.Clock();
  private testTime = 0;
  
  public currentVRM: VRM | null = null;

  // Fallback Model Elements
  private fallbackModel: THREE.Group | null = null;
  private fallbackBones: Map<VRMHumanBoneName, THREE.Object3D> = new Map();

  constructor(container: HTMLElement) {
    this.initScene(container);
    this.initLights();
    this.createFallbackModel();
    this.animate();
  }

  private initScene(container: HTMLElement) {
    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      30.0,
      container.clientWidth / container.clientHeight,
      0.1,
      20.0
    );
    this.camera.position.set(0.0, 1.4, 3.0);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.screenSpacePanning = true;
    this.controls.target.set(0.0, 1.4, 0.0);
    this.controls.update();

    // Resize Event
    window.addEventListener('resize', () => {
      this.camera.aspect = container.clientWidth / container.clientHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(container.clientWidth, container.clientHeight);
    });

    // Helpers
    const gridHelper = new THREE.GridHelper(10, 10, 0x555555, 0x333333);
    this.scene.add(gridHelper);
    const axesHelper = new THREE.AxesHelper(2);
    this.scene.add(axesHelper);
  }

  private initLights() {
    // Ambient Light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    // Directional Light
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(1.0, 2.0, 3.0).normalize();
    this.scene.add(dirLight);
  }

  /**
   * Create a simple box-based humanoid skeleton as a fallback model
   */
  private createFallbackModel() {
    this.fallbackModel = new THREE.Group();

    // Materials
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x4f46e5 }); // Blue
    const armMat = new THREE.MeshLambertMaterial({ color: 0xff4a70 });  // Neon Pink

    // Torso (Body)
    const torsoGeo = new THREE.BoxGeometry(0.3, 0.5, 0.2);
    const torsoMesh = new THREE.Mesh(torsoGeo, bodyMat);
    torsoMesh.position.y = 1.1; // chest center height
    this.fallbackModel.add(torsoMesh);

    // Head
    const headGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    const headMesh = new THREE.Mesh(headGeo, bodyMat);
    headMesh.position.y = 1.5;
    this.fallbackModel.add(headMesh);

    // --- Right Arm Hierarchy ---
    const rightShoulder = new THREE.Group();
    rightShoulder.position.set(-0.2, 1.3, 0); // Position relative to world (shoulder joint)
    this.fallbackModel.add(rightShoulder);
    this.fallbackBones.set(VRMHumanBoneName.RightUpperArm, rightShoulder);

    // Right Upper Arm Mesh
    const rightUpperArmGeo = new THREE.BoxGeometry(0.08, 0.3, 0.08);
    const rightUpperArmMesh = new THREE.Mesh(rightUpperArmGeo, armMat);
    rightUpperArmMesh.position.y = -0.15; // Pivot from shoulder top
    rightShoulder.add(rightUpperArmMesh);

    // Right Elbow joint
    const rightElbow = new THREE.Group();
    rightElbow.position.set(0, -0.3, 0); // Position relative to Upper Arm end
    rightShoulder.add(rightElbow);
    this.fallbackBones.set(VRMHumanBoneName.RightLowerArm, rightElbow);

    // Right Lower Arm Mesh
    const rightLowerArmGeo = new THREE.BoxGeometry(0.06, 0.25, 0.06);
    const rightLowerArmMesh = new THREE.Mesh(rightLowerArmGeo, armMat);
    rightLowerArmMesh.position.y = -0.125;
    rightElbow.add(rightLowerArmMesh);

    // --- Left Arm Hierarchy ---
    const leftShoulder = new THREE.Group();
    leftShoulder.position.set(0.2, 1.3, 0); // Position relative to world
    this.fallbackModel.add(leftShoulder);
    this.fallbackBones.set(VRMHumanBoneName.LeftUpperArm, leftShoulder);

    // Left Upper Arm Mesh
    const leftUpperArmGeo = new THREE.BoxGeometry(0.08, 0.3, 0.08);
    const leftUpperArmMesh = new THREE.Mesh(leftUpperArmGeo, armMat);
    leftUpperArmMesh.position.y = -0.15;
    leftShoulder.add(leftUpperArmMesh);

    // Left Elbow joint
    const leftElbow = new THREE.Group();
    leftElbow.position.set(0, -0.3, 0);
    leftShoulder.add(leftElbow);
    this.fallbackBones.set(VRMHumanBoneName.LeftLowerArm, leftElbow);

    // Left Lower Arm Mesh
    const leftLowerArmGeo = new THREE.BoxGeometry(0.06, 0.25, 0.06);
    const leftLowerArmMesh = new THREE.Mesh(leftLowerArmGeo, armMat);
    leftLowerArmMesh.position.y = -0.125;
    leftElbow.add(leftLowerArmMesh);

    this.scene.add(this.fallbackModel);
  }

  private removeFallbackModel() {
    if (this.fallbackModel) {
      this.scene.remove(this.fallbackModel);
      this.fallbackModel.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((mat) => mat.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      this.fallbackModel = null;
      this.fallbackBones.clear();
    }
  }

  public async loadVRM(url: string): Promise<VRM> {
    const loader = new GLTFLoader();
    
    // Register VRMLoaderPlugin
    loader.register((parser) => {
      return new VRMLoaderPlugin(parser);
    });

    return new Promise((resolve, reject) => {
      loader.load(
        url,
        (gltf) => {
          const vrm = gltf.userData.vrm as VRM;
          
          if (!vrm) {
            reject(new Error('Failed to load VRM from GLTF'));
            return;
          }

          // Clean up old VRM and Fallback Model
          this.removeFallbackModel();
          if (this.currentVRM) {
            this.scene.remove(this.currentVRM.scene);
            VRMUtils.deepDispose(this.currentVRM.scene);
          }

          this.currentVRM = vrm;
          this.scene.add(vrm.scene);

          // Align the model to face the camera
          VRMUtils.rotateVRM0(vrm);

          console.log('VRM Loaded successfully:', vrm);
          resolve(vrm);
        },
        (progress) => {
          console.log(`Loading VRM: ${Math.round((progress.loaded / progress.total) * 100)}%`);
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  /**
   * Rotate a specific bone (VRM Humanoid or Fallback robot arm)
   */
  public setBoneRotation(boneName: VRMHumanBoneName, euler: THREE.Euler) {
    if (this.currentVRM) {
      // VRM bone node rotation
      const boneNode = this.currentVRM.humanoid.getNormalizedBoneNode(boneName);
      if (boneNode) {
        boneNode.rotation.copy(euler);
      }
    } else {
      // Fallback model bone rotation
      const fallbackBone = this.fallbackBones.get(boneName);
      if (fallbackBone) {
        fallbackBone.rotation.copy(euler);
      }
    }
  }

  private animate = () => {
    requestAnimationFrame(this.animate);

    const delta = this.clock.getDelta();
    this.testTime += delta;

    if (this.currentVRM) {
      this.currentVRM.update(delta);
    } else if (this.fallbackModel) {
      // Idle animation: continuously swing arms when no clip data is applied
      const swing = Math.sin(this.testTime * 2.0) * 0.3;
      const rightArm = this.fallbackBones.get(VRMHumanBoneName.RightUpperArm);
      const leftArm = this.fallbackBones.get(VRMHumanBoneName.LeftUpperArm);
      if (rightArm) rightArm.rotation.z = -0.8 + swing;
      if (leftArm) leftArm.rotation.z = 0.8 - swing;
    }

    this.renderer.render(this.scene, this.camera);
  };
}
