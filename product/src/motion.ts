import * as THREE from 'three';
import { VRMHumanBoneName } from '@pixiv/three-vrm';

export interface BoneRotation {
  x: number; // ラジアン
  y: number;
  z: number;
}

export interface Keyframe {
  time: number; // クリップ内の相対時間（秒）
  bones: {
    [key in VRMHumanBoneName]?: BoneRotation;
  };
}

export interface MotionData {
  name: string;
  duration: number; // 秒数
  keyframes: Keyframe[];
}

export class MotionInterpolator {
  private motion: MotionData;

  constructor(motion: MotionData) {
    // 時間順にソートしておく
    motion.keyframes.sort((a, b) => a.time - b.time);
    this.motion = motion;
  }

  public getMotionData(): MotionData {
    return this.motion;
  }

  /**
   * 指定された時間（秒）におけるボーンの回転角度を計算する（線形補間）
   */
  public interpolate(clipTime: number): Map<VRMHumanBoneName, THREE.Euler> {
    const pose = new Map<VRMHumanBoneName, THREE.Euler>();
    const keyframes = this.motion.keyframes;

    if (keyframes.length === 0) return pose;

    // クリップ範囲内にクランプ
    const t = Math.max(0, Math.min(this.motion.duration, clipTime));

    // 1フレームしかない場合
    if (keyframes.length === 1) {
      this.applyFrameToPose(keyframes[0], pose);
      return pose;
    }

    // 範囲外（最初のキーフレームより前）
    if (t <= keyframes[0].time) {
      this.applyFrameToPose(keyframes[0], pose);
      return pose;
    }

    // 範囲外（最後のキーフレームより後）
    if (t >= keyframes[keyframes.length - 1].time) {
      this.applyFrameToPose(keyframes[keyframes.length - 1], pose);
      return pose;
    }

    // 前後のキーフレームを探索
    let prevFrame = keyframes[0];
    let nextFrame = keyframes[keyframes.length - 1];

    for (let i = 0; i < keyframes.length - 1; i++) {
      if (t >= keyframes[i].time && t <= keyframes[i + 1].time) {
        prevFrame = keyframes[i];
        nextFrame = keyframes[i + 1];
        break;
      }
    }

    // 補間係数 (alpha) の算出
    const timeDiff = nextFrame.time - prevFrame.time;
    const alpha = timeDiff === 0 ? 0 : (t - prevFrame.time) / timeDiff;

    // 前後キーフレームに存在するすべてのボーンについて補間を計算
    const allBones = new Set<VRMHumanBoneName>([
      ...Object.keys(prevFrame.bones) as VRMHumanBoneName[],
      ...Object.keys(nextFrame.bones) as VRMHumanBoneName[]
    ]);

    allBones.forEach((boneName) => {
      const prevRot = prevFrame.bones[boneName];
      const nextRot = nextFrame.bones[boneName];

      if (prevRot && nextRot) {
        // 両方にデータがある場合は線形補間 (Lerp)
        const x = THREE.MathUtils.lerp(prevRot.x, nextRot.x, alpha);
        const y = THREE.MathUtils.lerp(prevRot.y, nextRot.y, alpha);
        const z = THREE.MathUtils.lerp(prevRot.z, nextRot.z, alpha);
        pose.set(boneName, new THREE.Euler(x, y, z));
      } else if (prevRot) {
        pose.set(boneName, new THREE.Euler(prevRot.x, prevRot.y, prevRot.z));
      } else if (nextRot) {
        pose.set(boneName, new THREE.Euler(nextRot.x, nextRot.y, nextRot.z));
      }
    });

    return pose;
  }

  private applyFrameToPose(frame: Keyframe, pose: Map<VRMHumanBoneName, THREE.Euler>) {
    Object.entries(frame.bones).forEach(([bone, rot]) => {
      if (rot) {
        pose.set(bone as VRMHumanBoneName, new THREE.Euler(rot.x, rot.y, rot.z));
      }
    });
  }
}
