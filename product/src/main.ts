import * as THREE from 'three';
import { Viewer } from './viewer';
import { Timeline, ClipData } from './timeline';
import { MotionInterpolator, MotionData } from './motion';
import { VRMHumanBoneName } from '@pixiv/three-vrm';

console.log("Motion Timeline Composer Initialized.");

interface ActiveClipInfo {
  clip: ClipData;
  interpolator: MotionInterpolator;
}

window.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('canvas-container');
  if (!container) {
    console.error('Canvas container not found');
    return;
  }

  // Set style for container sizing
  container.style.width = '100%';
  container.style.height = '400px';
  container.style.backgroundColor = '#10121e';
  container.style.borderRadius = '12px';

  // 1. Initialize Components
  const viewer = new Viewer(container);
  const timeline = new Timeline();

  // Active clip management mapping
  const activeClips: Map<string, ActiveClipInfo> = new Map();

  // 2. Connect Timeline Seek to Avatar Bones
  const applyPose = (time: number) => {
    // Collect bone rotations to apply
    const finalPose = new Map<VRMHumanBoneName, THREE.Euler>();

    // Loop through all imported clips and find active ones
    activeClips.forEach(({ clip, interpolator }) => {
      const clipEnd = clip.start + clip.duration;
      
      // If current timeline playhead is within clip range
      if (time >= clip.start && time <= clipEnd) {
        const relativeTime = time - clip.start;
        const clipPose = interpolator.interpolate(relativeTime);
        
        // Apply clip pose (override if multiple clips exist)
        clipPose.forEach((euler, boneName) => {
          finalPose.set(boneName, euler);
        });
      }
    });

    // Apply the final calculated rotations to the VRM model
    finalPose.forEach((euler, boneName) => {
      viewer.setBoneRotation(boneName, euler);
    });
  };

  // 3. Load sample VRM Model (Asynchronous background load)
  const sampleVrmUrl = 'https://pixiv.github.io/three-vrm/packages/three-vrm/examples/models/three-vrm-girl.vrm';
  
  (async () => {
    try {
      console.log('Starting VRM load from:', sampleVrmUrl);
      await viewer.loadVRM(sampleVrmUrl);
      console.log('VRM loaded successfully.');
      applyPose(timeline.getTime()); // Apply initial pose after load
    } catch (error) {
      console.error('Failed to load VRM:', error);
    }
  })();

  // Listen to seeking events
  timeline.onSeek = (time: number) => {
    applyPose(time);
  };

  // Update clip position on dragging
  timeline.onClipMove = (clipId, newStart) => {
    const clipInfo = activeClips.get(clipId);
    if (clipInfo) {
      clipInfo.clip.start = newStart;
      applyPose(timeline.getTime()); // Refresh current pose
    }
  };

  // 4. File Import Handling (JSON Import)
  const btnImport = document.getElementById('btn-import')!;
  const inputJson = document.getElementById('input-json') as HTMLInputElement;

  btnImport.addEventListener('click', () => {
    inputJson.click();
  });

  inputJson.addEventListener('change', (e) => {
    const files = (e.target as HTMLInputElement).files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    
    reader.onload = (event) => {
      try {
        const jsonText = event.target?.result as string;
        const motionData = JSON.parse(jsonText) as MotionData;

        if (!motionData.keyframes || !motionData.duration) {
          alert('無効な姿勢データフォーマットです。');
          return;
        }

        // Create unique clip ID
        const clipId = `clip-${Date.now()}`;
        const clip: ClipData = {
          id: clipId,
          name: `🎬 ${motionData.name || 'Imported Motion'}`,
          start: timeline.getTime(), // Place clip at current playhead position
          duration: motionData.duration
        };

        // Register clip and interpolator
        const interpolator = new MotionInterpolator(motionData);
        activeClips.set(clipId, { clip, interpolator });

        // Add clip element to UI
        timeline.addClip(clip);

        console.log('Successfully imported motion data:', motionData);
        applyPose(timeline.getTime()); // Refresh posture

      } catch (err) {
        console.error('Failed to parse JSON file:', err);
        alert('JSONファイルの解析に失敗しました。');
      }
    };

    reader.readAsText(file);
    // Reset input element value to allow importing same file again
    inputJson.value = '';
  });

  // Load sample motion preset automatically on start
  const loadPresetMotion = async () => {
    try {
      const response = await fetch('/sample_motion.json');
      const motionData = await response.json() as MotionData;
      
      const clipId = 'clip-preset';
      const clip: ClipData = {
        id: clipId,
        name: `🎬 ${motionData.name || 'Waves Motion (Preset)'}`,
        start: 2.0, // Start at 2.0 seconds
        duration: motionData.duration
      };

      const interpolator = new MotionInterpolator(motionData);
      activeClips.set(clipId, { clip, interpolator });
      timeline.addClip(clip);
      
      applyPose(timeline.getTime());
      console.log('Preset motion loaded successfully.');
    } catch (err) {
      console.warn('Failed to load preset motion JSON:', err);
    }
  };

  loadPresetMotion();

  // 5. Automatic Playback Loop
  let isPlaying = false;
  const playButton = document.getElementById('btn-play') as HTMLButtonElement;
  let lastFrameTime = performance.now();

  const updatePlayhead = (now: number) => {
    if (isPlaying) {
      const delta = (now - lastFrameTime) / 1000.0;
      let nextTime = timeline.getTime() + delta;
      if (nextTime >= 30.0) {
        nextTime = 0.0; // Loop back to start
      }
      timeline.setTime(nextTime);
      applyPose(nextTime);
    }
    lastFrameTime = now;
    requestAnimationFrame(updatePlayhead);
  };

  playButton.addEventListener('click', () => {
    isPlaying = !isPlaying;
    playButton.innerText = isPlaying ? '一時停止' : '再生';
    playButton.style.background = isPlaying ? '#ff4a70' : '#6366f1';
  });

  // Start update loop
  requestAnimationFrame(updatePlayhead);
});
