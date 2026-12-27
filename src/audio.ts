import { Howl, Howler } from 'howler';
import { saveManager } from './platform';

export type SfxName =
  | 'pickup'
  | 'place'
  | 'merge'
  | 'win'
  | 'fail'
  | 'unlock'
  | 'click'
  | 'booster';

class AudioManager {
  private bgm: Howl | null = null;
  private sfx: Partial<Record<SfxName, Howl>> = {};
  private initialized = false;
  private unlocked = false;

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    const { musicVolume, sfxVolume } = saveManager.getData().settings;

    this.bgm = new Howl({
      src: ['assets/audio/lullaby_bgm.mp3'],
      loop: true,
      volume: musicVolume * 0.45,
      preload: true
    });

    const files: Record<SfxName, string> = {
      pickup: 'assets/audio/sfx_pickup.wav',
      place: 'assets/audio/sfx_place.wav',
      merge: 'assets/audio/sfx_merge.wav',
      win: 'assets/audio/sfx_win.wav',
      fail: 'assets/audio/sfx_fail.wav',
      unlock: 'assets/audio/sfx_unlock.wav',
      click: 'assets/audio/sfx_click.wav',
      booster: 'assets/audio/sfx_booster.wav'
    };

    (Object.keys(files) as SfxName[]).forEach((name) => {
      this.sfx[name] = new Howl({
        src: [files[name]],
        volume: sfxVolume * 0.75,
        preload: true
      });
    });
  }

  unlockAndPlayBgm(): void {
    this.init();
    if (Howler.ctx && Howler.ctx.state === 'suspended') {
      Howler.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this.bgm && !this.bgm.playing() && saveManager.getData().settings.musicVolume > 0.01) {
      this.bgm.play();
    }
  }

  playSfx(name: SfxName): void {
    if (!this.initialized) this.init();
    if (!this.unlocked) return;
    const vol = saveManager.getData().settings.sfxVolume;
    if (vol <= 0.01) return;
    const sound = this.sfx[name];
    if (sound) {
      sound.volume(vol * 0.75);
      sound.play();
    }
  }

  setMusicVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    saveManager.getData().settings.musicVolume = clamped;
    saveManager.save();
    if (this.bgm) {
      this.bgm.volume(clamped * 0.45);
      if (clamped <= 0.01) {
        if (this.bgm.playing()) this.bgm.pause();
      } else if (this.unlocked && !this.bgm.playing()) {
        this.bgm.play();
      }
    }
  }

  setSfxVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    saveManager.getData().settings.sfxVolume = clamped;
    saveManager.save();
    Object.values(this.sfx).forEach((s) => s?.volume(clamped * 0.75));
  }
}

export const audioManager = new AudioManager();
