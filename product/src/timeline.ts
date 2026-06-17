export interface ClipData {
  id: string;
  name: string;
  start: number; // 秒
  duration: number; // 秒
}

export class Timeline {
  private duration = 30.0; // 全体の秒数
  private currentTime = 0.0; // 現在位置（秒）
  private pxPerSecond = 50.0; // ズーム率（1秒あたり50px）
  private trackHeaderWidth = 120; // トラックヘッダーの固定幅（px）

  private workspace!: HTMLElement;
  private ruler!: HTMLElement;
  private playhead!: HTMLElement;
  private timeDisplay!: HTMLElement;
  private trackContent!: HTMLElement;

  private clips: Map<string, ClipData> = new Map();
  private clipElements: Map<string, HTMLElement> = new Map();

  // イベントリスナー
  public onSeek: ((time: number) => void) | null = null;
  public onClipMove: ((clipId: string, start: number) => void) | null = null;

  constructor() {
    this.initElements();
    this.drawRuler();
    this.initPlayheadDragging();
    this.updatePlayheadPosition();
    this.updateTimeDisplay();
  }

  private initElements() {
    this.workspace = document.getElementById('timeline-workspace')!;
    this.ruler = document.getElementById('timeline-ruler')!;
    this.playhead = document.getElementById('playhead')!;
    this.timeDisplay = document.getElementById('time-display')!;
    this.trackContent = document.getElementById('track-motion-content')!;
  }

  private drawRuler() {
    this.ruler.innerHTML = '';
    const totalTicks = this.duration * 2; // 0.5秒刻み
    
    for (let i = 0; i <= totalTicks; i++) {
      const time = i * 0.5;
      const x = this.timeToX(time);

      const tick = document.createElement('div');
      tick.className = 'ruler-tick';
      if (i % 2 === 0) {
        tick.classList.add('major');
        
        // 1秒刻みでラベルを描画
        const label = document.createElement('div');
        label.className = 'ruler-label';
        label.innerText = `${time.toFixed(0)}s`;
        label.style.left = `${x}px`;
        this.ruler.appendChild(label);
      }
      tick.style.left = `${x}px`;
      this.ruler.appendChild(tick);
    }
  }

  private timeToX(time: number): number {
    return this.trackHeaderWidth + time * this.pxPerSecond;
  }

  private xToTime(x: number): number {
    const relativeX = x - this.trackHeaderWidth;
    return Math.max(0, Math.min(this.duration, relativeX / this.pxPerSecond));
  }

  private initPlayheadDragging() {
    let isDragging = false;

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const rect = this.workspace.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;
      const time = this.xToTime(relativeX);
      this.setTime(time);
      if (this.onSeek) {
        this.onSeek(this.currentTime);
      }
    };

    const onPointerUp = () => {
      isDragging = false;
      this.workspace.releasePointerCapture(1); // 解放
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    // ルーラーエリア全体のクリック・ドラッグでシーク可能にする
    this.ruler.addEventListener('pointerdown', (e: PointerEvent) => {
      isDragging = true;
      const rect = this.workspace.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;
      const time = this.xToTime(relativeX);
      this.setTime(time);
      if (this.onSeek) {
        this.onSeek(this.currentTime);
      }

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    });
  }

  public setTime(time: number) {
    this.currentTime = Math.max(0, Math.min(this.duration, time));
    this.updatePlayheadPosition();
    this.updateTimeDisplay();
  }

  public getTime(): number {
    return this.currentTime;
  }

  private updatePlayheadPosition() {
    const x = this.timeToX(this.currentTime);
    this.playhead.style.left = `${x}px`;
  }

  private updateTimeDisplay() {
    const pad = (num: number, size: number) => num.toFixed(0).padStart(size, '0');
    const minutes = Math.floor(this.currentTime / 60);
    const seconds = Math.floor(this.currentTime % 60);
    const centiseconds = Math.floor((this.currentTime % 1) * 100);

    const minutesTotal = Math.floor(this.duration / 60);
    const secondsTotal = Math.floor(this.duration % 60);

    this.timeDisplay.innerText = 
      `${pad(minutes, 2)}:${pad(seconds, 2)}.${pad(centiseconds, 2)} / ` +
      `${pad(minutesTotal, 2)}:${pad(secondsTotal, 2)}.00`;
  }

  /**
   * クリップの追加
   */
  public addClip(clip: ClipData) {
    this.clips.set(clip.id, clip);

    const clipEl = document.createElement('div');
    clipEl.className = 'timeline-clip';
    clipEl.innerText = clip.name;
    clipEl.style.width = `${clip.duration * this.pxPerSecond}px`;
    
    this.trackContent.appendChild(clipEl);
    this.clipElements.set(clip.id, clipEl);
    
    this.updateClipPosition(clip.id);
    this.initClipDragging(clip.id, clipEl);
  }

  private updateClipPosition(clipId: string) {
    const clip = this.clips.get(clipId);
    const clipEl = this.clipElements.get(clipId);
    if (clip && clipEl) {
      // trackContent内の相対位置
      const relativeX = clip.start * this.pxPerSecond;
      clipEl.style.left = `${relativeX}px`;
    }
  }

  private initClipDragging(clipId: string, clipEl: HTMLElement) {
    let startX = 0;
    let initialStart = 0;
    let isDragging = false;

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - startX;
      const deltaTime = deltaX / this.pxPerSecond;
      
      const newStart = Math.max(0, Math.min(this.duration - (this.clips.get(clipId)?.duration || 0), initialStart + deltaTime));
      
      const clip = this.clips.get(clipId);
      if (clip) {
        clip.start = newStart;
        this.updateClipPosition(clipId);
        if (this.onClipMove) {
          this.onClipMove(clipId, newStart);
        }
      }
    };

    const onPointerUp = () => {
      isDragging = false;
      clipEl.releasePointerCapture(1);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    clipEl.addEventListener('pointerdown', (e: PointerEvent) => {
      e.stopPropagation(); // ルーラーのクリックを防止
      isDragging = true;
      startX = e.clientX;
      initialStart = this.clips.get(clipId)?.start || 0;

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    });
  }
}
