// Sampled every two seconds. Longer recovery windows prevent repeated GPU
// rebuilds when a machine sits just below the target at full resolution.
export class LiveQuality {
  private tier = 0;
  private slow = 0;
  private steady = 0;
  private recovery = 6;
  private settling = true;

  get scale() { return [1, .75, .6][this.tier]; }

  resume() {
    this.slow = this.steady = 0;
    this.settling = true;
  }

  sample(fps: number, transitioning: boolean) {
    if (this.settling) {
      this.settling = false;
      return;
    }
    this.slow = fps < 26 ? this.slow + 1 : 0;
    this.steady = fps >= 29 ? this.steady + 1 : 0;
    if (transitioning) return;
    if (this.slow >= 2 && this.tier < 2) {
      this.tier++;
      this.resume();
    } else if (this.steady >= this.recovery && this.tier > 0) {
      this.tier--;
      this.recovery = Math.min(30, this.recovery * 2);
      this.resume();
    }
  }
}
